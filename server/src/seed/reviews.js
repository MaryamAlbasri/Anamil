// Owner: Hawra. Demo reviews (only for Completed bookings)
import { Review } from "../models/index.js";

export async function seedReviews({ create, bookings }) {
  const review = (booking, rating, comment) => ({
    booking: booking._id,
    learner: booking.learner,
    lesson: booking.lesson,
    craftsperson: booking.craftsperson,
    rating,
    comment,
  });

  return create(Review, [
    review(bookings.b4, 5, "Omar is patient and explains every stroke. I left with my first full sentence!"),
  ]);
}
