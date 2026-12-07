import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { toPageBooking, formatDate, statusStyles } from "./bookingUtils";

// Owner: Hawra
// Learner dashboard ("My learning"): the learner's own numbers, like the
// admin and craftsperson overviews. Data: GET /api/dashboard/learner
// AI Assistance: Claude (Opus 5.5) helped build this page (H08).

function StatCard({ label, value, note, to }) {
  const content = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-4xl font-light text-ink">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </>
  );
  return to ? (
    <Link to={to} className="rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md">{content}</Link>
  ) : (
    <div className="rounded-2xl bg-white p-5 shadow-sm">{content}</div>
  );
}

const orderNumber = (id) => `#${String(id).slice(-6).toUpperCase()}`;
const capitalize = (text = "") => text.charAt(0).toUpperCase() + text.slice(1);

export default function LearnerOverview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard/learner")
      .then(setStats)
      .catch((err) =>
        setError(err.status === 401 || err.status === 403 ? "Please log in as a learner to see your dashboard." : err.message)
      );
  }, []);

  const upcoming = (stats?.upcoming || []).map(toPageBooking);
  const reviewsToWrite = (stats?.reviewsToWrite || []).map(toPageBooking);
  const orders = stats?.ordersInProgress || [];

  return (
    <>
      <Navbar />

      <main className="min-h-[70vh] bg-cream px-6 py-10 text-ink">
        <div className="mx-auto max-w-5xl">
          <h1 className="font-serif text-4xl italic">My learning</h1>
          <p className="mt-2 text-muted">Your lessons, orders and reviews in one place.</p>

          {error ? (
            <div className="mt-8 rounded-2xl bg-white p-6">
              <p role="alert" className="text-sm text-red-700">{error}</p>
              <Link to="/login" className="mt-4 inline-block font-medium text-clay underline">Log in</Link>
            </div>
          ) : !stats ? (
            <p className="mt-8 text-muted">Loading your dashboard...</p>
          ) : (
            <>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Upcoming lessons" value={upcoming.length} note="Pending or confirmed" to="/my-bookings" />
                <StatCard label="Completed lessons" value={stats.completedCount} />
                <StatCard label="Orders in progress" value={orders.length} note="Not delivered yet" />
                <StatCard label="Total spent" value={`${stats.totalSpent} SAR`} note="Paid lessons and orders" />
              </div>

              <section className="mt-10">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-medium">Upcoming lessons</h2>
                  <Link to="/my-bookings" className="text-sm font-medium text-clay underline">All bookings</Link>
                </div>
                {upcoming.length === 0 ? (
                  <div className="mt-4 rounded-2xl bg-white p-6 text-muted">
                    No upcoming lessons.{" "}
                    <Link to="/browse" className="font-medium text-clay underline">Find a lesson</Link>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {upcoming.slice(0, 3).map((booking) => (
                      <Link
                        key={booking.id}
                        to={`/my-bookings/${booking.id}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md"
                      >
                        <div>
                          <p className="font-medium">{booking.lesson}</p>
                          <p className="text-sm text-muted">
                            {booking.craftsperson} · {formatDate(booking.date)} · {booking.time}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-sm ${statusStyles[booking.status] || ""}`}>
                          {booking.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <div className="mt-10 grid gap-8 lg:grid-cols-2">
                <section>
                  <h2 className="text-xl font-medium">Reviews to write</h2>
                  {reviewsToWrite.length === 0 ? (
                    <p className="mt-4 rounded-2xl bg-white p-6 text-muted">You have reviewed all your completed lessons.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {reviewsToWrite.map((booking) => (
                        <div key={booking.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm">
                          <div>
                            <p className="font-medium">{booking.lesson}</p>
                            <p className="text-sm text-muted">{booking.craftsperson} · {formatDate(booking.date)}</p>
                          </div>
                          <Link
                            to={`/my-bookings/${booking.id}/review`}
                            className="rounded-full bg-clay px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                          >
                            Write a review
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h2 className="text-xl font-medium">Orders in progress</h2>
                  {orders.length === 0 ? (
                    <p className="mt-4 rounded-2xl bg-white p-6 text-muted">
                      No orders in progress. <Link to="/cart" className="font-medium text-clay underline">Go to cart</Link>
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {orders.map((order) => (
                        <Link
                          key={order.id}
                          to={`/orders/${order.id}`}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md"
                        >
                          <div>
                            <p className="font-medium">Order {orderNumber(order.id)}</p>
                            <p className="text-sm text-muted">
                              {order.craftsperson?.name || "Craftsperson"} · {order.total} SAR
                            </p>
                          </div>
                          <span className="rounded-full bg-gold/30 px-3 py-1 text-sm">{capitalize(order.status)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
