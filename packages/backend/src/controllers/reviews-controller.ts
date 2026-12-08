import reviewService from "../services/reviews-service.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Request, Response } from "express";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "../services/types.ts";

type ReviewId = Tables<"reviews">["review_id"];

interface RequestWithDbClient<
  Params = Record<string, string>,
  Body = unknown,
  Query = Record<string, never>,
> extends Request<Params, unknown, Body, Query> {
  db_client: SupabaseClient<Database>;
}

interface GetReviewsQuery {
  review_id?: ReviewId;
  loan_id?: Tables<"reviews">["loan_id"];
  reviewer_id?: Tables<"reviews">["reviewer_id"];
  reviewee_id?: Tables<"reviews">["reviewee_id"];
  rating?: Tables<"reviews">["rating"];
}

interface ReviewParams {
  review_id: ReviewId;
}

interface LoanParams {
  loan_id: Tables<"reviews">["loan_id"];
}

type AddReviewBody = Omit<TablesInsert<"reviews">, "review_id"> & {
  review_id?: never;
};

type UpdateReviewBody = Pick<TablesUpdate<"reviews">, "rating" | "message"> & {
  review_id?: never;
};

const reviewKeys = [
  "review_id",
  "loan_id",
  "reviewer_id",
  "reviewee_id",
  "rating",
  "message",
  "time",
];

export const addReview = async (
  req: RequestWithDbClient<LoanParams, AddReviewBody>,
  res: Response,
) => {
  if (
    req.body.review_id !== undefined ||
    req.body.loan_id === undefined ||
    req.body.reviewer_id === undefined ||
    req.body.reviewee_id === undefined ||
    req.body.rating === undefined ||
    Object.keys(req.body).some((key) => !reviewKeys.includes(key))
  ) {
    res.status(400).send("Bad request.");
    return;
  }

  const newReview = await reviewService.addReview(req.db_client, req.body);

  if (newReview === undefined) {
    res.status(500).send("Database failure (adding review).");
    return;
  }

  if (newReview.length === 0) {
    res.status(409).send("Review already exists.");
    return;
  }

  res.status(200).json(newReview);
};

export const getReviews = async (
  req: RequestWithDbClient<Record<string, string>, unknown, GetReviewsQuery>,
  res: Response,
) => {
  const data = await reviewService.getReviews(
    req.db_client,
    req.query.review_id,
    req.query.loan_id,
    req.query.reviewer_id,
    req.query.reviewee_id,
    req.query.rating,
  );

  if (data === undefined) {
    res.status(500).send("Database failure (getting reviews).");
    return;
  }

  if (data.length === 0) {
    res.status(404).send("Review not found.");
    return;
  }

  res.status(200).json(data);
};

export const updateReview = async (
  req: RequestWithDbClient<ReviewParams, UpdateReviewBody>,
  res: Response,
) => {
  if (
    req.body.review_id !== undefined ||
    Object.keys(req.body).some((key) => !["rating", "message"].includes(key))
  ) {
    res.status(409).send("Bad request.");
    return;
  }

  const updatedReview = await reviewService.updateReview(
    req.db_client,
    req.params.review_id,
    req.body,
  );

  if (updatedReview === undefined) {
    res.status(500).send("Database failure (updating review).");
    return;
  }

  if (updatedReview.length === 0) {
    res.status(404).send("Review not found.");
    return;
  }

  res.status(200).json(updatedReview);
};

export const deleteReview = async (
  req: RequestWithDbClient<ReviewParams>,
  res: Response,
) => {
  const deletedReview = await reviewService.deleteReview(
    req.db_client,
    req.params.review_id,
  );

  if (deletedReview === undefined) {
    res.status(500).send("Database failure (deleting review).");
    return;
  }

  if (deletedReview.length === 0) {
    res.status(404).send("Review not found.");
    return;
  }

  res.status(200).json({ message: "Review deleted." });
};
