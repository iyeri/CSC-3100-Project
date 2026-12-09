// UI tests: render real screens and check only what a user can see and do.
// The network is replaced by the fake backend; everything else is real.

import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";

import { Alert } from "react-native";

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
};
const OTHER_USERS = [
  { uid: "user-2", username: "alex", calpoly_email: "alex@calpoly.edu" },
  { uid: "user-3", username: "jordan", calpoly_email: "jordan@calpoly.edu" },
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

  test.todo(
    "tapping a posting on the loans page shows its detail view (there is no Loans page yet)",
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

describe("UI test 5: a user can view a detailed book view and can request to borrow", () => {
  let backend;

  beforeEach(async () => {
    backend = await renderSignedInApp();
  });

  test("on their own posting, the user can only view it", async () => {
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

  test("on someone else's available posting, the user can request to borrow it", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});

    await fireEvent.press(
      await screen.findByHintText("View The Hobbit by J.R.R. Tolkien"),
    );

    // The poster's username and both actions are shown.
    expect(await screen.findByText("alex")).toBeOnTheScreen();
    expect(screen.getByLabelText("Email alex")).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Request to Borrow (1 Token)"));

    expect(alert).toHaveBeenCalledWith(
      "Borrow request sent",
      'Asked alex to borrow "The Hobbit" for 1 Token.',
    );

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

  test.todo(
    "a posting that's lent out can't be requested (the button currently shows for every posting)",
  );
  test.todo(
    "a user without enough credits can't request to borrow (credits aren't checked yet)",
  );
  test("on someone else's posting, the user can open the poster's profile", async () => {
    await fireEvent.press(
      await screen.findByHintText("View The Hobbit by J.R.R. Tolkien"),
    );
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
    await fireEvent.press(
      await screen.findByHintText("View Beloved by Toni Morrison"),
    );
    await fireEvent.press(await screen.findByLabelText("View sam's profile"));

    expect(screen.getByLabelText("Go back")).toBeOnTheScreen();
    expect(screen.queryByText("@sam")).toBeNull();
  });
});
