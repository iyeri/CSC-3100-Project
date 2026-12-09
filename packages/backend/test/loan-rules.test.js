import assert from "node:assert/strict";
import test from "node:test";
import {
  LOAN_DAYS,
  STARTING_CREDITS,
  borrowerCreditChange,
  canCancelLoan,
  canMoveLoan,
  canChangeLoanStatus,
  checkLoanRequest,
  loanStatusChange,
} from "../src/services/loan-rules.ts";

const validRequest = {
  userId: "borrower",
  borrowerId: "borrower",
  lenderId: "lender",
  listing: { lender_id: "lender", availability: "available" },
  creditBalance: 5,
  openLoans: [],
};

test("checkLoanRequest allows a valid request", () => {
  assert.equal(checkLoanRequest(validRequest), null);
});

test("checkLoanRequest rejects requesting on someone else's behalf", () => {
  assert.equal(
    checkLoanRequest({ ...validRequest, borrowerId: "someone-else" })?.status,
    403,
  );
});

test("checkLoanRequest rejects borrowing your own book", () => {
  assert.deepEqual(
    checkLoanRequest({
      ...validRequest,
      lenderId: "borrower",
      listing: { lender_id: "borrower", availability: "available" },
    }),
    { status: 400, message: "You can't borrow your own book." },
  );
});

test("checkLoanRequest rejects a book that isn't available", () => {
  assert.equal(
    checkLoanRequest({
      ...validRequest,
      listing: { lender_id: "lender", availability: "lent" },
    })?.status,
    409,
  );
});

test("checkLoanRequest rejects a second open request for the same book", () => {
  for (const status of ["pending", "active", "return_requested"]) {
    assert.equal(
      checkLoanRequest({ ...validRequest, openLoans: [{ status }] })?.message,
      "You've already requested this book.",
    );
  }
});

test("checkLoanRequest counts older statuses stored with quote marks", () => {
  assert.equal(
    checkLoanRequest({ ...validRequest, openLoans: [{ status: '"pending"' }] })
      ?.status,
    409,
  );
});

test("checkLoanRequest allows a new request after a declined or closed loan", () => {
  assert.equal(
    checkLoanRequest({
      ...validRequest,
      openLoans: [{ status: "declined" }, { status: "closed" }],
    }),
    null,
  );
});

test("checkLoanRequest rejects a borrower without enough credits", () => {
  assert.equal(
    checkLoanRequest({ ...validRequest, creditBalance: 0 })?.status,
    402,
  );
  assert.equal(
    checkLoanRequest({ ...validRequest, creditBalance: undefined })?.status,
    402,
  );
});

test("approving a loan sets its dates and marks the book lent", () => {
  const now = new Date("2026-12-01T00:00:00.000Z");
  const change = loanStatusChange("active", now);

  assert.equal(change.listingAvailability, "lent");
  assert.equal(change.loanFields.date_lended, now.toISOString());
  assert.equal(
    new Date(change.loanFields.due_date).getTime() - now.getTime(),
    LOAN_DAYS * 24 * 60 * 60 * 1000,
  );
});

test("closing a loan marks the book available", () => {
  assert.deepEqual(loanStatusChange("closed"), {
    loanFields: {},
    listingAvailability: "available",
  });
});

test("declining a loan changes nothing else", () => {
  assert.deepEqual(loanStatusChange("declined"), { loanFields: {} });
});

test("new accounts start with 5 credits", () => {
  assert.equal(STARTING_CREDITS, 5);
});

test("the borrower pays a credit on approval and gets it back on return", () => {
  assert.equal(borrowerCreditChange("active"), -1);
  assert.equal(borrowerCreditChange("closed"), 1);
  assert.equal(borrowerCreditChange("declined"), 0);
  assert.equal(borrowerCreditChange("return_requested"), 0);
  assert.equal(borrowerCreditChange(undefined), 0);
});

test("a loan can only be approved once and returned once", () => {
  assert.equal(canMoveLoan("pending", "active"), true);
  assert.equal(canMoveLoan("pending", "declined"), true);
  assert.equal(canMoveLoan("active", "closed"), true);
  assert.equal(canMoveLoan('"pending"', "active"), true);

  assert.equal(canMoveLoan("active", "active"), false);
  assert.equal(canMoveLoan("closed", "closed"), false);
  assert.equal(canMoveLoan("closed", "active"), false);
  assert.equal(canMoveLoan("declined", "active"), false);
  assert.equal(canMoveLoan("pending", "closed"), false);
});

test("only the borrower can cancel, and only while pending", () => {
  const loan = { borrower_id: "borrower", status: "pending" };

  assert.equal(canCancelLoan("borrower", loan), true);
  assert.equal(
    canCancelLoan("borrower", { ...loan, status: '"pending"' }),
    true,
  );
  assert.equal(canCancelLoan("lender", loan), false);
  assert.equal(canCancelLoan("borrower", { ...loan, status: "active" }), false);
  assert.equal(
    canCancelLoan("borrower", { ...loan, status: "declined" }),
    false,
  );
});

test("only the lender approves or confirms returns; the borrower asks to return", () => {
  const loan = { lender_id: "lender", borrower_id: "borrower" };

  assert.equal(canChangeLoanStatus("active", "lender", loan), true);
  assert.equal(canChangeLoanStatus("active", "borrower", loan), false);
  assert.equal(canChangeLoanStatus("closed", "lender", loan), true);
  assert.equal(canChangeLoanStatus("closed", "borrower", loan), false);
  assert.equal(canChangeLoanStatus("return_requested", "borrower", loan), true);
  assert.equal(canChangeLoanStatus("return_requested", "lender", loan), false);
});
