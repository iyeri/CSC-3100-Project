// UI tests: render real screens and check only what a user can see and do.
// The network is replaced by the fake backend; everything else is real.

import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";

import App from "../App";
import { BrowseScreen } from "../src/screens/BrowseScreen";
import {
  fakeSecureStore,
  installFakeBackend,
} from "../test-utils/fake-backend";

jest.mock(
  "expo-secure-store",
  () => require("../test-utils/fake-backend").fakeSecureStore,
);
// Fonts and the splash screen are native-only; treat fonts as loaded.
jest.mock("expo-font", () => ({ useFonts: () => [true, null] }));
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(),
  hideAsync: jest.fn(),
}));

const BOOKS = [
  { book_id: "book-1", title: "The Hobbit", author: "J.R.R. Tolkien" },
  { book_id: "book-2", title: "Dune", author: "Frank Herbert" },
];
const GENRES = [
  { genre_id: "genre-fantasy", name: "Fantasy" },
  { genre_id: "genre-scifi", name: "Science fiction" },
];
const BOOK_GENRES = [
  { book_id: "book-1", genre_id: "genre-fantasy" },
  { book_id: "book-2", genre_id: "genre-scifi" },
];
const LISTINGS = [
  {
    listing_id: "listing-1",
    book_id: "book-1",
    availability: "available",
    condition: "Good",
    lender_id: "user-2",
    date_posted: "2026-11-10T12:00:00.000Z",
  },
  {
    listing_id: "listing-2",
    book_id: "book-2",
    availability: "lent",
    condition: "Fair",
    lender_id: "user-3",
    date_posted: "2026-11-12T12:00:00.000Z",
  },
];

// The signed-in user (user-1, as in the fake backend's login) and two other
// lenders. LISTINGS above belong to user-2 and user-3.
const ME = {
  uid: "user-1",
  username: "sam",
  name: "Sam Student",
  calpoly_email: "sam@calpoly.edu",
  bio: "I like fantasy.",
  on_campus: true,
  date_joined: "2026-01-01",
  credit_balance: 10,
};
const OTHER_USERS = [
  {
    uid: "user-2",
    username: "alex",
    calpoly_email: "alex@calpoly.edu",
    credit_balance: 10,
  },
  {
    uid: "user-3",
    username: "jordan",
    calpoly_email: "jordan@calpoly.edu",
    credit_balance: 10,
  },
];
// A posting by the signed-in user.
const MY_BOOK = {
  book_id: "book-3",
  title: "Beloved",
  author: "Toni Morrison",
};
const MY_LISTING = {
  listing_id: "listing-3",
  book_id: "book-3",
  availability: "available",
  condition: "Like New",
  lender_id: "user-1",
  date_posted: "2026-11-14T12:00:00.000Z",
};

// Renders the whole app signed in as user-1, with everyone's postings, and
// waits for the home page to load.
async function renderSignedInApp(options = {}) {
  const backend = installFakeBackend({
    books: [...BOOKS, MY_BOOK],
    genres: GENRES,
    bookGenres: [
      ...BOOK_GENRES,
      { book_id: "book-3", genre_id: "genre-fantasy" },
    ],
    listings: [...LISTINGS, MY_LISTING],
    users: [ME, ...OTHER_USERS],
    preferences: [{ user_id: "user-1", genre_id: "genre-fantasy" }],
    ...options,
  });
  await fakeSecureStore.setItemAsync(
    "ourlibrary.accessToken",
    "test-access-token",
  );
  await render(<App />);
  await screen.findByText("Fresh finds");
  return backend;
}

// Taps a tab in the bottom navigation bar.
async function goToTab(label) {
  await fireEvent.press(screen.getByLabelText(label));
}

