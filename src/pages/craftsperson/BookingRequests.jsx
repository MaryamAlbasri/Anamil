import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Tag from "../../components/Tag";
import CraftspersonLayout from "../../components/CraftspersonLayout";
// Owner: Walaa
// AI Assistance: ChatGPT helped integrate shared JWT token handling.
// Claude-assisted: all requests now go through the shared API client
// (Vite proxy in development, VITE_API_URL in production) instead of a
// direct fetch, which CORS blocked when running locally. The unused
// BookingContext import was removed because the page reads from the API.
import { api, getToken } from "../../api/client";


// AI Assistance: ChatGPT helped integrate BookingRequests
// with shared booking data, status updates, and validations.

function getTagVariant(status) {
  switch (status) {
    case "Confirmed":
    case "Completed":
      return "success";
    case "Declined":
    case "Cancelled":
      return "danger";
    case "Pending":
      return "pending";
    default:
      return "default";
  }
}

// For the prototype, allow completion only after the lesson date.
function hasLessonDatePassed(date) {
  if (!date) return false;
  const lessonDate = new Date(`${date.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(lessonDate.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return lessonDate < today;
}

export default function BookingRequests() {
  // Owner: Walaa
// AI Assistance: ChatGPT helped integrate booking requests
// with the authenticated backend API.
  const [apiBookings, setApiBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingError, setBookingError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchBookingRequests() {
      try {
        if (!getToken()) {
          throw new Error("Please log in to view your booking requests.");
        }

        const data = await api.get("/booking-requests");

        if (!ignore) {
          setApiBookings(data.bookings ?? []);
        }
      } catch (error) {
        if (!ignore) {
          setBookingError(
              error.status === undefined
                  ? error.message
                  : "Unable to load booking requests."
          );
        }
      } finally {
        if (!ignore) {
          setLoadingBookings(false);
        }
      }
    }

    fetchBookingRequests();

    return () => {
      ignore = true;
    };
  }, []);

  const [decliningId, setDecliningId] = useState(null);
  const [declineReason, setDeclineReason] = useState("");
  const [message, setMessage] = useState("");
  // Owner: Walaa
  // AI Assistance: ChatGPT helped manage booking acceptance loading states.
  const [processingId, setProcessingId] = useState(null);

  // Claude-assisted: the accept/decline/complete answers return the booking
  // without the populated learner and lesson, so keep those from the list
  // and only take the new status and decline reason.
  function applyUpdate(id, updated) {
    setApiBookings((previous) =>
        previous.map((item) =>
            item._id === id
                ? { ...item, status: updated.status, declineReason: updated.declineReason }
                : item
        )
    );
  }

  // Owner: Walaa
  // AI Assistance: ChatGPT helped connect booking acceptance
  // to the protected API and update the UI after success.

  async function acceptBooking(id) {
    if (processingId !== null) return;

    const booking = apiBookings.find((item) => item._id === id);

    if (!booking || booking.status !== "Pending") {
      setMessage("This booking cannot be accepted.");
      return;
    }

    setProcessingId(id);
    setMessage("");

    try {
      const data = await api.patch(`/booking-requests/${id}/accept`);
      applyUpdate(id, data.booking);
      setMessage("Booking accepted successfully.");
    } catch {
      setMessage("Unable to accept booking. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }


  function startDecline(id) {
    const booking = apiBookings.find((item) => item._id === id);
    if (!booking || booking.status !== "Pending") return;
    setDecliningId(id);
    setDeclineReason("");
    setMessage("");
  }


  // Owner: Walaa
  // AI Assistance: ChatGPT helped connect booking decline
  // to the protected API with reason validation and UI updates.

  async function confirmDecline() {
    if (processingId !== null || decliningId === null) return;

    const booking = apiBookings.find(
        (item) => item._id === decliningId
    );

    if (!booking || booking.status !== "Pending") {
      setMessage("This booking cannot be declined.");
      setDecliningId(null);
      return;
    }

    const id = decliningId;
    setProcessingId(id);
    setMessage("");

    try {
      const data = await api.patch(`/booking-requests/${id}/decline`, {
        reason: declineReason.trim(),
      });
      applyUpdate(id, data.booking);
      setDecliningId(null);
      setDeclineReason("");
      setMessage("Booking declined successfully.");
    } catch {
      setMessage("Unable to decline booking. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }



  // Owner: Walaa
  // AI Assistance: ChatGPT helped connect booking completion
  // to the protected API with ownership, date, and loading checks.

  async function markCompleted(id) {
    if (processingId !== null) return;

    const booking = apiBookings.find((item) => item._id === id);

    if (
        !booking ||
        booking.status !== "Confirmed" ||
        !hasLessonDatePassed(booking.slot?.date)
    ) {
      setMessage("This lesson cannot be completed yet.");
      return;
    }

    setProcessingId(id);
    setMessage("");

    try {
      const data = await api.patch(`/booking-requests/${id}/complete`);
      applyUpdate(id, data.booking);
      setMessage("Lesson marked as completed successfully.");
    } catch {
      setMessage("Unable to complete booking. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }



  // Owner: Walaa
  // AI Assistance: ChatGPT helped map MongoDB booking data
  // into the existing Booking Requests UI format.
  // Claude-assisted: show the learner's name and email instead of the ID.
  const displayedBookings = apiBookings.map((booking) => ({
    id: booking._id,
    learnerName: booking.learner?.name ?? "Unknown learner",
    learnerEmail: booking.learner?.email ?? "",
    lesson: booking.lesson?.title ?? "N/A",
    craftsperson: "You",
    date: booking.slot?.date ?? "",
    time: booking.slot?.time ?? "",
    location: booking.lesson?.location || "N/A",
    price: booking.price,
    paymentStatus: booking.paymentStatus,
    status: booking.status,
    note: booking.note,
    declineReason: booking.declineReason,
  }));



  return (
      <CraftspersonLayout>

        <main className="min-h-screen flex-1 bg-cream px-4 py-10 text-ink">
          <div className="mx-auto max-w-4xl">
            <h1 className="font-serif text-4xl text-clay">Booking Requests</h1>
            <p className="mb-8 mt-2 text-sm text-muted">Manage learners' requests for your craft lessons.</p>

            {message && <p role="status" className="mb-5 rounded-lg bg-blush p-4 text-sm">{message}</p>}

            {/* AI Assistance: ChatGPT helped display API loading and error states. */}
            {loadingBookings && (
                <p role="status" className="mb-4 text-sm text-muted">
                  Loading booking requests...
                </p>
            )}

            {bookingError && (
                <p role="alert" className="mb-4 text-sm text-red-600">
                  {bookingError}
                </p>
            )}

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              {["Pending", "Confirmed", "Completed"].map((status) => (
                  <div key={status} className="rounded-xl bg-white p-5 shadow-sm">
                    <p className="text-sm text-muted">{status}</p>
                    <p className="mt-2 text-3xl font-semibold">
                      {displayedBookings.filter((booking) => booking.status === status).length}
                    </p>
                  </div>
              ))}
            </div>

            <section className="space-y-4">
              {!loadingBookings && !bookingError && displayedBookings.length === 0 && (
                  <p className="rounded-xl bg-white p-6 text-muted">No booking requests found.</p>
              )}

              {displayedBookings.map((booking) => (
                  <article key={booking.id} className="rounded-2xl bg-white p-6 shadow-sm">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-semibold">{booking.lesson}</h2>
                        <p className="text-sm text-muted">
                          Learner: {booking.learnerName}
                          {booking.learnerEmail && ` (${booking.learnerEmail})`}
                        </p>
                      </div>
                      <Tag variant={getTagVariant(booking.status)}>{booking.status}</Tag>
                    </div>

                    <div className="space-y-2 text-sm">
                      <p><strong>Date:</strong> {booking.date || "N/A"}</p>
                      <p><strong>Time:</strong> {booking.time || "N/A"}</p>
                      <p><strong>Location:</strong> {booking.location}</p>
                      <p><strong>Price:</strong> {booking.price ?? 0} SAR</p>
                      <p><strong>Payment:</strong> {booking.paymentStatus ?? "N/A"}</p>
                      {booking.note && <p><strong>Learner note:</strong> {booking.note}</p>}
                      {booking.status === "Declined" && booking.declineReason && (
                          <p className="text-red-600"><strong>Decline reason:</strong> {booking.declineReason}</p>
                      )}
                    </div>

                    {booking.status === "Pending" && (
                        <div className="mt-5 flex flex-wrap gap-3">
                          <Button
                              disabled={processingId !== null}
                              onClick={() => acceptBooking(booking.id)}
                          >
                            {processingId === booking.id ? "Accepting..." : "Accept"}
                          </Button>

                          <Button
                              disabled={processingId !== null}
                              variant="secondary"
                              onClick={() => startDecline(booking.id)}
                          >
                            Decline
                          </Button>
                        </div>
                    )}

                    {booking.status === "Confirmed" && hasLessonDatePassed(booking.date) && (
                        <div className="mt-5">
                          <Button
                              disabled={processingId !== null}
                              onClick={() => markCompleted(booking.id)}
                          >
                            {processingId === booking.id ? "Completing..." : "Mark as Completed"}
                          </Button>
                        </div>
                    )}

                    {booking.status === "Confirmed" && !hasLessonDatePassed(booking.date) && (
                        <p className="mt-5 text-xs text-muted">
                          You can mark this lesson as completed after {booking.date}.
                        </p>
                    )}
                  </article>
              ))}
            </section>

            {decliningId !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
                  <div role="dialog" aria-modal="true" aria-labelledby="decline-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
                    <h2 id="decline-title" className="mb-3 text-xl font-semibold">Decline Booking</h2>
                    <label htmlFor="decline-reason" className="mb-2 block text-sm">Reason (optional)</label>
                    <textarea
                        id="decline-reason"
                        value={declineReason}
                        onChange={(event) => setDeclineReason(event.target.value)}
                        maxLength={500}
                        rows={4}
                        placeholder="Reason for declining..."
                        className="anamil-input"
                    />
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button
                          type="button"
                          disabled={processingId !== null}
                          onClick={confirmDecline}
                      >
                        {processingId !== null ? "Declining..." : "Confirm Decline"}
                      </Button>
                      <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            setDecliningId(null);
                            setDeclineReason("");
                          }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
            )}
          </div>
        </main>
      </CraftspersonLayout>
  );
}
