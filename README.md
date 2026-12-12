# CSC-3100 Project

## OurLibrary
This is a book loaning app where students can add, loan, and borrow books. The structure is as follows: a home page to scroll through the books that have been posted which can be filtered through the filters at the top. A browse page that can use to find books through title, author, or genre. An add books page where users can add a book of their own with fields such as title, author, genre, and condition. This then links this book to the users profile as well as adds it to the database a whole. The user can also request books by clicking on the book card and requesting to loan the book. Loan handling can be done through the loan screen. This is where users can see their incoming and outgoing loans, whether they are active, closed, or declined, and if they want to accept, decline, or delete a request. And finally the user profile page is where the users bio, books, and favorite book reside. This can be changed through the edit profile section and the user can log out through the three dots on the top right corner. And lastly their is a credit system in place so that the users will be inclined to return their books. When a loan request is approved 1 credit is removed from the borrowers account, and once the lender approved the fact that the book has been returned this credit is then added back to the borrowers account. 

For Cal Poly students who want to read books but struggle with affordable
access, OurLibrary is a mobile app that helps students borrow and lend books
within the campus community. Unlike a public library or Facebook Marketplace,
OurLibrary is designed specifically for Cal Poly students as a free,
convenient, and trusted network.

## UI Prototype
- Figma: [https://www.figma.com/design/Hsz9FnFurqVTaGITO54WyY/3100-SE-Project?node-id=0-1&t=IUvD2pIvLWSkFA6f-1](https://www.figma.com/design/Hsz9FnFurqVTaGITO54WyY/3100-SE-Project?node-id=0-1&t=IUvD2pIvLWSkFA6f-1)

## Architecture
This repository is an npm workspace containing two application packages:

- `packages/frontend`: an Expo and React Native application that supports web,
  iOS, and Android.
- `packages/backend`: an Express API that handles authentication and application
  requests through Supabase.

The frontend calls the Express API, and the Express API communicates with
Supabase Auth and the Supabase database. Backend endpoint documentation is
available in `packages/backend/API_guide.md`.

See [DATABASESCHEMA.md](CSC-3100-Project/DATABASESCHEMA.md) (last updated 12/11/2026) for UML Class Diagram.

## OurLibrary features

The Home page displays posted books and supports genre filters. The Browse page
searches for books by title, author, or genre. Users can add their own books by
providing a title, author, genre, and condition; the new listing is connected to
their profile and stored in the database.

A user can open another user's listing and request to borrow the book. The Loans
page manages incoming and outgoing requests and separates pending, active,
closed, and declined loans. Lenders can accept or decline requests and confirm
when a book has been returned. The Profile page contains the user's biography,
listings, favorite books, preferences, and logout control.

OurLibrary also uses credits to encourage returns. Approving a loan removes one
credit from the borrower. When the lender confirms the return, that credit is
restored.

## Development environment

Install all dependencies from the repository root:

```bash
npm install
```

Create `packages/backend/.env` with the following values:

```text
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
```

The frontend uses `http://localhost:8000` as its default API address. To use a
different backend, create `packages/frontend/.env` and set:

```text
EXPO_PUBLIC_API_URL
```

Start the backend from the repository root:

```bash
npm --workspace backend run dev
```

In another terminal, start the frontend:

```bash
npm --workspace frontend run web
```

## Testing

### Testing tools and levels

| Testing level      | Tools                                                          | Purpose                                                                                                                                         |
| ------------------ | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend unit tests | Node.js built-in test runner (`node --test`) and `node:assert` | Tests individual validation, authentication, credit, and loan-rule functions without starting Express or connecting to Supabase.                |
| Frontend UI tests  | Jest, `jest-expo`, and React Native Testing Library            | Renders the application and tests user-visible screens and interactions while replacing external dependencies that cannot run inside Jest.      |
| End-to-end tests   | Cypress                                                        | Drives the real Expo web frontend through the real Express backend and Supabase to validate a complete workflow across every application layer. |

### Installing dependencies and running tests

For a clean installation matching `package-lock.json`, run:

```bash
npm install
npm run test
``

Run the frontend Jest tests:

```bash
npm --workspace frontend run test
```

Run formatting checks, backend linting and type checking, backend unit tests,
and a frontend web export:

```bash
npm run check
```

### Backend unit tests

Backend tests are located in `packages/backend/test`. They cover request-body
validation, the `requireAuth` middleware, and loan business rules. The loan-rule
tests include valid and invalid requests, insufficient credits, duplicate open
requests, permitted status transitions, authorization, cancellation, due dates,
listing availability, and credit changes.

These tests require no external service, environment variable, seed data, or
database.

### Frontend UI tests

Frontend tests are located in `packages/frontend/__tests__` and run with Jest.
They render the application and interact with it through React Native Testing
Library. Current coverage includes:

- Opening listings and viewing book details.
- Searching by title or author and handling empty results.
- Adding books and validating incomplete forms.
- Editing a profile and managing favorite books.
- Requesting, accepting, declining, cancelling, and closing loans.
- Displaying incoming and outgoing loan states.
- Updating and displaying credit balances throughout the loan lifecycle.

The frontend tests use an in-memory backend and replacements for native modules
that do not run under Jest. They require no external service, environment
variable, seed data, or test database.

### Cypress end-to-end test

The Cypress test is located at
`cypress/e2e/two-user-loan-lifecycle.cy.js`. It covers a complete two-user loan
lifecycle:

1. User 1 logs in, requests User 2's available book, and sees a pending
   outgoing request.
2. User 2 logs in, sees the pending incoming request, accepts it, and sees an
   active incoming loan.
3. User 1 sees the active outgoing loan.
4. User 2 confirms that the book was returned and sees the closed incoming
   loan.
5. User 1 sees the closed outgoing loan.

Cypress does not mock the network in this test. Its intercepts only observe and
wait for requests; the application communicates with the real Express routes
and Supabase data.

#### Running Cypress locally

Configure `packages/backend/.env`, then start the backend and frontend in
separate terminals:

```bash
npm --workspace backend run dev
```

```bash
npm --workspace frontend run web
```

Copy the Cypress environment template and replace each example value:

```bash
cp cypress.env.example.json cypress.env.json
```

The file must contain:

```text
user1Email
user1Password
user2Email
user2Password
bookTitle
```

`cypress.env.json` is ignored by Git and must not be committed because it
contains test-account credentials.

Run Cypress in headless mode:

```bash
npm run test:e2e
```

Or open the interactive runner:

```bash
npm run test:e2e:open
```

#### Cypress accounts and seed data

The end-to-end test requires:

- Two existing, email-confirmed Supabase Auth accounts with corresponding
  profile rows.
- At least one credit for User 1.
- An available listing owned by User 2.
- A listing title matching `bookTitle` and unique in the test data.

GitHub Actions stores the equivalent credentials and backend configuration as
repository secrets. `.github/workflows/ci.yml` maps them to the backend
variables and the `CYPRESS_*` variables read by Cypress.

## Test-driven development

The token-credit and loan-rule feature was developed using TDD. Tests defined
the rules before the implementation was completed:

- New accounts start with five credits.
- A borrower without enough credits cannot request or receive a loan.
- Approving a loan removes one credit from the borrower.
- Closing a returned loan restores that credit.
- A loan cannot be approved or returned more than once, preventing duplicate
  credit changes.

The rules are implemented in `packages/backend/src/services/loan-rules.ts` and
tested in `packages/backend/test/loan-rules.test.js`. Keeping the rules in a
pure service supports the red-green-refactor cycle without requiring a database.
Request validation and authentication middleware also have isolated regression
tests for accepted, rejected, authenticated, and unauthenticated requests.

## Known testing limitations and future work

The largest current limitation is that the Cypress test is linked to the main
Supabase project instead of an isolated test project. The test changes shared
state: it creates a loan, changes the listing between available and lent,
changes the borrower's credits, and leaves a closed loan record behind. Existing
data, another developer, or concurrent CI runs can interfere with the test. A
failure partway through can also leave the main database in an unexpected
state.

The preferred improvement is a dedicated Supabase test project with repeatable
seed and cleanup scripts. Each run should create or reset its two users, credit
balances, book, listing, and loans so that the test is deterministic and cannot
affect development or production data.

Additional limitations and future tests include:

- Frontend Jest tests use an in-memory backend, so they cannot detect broken
  Express routes, Supabase queries, row-level security policies, or CORS
  configuration.
- Backend controllers and routes do not yet have isolated API integration tests
  against a disposable database.
- Cypress covers the web build only. Native behavior on iOS and Android should
  be tested with a device-oriented tool such as Maestro or Detox.
- The main `npm test` command runs only backend unit tests. Frontend Jest tests
  and Cypress must be invoked separately.
- Future end-to-end cases should cover invalid login, declined and cancelled
  requests, insufficient credits, unavailable listings, and recovery from
  backend failures.
- Remaining frontend `test.todo` cases should be implemented as their features
  are completed.
