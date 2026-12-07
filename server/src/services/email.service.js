import nodemailer from "nodemailer";

// Owner: Walaa
// AI Assistance: ChatGPT helped implement a reusable
// SMTP email service for password reset instructions.
// Claude-assisted: sends through Brevo's HTTPS API when BREVO_API_KEY is set
// (Render's free plan blocks SMTP ports), keeps SMTP as the fallback for local
// use, and stops waiting after a short timeout so the request never hangs.

const EMAIL_TIMEOUT_MS = 8000;
const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

// "Anamil <no-reply@example.com>" -> { name: "Anamil", email: "no-reply@example.com" }
function parseSender(from) {
    const match = String(from).match(/^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/);
    if (match) {
        return { name: match[1].replace(/^"|"$/g, "") || "Anamil", email: match[2] };
    }
    return { name: "Anamil", email: String(from).trim() };
}

async function sendWithBrevoApi({ apiKey, from, to, subject, text }) {
    const response = await fetch(BREVO_API_URL, {
        method: "POST",
        headers: {
            "api-key": apiKey,
            "content-type": "application/json",
            accept: "application/json",
        },
        body: JSON.stringify({
            sender: parseSender(from),
            to: [{ email: to }],
            subject,
            textContent: text,
        }),
        signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });

    if (!response.ok) {
        // Report Brevo's own reason (message/code) so it shows in the server logs.
        // The API key is never included.
        const data = await response.json().catch(() => ({}));
        const reason = [data.code, data.message].filter(Boolean).join(" - ") || "no details";
        throw new Error(`Brevo API error ${response.status}: ${reason}`);
    }
}

async function sendWithSmtp({ from, to, subject, text }) {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;

    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
        throw new Error("SMTP is not configured.");
    }

    const transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT),
        secure: Number(SMTP_PORT) === 465,
        auth: {
            user: SMTP_USER,
            pass: SMTP_PASSWORD,
        },
        // Give up quickly instead of the default two-minute wait.
        connectionTimeout: EMAIL_TIMEOUT_MS,
        greetingTimeout: EMAIL_TIMEOUT_MS,
        socketTimeout: EMAIL_TIMEOUT_MS,
    });

    await transporter.sendMail({ from, to, subject, text });
}

export async function sendPasswordResetEmail(email, resetToken) {
    const { BREVO_API_KEY, SMTP_FROM, CLIENT_URL } = process.env;

    if (!SMTP_FROM || !CLIENT_URL) {
        throw new Error("Password reset email service is not configured.");
    }

    // Claude-assisted: fixed undefined FRONTEND_URL; the configured env variable is CLIENT_URL.
    const resetUrl = new URL("/reset-password", CLIENT_URL);
    resetUrl.searchParams.set("token", resetToken);

    const message = {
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
    };

    if (BREVO_API_KEY) {
        await sendWithBrevoApi({ apiKey: BREVO_API_KEY, ...message });
        return;
    }

    await sendWithSmtp(message);
}
