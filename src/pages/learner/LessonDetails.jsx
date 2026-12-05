import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Card from "../../components/Card";
import { itemStatus, shopSummary, statusTone } from "./checklistUtils";

// Shown while the lesson is loading or when it cannot be loaded.
function LessonMessage({ title, text }) {
  return (
    <>
      <Navbar />
      <main className="flex min-h-[70vh] items-center justify-center bg-cream px-6 py-12 text-center">
        <div>
          <h1 className="font-serif text-4xl italic text-ink">{title}</h1>
          {text && <p className="mt-3 text-muted">{text}</p>}
          <Link to="/browse" className="mt-6 inline-block rounded-full bg-clay px-6 py-3 font-medium text-white">
            Find a teacher
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

function LessonDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Lesson from the API: GET /api/lessons/:id
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [note, setNote] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    api
      .get(`/lessons/${id}`)
      .then((data) => {
        if (cancelled) return;
        setLesson(data);
        // Start the calendar on the month of the first available slot
        const first = data.slots?.[0]?.date;
        if (first) {
          const [y, m] = first.split("-").map(Number);
          setCalendarMonth(new Date(y, m - 1, 1));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <LessonMessage title="Loading lesson..." />;
  if (error || !lesson) return <LessonMessage title="Lesson not available" text={error} />;

  const slots = lesson.slots || [];
  const craftspersonName = lesson.craftsperson?.name || "";
  const availableDates = [...new Set(slots.map((slot) => slot.date))];
  const slotsForSelectedDate = slots.filter((slot) => slot.date === selectedDate);
  const bringItems = lesson.checklist || [];
  const tools = shopSummary(bringItems);

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  function handleContinue() {
    const selectedSlot = slots.find(
      (slot) => slot.date === selectedDate && slot.time === selectedTime
    );

    // The payment and success pages read the booking and a copy of the lesson details from here.
    sessionStorage.setItem(
      "pendingBooking",
      JSON.stringify({
        lessonId: lesson.id,
        date: selectedDate,
        time: selectedTime,
        note,
        price: lesson.price,
        lesson: {
          title: lesson.title,
          craftspersonName,
          location: lesson.location,
          price: lesson.price,
          image: lesson.image || "/images/pottery.png",
          toolsCount: tools.count,
          toolsTotal: tools.total,
        },
      })
    );

    if (!selectedSlot || selectedSlot.seatsLeft === 0) {
      navigate("/slot-taken");
      return;
    }

    navigate(`/lessons/${lesson.id}/payment`);
  }

  return (
    <>
      <Navbar />

      <main className="bg-cream">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">

            {/* Lesson information */}
            <div>
              <img
                src={lesson.image || "/images/pottery.png"}
                alt={lesson.title}
                className="mb-5 h-64 w-full rounded-3xl object-cover"
              />

              <h1 className="mb-3 font-serif text-4xl italic text-ink">{lesson.title}</h1>

              <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
                <span className="font-medium text-ink">{craftspersonName}</span>
                <span className="text-clay">★ {lesson.rating} ({lesson.reviewCount})</span>
                <span className="rounded-full bg-white px-3 py-1 text-ink">{lesson.level}</span>
                <span className="rounded-full bg-white px-3 py-1 text-ink">{lesson.duration}</span>
                <span className="rounded-full bg-white px-3 py-1 text-ink">Max {lesson.maxLearners} learners</span>
              </div>

              <div className="mt-6">
                <h2 className="mb-2 text-lg font-medium text-ink">About this lesson</h2>
                <p className="leading-relaxed text-muted">{lesson.description}</p>
              </div>

              <div className="mt-6">
                <h2 className="mb-2 text-lg font-medium text-ink">What to bring</h2>
                {bringItems.length > 0 ? (
                  <ul className="space-y-2">
                    {bringItems.map((item) => {
                      const status = itemStatus(item);
                      return (
                        <li key={item._id || item.id || item.name} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-ink">{item.name}</span>
                          <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusTone[status.tone]}`}>
                            {status.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-muted">Nothing special. Just come ready to learn.</p>
                )}
                {bringItems.length > 0 && (
                  <Link
                    to={`/lessons/${lesson.id}/checklist`}
                    className="mt-4 inline-block rounded-full bg-clay px-5 py-3 text-sm font-medium text-white hover:opacity-90"
                  >
                    {tools.count > 0 ? `Get your tools · ${tools.total} SAR →` : "See your starter list →"}
                  </Link>
                )}
              </div>
            </div>

            {/* Booking section */}
            <Card>
              <h2 className="mb-1 text-xl font-medium text-ink">Book this lesson</h2>
              <p className="mb-5 text-2xl font-medium text-clay">{lesson.price} SAR</p>

              <label className="mb-2 block text-sm text-muted">Select a date</label>

              <div className="mb-5">
                <div className="mb-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                    aria-label="Previous month"
                    className="rounded-full px-3 py-1 hover:bg-cream"
                  >
                    ‹
                  </button>
                  <h3 className="font-medium text-ink">
                    {calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                    aria-label="Next month"
                    className="rounded-full px-3 py-1 hover:bg-cream"
                  >
                    ›
                  </button>
                </div>

                <div className="mb-2 grid grid-cols-7 gap-2 text-center">
                  {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
                    <span key={index} className="text-xs text-muted">{day}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.map((day, index) => {
                    if (day === null) return <span key={`empty-${index}`} />;

                    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    const isAvailable = availableDates.includes(date);
                    const isSelected = selectedDate === date;

                    return (
                      <button
                        key={date}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => {
                          setSelectedDate(date);
                          setSelectedTime("");
                        }}
                        className={`aspect-square rounded-full text-sm transition ${
                          isSelected
                            ? "bg-clay text-white"
                            : isAvailable
                            ? "bg-blush font-medium text-ink hover:bg-gold"
                            : "cursor-not-allowed text-muted/40"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mb-5">
                <h3 className="mb-3 text-sm text-muted">Available time slots</h3>

                {!selectedDate && (
                  <p className="text-sm text-muted">
                    {slots.length === 0
                      ? "No times are available for this lesson yet."
                      : "Pick a highlighted date to see times."}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  {slotsForSelectedDate.map((slot) => (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={slot.seatsLeft === 0}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        slot.seatsLeft === 0
                          ? "cursor-not-allowed border-cream bg-cream text-muted"
                          : selectedTime === slot.time
                          ? "border-clay bg-clay text-white"
                          : "border-blush hover:border-clay"
                      }`}
                    >
                      <span className="block font-medium">{slot.time}</span>
                      <span className="text-sm">
                        {slot.seatsLeft === 0 ? "Full" : `${slot.seatsLeft} seats left`}
                      </span>
                    </button>
                  ))}
                </div>

                {selectedDate && slotsForSelectedDate.length === 0 && (
                  <p className="mt-3 text-sm text-muted">No available time slots for this date.</p>
                )}
              </div>

              <label className="mb-2 block text-sm text-muted">Note to craftsperson (optional)</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mb-5 w-full rounded-2xl border border-blush p-3 outline-none focus:border-clay"
                placeholder="e.g. I am left-handed"
              />

              <button
                type="button"
                onClick={handleContinue}
                disabled={!selectedDate || !selectedTime}
                className="w-full rounded-full bg-clay py-3 font-medium text-white disabled:opacity-40"
              >
                Continue to payment
              </button>
            </Card>

          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default LessonDetails;