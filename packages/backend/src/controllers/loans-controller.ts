import loanService from "../services/loans-service.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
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

  const newLoan = await loanService.addLoan(req.db_client, req.body);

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
  const deletedLoan = await loanService.deleteLoan(
    req.db_client,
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

  const updatedLoan = await loanService.updateLoan(
    req.db_client,
    req.params.loan_id,
    req.body,
  );

  if (updatedLoan === undefined) {
    res.status(500).send("Database failure (updating loan).");
    return;
  }

  if (updatedLoan.length === 0) {
    res.status(404).send("Loan not found.");
    return;
  }

  res.status(200).json(updatedLoan);
};
