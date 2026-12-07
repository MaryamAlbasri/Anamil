import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { api } from "../../api/client";

const inputClass = "mt-2 w-full rounded-2xl border border-blush p-3 outline-none focus:border-clay";

function LessonPayment() {
  const navigate = useNavigate();

  const booking = JSON.parse(sessionStorage.getItem("pendingBooking") || "null");
  // Lesson details were saved with the booking on the lesson page
  const lesson = booking?.lesson ? { id: booking.lessonId, ...booking.lesson } : null;

  const [paymentMethod, setPaymentMethod] = useState("card");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isCardValid =
    cardName.trim().length > 0 &&
    /^\d{16}$/.test(cardNumber.replace(/\s/g, "")) &&
    /^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry) &&
    /^\d{3,4}$/.test(cvv);

  // POST /api/bookings: books the slot and takes the (simulated) payment.
  const handlePayment = async () => {
    if (paymentMethod === "card" && !isCardValid) return;

    setSubmitting(true);
    setError("");
    try {
      const created = await api.post("/bookings", {
        lessonId: booking.lessonId,
        date: booking.date,
        time: booking.time,
        note: booking.note,
        paymentMethod: paymentMethod === "card" ? "Card" : "Apple Pay",
        card: paymentMethod === "card" ? { name: cardName, number: cardNumber, expiry, cvv } : undefined,
      });
      sessionStorage.setItem("pendingBooking", JSON.stringify({ ...booking, bookingId: created.id }));
      navigate("/booking-success");
    } catch (err) {
      if (err.status === 402) {
        sessionStorage.setItem("paymentFailedSource", "lesson");
        navigate("/payment-failed");
      } else if (err.status === 409) {
        // Show the server's reason: "This slot is fully booked" or "You already booked this slot"
        navigate("/slot-taken", { state: { message: err.message } });
      } else {
        setError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!booking || !lesson) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[70vh] items-center justify-center bg-cream px-6 py-12 text-center">
          <div>
            <h1 className="font-serif text-4xl italic text-ink">No booking selected</h1>
            <p className="mt-3 text-muted">Pick a date and time on the lesson page first.</p>
            <Link
              to={`/lessons/${booking?.lessonId || 1}`}
              className="mt-6 inline-block rounded-full bg-clay px-6 py-3 font-medium text-white"
            >
              Back to lesson
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const methods = [
    { id: "card", label: "Credit / debit card", note: "Visa, Mastercard, mada" },
    { id: "apple", label: "Apple Pay", note: "Demo only" },
  ];

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-cream px-6 py-10">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-serif text-4xl italic text-ink">Payment</h1>
          <p className="mt-2 text-sm text-muted">Step 2 of 2 · Pay to send your booking request</p>

          <div className="mt-8 grid gap-8 lg:grid-cols-3">
            {/* Payment form */}
            <section className="rounded-3xl bg-white p-6 lg:col-span-2">
              <h2 className="mb-5 text-lg font-medium text-ink">Payment method</h2>

              <div className="mb-6 grid gap-3 sm:grid-cols-2">
                {methods.map((m) => (
                  <label
                    key={m.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 ${
                      paymentMethod === m.id ? "border-clay bg-cream" : "border-blush"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id)}
                      className="accent-clay"
                    />
                    <span>
                      <span className="block font-medium text-ink">{m.label}</span>
                      <span className="text-xs text-muted">{m.note}</span>
                    </span>
                  </label>
                ))}
              </div>

              {paymentMethod === "card" && (
                <div className="space-y-4 text-sm text-muted">
                  <label className="block">
                    Name on card
                    <input className={inputClass} placeholder="Sara Mansour" value={cardName} onChange={(e) => setCardName(e.target.value)} autoComplete="off" />
                  </label>
                  <label className="block">
                    Card number
                    <input className={inputClass} inputMode="numeric" maxLength={19} placeholder="4242 4242 4242 4242" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} autoComplete="off" />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="block">
                      Expiry (MM/YY)
                      <input className={inputClass} maxLength={5} placeholder="08/28" value={expiry} onChange={(e) => setExpiry(e.target.value)} autoComplete="off" />
                    </label>
                    <label className="block">
                      CVV
                      <input className={inputClass} type="password" inputMode="numeric" maxLength={4} placeholder="•••" value={cvv} onChange={(e) => setCvv(e.target.value)} autoComplete="off" />
                    </label>
                  </div>
                </div>
              )}

              <p className="mt-6 text-xs text-muted">
                Demo payment only. Don't enter real card details. Tip: a card ending in 0000 shows the "payment failed" screen.
              </p>
            </section>

            {/* Summary */}
            <aside className="h-fit rounded-3xl bg-white p-6">
              <h2 className="mb-5 text-lg font-medium text-ink">Booking summary</h2>

              <img src={lesson.image || "/images/pottery.png"} alt="" className="mb-4 h-32 w-full rounded-2xl object-cover" />

              <div className="space-y-2 text-sm text-ink">
                <p className="font-medium">{lesson.title}</p>
                <div className="flex justify-between"><span className="text-muted">Date</span><span>{booking.date}</span></div>
                <div className="flex justify-between"><span className="text-muted">Time</span><span>{booking.time}</span></div>
                <div className="flex justify-between"><span className="text-muted">Seats</span><span>1</span></div>
                <div className="flex justify-between border-t border-blush pt-3 text-lg font-medium">
                  <span>Total</span>
                  <span className="text-clay">{lesson.price} SAR</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePayment}
                disabled={submitting || (paymentMethod === "card" && !isCardValid)}
                className="mt-6 w-full rounded-full bg-clay py-3 font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                {submitting ? "Processing..." : `Pay ${lesson.price} SAR`}
              </button>
              {error && (
                <p role="alert" className="mt-3 rounded-2xl bg-red-50 p-3 text-center text-sm text-red-700">
                  {error}
                </p>
              )}
              {paymentMethod === "card" && !isCardValid && (
                <p className="mt-2 text-center text-xs text-muted">Fill in all card details to continue.</p>
              )}

              <Link to={`/lessons/${lesson.id}`} className="mt-5 inline-block text-sm text-muted hover:text-clay">
                ← Back to lesson
              </Link>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default LessonPayment;