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
  user = { id: "user-1", email: "student@calpoly.edu" },
  password = "correct-password",
} = {}) {
  const db = {
    genres: [...genres],
    books: [...books],
    bookGenres: [...bookGenres],
    listings: [...listings],
    users: users.map((row) => ({ ...row })),
    preferences: [...preferences],
    reads: [...reads],
    loans: [],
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

    // Same checks and response as loans-controller addLoan.
    if (method === "POST" && path === "/loans") {
      if (!signedIn) return textResponse(401, "Authentication required.");
      if (!body.listing_id || !body.lender_id || !body.borrower_id) {
        return textResponse(400, "Bad request.");
      }
      const loan = { loan_id: `new-loan-${nextId++}`, ...body };
      db.loans.push(loan);
      return jsonResponse(200, [loan]);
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
