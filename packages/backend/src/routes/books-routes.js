import express from "express";
import {
  attachAuthContext,
  requireAuth,
} from "../middlewares/authentication.js";
import {
  addBook,
  addBookGenres,
  deleteBook,
  deleteBookGenres,
  getBookGenres,
  getBooks,
  updateBook,
} from "../controllers/books-controller.ts";

const router = express.Router();
router.use(attachAuthContext);

router.get("/", getBooks);
router.post("/", requireAuth, addBook);
router.delete("/:book_id", requireAuth, deleteBook);
router.patch("/:book_id", requireAuth, updateBook);

router.get("/:book_id/genres", getBookGenres);
router.post("/:book_id/genres", requireAuth, addBookGenres);
router.delete("/:book_id/genres", requireAuth, deleteBookGenres);

export default router;
