import express from "express";
import { requireAuth } from "../middlewares/authentication.js";
import {
  addListing,
  deleteListing,
  getListings,
  updateListing,
} from "../controllers/listings-controller.ts";

const router = express.Router();

router.get("/", getListings);
router.post("/", requireAuth, addListing);
router.delete("/:listing_id", requireAuth, deleteListing);
router.patch("/:listing_id", requireAuth, updateListing);

export default router;
