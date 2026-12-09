// In-memory stand-in for the Express backend, used by the frontend tests.
//
// installFakeBackend() replaces global.fetch, so the app's real frontend code
// (screens, services, adapters, token storage) runs unchanged and only the
// network is faked. The routes and responses mirror packages/backend/src/backend.js.

const VALID_TOKEN = "test-access-token";

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function textResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "text/plain" },
    json: async () => {
      throw new SyntaxError("Not JSON");
    },
    text: async () => body,
  };
}

// Reads a header whether the app passed a Headers instance or a plain object.
function readHeader(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === "function") return headers.get(name);
  const key = Object.keys(headers).find(
    (k) => k.toLowerCase() === name.toLowerCase(),
  );
  return key ? headers[key] : null;
}

export function installFakeBackend({
  genres = [],
  books = [],
  bookGenres = [],
  listings = [],
  // Rows from the users table. GET /listings joins the lender from here.
  users = [],
  // user_preferences rows: { user_id, genre_id }.
  preferences = [],
  // user_reads rows: { user_id, book_id }.
  reads = [],
  // loans rows: { loan_id, listing_id, lender_id, borrower_id, status, ... }.
  loans = [],
  user = { id: "user-1", email: "student@calpoly.edu" },
  password = "correct-password",
} = {}) {
  const db = {
    // Copied, so one test changing a row (e.g. a book becoming "lent")
    // doesn't affect the next test.
    genres: genres.map((row) => ({ ...row })),
    books: books.map((row) => ({ ...row })),
    bookGenres: bookGenres.map((row) => ({ ...row })),
    listings: listings.map((row) => ({ ...row })),
    users: users.map((row) => ({ ...row })),
    preferences: [...preferences],
    reads: [...reads],
    loans: loans.map((row) => ({ ...row })),
  };
  // Lets a test force a route to fail, e.g. failures["POST /listings"] = ...
  const failures = {};
  // Lets a test replace a route's response, e.g. the login body.
  const overrides = {};
  const requests = [];
  let nextId = 1;

  function currentUser(options) {
    const auth = readHeader(options.headers, "Authorization");
    return auth === `Bearer ${VALID_TOKEN}` ? user : null;
  }

  const findBook = (bookId) => db.books.find((b) => b.book_id === bookId);

  function route(method, path, options, query) {
    const body = options.body ? JSON.parse(options.body) : undefined;
    const signedIn = currentUser(options);

    if (method === "POST" && path === "/auth/login") {
      if (body.email !== user.email || body.password !== password) {
        return textResponse(500, "Database failure (logging in user).");
      }
      return jsonResponse(200, {
        access_token: VALID_TOKEN,
        token_type: "bearer",
        user,
      });
    }

    if (method === "GET" && path === "/auth/me") {
      if (readHeader(options.headers, "Authorization") && !signedIn) {
        return textResponse(401, "Invalid or expired auth token.");
      }
      if (!signedIn) return textResponse(401, "Authentication required.");
      return jsonResponse(200, user);
    }

    if (method === "GET" && path === "/genres") {
      return jsonResponse(200, db.genres);
    }

    if (method === "POST" && path === "/books") {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const book = {
        book_id: `new-book-${nextId++}`,
        description: null,
        ...body,
      };
      db.books.push(book);
      return jsonResponse(200, [book]);
    }

    const bookGenres = path.match(/^\/books\/([^/]+)\/genres$/);
    if (method === "POST" && bookGenres) {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const rows = body.genres.map((genre_id) => ({
        book_id: bookGenres[1],
        genre_id,
      }));
      db.bookGenres.push(...rows);
      return jsonResponse(200, rows);
    }

    if (method === "POST" && path === "/listings") {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const listing = {
        listing_id: `new-listing-${nextId++}`,
        condition: null,
        date_posted: "2026-11-16T12:00:00.000Z",
        ...body,
        lender_id: signedIn.id,
      };
      db.listings.push(listing);
      return jsonResponse(200, [listing]);
    }

    // GET /users?uid=... returns matching rows; like the real route, no match
    // is a 404.
    if (method === "GET" && path === "/users") {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const uid = query.get("uid");
      const rows = db.users.filter((row) => !uid || row.uid === uid);
      if (rows.length === 0) return textResponse(404, "User not found.");
      return jsonResponse(200, rows);
    }

    const userPath = path.match(/^\/users\/([^/]+)(\/[^/]+)?(\/[^/]+)?$/);
    if (userPath) {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const [, uid, sub, subId] = userPath;

      if (method === "PATCH" && !sub) {
        const row = db.users.find((item) => item.uid === uid);
        if (!row) return textResponse(404, "User not found.");
        Object.assign(row, body);
        return jsonResponse(200, [{ ...row }]);
      }

      if (sub === "/preferences") {
        if (method === "GET") {
          return jsonResponse(
            200,
            db.preferences.filter((row) => row.user_id === uid),
          );
        }
        if (method === "PUT") {
          const rows = body.genres.map((genre_id) => ({
            user_id: uid,
            genre_id,
          }));
          db.preferences.push(...rows);
          return jsonResponse(200, rows);
        }
        if (method === "DELETE") {
          const removed = query.getAll("genre");
          db.preferences = db.preferences.filter(
            (row) => !(row.user_id === uid && removed.includes(row.genre_id)),
          );
          return jsonResponse(200, []);
        }
      }

      // Same shape as readService: { book_id, books(*) }.
      if (sub === "/reads") {
        const withBook = (row) => ({ ...row, books: findBook(row.book_id) });
        if (method === "GET" && !subId) {
          return jsonResponse(
            200,
            db.reads.filter((row) => row.user_id === uid).map(withBook),
          );
        }
        if (method === "POST" && !subId) {
          const row = { user_id: uid, book_id: body.book_id };
          db.reads.push(row);
          return jsonResponse(200, [withBook(row)]);
        }
        if (method === "DELETE" && subId) {
          const bookId = decodeURIComponent(subId.slice(1));
          db.reads = db.reads.filter(
            (row) => !(row.user_id === uid && row.book_id === bookId),
          );
          return jsonResponse(200, [{ user_id: uid, book_id: bookId }]);
        }
      }
    }

    // Loans, following the same rules as loans-controller and loan-rules.ts.
    // Each loan comes back with its listing (and book) and both users.
    const withLoanDetails = (loan) => {
      const listing = db.listings.find((l) => l.listing_id === loan.listing_id);
      const person = (uid) => {
        const row = db.users.find((u) => u.uid === uid);
        return row
          ? {
              username: row.username,
              name: row.name ?? null,
              calpoly_email: row.calpoly_email,
            }
          : null;
      };
      return {
        ...loan,
        listings: listing
          ? { ...listing, books: findBook(listing.book_id) ?? null }
          : null,
        lender: person(loan.lender_id),
        borrower: person(loan.borrower_id),
      };
    };
    const isOpen = (loan) =>
      ["pending", "active", "return_requested"].includes(loan.status);

    if (method === "GET" && path === "/loans") {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const filters = {
        listing_id: query.get("listing_id"),
        borrower_id: query.get("borrower"),
        lender_id: query.get("lender"),
      };
      const rows = db.loans.filter((loan) =>
        Object.entries(filters).every(
          ([key, value]) => !value || loan[key] === value,
        ),
      );
      // Like the real route, no loans is a 404.
      if (rows.length === 0) return textResponse(404, "Loan not found.");
      return jsonResponse(200, rows.map(withLoanDetails));
    }

    if (method === "POST" && path === "/loans") {
      if (!signedIn) return textResponse(401, "Authentication required.");
      if (!body.listing_id || !body.lender_id || !body.borrower_id) {
        return textResponse(400, "Bad request.");
      }
      const listing = db.listings.find((l) => l.listing_id === body.listing_id);
      const borrower = db.users.find((u) => u.uid === signedIn.id);
      if (body.borrower_id !== signedIn.id) {
        return textResponse(403, "You can only request loans for yourself.");
      }
      if (!listing) return textResponse(404, "Listing not found.");
      if (listing.lender_id === signedIn.id) {
        return textResponse(400, "You can't borrow your own book.");
      }
      if (listing.availability !== "available") {
        return textResponse(409, "This book isn't available right now.");
      }
      if (
        db.loans.some(
          (loan) =>
            loan.listing_id === body.listing_id &&
            loan.borrower_id === signedIn.id &&
            isOpen(loan),
        )
      ) {
        return textResponse(409, "You've already requested this book.");
      }
      if (!borrower || (borrower.credit_balance ?? 0) < 1) {
        return textResponse(
          402,
          "You don't have enough credits to borrow this book.",
        );
      }
      const loan = {
        loan_id: `new-loan-${nextId++}`,
        date_lended: null,
        due_date: null,
        ...body,
        status: "pending",
      };
      db.loans.push(loan);
      return jsonResponse(200, [loan]);
    }

    const loanPath = path.match(/^\/loans\/([^/]+)\/?$/);
    if (loanPath) {
      if (!signedIn) return textResponse(401, "Authentication required.");
      const loan = db.loans.find((item) => item.loan_id === loanPath[1]);
      if (!loan) return textResponse(404, "Loan not found.");

      if (method === "PATCH") {
        const allowed =
          body.status === "return_requested"
            ? signedIn.id === loan.borrower_id
            : signedIn.id === loan.lender_id;
        if (body.status !== undefined && !allowed) {
          return textResponse(403, "You can't change the status of this loan.");
        }
        const transitions = {
          pending: ["active", "declined"],
          active: ["return_requested", "closed"],
          return_requested: ["active", "closed"],
        };
        if (
          body.status !== undefined &&
          !(transitions[loan.status] ?? []).includes(body.status)
        ) {
          return textResponse(
            409,
            `A ${loan.status} loan can't become ${body.status}.`,
          );
        }
        // The borrower pays a credit on approval and gets it back on return.
        const borrower = db.users.find((u) => u.uid === loan.borrower_id);
        if (body.status === "active") {
          if (!borrower || (borrower.credit_balance ?? 0) < 1) {
            return textResponse(
              402,
              "The borrower doesn't have enough credits for this loan.",
            );
          }
          borrower.credit_balance -= 1;
        }
        if (body.status === "closed" && borrower) {
          borrower.credit_balance = (borrower.credit_balance ?? 0) + 1;
        }
        Object.assign(loan, body);
        const listing = db.listings.find(
          (l) => l.listing_id === loan.listing_id,
        );
        if (body.status === "active") {
          const now = new Date();
          loan.date_lended = now.toISOString();
          loan.due_date = new Date(
            now.getTime() + 14 * 24 * 60 * 60 * 1000,
          ).toISOString();
          if (listing) listing.availability = "lent";
        }
        if (body.status === "closed" && listing) {
          listing.availability = "available";
        }
        return jsonResponse(200, [{ ...loan }]);
      }

      if (method === "DELETE") {
        if (signedIn.id !== loan.borrower_id || loan.status !== "pending") {
          return textResponse(
            403,
            "Only the borrower can cancel a request, and only while pending.",
          );
        }
        db.loans = db.loans.filter((item) => item !== loan);
        return jsonResponse(200, { message: "Loan deleted." });
      }
    }

    if (method === "GET" && path === "/listings") {
      // Same shape as listingService.getListings: each listing with its book,
      // the book's genre relationships, and the lender (`users`).
      // Supports ?lender=, like the real route. An empty result is a 404.
      const lender = query.get("lender");
      const rows = db.listings.filter(
        (listing) => !lender || listing.lender_id === lender,
      );
      if (rows.length === 0) {
        return textResponse(404, "Listing not found.");
      }
      return jsonResponse(
        200,
        rows.map((listing) => {
          const book = db.books.find(
            (item) => item.book_id === listing.book_id,
          );
          const book_genres = db.bookGenres
            .filter((item) => item.book_id === listing.book_id)
            .map((item) => ({
              ...item,
              genres: db.genres.find(
                (genre) => genre.genre_id === item.genre_id,
              ),
            }));

          const lenderRow = db.users.find(
            (item) => item.uid === listing.lender_id,
          );
          return {
            ...listing,
            books: book ? { ...book, book_genres } : null,
            users: lenderRow
              ? {
                  username: lenderRow.username,
                  calpoly_email: lenderRow.calpoly_email,
                }
              : null,
          };
        }),
      );
    }

    return textResponse(404, `No fake route for ${method} ${path}`);
  }

  const fetchMock = jest.fn(async (url, options = {}) => {
    const method = (options.method ?? "GET").toUpperCase();
    const parsedUrl = new URL(url);
    const path = parsedUrl.pathname;
    const key = `${method} ${path}`;
    requests.push({
      method,
      path,
      authorization: readHeader(options.headers, "Authorization"),
      body: options.body ? JSON.parse(options.body) : undefined,
    });

    if (failures[key]) return failures[key]();
    if (overrides[key]) return overrides[key]();
    return route(method, path, options, parsedUrl.searchParams);
  });

  global.fetch = fetchMock;

  return {
    db,
    requests,
    failures,
    overrides,
    validToken: VALID_TOKEN,
    jsonResponse,
    textResponse,
  };
}

// expo-secure-store has no native module under Jest, so the tests swap in
// this Map-backed version. Use it with:
//   jest.mock("expo-secure-store", () => require("../test-utils/fake-backend").fakeSecureStore);
const secureStore = new Map();
export const fakeSecureStore = {
  setItemAsync: async (key, value) => {
    secureStore.set(key, value);
  },
  getItemAsync: async (key) => secureStore.get(key) ?? null,
  deleteItemAsync: async (key) => {
    secureStore.delete(key);
  },
  __clear: () => secureStore.clear(),
};
