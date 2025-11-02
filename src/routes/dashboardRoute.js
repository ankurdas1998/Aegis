import { Router } from "express";

import auth from "../controllers/authController.js";
import { authToken } from "../middlewares/authToken.js";

const { getDashboard } = auth;

const router = Router();

router.get("/", authToken, getDashboard);

export default router;
