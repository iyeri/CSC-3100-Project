import express from "express";
import {
  getCurrentUser,
  login,
  logout,
  refreshToken,
  signup,
} from "../controllers/auth-controller.ts";
import { requireAuth } from "../middlewares/authentication.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, getCurrentUser);
router.get("/refresh", requireAuth, refreshToken);

export default router;
