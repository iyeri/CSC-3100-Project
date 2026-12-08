import express from "express";
import { requireAuth } from "../middlewares/authentication.js";
import {
  deleteReview,
  getReviews,
  updateReview,
} from "../controllers/reviews-controller.ts";

const router = express.Router();

router.get("/", requireAuth, getReviews);
router.patch("/:review_id", requireAuth, updateReview);
router.delete("/:review_id", requireAuth, deleteReview);

export default router;
