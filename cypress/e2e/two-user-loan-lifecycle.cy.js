const requiredEnvironment = [
  "user1Email",
  "user1Password",
  "user2Email",
  "user2Password",
  "bookTitle",
];

function testData() {
  return cy.env(requiredEnvironment).then((values) => {
    const missing = requiredEnvironment.filter((key) => !values[key]);

    if (missing.length > 0) {
      throw new Error(
        `Missing Cypress environment values: ${missing.join(", ")}. ` +
          "Copy cypress.env.example.json to cypress.env.json and provide the test data.",
      );
    }

    return values;
  });
}

function login(email, password) {
  cy.get('[data-testid="login-email"]').clear().type(email);
  cy.get('[data-testid="login-password"]').clear().type(password, {
    log: false,
  });
  cy.get('[data-testid="login-submit"]').click();
  cy.wait("@login").its("response.statusCode").should("eq", 200);
  cy.contains("Fresh finds").should("be.visible");
}

function logout() {
  cy.get('[data-testid="nav-profile"]').click();
  cy.get('[aria-label="Profile menu"]').should("be.visible").click();
  cy.get('[data-testid="logout"]').click();
  cy.get('[data-testid="login-submit"]').should("be.visible");
}

function openLoans(direction) {
  cy.get('[data-testid="nav-loans"]').click();
  cy.contains("My Loans").should("be.visible");
  cy.get(`[data-testid="loans-tab-${direction}"]`).click();
}

function loanCard(direction, title) {
  return cy.contains(`[data-testid^="loan-card-${direction}-"]`, title);
}

function confirmAction() {
  cy.get('[data-testid="app-dialog"]').should("be.visible");
  cy.get('[aria-label="Confirm"]').click();
}

describe("two-user loan lifecycle", () => {
  beforeEach(() => {
    cy.intercept("POST", "**/auth/login").as("login");
    cy.intercept("POST", "**/loans").as("createLoan");
    cy.intercept("PATCH", "**/loans/*/").as("updateLoan");
    cy.visit("/", {
      onBeforeLoad(win) {
        win.localStorage.removeItem("ourlibrary.accessToken");
      },
    });
  });

  it("lets the borrower and lender complete a loan from request through return", () => {
    testData().then(
      ({ user1Email, user1Password, user2Email, user2Password, bookTitle }) => {
        // User 1 logs in, requests User 2's available book, and sees it pending.
        login(user1Email, user1Password);
        cy.contains('[data-testid^="listing-card-"]', bookTitle).click();
        cy.contains('[role="button"]', /^Request to Borrow/)
          .should("be.enabled")
          .click();
        cy.wait("@createLoan").its("response.statusCode").should("eq", 200);
        cy.get('[data-testid="app-dialog"]').should(
          "contain.text",
          "Borrow request sent",
        );
        cy.get('[aria-label="OK"]').click();
        cy.get('[aria-label="Go back"]').click();

        openLoans("outgoing");
        loanCard("outgoing", bookTitle).should("contain.text", "Pending");
        logout();

        // User 2 sees the incoming request, accepts it, and sees it active.
        login(user2Email, user2Password);
        openLoans("incoming");
        loanCard("incoming", bookTitle)
          .should("contain.text", "Pending")
          .within(() => cy.contains('[role="button"]', "Accept").click());
        confirmAction();
        cy.wait("@updateLoan").its("response.statusCode").should("eq", 200);
        loanCard("incoming", bookTitle).should("contain.text", "Active");
        logout();

        // User 1 sees the accepted request as an active outgoing loan.
        login(user1Email, user1Password);
        openLoans("outgoing");
        loanCard("outgoing", bookTitle).should("contain.text", "Active");
        logout();

        // User 2 confirms the return and sees the closed incoming loan.
        login(user2Email, user2Password);
        openLoans("incoming");
        loanCard("incoming", bookTitle)
          .should("contain.text", "Active")
          .within(() =>
            cy
              .contains('[role="button"]', "Did the borrower return the book?")
              .click(),
          );
        confirmAction();
        cy.wait("@updateLoan").its("response.statusCode").should("eq", 200);
        loanCard("incoming", bookTitle).should("contain.text", "Closed");
        logout();

        // User 1 sees the same loan in their closed outgoing history.
        login(user1Email, user1Password);
        openLoans("outgoing");
        loanCard("outgoing", bookTitle).should("contain.text", "Closed");
      },
    );
  });
});
