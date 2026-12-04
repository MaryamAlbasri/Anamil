// Owner: Hawra. Bookings from the front-end sample data (src/data/bookings.js)
import { Booking } from "../models/index.js";

// Returns { b1, b2, b3, b4, b5 }
export async function seedBookings({ create, users, lessons }) {
  const book = (key, learner, lesson, date, time, status, paymentStatus = "paid", extra = {}) => ({
    key,
    learner: learner._id,
    lesson: lesson._id,
    craftsperson: lesson.craftsperson,
    slot: { date, time },
    price: lesson.price,
    status,
    paymentStatus,
    ...extra,
  });

  const bookings = [
    book("b1", users.sara, lessons.wheel, "2026-12-10", "4:00 - 6:00 PM", "Pending"),
    book("b2", users.sara, lessons.loom, "2026-12-05", "5:00 - 7:00 PM", "Confirmed"),
    book("b3", users.sara, lessons.camera, "2026-12-08", "6:00 - 8:00 PM", "Confirmed"),
    book("b4", users.sara, lessons.calligraphy, "2026-09-10", "3:00 - 4:30 PM", "Completed"),
    book("b5", users.fatima, lessons.wheel, "2026-12-12", "4:00 - 6:00 PM", "Confirmed", "paid", { note: "I am left-handed" }),
  ];

  const docs = await create(Booking, bookings.map(({ key, ...rest }) => rest));
  return Object.fromEntries(bookings.map((b, i) => [b.key, docs[i]]));
}
