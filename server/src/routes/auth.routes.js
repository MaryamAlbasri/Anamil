import { Router } from "express";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { protect } from "../middleware/auth.js";
import crypto from "node:crypto";
import { sendPasswordResetEmail } from "../services/email.service.js";

// Owner: Walaa
// AI Assistance: ChatGPT helped implement the Register API,
// input validation, duplicate-email handling, and safe responses.
// Mounted at: /api/auth

const router = Router();

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
    try {
        const { name, email, password, phone, city, role } = req.body ?? {};

        // Validate required fields
        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid name, email and password (8+ characters) are required.",
            });
        }

        // Public registration must not create admin accounts
        if (role !== undefined && !["learner", "craftsperson"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account role.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists.",
            });
        }

        // Password is hashed automatically by the User model
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            phone: typeof phone === "string" ? phone.trim() : "",
            city: typeof city === "string" ? city.trim() : "",
            role: role || "learner",
        });

        // Never return the password or reset-token fields
        // Owner: Walaa
        // AI Assistance: ChatGPT helped standardize the
        // registration API response for the shared client.
        return res.status(201).json({
            success: true,
            data: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                phone: user.phone,
                city: user.city,
                role: user.role,
                status: user.status,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists.",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid registration data.",
            });
        }

        next(error);
    }
});

// AI Assistance: ChatGPT helped implement secure login
// with password verification, account status checks, and JWT.

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
    try {
        const { email, password } = req.body ?? {};

        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required.",
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        }).select("+password");

        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "This account is suspended.",
            });
        }

        const secret = process.env.JWT_SECRET;

        if (!secret) {
            return next(new Error("JWT_SECRET is not configured"));
        }

        const token = jwt.sign(
            { sub: user._id.toString() },
            secret,
            { expiresIn: "2h", algorithm: "HS256" }
        );

        // Owner: Walaa
        // AI Assistance: ChatGPT helped standardize the login response
        // while preserving JWT authentication and user information.
        return res.status(200).json({
            success: true,
            data: {
                token,
                user: {
                    id: user._id.toString(),
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    city: user.city,
                    role: user.role,
                    status: user.status,
                },
            },
        });
    } catch (error) {
        next(error);
    }
});

// Owner: Walaa
// AI Assistance: ChatGPT helped implement the protected
// GET /me endpoint with JWT authentication and safe user responses.

// GET /api/auth/me
router.get("/me", protect, async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        // Owner: Walaa
        // AI Assistance: ChatGPT helped standardize the current-user
        // response to match Anamil's shared API contract.
        return res.status(200).json({
            success: true,
            data: {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                phone: user.phone,
                city: user.city,
                role: user.role,
                status: user.status,
            },
        });
    } catch (error) {
        next(error);
    }
});

// Owner: Walaa
// AI Assistance: ChatGPT helped implement secure password reset
// token generation, hashing, expiry, and generic API responses.
// Claude-assisted: added the "success" flag to the forgot-password and
// reset-password responses to match the shared API envelope.

// POST /api/auth/forgot-password
router.post("/forgot-password", async (req, res, next) => {
    try {
        const { email } = req.body ?? {};

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: "A valid email is required.",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });

        if (user && user.status === "active") {
            const resetToken = crypto.randomBytes(32).toString("hex");

            user.resetPasswordToken = crypto
                .createHash("sha256")
                .update(resetToken)
                .digest("hex");

            user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

            await user.save();

            // Owner: Walaa
            // AI Assistance: ChatGPT helped integrate the password reset
            // email service and handle SMTP failures without exposing
            // account existence or reset tokens.
            try {
                await sendPasswordResetEmail(user.email, resetToken);
            } catch {
                // Email delivery may fail; never reveal account details.
                // The API still returns the same generic response.
                console.error("Password reset email delivery failed.");
            }
        }

        return res.status(200).json({
            success: true,
            message: "If the email is registered, password reset instructions will be sent.",
        });
    } catch (error) {
        next(error);
    }
});

// Owner: Walaa
// AI Assistance: ChatGPT helped implement secure password
// reset with token verification, expiry checks, and validation.

// POST /api/auth/reset-password
router.post("/reset-password", async (req, res, next) => {
    try {
        const { token, newPassword } = req.body ?? {};

        if (
            typeof token !== "string" ||
            !/^[a-f0-9]{64}$/i.test(token) ||
            typeof newPassword !== "string" ||
            newPassword.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid reset token and password (8+ characters) are required.",
            });
        }

        // Hash the provided token to match the stored token hash.
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() },
        }).select("+resetPasswordToken +resetPasswordExpires");

        if (!user || user.status !== "active") {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset token.",
            });
        }

        // User model hashes the new password automatically.
        user.password = newPassword;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully. Please log in.",
        });
    } catch (error) {
        next(error);
    }
});

export default router;
