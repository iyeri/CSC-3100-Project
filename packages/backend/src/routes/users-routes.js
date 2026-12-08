//users-routes.js
import express from "express";
import {
  attachAuthContext,
  requireAuth,
} from "../middlewares/authentication.js";
import {
  addUser,
  addUserPreferences,
  deleteUser,
  deleteUserPreferences,
  getUserLoans,
  getUserPreferences,
  getUserReviews,
  getUsers,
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

export default router;
