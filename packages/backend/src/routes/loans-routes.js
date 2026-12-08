import express from "express";
import { requireAuth } from "../middlewares/authentication.js";
import {
  addLoan,
  deleteLoan,
  getLoans,
  updateLoan,
} from "../controllers/loans-controller.ts";
import { addReview } from "../controllers/reviews-controller.ts";

const router = express.Router();

router.get("/", requireAuth, getLoans);
router.post("/", requireAuth, addLoan);
router.delete("/:loan_id", requireAuth, deleteLoan);
router.patch("/:loan_id", requireAuth, updateLoan);
router.post("/:loan_id/reviews", requireAuth, addReview);

export default router;
