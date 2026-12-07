import { Router } from "express";
import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { protect } from "../middleware/auth.js";
import crypto from "node:crypto";
import { sendPasswordResetEmail } from "../services/email.service.js";
import mongoose from "mongoose";
import Craft from "../models/Craft.js";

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

// Owner: Walaa
// Claude-assisted: shared shape for GET and PATCH /api/auth/me.
// Never returns the password or reset-token fields.
function toCurrentUser(user) {
    const data = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        role: user.role,
        status: user.status,
    };

    if (user.role === "craftsperson") {
        const profile = user.craftspersonProfile ?? {};
        data.craftspersonProfile = {
            craft: profile.craft ? profile.craft.toString() : "",
            experience: profile.experience ?? "",
            style: profile.style ?? "",
            teaching: profile.teaching ?? "",
            bio: profile.bio ?? "",
            image: profile.image ?? "",
            photos: profile.photos ?? [],
            verification: {
                status: profile.verification?.status ?? "none",
                reason: profile.verification?.reason ?? "",
            },
        };
    }

    return data;
}

const ACCOUNT_FIELDS = ["name", "phone", "city"];
const PROFILE_TEXT_LIMITS = { experience: 500, style: 500, teaching: 500, bio: 2000 };
const PROFILE_FIELDS = ["craft", "photos", ...Object.keys(PROFILE_TEXT_LIMITS)];
const MAX_PHOTOS = 3;
// About 150 KB per photo once the browser has resized it.
const MAX_PHOTO_LENGTH = 200000;

// A photo is a resized JPEG/PNG data URL from the page, a seeded /images/ path,
// or an https link. Anything else is rejected.
function isValidPhoto(value) {
    return (
        typeof value === "string" &&
        value.length <= MAX_PHOTO_LENGTH &&
        (/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(value) ||
            /^\/images\/[\w.-]+$/.test(value) ||
            /^https:\/\/\S+$/.test(value))
    );
}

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
        // Claude-assisted: also returns the craftsperson profile so the
        // studio "My profile" page can load the saved values.
        return res.status(200).json({
            success: true,
            data: toCurrentUser(user),
        });
    } catch (error) {
        next(error);
    }
});

// Owner: Walaa
// Claude-assisted: lets a logged-in user update their own account,
// and a craftsperson update their studio profile (craft, notes, bio, photos).

// PATCH /api/auth/me
router.patch("/me", protect, async (req, res, next) => {
    try {
        const updates = req.body;

        if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
            return res.status(400).json({
                success: false,
                message: "A valid update object is required.",
            });
        }

        const fields = Object.keys(updates);
        const allowed = [...ACCOUNT_FIELDS, ...PROFILE_FIELDS];

        if (fields.length === 0 || fields.some((field) => !allowed.includes(field))) {
            return res.status(400).json({
                success: false,
                message: "Invalid or empty profile updates.",
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        const profileFields = fields.filter((field) => PROFILE_FIELDS.includes(field));

        if (profileFields.length > 0 && user.role !== "craftsperson") {
            return res.status(403).json({
                success: false,
                message: "Only craftspeople can update a craftsperson profile.",
            });
        }

        // Account fields
        if (Object.hasOwn(updates, "name")) {
            if (typeof updates.name !== "string" || !updates.name.trim() || updates.name.trim().length > 100) {
                return res.status(400).json({ success: false, message: "Name must be 1 to 100 characters." });
            }
            user.name = updates.name.trim();
        }

        for (const field of ["phone", "city"]) {
            if (Object.hasOwn(updates, field)) {
                if (typeof updates[field] !== "string" || updates[field].trim().length > 100) {
                    return res.status(400).json({ success: false, message: `Invalid ${field}.` });
                }
                user[field] = updates[field].trim();
            }
        }

        // Craftsperson profile fields
        if (profileFields.length > 0) {
            if (!user.craftspersonProfile) {
                user.craftspersonProfile = {};
            }

            if (Object.hasOwn(updates, "craft")) {
                if (typeof updates.craft !== "string" || !mongoose.isValidObjectId(updates.craft)) {
                    return res.status(400).json({ success: false, message: "Invalid craft ID." });
                }
                const craft = await Craft.findById(updates.craft);
                if (!craft) {
                    return res.status(404).json({ success: false, message: "Craft not found." });
                }
                user.set("craftspersonProfile.craft", craft._id);
            }

            for (const [field, limit] of Object.entries(PROFILE_TEXT_LIMITS)) {
                if (Object.hasOwn(updates, field)) {
                    if (typeof updates[field] !== "string" || updates[field].trim().length > limit) {
                        return res.status(400).json({
                            success: false,
                            message: `${field} must be text of ${limit} characters or fewer.`,
                        });
                    }
                    user.set(`craftspersonProfile.${field}`, updates[field].trim());
                }
            }

            if (Object.hasOwn(updates, "photos")) {
                const photos = updates.photos;
                if (!Array.isArray(photos) || photos.length > MAX_PHOTOS || !photos.every(isValidPhoto)) {
                    return res.status(400).json({
                        success: false,
                        message: `Upload up to ${MAX_PHOTOS} JPG or PNG photos.`,
                    });
                }
                user.set("craftspersonProfile.photos", photos);
                // The first photo is used as the profile picture on Browse.
                user.set("craftspersonProfile.image", photos[0] ?? "");
            }

            // A new or rejected profile goes to the admin for verification.
            const status = user.craftspersonProfile.verification?.status ?? "none";
            if (status === "none" || status === "rejected") {
                user.set("craftspersonProfile.verification.status", "pending");
                user.set("craftspersonProfile.verification.reason", "");
            }
        }

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            data: toCurrentUser(user),
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: "Invalid profile data.",
            });
        }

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
