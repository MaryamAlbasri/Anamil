// Owner: Hawra
// Helpers for the learner booking pages (My bookings, details, cancel, review).

// Turns a booking from the API into the shape these pages use.
// API ids are strings (MongoDB ids), so they are never converted with Number().
export function toPageBooking(booking) {
  return {
    id: booking.id,
    lessonId: booking.lesson?.id || booking.lesson?._id || booking.lesson,
    lesson: booking.lesson?.title || "Lesson",
    craftsperson: booking.craftsperson?.name || "",
    date: booking.slot?.date || "",
    time: booking.slot?.time || "",
    location: booking.lesson?.location || "",
    price: booking.price,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    note: booking.note || "",
  };
}

// Turns "5:00 - 7:00 PM" + "2026-12-10" into the lesson's start time (same rule as the server).
export function getLessonStart(booking) {
  const parts = (booking.time || "").split("-");
  const startTime = parts[0].trim();
  const endTime = parts[1]?.trim() || "";
  const period = endTime.match(/(AM|PM)$/i)?.[1];
  const match = startTime.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const startPeriod = match[3] || period;
  if (!startPeriod) return null;

  if (startPeriod.toUpperCase() === "PM" && hours !== 12) hours += 12;
  if (startPeriod.toUpperCase() === "AM" && hours === 12) hours = 0;

  const date = new Date(`${booking.date}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(hours, minutes, 0, 0);
  return date;
}

// Bookings can be cancelled more than 24 hours before the lesson (the server checks this too).
export function canCancel(booking) {
  if (!["Pending", "Confirmed"].includes(booking.status)) return false;
  const start = getLessonStart(booking);
  return Boolean(start) && (start.getTime() - Date.now()) / (1000 * 60 * 60) > 24;
}

export const formatDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const statusStyles = {
  Pending: "bg-gold/30 text-ink",
  Confirmed: "bg-green-100 text-green-700",
  Completed: "bg-blush text-clay",
  Cancelled: "bg-red-100 text-red-700",
  Declined: "bg-cream text-muted",
};
