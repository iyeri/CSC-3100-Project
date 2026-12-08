//users-routes.js
import express from "express";
import {
  attachAuthContext,
  requireAuth,
} from "../middlewares/authentication.js";
import {
  addUser,
  addUserPreferences,
<<<<<<< Updated upstream
  addUserRead,
=======
>>>>>>> Stashed changes
  deleteUser,
  deleteUserPreferences,
  deleteUserRead,
  getUserReads,
  getUserLoans,
  getUserPreferences,
  getUserReviews,
  getUsers,
<<<<<<< Updated upstream
=======
  addUserRead,
>>>>>>> Stashed changes
  updateUser,
} from "../controllers/users-controller.ts";

const router = express.Router();
router.use(attachAuthContext);

router.get("/", requireAuth, getUsers);
router.post("/", requireAuth, addUser);
router.delete("/:uid", requireAuth, deleteUser);
router.put("/:uid", requireAuth, updateUser);

router.get("/:uid/loans", requireAuth, getUserLoans);

router.get("/:uid/preferences", requireAuth, getUserPreferences);
router.post("/:uid/preferences", requireAuth, addUserPreferences);
router.delete("/:uid/preferences", requireAuth, deleteUserPreferences);

router.get("/:uid/reviews", requireAuth, getUserReviews);

router.get("/:uid/reads", requireAuth, getUserReads);
router.post("/:uid/reads", requireAuth, addUserRead);
router.delete("/:uid/reads/:book_id", requireAuth, deleteUserRead);

export default router;
