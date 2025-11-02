import { Router } from "express";

import auth from "../controllers/authController.js";

const router = Router();

router.post("/signup", auth.signup);

router.post("/login", auth.login);

router.post("/forgot-password", auth.forgotPassword);

router.post("/verify-reset-token/:token", auth.verifyResetToken);

router.post("/reset-password/:token", auth.resetPassword);

router.post("/logout", auth.logout);

export default router;
