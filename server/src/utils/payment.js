// Owner: Hawra
// Payment simulation used by orders and bookings. No real money moves.
import { createError } from "./httpError.js";

export const PAYMENT_METHODS = ["Card", "Apple Pay"];

// Throws an error if the payment details are wrong or the payment is declined.
export function simulatePayment(paymentMethod, card = {}) {
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw createError(400, "paymentMethod must be Card or Apple Pay");
  }
  if (paymentMethod === "Apple Pay") return;

  const number = String(card.number || "").replace(/\s/g, "");
  if (!card.name || !String(card.name).trim()) {
    throw createError(400, "Card name is required");
  }
  if (!/^\d{16}$/.test(number)) {
    throw createError(400, "Card number must be 16 digits");
  }
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry || "")) {
    throw createError(400, "Expiry must be MM/YY");
  }
  const [month, year] = card.expiry.split("/").map(Number);
  if (new Date(2000 + year, month, 1) <= new Date()) {
    throw createError(400, "Card has expired");
  }
  if (!/^\d{3,4}$/.test(String(card.cvv || ""))) {
    throw createError(400, "CVV must be 3 or 4 digits");
  }

  // Demo rule (same as the front end): a card ending in 0000 is declined.
  if (number.endsWith("0000")) {
    throw createError(402, "Payment declined");
  }
}