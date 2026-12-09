//loans-client.js
import { apiRequest, ApiError } from "./api-client";

export const LOAN_STATUS = {
  PENDING: "pending",
  ACTIVE: "active",
  CLOSED: "closed",
  DECLINED: "declined",
  RETURN_REQUESTED: "return_requested",
};

function requireId(value, fieldName) {
  const id = value?.trim();

  if (!id) {
    throw new TypeError(`${fieldName} is required.`);
  }

  return id;
}

// Credits needed to borrow one book (same as LOAN_COST in the backend).
export const LOAN_COST = 1;

// A few older rows store the status with quote marks ('"pending"').
export function cleanStatus(status) {
  return String(status ?? "").replace(/"/g, "");
}

// Requests that still block asking for the same book again.
export function isOpenLoan(loan) {
  return [
    LOAN_STATUS.PENDING,
    LOAN_STATUS.ACTIVE,
    LOAN_STATUS.RETURN_REQUESTED,
  ].includes(cleanStatus(loan.status));
}

// True once an approved loan is past its due date (two weeks after approval).
export function isOverdue(loan, now = new Date()) {
  const status = cleanStatus(loan.status);
  if (
    status !== LOAN_STATUS.ACTIVE &&
    status !== LOAN_STATUS.RETURN_REQUESTED
  ) {
    return false;
  }
  if (!loan.due_date) return false;
  return new Date(loan.due_date).getTime() <= now.getTime();
}

/**
 * GET LOANS
 * returns a list of all loans tied to the user id (bother lender and borrower id )
 * use this on the loans screen to filter between outgoing (borrwer) and incoming (lender) loans
 *
 * filters (optional): { listing_id, borrower, lender }
 * The backend answers 404 when nothing matches; that's an empty list here.
 */

export async function getLoans(filters = {}) {
  const query = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value),
  ).toString();

  try {
    const response = await apiRequest(`/loans${query ? `?${query}` : ""}`, {
      method: "GET",
    });

    return Array.isArray(response) ? response : [];
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 404) return [];
      throw error;
    }

    throw new ApiError("Failed to fetch loans.");
  }
}

/**
 * confirmReturn
 *
 * The lender confirms the book came back: the loan closes and the backend
 * marks the book available again.
 */
export function confirmReturn({ loan_id, userId, lender }) {
  const id = requireId(loan_id, "Loan ID");

  if (requireId(userId, "User ID") !== requireId(lender, "Lender ID")) {
    throw new ApiError("Only the lender can confirm a return", 403);
  }

  return apiRequest(`/loans/${encodeURIComponent(id)}/`, {
    method: "PATCH",
    body: JSON.stringify({ status: LOAN_STATUS.CLOSED }),
  });
}

/**
 * requestLoan
 *
 * only way to add a new loan
 *
 * make a new loan status of pending
 */

export function requestLoan({ borrower_id, lender_id, listing_id }) {
  return apiRequest("/loans", {
    method: "POST",
    body: JSON.stringify({
      borrower_id: requireId(borrower_id, "Borrower ID"),
      lender_id: requireId(lender_id, "Lender ID"),
      listing_id: requireId(listing_id, "Listing ID"),
      status: LOAN_STATUS.PENDING,
    }),
  });
}

/**
 * handleLoanRequest
 *
 * only if userId === leder_id
 * accept -> status active
 * decline -> sttus declined
 *
 * remove 1 credit from borrower
 */

export function handleLoanRequest({ loan_id, userId, lender, verdict }) {
  const id = requireId(loan_id, "Loan ID");
  const user = requireId(userId, "User ID");
  const lenderId = requireId(lender, "Lender ID");
  let new_status;

  if (user !== lenderId) {
    throw new ApiError(
      "Only the lender of this listing can approve this loan",
      403,
    );
  }

  if (verdict === "accept") {
    new_status = LOAN_STATUS.ACTIVE;
  } else if (verdict === "decline") {
    new_status = LOAN_STATUS.DECLINED;
  } else {
    throw new TypeError("Please only enter accept of decline");
  }

  return apiRequest(`/loans/${encodeURIComponent(id)}/`, {
    method: "PATCH",
    body: JSON.stringify({
      status: new_status,
    }),
  });
}

/**
 * requestReturn
 *
 * changes status to reutrnRequested
 */

export function requestReturn({ loan_id, userId, borrower, status }) {
  const id = requireId(loan_id, "Loan ID");
  const user = requireId(userId, "User ID");
  const borrowerId = requireId(borrower, "Borrower ID");

  if (user !== borrowerId) {
    throw new ApiError(
      "Only the borrower of this listing can request to return this loan",
      403,
    );
  }

  if (status !== LOAN_STATUS.ACTIVE) {
    throw new ApiError("Only active loans can issue a return request"); //low change this so that it is in the make return request function instead :3
  }

  return apiRequest(`/loans/${encodeURIComponent(id)}/`, {
    method: "PATCH",
    body: JSON.stringify({
      status: LOAN_STATUS.RETURN_REQUESTED,
    }),
  });
}

/**
 * handleReturnRequest
 *
 * only if lender_id matches userId
 *
 * accept status -> closed
 *
 * denied -> status stays active
 */
export function handleReturnRequest({ loan_id, userId, lender, verdict }) {
  const id = requireId(loan_id, "Loan ID");
  const user = requireId(userId, "User ID");
  const lenderId = requireId(lender, "Lender ID");
  let new_status = LOAN_STATUS.ACTIVE;

  if (user !== lenderId) {
    throw new ApiError(
      "Only the lender of this listing can approve this loan",
      403,
    );
  }

  if (verdict === "accept") {
    new_status = LOAN_STATUS.CLOSED;
  } else if (verdict === "decline") {
    new_status = LOAN_STATUS.ACTIVE;
  } else {
    throw new TypeError("Please only enter accept or decline");
  }

  return apiRequest(`/loans/${encodeURIComponent(id)}/`, {
    method: "PATCH",
    body: JSON.stringify({
      status: new_status,
    }),
  });
}

export function deleteLoanRequest({ loan_id, userId, borrower, status }) {
  const id = requireId(loan_id, "Loan ID");
  const user = requireId(userId, "User ID");
  const borrowerId = requireId(borrower, "Borrower ID");

  if (user !== borrowerId) {
    throw new ApiError("Only the borrower can delete a loan request", 403);
  }

  if (cleanStatus(status) !== LOAN_STATUS.PENDING) {
    throw new ApiError("Only pending request can be deleted");
  }

  return apiRequest(`/loans/${encodeURIComponent(id)}/`, {
    method: "DELETE",
  });
}
