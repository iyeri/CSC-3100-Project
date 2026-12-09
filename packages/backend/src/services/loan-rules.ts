// loan-rules.ts
//
// The rules for requesting, approving, and returning a loan, kept separate
// from the routes so they can be unit tested without a database.

// Credits needed to borrow one book.
export const LOAN_COST = 1;

// Credits every new account starts with.
export const STARTING_CREDITS = 5;

// How long a borrower keeps a book before they must return it.
export const LOAN_DAYS = 14;

// Loans that still block another request for the same book.
export const OPEN_STATUSES = ["pending", "active", "return_requested"];

// A few older rows store the status with quote marks ('"pending"').
export function cleanStatus(status: string | null | undefined): string {
  return (status ?? "").replace(/"/g, "");
}

interface LoanRequestCheck {
  userId: string;
  borrowerId: string;
  lenderId: string;
  listing: { lender_id: string; availability: string } | undefined;
  creditBalance: number | undefined;
  openLoans: { status: string | null }[];
}

/* checkLoanRequest()
 *
 * Returns null when the signed-in user may request this listing, otherwise
 * { status, message } describing why not.
 */
export function checkLoanRequest({
  userId,
  borrowerId,
  lenderId,
  listing,
  creditBalance,
  openLoans,
}: LoanRequestCheck): { status: number; message: string } | null {
  if (borrowerId !== userId) {
    return { status: 403, message: "You can only request loans for yourself." };
  }
  if (!listing) {
    return { status: 404, message: "Listing not found." };
  }
  if (listing.lender_id !== lenderId) {
    return { status: 400, message: "The lender doesn't match this listing." };
  }
  if (listing.lender_id === userId) {
    return { status: 400, message: "You can't borrow your own book." };
  }
  if (listing.availability !== "available") {
    return { status: 409, message: "This book isn't available right now." };
  }
  if (
    openLoans.some((loan) => OPEN_STATUSES.includes(cleanStatus(loan.status)))
  ) {
    return {
      status: 409,
      message: "You've already requested this book.",
    };
  }
  if (creditBalance === undefined || creditBalance < LOAN_COST) {
    return {
      status: 402,
      message: "You don't have enough credits to borrow this book.",
    };
  }
  return null;
}

/* loanStatusChange()
 *
 * What else changes when a loan moves to `status`:
 *   - active: the loan gets its lend date and a due date LOAN_DAYS later, and
 *     the listing becomes "lent".
 *   - closed (book returned): the listing becomes "available" again.
 */
export function loanStatusChange(
  status: string | undefined,
  now: Date = new Date(),
): {
  loanFields: { date_lended?: string; due_date?: string };
  listingAvailability?: "lent" | "available";
} {
  if (status === "active") {
    const due = new Date(now.getTime() + LOAN_DAYS * 24 * 60 * 60 * 1000);
    return {
      loanFields: {
        date_lended: now.toISOString(),
        due_date: due.toISOString(),
      },
      listingAvailability: "lent",
    };
  }
  if (status === "closed") {
    return { loanFields: {}, listingAvailability: "available" };
  }
  return { loanFields: {} };
}

// Which status a loan may move to from each status. This stops a loan being
// approved or returned twice, which would take or give credits twice.
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending: ["active", "declined"],
  active: ["return_requested", "closed"],
  return_requested: ["active", "closed"],
};

/* canMoveLoan()
 *
 * True if a loan in status `from` may change to status `to`.
 */
export function canMoveLoan(from: string | null | undefined, to: string) {
  return (ALLOWED_TRANSITIONS[cleanStatus(from)] ?? []).includes(to);
}

/* borrowerCreditChange()
 *
 * How the borrower's credits change when a loan moves to `status`: they pay
 * LOAN_COST when the lender approves, and get it back when the book is
 * returned.
 */
export function borrowerCreditChange(status: string | undefined): number {
  if (status === "active") return -LOAN_COST;
  if (status === "closed") return LOAN_COST;
  return 0;
}

/* canCancelLoan()
 *
 * Only the borrower can cancel (delete) their request, and only while it's
 * still pending. Approved loans end with a return instead.
 */
export function canCancelLoan(
  userId: string,
  loan: { borrower_id: string; status: string | null },
): boolean {
  return userId === loan.borrower_id && cleanStatus(loan.status) === "pending";
}

/* canChangeLoanStatus()
 *
 * Only the lender approves, declines, or confirms a return. The borrower may
 * only ask to return (return_requested).
 */
export function canChangeLoanStatus(
  status: string,
  userId: string,
  loan: { lender_id: string; borrower_id: string },
): boolean {
  if (status === "return_requested") return userId === loan.borrower_id;
  return userId === loan.lender_id;
}
