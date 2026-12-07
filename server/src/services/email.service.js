import nodemailer from "nodemailer";

// Owner: Walaa
// AI Assistance: ChatGPT helped implement a reusable
// SMTP email service for password reset instructions.

export async function sendPasswordResetEmail(email, resetToken) {
    const {
        SMTP_HOST,
        SMTP_PORT,
        SMTP_USER,
        SMTP_PASSWORD,
        SMTP_FROM,
        CLIENT_URL,
    } = process.env;

    if (
        !SMTP_HOST ||
        !SMTP_PORT ||
        !SMTP_USER ||
        !SMTP_PASSWORD ||
        !SMTP_FROM ||
        !CLIENT_URL
    ) {
        throw new Error("Password reset email service is not configured.");
    }

    const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        secure: Number(SMTP_PORT) === 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASSWORD,
        },
    });

    // Claude-assisted: fixed undefined FRONTEND_URL; the configured env variable is CLIENT_URL.
    const resetUrl = new URL("/reset-password", CLIENT_URL);
    resetUrl.searchParams.set("token", resetToken);

    await transporter.sendMail({
        from: SMTP_FROM,
        to: email,
        subject: "Reset your Anamil password",
        text: [
            "We received a request to reset your Anamil password.",
            "",
            `Reset your password: ${resetUrl.toString()}`,
            "",
            "This link expires in 15 minutes.",
            "If you did not request this, you can ignore this email.",
        ].join("\n"),
    });
}