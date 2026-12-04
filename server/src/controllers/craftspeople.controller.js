import mongoose from "mongoose";
import { User, Craft, Lesson, Product, Review } from "../models/index.js";
import { createError } from "../utils/httpError.js";

// Only approved, active craftspeople are shown to the public
const PUBLIC_FILTER = {
  role: "craftsperson",
  status: "active",
  "craftspersonProfile.verification.status": "approved",
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Same shape as the Phase 4 sample data, so the pages barely change
function toCard(user) {
  const profile = user.craftspersonProfile || {};
  const craft = profile.craft || {};
  return {
    id: user.id,
    name: user.name,
    craft: craft.slug || "",
    craftName: craft.name || "",
    city: user.city,
    rating: profile.rating ?? 0,
    reviews: profile.reviewCount ?? 0,
    priceFrom: profile.priceFrom ?? 0,
    img: profile.image || "",
    bg: profile.bg || "#F6DCCB",
    verified: profile.verification?.status === "approved",
  };
}

// GET /api/craftspeople?craft=pottery&city=Riyadh&maxPrice=200&limit=4
export async function listCraftspeople(req, res) {
  const { craft, city, maxPrice, limit } = req.query;
  const filter = { ...PUBLIC_FILTER };

  if (craft) {
    const craftDoc = await Craft.findOne({ slug: craft });
    if (!craftDoc) return res.status(200).json({ success: true, data: [] });
    filter["craftspersonProfile.craft"] = craftDoc._id;
  }
  if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, "i");
  if (maxPrice !== undefined) filter["craftspersonProfile.priceFrom"] = { $lte: Number(maxPrice) };

  let query = User.find(filter)
    .populate("craftspersonProfile.craft", "slug name")
    .sort({ "craftspersonProfile.rating": -1, name: 1 });
  if (limit !== undefined) query = query.limit(Number(limit));

  const people = await query;
  res.status(200).json({ success: true, data: people.map(toCard) });
}

// GET /api/craftspeople/:id  (public profile with lessons, shop and reviews)
export async function getCraftsperson(req, res) {
  const user = await User.findOne({ _id: req.params.id, ...PUBLIC_FILTER }).populate(
    "craftspersonProfile.craft",
    "slug name"
  );
  if (!user) throw createError(404, "Craftsperson not found");

  const id = new mongoose.Types.ObjectId(req.params.id);
  const [lessons, products, reviews] = await Promise.all([
    Lesson.find({ craftsperson: id, isActive: true }).sort({ createdAt: 1 }),
    Product.find({ craftsperson: id, isActive: true }).sort({ createdAt: 1 }),
    Review.find({ craftsperson: id })
      .populate("learner", "name")
      .populate("lesson", "title")
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  const profile = user.craftspersonProfile || {};
  res.status(200).json({
    success: true,
    data: {
      ...toCard(user),
      bio: profile.bio || "",
      experience: profile.experience || "",
      style: profile.style || "",
      teaching: profile.teaching || "",
      photos: profile.photos || [],
      lessons: lessons.map((l) => ({
        id: l.id,
        title: l.title,
        level: l.level,
        duration: l.duration,
        price: l.price,
        image: l.image,
      })),
      products: products.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        stock: p.stock,
        image: p.images?.[0] || "",
      })),
      reviewList: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        learnerName: r.learner?.name || "Learner",
        lessonTitle: r.lesson?.title || "",
        createdAt: r.createdAt,
      })),
    },
  });
}
