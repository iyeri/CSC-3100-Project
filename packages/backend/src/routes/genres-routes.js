import express from "express";
import { requireAuth } from "../middlewares/authentication.js";
import {
  addGenre,
  deleteGenre,
  getGenres,
} from "../controllers/genres-controller.ts";

const router = express.Router();

router.get("/", getGenres);
router.post("/", requireAuth, addGenre);
router.delete("/:genre", requireAuth, deleteGenre);

export default router;
