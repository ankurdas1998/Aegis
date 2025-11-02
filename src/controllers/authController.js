// SPDX-License-Identifier: ISC
// Copyright (c) 2025 Ankur Das

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import pool from "../database/dbConnection.js";
import {
  comparePassword,
  createAuthToken,
  hashPassword,
  verifyAuthToken,
} from "../utils/authUtils.js";
import { sendMail } from "../utils/authUtils.js";
import { validate } from "../utils/validate.js";

const isProd = process.env.NODE_ENV === "production";

const auth = {
  signup: async function signup(req, res) {
    const userData = {
      username: req.body.username,
      email: req.body.email,
      password: req.body.password,
    };

    try {
      const validation = validate(userData, "signup");

      if (validation.status === "fail") {
        return res.status(400).json({
          status: "fail",
          message: validation.message,
        });
      }

      const existingUser = await pool.query(
        `SELECT id FROM users WHERE email = $1`,
        [userData.email],
      );

      if (existingUser.rows.length > 0) {
        return res.status(400).json({
          status: "fail",
          message: "Email already registered",
        });
      }

      const query = `
        INSERT INTO users (username, email, password)
        VALUES ($1, $2, $3)
        RETURNING id, username, email;
      `;

      const hashedPassword = await hashPassword(userData.password);

      const { rows } = await pool.query(query, [
        userData.username,
        userData.email,
        hashedPassword,
      ]);

      return res.status(201).json({
        status: "success",
        message: "User created successfully",
        user: rows[0],
      });
    } catch (err) {
      console.error("Signup error:", err);
      res.status(500).json({
        status: "fail",
        message: "Server error",
      });
    }
  },

  login: async function login(req, res) {
    const userData = {
      username: req.body.username,
      email: req.body.email,
      password: req.body.password,
    };

    try {
      const validation = validate(userData, "login");

      if (validation.status === "fail")
        return res.status(400).json({
          status: "fail",
          message: validation.message,
        });

      const existingUser = await pool.query(
        `SELECT id, username, password FROM users WHERE email = $1`,
        [userData.email],
      );

      if (existingUser.rows.length === 0)
        return res.status(400).json({
          status: "fail",
          message: "Invalid Credentials",
        });

      const user = existingUser.rows[0];

      const isValidPassword = await comparePassword(
        userData.password,
        user.password,
      );

      if (!isValidPassword)
        return res.status(400).json({
          status: "fail",
          message: "Invalid Credentials",
        });

      const authToken = createAuthToken(user);

      return res
        .cookie("token", authToken, {
          httpOnly: true,
          secure: isProd,
          sameSite: isProd ? "Strict" : "Lax",
          maxAge: 3 * 24 * 60 * 60 * 1000,
        })
        .status(200)
        .json({
          status: "success",
          message: "Login Successful",
          token: authToken,
          user: { id: user.id, username: user.username, email: userData.email },
        });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({
        status: "error",
        message: "Internal Server Error",
      });
    }
  },

  getDashboard: function getDashboard(req, res) {
    try {
      const user = req.user;

      return res.status(200).json({
        status: "success",
        message: `Welcome ${user.username}!`,
        data: {
          id: user.id,
          email: user.email,
          username: user.username,
        },
      });
    } catch (error) {
      console.error("Dashboard error:", error);
      return res
        .status(500)
        .json({ status: "error", message: "Internal Server Error" });
    }
  },

  logout: function logout(req, res) {
    res.clearCookie("token", {
      httpOnly: true,
      sameSite: isProd ? "Strict" : "None",
      secure: isProd,
    });
    return res.status(200).json({ status: "success", message: "Logged out" });
  },

  forgotPassword: async function forgotPassword(req, res) {
    const userData = {
      email: req.body.email,
    };

    const validation = validate(userData, "passwordReset");

    if (!validation)
      return res
        .status(400)
        .json({ status: "fail", message: validation.message });

    const dbUser = await pool.query(
      `SELECT id, username FROM users WHERE email = $1`,
      [userData.email],
    );

    if (dbUser.rows.length === 0)
      return res.status(400).json({
        status: "fail",
        message: "No user found with this email.",
      });

    const user = dbUser.rows[0];
    const passwordResetToken = jwt.sign(
      { id: user.id, purpose: "passwordReset" },
      process.env.JWT_SECRET,
    );
    const hashedPasswordResetToken = await bcrypt.hash(passwordResetToken, 10);
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

    await pool.query(
      `
      UPDATE users 
      SET password_reset_token = $1,
          password_reset_token_expiry = $2
      WHERE id = $3
      `,
      [hashedPasswordResetToken, expiry, user.id],
    );

    const resetLink = `${process.env.FRONTEND_URL}/reset-password/${passwordResetToken}`;

    const APP_NAME = process.env.APP_NAME || "Your Application";
    const EMAIL_FROM =
      process.env.EMAIL_FROM || `"Aegis" <no-reply@aegis.local>`;

    const mailOptions = {
      from: `"AEGIS"`,
      to: userData.email,
      subject: "Password Reset Request",
      html: `
        <p>Hello ${user.username},</p>
        <p>You requested to reset your password for <strong>${APP_NAME}</strong>.</p>
        <p>Click the link below to reset it:</p>
        <a href="${resetLink}" target="_blank">Reset Password</a>
        <p>This link is valid for 15 minutes. If you didn’t request this, please ignore this email.</p>
        <br/>
        <hr/>
        <p style="font-size:12px;color:#888">
          Secured by <a href="https://github.com/ankurdas1998/aegis" target="_blank" style="color:#888;text-decoration:none;">Aegis Authentication</a>
        </p>
      `,
    };

    await sendMail(mailOptions);
    res.status(200).json({
      status: "success",
      message: "Password reset link sent to your email.",
    });
  },

  verifyResetToken: async function verifyResetToken(req, res) {
    const { token } = req.params;
    try {
      const decoded = verifyAuthToken(token);

      const dbUser = await pool.query(`SELECT * FROM users WHERE id = $1`, [
        decoded.id,
      ]);

      if (dbUser.rows.length === 0) {
        return res
          .status(400)
          .json({ status: "fail", message: "Invalid token or user not found" });
      }

      const user = dbUser.rows[0];

      const isMatch = await bcrypt.compare(token, user.password_reset_token);

      const isExpired = new Date() > user.password_reset_token_expiry;

      if (!isMatch || isExpired)
        return res
          .status(400)
          .json({ status: "fail", message: "Token Expired or Invalid" });

      return res
        .status(200)
        .json({ status: "success", message: "Valid Token" });
    } catch (error) {
      console.error("Error verifying token:", error.message);
      return res.status(500).json({
        status: "fail",
        message:
          error.message === "Expired token"
            ? "Token expired"
            : "Invalid or malformed token",
      });
    }
  },

  resetPassword: async function resetPassword(req, res) {
    const { token } = req.params;

    const userData = {
      password: req.body.password,
    };

    const validation = validate(userData, "resetPassword");
    if (validation === "fail")
      return res
        .status(400)
        .json({ status: "fail", message: validation.message });

    try {
      const decoded = verifyAuthToken(token);

      const dbUser = await pool.query(
        `SELECT id, password_reset_token, password_reset_token_expiry FROM users WHERE id = $1`,
        [decoded.id],
      );

      if (dbUser.rows.length === 0)
        return res.status(400).json({
          status: "fail",
          message: "Invalid or expired reset token",
        });

      const user = dbUser.rows[0];
      const isMatch = await bcrypt.compare(token, user.password_reset_token);
      const isExpired = new Date() > user.password_reset_token_expiry;

      if (!isMatch || isExpired)
        return res.status(400).json({
          status: "fail",
          message: "Token expired or invalid",
        });

      const newHashedPassword = await hashPassword(userData.password);

      await pool.query(
        `
        UPDATE users
        SET password = $1,
            password_reset_token = NULL,
            password_reset_token_expiry = NULL
        WHERE id = $2
        `,
        [newHashedPassword, user.id],
      );

      res
        .status(200)
        .json({ status: "success", message: "Password reset successful" });
    } catch (error) {
      console.error("Reset password error:", error.message);
      res
        .status(500)
        .json({ status: "error", message: "Internal Server Error" });
    }
  },
};

export default auth;
