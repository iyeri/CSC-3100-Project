import loanService from "../services/loans-service.ts";
import listingService from "../services/listings-service.ts";
import userService from "../services/users-service.ts";
import { adminSupabase } from "../services/client.ts";
import {
  borrowerCreditChange,
  canCancelLoan,
  canChangeLoanStatus,
  canMoveLoan,
  checkLoanRequest,
  cleanStatus,
  loanStatusChange,
} from "../services/loan-rules.ts";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "../services/types.ts";

type LoanId = Tables<"loans">["loan_id"];

type LoanStatus =
  "pending" | "active" | "closed" | "declined" | "return_requested";

const validStatuses: LoanStatus[] = [
  "pending",
  "active",
  "closed",
  "declined",
  "return_requested",
];

interface RequestWithDbClient<
  Params = Record<string, string>,
  Body = unknown,
  Query = Record<string, never>,
> extends Request<Params, unknown, Body, Query> {
  db_client: SupabaseClient<Database>;
  user: User;
}

interface GetLoansQuery {
  loan_id?: LoanId;
  listing_id?: Tables<"loans">["listing_id"];
  lender?: Tables<"loans">["lender_id"];
  borrower?: Tables<"loans">["borrower_id"];
  date_lended?: NonNullable<Tables<"loans">["date_lended"]>;
  due_date?: NonNullable<Tables<"loans">["due_date"]>;
  is_overdue?: NonNullable<Tables<"loans">["is_overdue"]>;
  status?: LoanStatus;
}

interface LoanParams {
  loan_id: LoanId;
}

type AddLoanBody = Omit<TablesInsert<"loans">, "loan_id"> & {
  loan_id?: never;
};

type UpdateLoanBody = Omit<TablesUpdate<"loans">, "loan_id"> & {
  loan_id?: never;
};

const loanKeys = [
  "loan_id",
  "listing_id",
  "lender_id",
  "borrower_id",
  "date_lended",
  "due_date",
  "is_overdue",
  "status",
];

export const getLoans = async (
  req: RequestWithDbClient<Record<string, string>, unknown, GetLoansQuery>,
  res: Response,
) => {
  const data = await loanService.getLoans(
    req.db_client,
    req.query.loan_id,
    req.query.listing_id,
    req.query.lender,
    req.query.borrower,
    req.query.date_lended,
    req.query.due_date,
    req.query.is_overdue,
    req.query.status,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (getting loans).");
    return;
  }

  if (data.length === 0) {
    res.status(404).send("Loan not found.");
    return;
  }

  res.status(200).json(data);
};

export const addLoan = async (
  req: RequestWithDbClient<Record<string, string>, AddLoanBody>,
  res: Response,
) => {
  if (
    req.body.loan_id !== undefined ||
    req.body.listing_id === undefined ||
    req.body.lender_id === undefined ||
    req.body.borrower_id === undefined ||
    Object.keys(req.body).some((key) => !loanKeys.includes(key))
  ) {
    res.status(400).send("Bad request.");
    return;
  }

  // Can this user request this book? (Their own request, someone else's
  // available book, no open request already, and enough credits.)
  const [listings, borrowers, existingLoans] = await Promise.all([
    listingService.getListings(req.db_client, req.body.listing_id),
    userService.getUsers(req.db_client, req.user.id),
    loanService.getLoans(
      req.db_client,
      undefined,
      req.body.listing_id,
      undefined,
      req.user.id,
    ),
  ]);

  if (
    listings === undefined ||
    borrowers === undefined ||
    existingLoans === undefined
  ) {
    res.status(500).send("Database failure (checking loan request).");
    return;
  }

  const problem = checkLoanRequest({
    userId: req.user.id,
    borrowerId: req.body.borrower_id,
    lenderId: req.body.lender_id,
    listing: listings[0],
    creditBalance: borrowers?.[0]?.credit_balance,
    openLoans: existingLoans,
  });

  if (problem) {
    res.status(problem.status).send(problem.message);
    return;
  }

  const newLoan = await loanService.addLoan(req.db_client, {
    ...req.body,
    status: "pending",
  });

  if (newLoan === undefined) {
    res.status(500).send("Database failure (adding loan).");
    return;
  }

  if (newLoan.length === 0) {
    res.status(409).send("Loan already exists.");
    return;
  }

  res.status(200).json(newLoan);
};

