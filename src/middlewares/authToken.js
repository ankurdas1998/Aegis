import { verifyAuthToken } from "../utils/authUtils.js";

export function authToken(req, res, next) {
  try {
    const token = req.cookies?.token;

    if (!token)
      return res
        .status(401)
        .json({ status: "fail", message: "Access denied. No token provided" });

    const decoded = verifyAuthToken(token);

    req.user = decoded;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(401).json({
      status: "fail",
      message: "Invalid or expired token.",
    });
  }
}
