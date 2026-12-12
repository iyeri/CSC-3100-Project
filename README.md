# CSC-3100 Project

## Testing

### Testing tools and levels

The project uses a different tool for each required testing level:

| Testing level         | Tools                                                          | Purpose                                                                                                                                                                      |
| --------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend unit tests    | Node.js built-in test runner (`node --test`) and `node:assert` | Tests individual validation, authentication, and loan-rule functions without starting Express or connecting to Supabase.                                                     |
| Frontend system tests | Jest with `jest-expo`                                          | Exercises several real frontend modules together, including screens, services, the API client, and token storage. Network requests are handled by an in-memory fake backend. |
| Frontend UI tests     | Jest, `jest-expo`, and React Native Testing Library            | Renders screens and tests user-visible behavior such as forms, navigation, listings, borrowing, loans, profiles, and credits.                                                |
| End-to-end tests      | Cypress                                                        | Drives the real Expo web frontend in a browser through the real Express backend and Supabase.                                                                                |

The system tests are in `packages/frontend/__tests__/system.test.js`, the UI
tests are in `packages/frontend/__tests__/ui.test.js`, and the end-to-end test
is in `cypress/e2e/two-user-loan-lifecycle.cy.js`.

### Installing dependencies and running tests

Install all workspace dependencies from the repository root:

```bash
npm ci
```

Use `npm install` instead if the lockfile is intentionally being updated.

Run the backend unit tests:

```bash
npm test
```

Run the frontend system and UI tests:

```bash
npm --workspace frontend run test
```

Run formatting, linting, backend type checking, backend unit tests, and the
frontend web export:

```bash
npm run check
```

#### Running Cypress locally

The Cypress test requires the backend and frontend to be running. Configure
`packages/backend/.env`, then start each application in a separate terminal:

```bash
npm --workspace backend run dev
```

```bash
npm --workspace frontend run web
```

Copy the Cypress environment template from the repository root and replace its
example values:

```bash
cp cypress.env.example.json cypress.env.json
```

Then run Cypress:

```bash
npm run test:e2e
```

For the interactive Cypress runner, use:

```bash
npm run test:e2e:open
```

`cypress.env.json` is ignored by Git and must not be committed because it
contains test-account credentials.

### Test coverage by level

#### Backend unit tests

The backend unit tests cover request-body validation, the `requireAuth`
middleware, and loan business rules. The loan-rule tests include valid and
invalid requests, insufficient credits, duplicate open requests, permitted
status transitions, cancellation and authorization rules, due dates, listing
availability, and credit changes.

These tests isolate the rules from Express and Supabase, making them fast and
deterministic.

#### Frontend system tests

The system tests connect multiple frontend layers while replacing only the
network with `packages/frontend/test-utils/fake-backend.js`. They verify:

- Creating a book posting and retrieving it for the home page.
- Displaying an error when a posting cannot be saved.
- Rejecting incomplete posting data before anything is saved.
- Logging in, storing the access token, restoring the session, and logging out.
- Rejecting an incomplete login response without saving a token.

#### Frontend UI tests

The UI tests render the application and interact with it as a user would. They
cover listing details, search, adding books, editing profiles, favorite books,
loan requests, incoming and outgoing loan management, returns, and credit
changes. Native modules that do not run under Jest are replaced during these
tests.

#### Cypress end-to-end test

The Cypress test covers one complete two-user loan lifecycle:

1. User 1 logs in, requests User 2's available book, and sees a pending
   outgoing request.
2. User 2 logs in, sees the pending incoming request, accepts it, and sees an
   active incoming loan.
3. User 1 sees the active outgoing loan.
4. User 2 confirms that the book was returned and sees the closed incoming
   loan.
5. User 1 sees the closed outgoing loan.

No network response is mocked in this test. Cypress observes the requests, but
the application communicates with the real Express routes and Supabase data.

### Test-driven development

The token-credit and loan-rule feature was developed using TDD. Tests defined
the rules before the implementation was completed:

- New accounts start with five credits.
- A borrower without enough credits cannot request or receive a loan.
- Approving a loan removes one credit from the borrower.
- Closing a returned loan restores that credit.
- A loan cannot be approved or returned more than once, preventing duplicate
  credit changes.

The rules are implemented in `packages/backend/src/services/loan-rules.ts` and
tested in `packages/backend/test/loan-rules.test.js`. Keeping these rules in a
pure service allows the red-green-refactor cycle to run without a database.

Request validation and authentication middleware also have isolated regression
tests for accepted, rejected, authenticated, and unauthenticated requests.

### External services, environment variables, and seed data

The backend unit tests and frontend Jest tests require no external service,
environment variables, seed data, or test database. They use pure functions,
test doubles, and the in-memory fake backend.

The Cypress test requires the following real services and data:

- The Expo web frontend, normally running at `http://localhost:8081`.
- The Express backend, normally running at `http://localhost:8000`.
- A configured Supabase project.
- Two existing, email-confirmed Supabase Auth accounts with corresponding
  profile rows.
- User 1 must have at least one credit.
- User 2 must own an available listing whose title is unique in the test data.

The backend reads these values from `packages/backend/.env`:

```text
SUPABASE_URL
SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY
```

The local Cypress run reads these values from `cypress.env.json`:

```text
user1Email
user1Password
user2Email
user2Password
bookTitle
```

GitHub Actions stores the equivalent values as repository secrets and maps them
to backend variables and `CYPRESS_*` variables in `.github/workflows/ci.yml`.
The Cypress job runs after pushes to `main`; it is skipped for pull-request
events so credentials are not exposed to untrusted PR code.

### Known limitations and future tests

The largest current limitation is that the Cypress test is linked to the main
Supabase project instead of an isolated test project. The test changes real
shared state: it creates a loan, changes the listing between available and lent,
changes the borrower's credits, and leaves a closed loan record behind. Existing
data, another developer, or concurrent CI runs can therefore interfere with the
test. A failure partway through can also leave the main database in an
unexpected state.

The preferred improvement is a dedicated Supabase test project with repeatable
seed and cleanup scripts. Each run should create or reset its two users, credit
balances, book, listing, and loans so that the test is deterministic and cannot
affect development or production data.

Other known limitations and future work include:

- Frontend system and UI tests use a fake backend, so they cannot detect broken
  Express routes, Supabase queries, row-level security policies, or CORS
  configuration.
- Backend controllers and routes do not yet have isolated API integration tests
  against a disposable database.
- Cypress covers the web build only; native behavior on iOS and Android should
  be tested with a device-oriented tool such as Maestro or Detox.
- The main `npm test` command runs only backend unit tests. Frontend Jest tests
  and Cypress must currently be invoked separately.
- Additional end-to-end cases should cover invalid login, declined and
  cancelled requests, insufficient credits, unavailable listings, and recovery
  when a backend request fails.
- Remaining `test.todo` cases in the frontend suite should be implemented as
  their corresponding features are completed.
