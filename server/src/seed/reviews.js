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
    review(bookings.b6, 5, "Noura made the wheel feel easy. My first cup actually stayed in one piece!"),
    review(bookings.b7, 4, "Lovely calm class. Lina set up the loom with us step by step. I would like it a bit longer."),
    review(bookings.b8, 5, "Clear examples and lots of practice sheets. I can finally write my name in Thuluth."),
    review(bookings.b10, 4, "Fun and relaxed. We made two small bowls each. The glazing part was rushed."),
    // b9 (Sara, camera basics) is completed but not reviewed yet, so the review page can be tested.
  ]);
}
