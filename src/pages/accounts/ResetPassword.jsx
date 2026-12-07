import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import Input from "../../components/Input";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { api, ApiError } from "../../api/client";

// AI Assistance: ChatGPT helped implement this Reset Password
// page with email validation and a simulated reset request.
// Claude-assisted: both requests now use the shared API client
// (Vite proxy in development, VITE_API_URL in production) instead of
// a direct fetch, which CORS blocked when running locally.

export default function ResetPassword() {
// Owner: Walaa
// AI Assistance: ChatGPT helped read the password reset token
// from the URL to distinguish reset requests from password changes.
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token");

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

// Owner: Walaa
// AI Assistance: ChatGPT helped prepare the password reset form state.
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);


  // Owner: Walaa
  // AI Assistance: ChatGPT helped connect password reset
  // email requests to the real backend with error handling.
  async function handleSubmit(event) {
    event.preventDefault();

    const cleanedEmail = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setError("Enter a valid email address.");
      setSubmitted(false);
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      await api.post("/auth/forgot-password", { email: cleanedEmail });
      setSubmitted(true);
    } catch (error) {
      setError(
          error instanceof ApiError && error.status === 0
              ? "Cannot connect to the server. Please try again."
              : "Unable to send reset link. Please try again."
      );
      setSubmitted(false);
    } finally {
      setIsSubmitting(false);
    }
  }


  // Owner: Walaa
  // AI Assistance: ChatGPT helped connect the password reset
  // form to the backend API with loading and error handling.
  async function handlePasswordReset(event) {
    event.preventDefault();

    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setPasswordError("");
    setIsSubmitting(true);

    try {
      await api.post("/auth/reset-password", {
        token: resetToken,
        newPassword,
      });

      setNewPassword("");
      setConfirmPassword("");
      setResetSuccess(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) {
        setPasswordError("This reset link is invalid or expired. Request a new link.");
      } else if (error instanceof ApiError && error.status === 0) {
        setPasswordError("Cannot connect to the server. Please try again.");
      } else {
        setPasswordError("Unable to reset password. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }


  return (
      <>
        <Navbar />

        <main className="min-h-[70vh] bg-cream px-4 py-12 text-ink">
          <div className="mx-auto max-w-md rounded-2xl bg-white p-8 shadow-sm">
            <h1 className="mb-2 text-center font-serif text-4xl text-clay">Reset password</h1>

            <p className="mb-8 text-center text-sm text-muted">
              {resetToken
                  ? "Choose a new password for your account."
                  : "Enter your email to request a password reset link."}
            </p>


            {resetToken && resetSuccess ? (
                <div role="status" className="text-center">
                  <h2 className="mb-3 text-xl font-semibold">
                    Password changed successfully!
                  </h2>
                  <Link to="/login" className="font-medium text-clay underline">
                    Log in with your new password
                  </Link>
                </div>
            ) : resetToken ? (

                <form onSubmit={handlePasswordReset} className="space-y-5">
                  {/* AI Assistance: ChatGPT helped build the new password form. */}
                  <Input
                      label="New Password"
                      name="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                        setPasswordError("");
                      }}
                      required
                  />

                  <Input
                      label="Confirm Password"
                      name="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setPasswordError("");
                      }}
                      required
                  />

                  {passwordError && (
                      <p role="alert" className="text-sm text-red-600">
                        {passwordError}
                      </p>
                  )}

                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Resetting..." : "Reset Password"}
                  </Button>

                </form>
            ) : submitted ? (

                <div role="status" className="text-center">
                  <h2 className="mb-3 text-xl font-semibold">Check your email</h2>
                  <p className="mb-6 text-sm text-muted">
                    If an account exists for this email, a password reset link will be sent.
                    The link expires in 15 minutes.
                  </p>
                  <Link to="/login" className="font-medium text-clay underline">
                    Back to Login
                  </Link>
                </div>
            ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <Input
                      label="Email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setError("");
                      }}
                      placeholder="example@email.com"
                      error={error}
                      required
                  />

                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? "Sending..." : "Send Reset Link"}
                  </Button>

                  <p className="text-center text-sm text-muted">
                    Remember your password?{" "}
                    <Link to="/login" className="font-medium text-clay underline">
                      Log in
                    </Link>
                  </p>
                </form>
            )}
          </div>
        </main>

        <Footer />
      </>
  );
}
