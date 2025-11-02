import cookieParser from "cookie-parser";
import cors from "cors";
import express, { json } from "express";

import authRoutes from "./src/routes/authRoutes.js";
import dashboardRoute from "./src/routes/dashboardRoute.js";

const app = express();

// const isProd = process.env.NODE_ENV === "production";
const frontendURL = process.env.FRONTEND_URL;

app.use(json());
app.use(cookieParser());

app.use(
  cors({
    origin: frontendURL,
    credentials: true, // required for cookies
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  }),
);

// if (!isProd) {
//   app.use((req, res, next) => {
//     console.log("🧠 Incoming request:");
//     console.log("Path:", req.path);
//     console.log("Cookies:", req.cookies);
//     console.log("Origin:", req.headers.origin);
//     console.log("Credentials header present?:", !!req.headers.cookie);
//     next();
//   });
// }

app.get("/", (req, res) => {
  res.status(200).send({ message: "Health route check OK" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/dashboard", dashboardRoute);

export default app;