beforeEach(() => {
  fakeSecureStore.__clear();
  jest.spyOn(console, "error").mockImplementation(() => {});
  // React Native warns that its SafeAreaView is deprecated; not relevant here.
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("UI test 1: a user opens a book posting to see its details", () => {
  beforeEach(async () => {
    installFakeBackend({
      books: BOOKS,
      genres: GENRES,
      bookGenres: BOOK_GENRES,
      listings: LISTINGS,
    });
    // Start signed in, so App skips the login screen.
    await fakeSecureStore.setItemAsync(
      "ourlibrary.accessToken",
      "test-access-token",
    );
  });

  test("tapping a posting on the home page shows its detail view", async () => {
    await render(<App />);

    const card = await screen.findByHintText(
      "View The Hobbit by J.R.R. Tolkien",
    );
    expect(screen.getByText("Fresh finds")).toBeOnTheScreen();

    await fireEvent.press(card);

    // The detail view shows the book, its condition, when it was posted,
    // and the borrow action.
    expect(
      await screen.findByText("Request to Borrow (1 Token)"),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("The Hobbit").length).toBeGreaterThan(0);
    expect(screen.getByText("J.R.R. Tolkien")).toBeOnTheScreen();
    expect(screen.getByText("Good")).toBeOnTheScreen();
    expect(screen.getByText(/^Posted /)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Go back" })).toBeOnTheScreen();
    // The home grid is no longer showing.
    expect(screen.queryByText("Fresh finds")).toBeNull();
  });

  test("tapping a posting on the user's profile shows its detail view", async () => {
    await renderSignedInApp();
    await goToTab("Profile");

    await fireEvent.press(
      await screen.findByHintText("View Beloved by Toni Morrison"),
    );

    expect(
      await screen.findByRole("button", { name: "Go back" }),
    ).toBeOnTheScreen();
    expect(screen.getAllByText("Beloved").length).toBeGreaterThan(0);
    expect(screen.getByText("Like New")).toBeOnTheScreen();
  });

  test("a profile with no postings displays zero books after a 404", async () => {
    await renderSignedInApp({
      books: BOOKS,
      bookGenres: BOOK_GENRES,
      listings: LISTINGS,
    });
    await goToTab("Profile");

    expect(await screen.findByText("@sam")).toBeOnTheScreen();
    expect(screen.getByText("0")).toBeOnTheScreen();
    expect(screen.getByText("books")).toBeOnTheScreen();
    expect(screen.queryByText("Listing not found.")).toBeNull();
    expect(screen.queryByHintText("View Beloved by Toni Morrison")).toBeNull();
  });

  test("the Loans tab opens the user's loans page", async () => {
    await renderSignedInApp();
    await goToTab("Loans");

    expect(await screen.findByText("My Loans")).toBeOnTheScreen();
    expect(screen.queryByText("Fresh finds")).toBeNull();
  });

  test.todo(
    "tapping a posting on the loans page shows its detail view (loans don't open a posting yet)",
  );

  test("the back button returns to the home page", async () => {
    await render(<App />);

    await fireEvent.press(
      await screen.findByHintText("View The Hobbit by J.R.R. Tolkien"),
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: "Go back" }),
    );

    expect(await screen.findByText("Fresh finds")).toBeOnTheScreen();
    expect(screen.queryByText("Request to Borrow (1 Token)")).toBeNull();
  });
});

describe("UI test 2: a user searches for a book and sees results", () => {
  beforeEach(() => {
    installFakeBackend({
      books: BOOKS,
      genres: GENRES,
      bookGenres: BOOK_GENRES,
      listings: LISTINGS,
    });
  });

  async function searchFor(text) {
    await fireEvent.changeText(
      screen.getByPlaceholderText("Search by title, author, or genre"),
      text,
    );
  }

  test("searching by title shows only the matching book", async () => {
    await render(<BrowseScreen />);
    expect(screen.getByText("Find your next read")).toBeOnTheScreen();

    // "e" matches every book, so this waits for the listings to load.
    await searchFor("e");
    await screen.findByText("2 found");

    await searchFor("hobbit");

    expect(screen.getByText("SEARCH RESULTS")).toBeOnTheScreen();
    expect(screen.getByText("1 found")).toBeOnTheScreen();
    const result = screen.getByHintText("View The Hobbit by J.R.R. Tolkien");
    expect(within(result).getAllByText("The Hobbit").length).toBeGreaterThan(0);
    expect(screen.queryByHintText("View Dune by Frank Herbert")).toBeNull();
  });

  test("searching by author finds that author's book", async () => {
    await render(<BrowseScreen />);
    await searchFor("e");
    await screen.findByText("2 found");

    await searchFor("Herbert");

    expect(screen.getByText("1 found")).toBeOnTheScreen();
    expect(
      screen.getByHintText("View Dune by Frank Herbert"),
    ).toBeOnTheScreen();
  });

  test("a search with no matches says no books were found", async () => {
    await render(<BrowseScreen />);
    await searchFor("e");
    await screen.findByText("2 found");

    await searchFor("zzz");

    expect(screen.getByText("0 found")).toBeOnTheScreen();
    expect(screen.getByText("No books found")).toBeOnTheScreen();
  });

  test("clearing the search hides the results", async () => {
    await render(<BrowseScreen />);
    await searchFor("e");
    await screen.findByText("2 found");

    await fireEvent.press(screen.getByRole("button", { name: "Clear" }));

    expect(screen.queryByText("SEARCH RESULTS")).toBeNull();
    expect(screen.queryByHintText("View Dune by Frank Herbert")).toBeNull();
    expect(
      screen.getByPlaceholderText("Search by title, author, or genre"),
    ).toHaveDisplayValue("");
  });
});

describe("UI test 3: a user enters details about a book on the add book page, and adds it to home page", () => {
  let backend;

  beforeEach(async () => {
    backend = await renderSignedInApp();
    await goToTab("Add");
    // Wait for the genre buttons to load.
    await screen.findByLabelText("Select Fantasy");
  });

  async function fillForm({ title, author, genre }) {
    if (title) {
      await fireEvent.changeText(
        screen.getByPlaceholderText("e.g. Beloved"),
        title,
      );
    }
    if (author) {
      await fireEvent.changeText(
        screen.getByPlaceholderText("e.g. Toni Morrison"),
        author,
      );
    }
    if (genre) {
      await fireEvent.press(screen.getByLabelText(`Select ${genre}`));
    }
  }

  async function submit() {
    await fireEvent.press(screen.getByText("Add to the library"));
  }

  // Nothing was sent to create a book, and no success message showed.
  function expectNothingPosted() {
    expect(backend.requests.some((r) => r.path === "/books")).toBe(false);
    expect(backend.db.listings).toHaveLength(3);
    expect(screen.queryByText("Your listing was added.")).toBeNull();
  }

  test("a form with no book title shows an error and posts nothing", async () => {
    await fillForm({ author: "Madeline Miller", genre: "Fantasy" });
    await submit();

    expect(
      await screen.findByText("Book title is required."),
    ).toBeOnTheScreen();
    expectNothingPosted();
  });

  test("a form with no author shows an error and posts nothing", async () => {
    await fillForm({ title: "Circe", genre: "Fantasy" });
    await submit();

    expect(await screen.findByText("Author is required.")).toBeOnTheScreen();
    expectNothingPosted();
  });

  test("a form with no genre shows an error and posts nothing", async () => {
    await fillForm({ title: "Circe", author: "Madeline Miller" });
    await submit();

    expect(
      await screen.findByText("Select at least one genre."),
    ).toBeOnTheScreen();
    expectNothingPosted();
  });

  test("a form with no condition shows an error and posts nothing", async () => {
    // A condition is always selected, so the only way to leave it blank is
    // choosing "Other" without describing it.
    await fillForm({
      title: "Circe",
      author: "Madeline Miller",
      genre: "Fantasy",
    });
    await fireEvent.press(screen.getByLabelText("Select condition Other"));
    await submit();

    expect(
      await screen.findByText("Describe the condition for the Other option."),
    ).toBeOnTheScreen();
    expectNothingPosted();
  });

  test("a complete form posts the book, and it shows on the home, search, and profile pages", async () => {
    await fillForm({
      title: "Circe",
      author: "Madeline Miller",
      genre: "Fantasy",
    });
    await fireEvent.press(screen.getByLabelText("Select condition Fair"));
    await submit();

    expect(
      await screen.findByText("Your listing was added."),
    ).toBeOnTheScreen();
    expect(backend.db.listings.at(-1)).toMatchObject({
      availability: "available",
      condition: "Fair",
      lender_id: "user-1",
    });

    // Home page.
    await goToTab("Home");
    expect(
      await screen.findByHintText("View Circe by Madeline Miller"),
    ).toBeOnTheScreen();

    // Search page.
    await goToTab("Browse");
    await fireEvent.changeText(
      screen.getByPlaceholderText("Search by title, author, or genre"),
      "circe",
    );
    expect(await screen.findByText("1 found")).toBeOnTheScreen();
    expect(
      screen.getByHintText("View Circe by Madeline Miller"),
    ).toBeOnTheScreen();

    // Profile page, as one of the user's own postings.
    await goToTab("Profile");
    await fireEvent.press(
      await screen.findByHintText("View Circe by Madeline Miller"),
    );
    expect(
      await screen.findByRole("button", { name: "Go back" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Fair")).toBeOnTheScreen();
    expect(screen.queryByText(/^Request to Borrow/)).toBeNull();
  });
});

describe("UI test 4: a user can edit their profile and change their current read", () => {
  let backend;

  beforeEach(async () => {
    backend = await renderSignedInApp();
    await goToTab("Profile");
    await screen.findByText("Sam Student");
  });

  test.todo(
    "an empty name field shows an error (the app currently saves it and shows the username instead)",
  );

  test("users can change their name, bio, community, and genres, and save", async () => {
    await fireEvent.press(screen.getByLabelText("Edit profile"));

    await fireEvent.changeText(
      screen.getByPlaceholderText("Your name"),
      "Samantha Reader",
    );
    await fireEvent.changeText(
      screen.getByPlaceholderText("Tell the community about yourself"),
      "Mystery fan.",
    );
    await fireEvent.press(screen.getByLabelText("Set community to Off campus"));
    await fireEvent.press(screen.getByLabelText("Remove Fantasy"));
    await fireEvent.press(screen.getByLabelText("Select Science fiction"));
    await fireEvent.press(screen.getByText("SAVE CHANGES"));

    // The profile shows the new details and the editor closes.
    expect(await screen.findByText("Samantha Reader")).toBeOnTheScreen();
    expect(screen.getByText("Mystery fan.")).toBeOnTheScreen();
    expect(screen.getByText("Off Campus")).toBeOnTheScreen();
    expect(screen.getByText("Science fiction")).toBeOnTheScreen();
    expect(screen.queryByText("SAVE CHANGES")).toBeNull();

    // The changes were saved.
    expect(backend.db.users[0]).toMatchObject({
      name: "Samantha Reader",
      bio: "Mystery fan.",
      on_campus: false,
    });
    expect(backend.db.preferences).toEqual([
      { user_id: "user-1", genre_id: "genre-scifi" },
    ]);
  });

  test("users can add one of their postings as a current read, and remove it", async () => {
    expect(screen.queryByText("NOW READING")).toBeNull();

    await fireEvent.press(
      await screen.findByLabelText("Currently reading Beloved"),
    );

    expect(await screen.findByText("NOW READING")).toBeOnTheScreen();
    expect(backend.db.reads).toEqual([
      { user_id: "user-1", book_id: "book-3" },
    ]);

    await fireEvent.press(
      screen.getByLabelText("Remove Beloved from currently reading"),
    );

    expect(screen.queryByText("NOW READING")).toBeNull();
    expect(backend.db.reads).toEqual([]);
  });

  test.todo(
    "marking a posting as a current read marks it as lent (not built yet)",
  );

  test("users can open their own posting in the detail view", async () => {
    await fireEvent.press(
      await screen.findByHintText("View Beloved by Toni Morrison"),
    );

    expect(
      await screen.findByRole("button", { name: "Go back" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("Like New")).toBeOnTheScreen();
    expect(screen.getByText("sam")).toBeOnTheScreen();
  });
});

// Loan rows for the tests below. listing-1 (The Hobbit) is alex's (user-2);
// listing-3 (Beloved) is the signed-in user's (user-1).
const DAY = 24 * 60 * 60 * 1000;
function loanRow(overrides) {
  return {
    loan_id: "loan-1",
    listing_id: "listing-1",
    lender_id: "user-2",
    borrower_id: "user-1",
    status: "pending",
    date_lended: null,
    due_date: null,
    ...overrides,
  };
}
// An approved loan; `daysAgo` is when it was approved (due 14 days later).
function activeLoan(daysAgo, overrides = {}) {
  const lent = Date.now() - daysAgo * DAY;
  return loanRow({
    status: "active",
    date_lended: new Date(lent).toISOString(),
    due_date: new Date(lent + 14 * DAY).toISOString(),
    ...overrides,
  });
}

// The in-app pop-up (DialogHost) that's open now.
async function findDialog() {
  return screen.findByTestId("app-dialog");
}

// Presses a button ("Confirm", "Cancel", "OK") in the in-app pop-up.
async function answerDialog(button) {
  const dialog = await findDialog();
  await fireEvent.press(within(dialog).getByRole("button", { name: button }));
}

async function openHobbit() {
  await fireEvent.press(
    await screen.findByHintText("View The Hobbit by J.R.R. Tolkien"),
  );
  await screen.findByRole("button", { name: "Go back" });
}

const loanPosts = (backend) =>
  backend.requests.filter((r) => r.method === "POST" && r.path === "/loans");

describe("UI test 5: a user can view a detailed book view and can request to borrow", () => {
  test("on their own posting, the user can only view it", async () => {
    await renderSignedInApp();
    await fireEvent.press(
      await screen.findByHintText("View Beloved by Toni Morrison"),
    );

    expect(
      await screen.findByRole("button", { name: "Go back" }),
    ).toBeOnTheScreen();
    expect(screen.getByText("sam")).toBeOnTheScreen();
    expect(screen.queryByText(/^Request to Borrow/)).toBeNull();
    expect(screen.queryByLabelText("Email sam")).toBeNull();
  });

  test("with enough credits, the user can request someone else's available book", async () => {
    const backend = await renderSignedInApp();
    await openHobbit();

    const request = await screen.findByRole("button", {
      name: "Request to Borrow (1 Token)",
    });
    expect(request).toBeEnabled();
    await fireEvent.press(request);

    const dialog = await findDialog();
    expect(within(dialog).getByText("Borrow request sent")).toBeOnTheScreen();
    expect(
      within(dialog).getByText(
        'Asked alex to borrow "The Hobbit" for 1 Token.',
      ),
    ).toBeOnTheScreen();
    await answerDialog("OK");
    expect(screen.queryByTestId("app-dialog")).toBeNull();
    // A pending loan request was saved for this posting.
    expect(backend.db.loans).toEqual([
      expect.objectContaining({
        listing_id: "listing-1",
        lender_id: "user-2",
        borrower_id: "user-1",
        status: "pending",
      }),
    ]);
  });

  test("after requesting, it says Requested and can't be requested again", async () => {
    const backend = await renderSignedInApp();
    await openHobbit();
    await fireEvent.press(
      await screen.findByRole("button", {
        name: "Request to Borrow (1 Token)",
      }),
    );

    const requested = await screen.findByRole("button", { name: "Requested" });
    expect(requested).toBeDisabled();
    expect(
      screen.getByText("Request sent. Waiting for alex to approve."),
    ).toBeOnTheScreen();

    await fireEvent.press(requested);
    expect(loanPosts(backend)).toHaveLength(1);
  });

  test("a book the user already requested still shows Requested when reopened", async () => {
    const backend = await renderSignedInApp({ loans: [loanRow()] });
    await openHobbit();

    expect(
      await screen.findByRole("button", { name: "Requested" }),
    ).toBeDisabled();
    expect(loanPosts(backend)).toHaveLength(0);
  });

  test("the email button is greyed out until the request is approved", async () => {
    await renderSignedInApp({ loans: [loanRow()] });
    await openHobbit();
    await screen.findByRole("button", { name: "Requested" });

    expect(screen.getByLabelText("Email alex")).toBeDisabled();
  });

  test("once approved, the user can email the lender", async () => {
    await renderSignedInApp({ loans: [activeLoan(1)] });
    await openHobbit();

    expect(
      await screen.findByRole("button", { name: "Borrowing" }),
    ).toBeDisabled();
    const email = screen.getByLabelText("Email alex");
    expect(email).toBeEnabled();

    await fireEvent.press(email);
    const dialog = await findDialog();
    expect(within(dialog).getByText("alex")).toBeOnTheScreen();
    expect(within(dialog).getByText("alex@calpoly.edu")).toBeOnTheScreen();
  });

  test("a user without enough credits can't request to borrow", async () => {
    const backend = await renderSignedInApp({
      users: [{ ...ME, credit_balance: 0 }, ...OTHER_USERS],
    });
    await openHobbit();

    const button = await screen.findByRole("button", {
      name: "Not enough credits",
    });
    expect(button).toBeDisabled();
    expect(
      screen.getByText("You need 1 credit to borrow this book."),
    ).toBeOnTheScreen();

    await fireEvent.press(button);
    expect(loanPosts(backend)).toHaveLength(0);
  });

  test("a book that's lent out can't be requested", async () => {
    const backend = await renderSignedInApp();
    await fireEvent.press(
      await screen.findByHintText("View Dune by Frank Herbert"),
    );

    const button = await screen.findByRole("button", {
      name: "Currently lent out",
    });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(loanPosts(backend)).toHaveLength(0);
  });

  test("after a declined request, the user can ask again", async () => {
    await renderSignedInApp({ loans: [loanRow({ status: "declined" })] });
    await openHobbit();

    expect(
      await screen.findByRole("button", {
        name: "Request to Borrow (1 Token)",
      }),
    ).toBeEnabled();
  });

  test("on someone else's posting, the user can open the poster's profile", async () => {
    await renderSignedInApp();
    await openHobbit();
    await fireEvent.press(await screen.findByLabelText("View alex's profile"));

    // The poster's profile shows their postings, but nothing only the
    // owner can do.
    expect(await screen.findByText("@alex")).toBeOnTheScreen();
    expect(
      screen.getByHintText("View The Hobbit by J.R.R. Tolkien"),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText("Edit profile")).toBeNull();
    expect(screen.queryByLabelText("Profile menu")).toBeNull();
    expect(screen.queryByLabelText("Currently reading The Hobbit")).toBeNull();

    // Back returns to the posting.
    await fireEvent.press(screen.getByLabelText("Go back"));
    expect(
      await screen.findByText("Request to Borrow (1 Token)"),
    ).toBeOnTheScreen();
  });

  test("on their own posting, tapping the poster doesn't open a profile", async () => {
    await renderSignedInApp();
    await fireEvent.press(
      await screen.findByHintText("View Beloved by Toni Morrison"),
    );
    await fireEvent.press(await screen.findByLabelText("View sam's profile"));

    expect(screen.getByLabelText("Go back")).toBeOnTheScreen();
    expect(screen.queryByText("@sam")).toBeNull();
  });
});

describe("UI test 6: a user manages their loans on the Loans page", () => {
  test("a new request shows on the Loans page as an outgoing, pending loan", async () => {
    await renderSignedInApp();
    await openHobbit();
    await fireEvent.press(
      await screen.findByRole("button", {
        name: "Request to Borrow (1 Token)",
      }),
    );
    await screen.findByRole("button", { name: "Requested" });

    await fireEvent.press(screen.getByRole("button", { name: "Go back" }));
    await goToTab("Loans");

    expect(await screen.findByText("OUTGOING")).toBeOnTheScreen();
    expect(screen.getByText("The Hobbit")).toBeOnTheScreen();
    expect(screen.getByText("Lender: alex")).toBeOnTheScreen();
    // Once as the column heading, once as the card's status.
    expect(screen.getAllByText("Pending")).toHaveLength(2);
    expect(screen.getByText("No active loans")).toBeOnTheScreen();
    // No email until the lender approves.
    expect(screen.queryByText("alex@calpoly.edu")).toBeNull();
  });

  test("when the lender approves, it's active with the borrower's email and the book is marked LENT", async () => {
    const backend = await renderSignedInApp({
      loans: [
        loanRow({
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));

    expect(await screen.findByText("INCOMING")).toBeOnTheScreen();
    expect(screen.queryByText("alex@calpoly.edu")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Accept" }));
    await answerDialog("Confirm");

    // Now in Active loans, with the borrower's email.
    expect(await screen.findByText("alex@calpoly.edu")).toBeOnTheScreen();
    // Once as the column heading, once as the card's status.
    expect(screen.getAllByText("Active")).toHaveLength(2);
    expect(screen.getByText("No pending loans")).toBeOnTheScreen();
    expect(backend.db.loans[0].status).toBe("active");
    expect(backend.db.listings[2].availability).toBe("lent");

    // The book shows as LENT on the home page.
    await goToTab("Home");
    const card = await screen.findByHintText("View Beloved by Toni Morrison");
    expect(within(card).getByText("LENT")).toBeOnTheScreen();
  });

  test("the borrower sees the approved loan in Active with the lender's email", async () => {
    await renderSignedInApp({ loans: [activeLoan(3)] });
    await goToTab("Loans");

    expect(await screen.findByText("alex@calpoly.edu")).toBeOnTheScreen();
    // Once as the column heading, once as the card's status.
    expect(screen.getAllByText("Active")).toHaveLength(2);
    expect(screen.getByText("OUTGOING")).toBeOnTheScreen();
    // Not due yet, and the borrower can't mark it returned themselves.
    expect(screen.queryByText("You must return the book now.")).toBeNull();
    expect(screen.queryByLabelText("Overdue")).toBeNull();
    expect(
      screen.queryByText("✓ Did the borrower return the book?"),
    ).toBeNull();
  });

  test("after 2 weeks, the borrower is told to return the book, with a red !", async () => {
    await renderSignedInApp({ loans: [activeLoan(15)] });
    await goToTab("Loans");

    expect(
      await screen.findByText("You must return the book now."),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText("Overdue")).toBeOnTheScreen();
    expect(screen.getByText("!")).toBeOnTheScreen();
  });

  test("the lender doesn't see the borrower's return warning", async () => {
    await renderSignedInApp({
      loans: [
        activeLoan(15, {
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));

    expect(await screen.findByText("alex@calpoly.edu")).toBeOnTheScreen();
    expect(screen.queryByText("You must return the book now.")).toBeNull();
  });

  test("when the lender confirms the return, the loan closes and the book is available again", async () => {
    const backend = await renderSignedInApp({
      listings: [...LISTINGS, { ...MY_LISTING, availability: "lent" }],
      loans: [
        activeLoan(15, {
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));

    await fireEvent.press(
      await screen.findByText("✓ Did the borrower return the book?"),
    );
    await answerDialog("Confirm");

    // Gone from Active, listed under Closed Loans.
    expect(await screen.findByText("No active loans")).toBeOnTheScreen();
    expect(screen.getByText("Closed")).toBeOnTheScreen();
    expect(screen.queryByText("alex@calpoly.edu")).toBeNull();
    expect(backend.db.loans[0].status).toBe("closed");
    expect(backend.db.listings[2].availability).toBe("available");

    await goToTab("Home");
    const card = await screen.findByHintText("View Beloved by Toni Morrison");
    expect(within(card).getByText("AVAILABLE")).toBeOnTheScreen();
  });

  test("a returned book is gone from the borrower's active loans too", async () => {
    await renderSignedInApp({
      loans: [activeLoan(15, { status: "closed" })],
    });
    await goToTab("Loans");

    expect(await screen.findByText("No active loans")).toBeOnTheScreen();
    expect(screen.getByText("Closed")).toBeOnTheScreen();
    expect(screen.queryByText("You must return the book now.")).toBeNull();
  });

  test("the borrower can cancel an outgoing request", async () => {
    const backend = await renderSignedInApp({ loans: [loanRow()] });
    await goToTab("Loans");

    await fireEvent.press(
      await screen.findByRole("button", { name: "Cancel Request" }),
    );
    await answerDialog("Confirm");

    expect(await screen.findByText("No pending loans")).toBeOnTheScreen();
    expect(screen.queryByText("The Hobbit")).toBeNull();
    expect(backend.db.loans).toEqual([]);
  });

  test("choosing Cancel in the confirmation keeps the request", async () => {
    const backend = await renderSignedInApp({ loans: [loanRow()] });
    await goToTab("Loans");

    await fireEvent.press(
      await screen.findByRole("button", { name: "Cancel Request" }),
    );
    await answerDialog("Cancel");

    expect(screen.getByText("The Hobbit")).toBeOnTheScreen();
    expect(backend.db.loans).toHaveLength(1);
  });

  test("after cancelling, the user can request the book again", async () => {
    await renderSignedInApp({ loans: [loanRow()] });
    await goToTab("Loans");
    await fireEvent.press(
      await screen.findByRole("button", { name: "Cancel Request" }),
    );
    await answerDialog("Confirm");
    await screen.findByText("No pending loans");

    await goToTab("Home");
    await openHobbit();
    expect(
      await screen.findByRole("button", {
        name: "Request to Borrow (1 Token)",
      }),
    ).toBeEnabled();
  });

  test("when the lender declines, the request moves to Declined Requests", async () => {
    const backend = await renderSignedInApp({
      loans: [
        loanRow({
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));

    await fireEvent.press(screen.getByRole("button", { name: "Decline" }));
    await answerDialog("Confirm");

    expect(await screen.findByText("Declined")).toBeOnTheScreen();
    expect(screen.getByText("No pending loans")).toBeOnTheScreen();
    expect(screen.getByText("No active loans")).toBeOnTheScreen();
    expect(screen.queryByText("No declined requests")).toBeNull();
    // Declining doesn't share emails, lend the book, or move credits.
    expect(screen.queryByText("alex@calpoly.edu")).toBeNull();
    expect(backend.db.loans[0].status).toBe("declined");
    expect(backend.db.listings[2].availability).toBe("available");
    expect(backend.db.users[1].credit_balance).toBe(10);
  });

  test("the confirmation is shown inside the app, not as a browser pop-up", async () => {
    await renderSignedInApp({ loans: [loanRow()] });
    const browserConfirm = jest.fn(() => true);
    globalThis.confirm = browserConfirm;
    try {
      await goToTab("Loans");
      await fireEvent.press(
        await screen.findByRole("button", { name: "Cancel Request" }),
      );

      const dialog = await findDialog();
      expect(within(dialog).getByText("Confirm Action")).toBeOnTheScreen();
      expect(
        within(dialog).getByText(
          "Are you sure you want to cancel this request?",
        ),
      ).toBeOnTheScreen();
      expect(browserConfirm).not.toHaveBeenCalled();
    } finally {
      delete globalThis.confirm;
    }
  });

  test("a user with no loans sees empty sections, not an error", async () => {
    await renderSignedInApp();
    await goToTab("Loans");

    expect(await screen.findByText("No pending loans")).toBeOnTheScreen();
    expect(screen.queryByText("Loan not found.")).toBeNull();
  });
});

describe("UI test 7: a user's credits go down when borrowing and back up on return", () => {
  // The credits badge, wherever it's shown.
  const badge = () => within(screen.getByLabelText("Your credits"));

  test("the home page shows the user's credit balance", async () => {
    await renderSignedInApp();

    expect(await screen.findByText("10 credits")).toBeOnTheScreen();
  });

  test("the book detail view shows the same balance", async () => {
    await renderSignedInApp();
    await screen.findByText("10 credits");
    await openHobbit();

    expect(screen.getByText("10 credits")).toBeOnTheScreen();
  });

  test("requesting a book doesn't take a credit until it's approved", async () => {
    const backend = await renderSignedInApp();
    await openHobbit();
    await fireEvent.press(
      await screen.findByRole("button", {
        name: "Request to Borrow (1 Token)",
      }),
    );
    await screen.findByRole("button", { name: "Requested" });

    expect(backend.db.users[0].credit_balance).toBe(10);
    expect(screen.getByText("10 credits")).toBeOnTheScreen();
  });

  test("when the lender approves, the borrower loses a credit", async () => {
    const backend = await renderSignedInApp({
      loans: [
        loanRow({
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));
    await fireEvent.press(screen.getByRole("button", { name: "Accept" }));
    await answerDialog("Confirm");
    await screen.findByText("alex@calpoly.edu");

    // alex (the borrower) paid; the lender's balance is unchanged.
    expect(backend.db.users[1].credit_balance).toBe(9);
    expect(backend.db.users[0].credit_balance).toBe(10);
  });

  test("when the book is returned, the borrower gets the credit back", async () => {
    const backend = await renderSignedInApp({
      users: [ME, { ...OTHER_USERS[0], credit_balance: 9 }, OTHER_USERS[1]],
      listings: [...LISTINGS, { ...MY_LISTING, availability: "lent" }],
      loans: [
        activeLoan(15, {
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));
    await fireEvent.press(
      await screen.findByText("✓ Did the borrower return the book?"),
    );
    await answerDialog("Confirm");
    await screen.findByText("No active loans");

    expect(backend.db.users[1].credit_balance).toBe(10);
  });

  test("the borrower's badge updates after their loan is approved and returned", async () => {
    const backend = await renderSignedInApp({ loans: [loanRow()] });
    await screen.findByText("10 credits");

    // alex approves the request (outside this screen).
    backend.db.users[0].credit_balance = 9;
    backend.db.loans[0].status = "active";
    await goToTab("Loans");
    await goToTab("Home");
    expect(await screen.findByText("9 credits")).toBeOnTheScreen();

    // Later alex confirms the book came back.
    backend.db.users[0].credit_balance = 10;
    backend.db.loans[0].status = "closed";
    await goToTab("Loans");
    await goToTab("Home");
    expect(await screen.findByText("10 credits")).toBeOnTheScreen();
    expect(badge().getByText("10 credits")).toBeOnTheScreen();
  });

  test("a lender can't approve a borrower who has run out of credits", async () => {
    const backend = await renderSignedInApp({
      users: [ME, { ...OTHER_USERS[0], credit_balance: 0 }, OTHER_USERS[1]],
      loans: [
        loanRow({
          listing_id: "listing-3",
          lender_id: "user-1",
          borrower_id: "user-2",
        }),
      ],
    });
    await goToTab("Loans");
    await fireEvent.press(await screen.findByText("Incoming"));
    await fireEvent.press(screen.getByRole("button", { name: "Accept" }));
    await answerDialog("Confirm");

    const dialog = await findDialog();
    expect(within(dialog).getByText("Error")).toBeOnTheScreen();
    expect(
      within(dialog).getByText(
        "The borrower doesn't have enough credits for this loan.",
      ),
    ).toBeOnTheScreen();
    expect(backend.db.loans[0].status).toBe("pending");
    expect(backend.db.users[1].credit_balance).toBe(0);
  });
});
