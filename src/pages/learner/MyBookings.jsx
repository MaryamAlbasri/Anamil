import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/client";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { toPageBooking, getLessonStart, canCancel, formatDate, statusStyles } from "./bookingUtils";

function MyBookings() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("upcoming");
  const [cancelErrorId, setCancelErrorId] = useState(null);

  // Bookings from the API: GET /api/bookings/mine
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/bookings/mine")
      .then((data) => setAllBookings(data.map(toPageBooking)))
      .catch((err) => setError(err.status === 401 ? "Please log in to see your bookings." : err.message))
      .finally(() => setLoading(false));
  }, []);

  const isUpcoming = (booking) => {
    const lessonStart = getLessonStart(booking);
    return (
      ["Pending", "Confirmed"].includes(booking.status) &&
      lessonStart !== null &&
      lessonStart.getTime() > Date.now()
    );
  };

  const upcomingBookings = allBookings.filter(isUpcoming);
  const pastBookings = allBookings.filter((booking) => !isUpcoming(booking));
  const visibleBookings = activeTab === "upcoming" ? upcomingBookings : pastBookings;

  const handleCancelClick = (booking) => {
    setCancelErrorId(null);
    if (!canCancel(booking)) {
      setCancelErrorId(booking.id);
      return;
    }
    navigate(`/my-bookings/${booking.id}/cancel`);
  };

  const tabs = [
    { id: "upcoming", label: "Upcoming", count: upcomingBookings.length },
    { id: "past", label: "Past", count: pastBookings.length },
  ];

  if (loading || error) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[70vh] items-center justify-center bg-cream px-6 py-12 text-center">
          <div>
            <h1 className="font-serif text-4xl italic text-ink">{loading ? "Loading your bookings..." : "Bookings not available"}</h1>
            {error && <p className="mt-3 text-muted">{error}</p>}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-cream px-6 py-10">
        <div className="mx-auto max-w-5xl">
          <h1 className="mb-6 font-serif text-4xl italic text-ink">My bookings</h1>

          {/* Tabs */}
          <div className="mb-6 flex gap-6 border-b border-blush">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setCancelErrorId(null);
                }}
                className={`-mb-px border-b-2 pb-3 text-sm font-medium ${
                  activeTab === tab.id ? "border-clay text-clay" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          {/* List */}
          <div className="space-y-4">
            {visibleBookings.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 text-center">
                <p className="text-muted">No bookings here yet.</p>
                <Link to="/browse" className="mt-4 inline-block rounded-full bg-clay px-6 py-3 text-sm font-medium text-white">
                  Find a teacher
                </Link>
              </div>
            ) : (
              visibleBookings.map((booking) => (
                <article key={booking.id} className="rounded-3xl bg-white p-5">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-1">
                      <h2 className="text-lg font-medium text-ink">{booking.lesson}</h2>
                      <p className="mt-1 text-sm text-muted">
                        {booking.craftsperson} · {formatDate(booking.date)} · {booking.time}
                      </p>
                      <p className="mt-1 text-sm text-muted">{booking.location}</p>

                      {cancelErrorId === booking.id && (
                        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
                          Bookings can't be cancelled within 24 hours of the lesson.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyles[booking.status] || statusStyles.Pending}`}>
                        {booking.status}
                      </span>

                      <Link
                        to={`/my-bookings/${booking.id}`}
                        className="rounded-full border border-ink px-4 py-2 text-sm text-ink hover:bg-cream"
                      >
                        View details
                      </Link>

                      {isUpcoming(booking) && (
                        <button
                          type="button"
                          onClick={() => handleCancelClick(booking)}
                          className="rounded-full px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      )}

                      {booking.status === "Completed" && (
                        <Link
                          to={`/my-bookings/${booking.id}/review`}
                          className="rounded-full bg-clay px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                        >
                          Write a review
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default MyBookings;