export const deleteLoan = async (
  req: RequestWithDbClient<LoanParams>,
  res: Response,
) => {
  const existing = await loanService.getLoans(
    req.db_client,
    req.params.loan_id,
  );

  if (existing === undefined) {
    res.status(500).send("Database failure (getting loan).");
    return;
  }

  if (!existing[0]) {
    res.status(404).send("Loan not found.");
    return;
  }

  if (!canCancelLoan(req.user.id, existing[0])) {
    res
      .status(403)
      .send("Only the borrower can cancel a request, and only while pending.");
    return;
  }

  // Supabase's row-level security doesn't let the borrower delete the row
  // (the delete silently matches nothing), so the checked delete uses the
  // admin client.
  const deletedLoan = await loanService.deleteLoan(
    adminSupabase,
    req.params.loan_id,
  );

  if (deletedLoan === undefined) {
    res.status(500).send("Database failure (deleting loan).");
    return;
  }

  if (deletedLoan.length === 0) {
    res.status(404).send("Loan not found.");
    return;
  }

  res.status(200).json({ message: "Loan deleted." });
};

export const updateLoan = async (
  req: RequestWithDbClient<LoanParams, UpdateLoanBody>,
  res: Response,
) => {
  if (
    req.body.loan_id !== undefined ||
    Object.keys(req.body).some((key) => !loanKeys.includes(key)) ||
    (req.body.status !== undefined &&
      !validStatuses.includes(req.body.status as LoanStatus))
  ) {
    res.status(409).send("Bad request.");
    return;
  }

  // Loans keep their status after approval, so look the loan up first to
  // check who may change it and which listing it's for.
  const existing = await loanService.getLoans(
    req.db_client,
    req.params.loan_id,
  );

  if (existing === undefined) {
    res.status(500).send("Database failure (getting loan).");
    return;
  }

  const loan = existing[0];

  if (!loan) {
    res.status(404).send("Loan not found.");
    return;
  }

  const status = req.body.status ?? undefined;

  if (status !== undefined && !canChangeLoanStatus(status, req.user.id, loan)) {
    res.status(403).send("You can't change the status of this loan.");
    return;
  }

  // e.g. pending -> active, active -> closed. Stops a loan being approved or
  // returned twice, which would move credits twice.
  if (status !== undefined && !canMoveLoan(loan.status, status)) {
    res
      .status(409)
      .send(`A ${cleanStatus(loan.status)} loan can't become ${status}.`);
    return;
  }

  // The borrower pays when the lender approves, and is refunded on return.
  const creditDelta = borrowerCreditChange(status);

  if (creditDelta < 0) {
    const balance = await userService.getCredits(loan.borrower_id);

    if (balance === undefined) {
      res.status(500).send("Database failure (checking credits).");
      return;
    }

    if (balance < -creditDelta) {
      res
        .status(402)
        .send("The borrower doesn't have enough credits for this loan.");
      return;
    }
  }

  // Approving sets the lend and due dates; approving or returning also
  // updates the book's availability.
  const { loanFields, listingAvailability } = loanStatusChange(status);

  // The checks above decide who may change the loan; row-level security
  // would otherwise block the lender, so the update uses the admin client.
  const updatedLoan = await loanService.updateLoan(
    adminSupabase,
    req.params.loan_id,
    { ...req.body, ...loanFields },
  );

  if (updatedLoan === undefined) {
    res.status(500).send("Database failure (updating loan).");
    return;
  }

  if (updatedLoan.length === 0) {
    res.status(404).send("Loan not found.");
    return;
  }

  if (listingAvailability) {
    const updatedListing = await listingService.updateListing(
      adminSupabase,
      loan.listing_id,
      { availability: listingAvailability },
    );

    if (updatedListing === undefined) {
      res
        .status(500)
        .send("Loan updated, but the book's availability wasn't changed.");
      return;
    }
  }

  if (creditDelta !== 0) {
    const balance = await userService.changeCredits(
      loan.borrower_id,
      creditDelta,
    );

    if (balance === undefined) {
      res
        .status(500)
        .send("Loan updated, but the borrower's credits weren't changed.");
      return;
    }
  }

  res.status(200).json(updatedLoan);
};
