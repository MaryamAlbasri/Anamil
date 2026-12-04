import { Craft, User, Lesson } from "../models/index.js";
import { createError } from "../utils/httpError.js";

// Turns "Candle making" into "candle-making"
const toSlug = (name) =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/crafts  (public: active crafts only)
export async function listCrafts(req, res) {
  const crafts = await Craft.find({ isActive: true }).sort({ createdAt: 1 });
  res.status(200).json({ success: true, data: crafts });
}

// GET /api/crafts/:slug
export async function getCraft(req, res) {
  const craft = await Craft.findOne({ slug: req.params.slug, isActive: true });
  if (!craft) throw createError(404, "Craft not found");
  res.status(200).json({ success: true, data: craft });
}

// POST /api/crafts  (admin)
export async function createCraft(req, res) {
  const { name, description = "", image = "" } = req.body;
  const slug = toSlug(name);
  if (!slug) throw createError(400, "Craft name must contain letters or numbers");

  const exists = await Craft.findOne({
    $or: [{ slug }, { name: new RegExp(`^${escapeRegex(name.trim())}$`, "i") }],
  });
  if (exists) throw createError(409, `"${name.trim()}" is already in the crafts list`);

  const craft = await Craft.create({ slug, name: name.trim(), description, image });
  res.status(201).json({ success: true, data: craft });
}

// PATCH /api/crafts/:id  (admin: rename, change description, hide or show)
export async function updateCraft(req, res) {
  const craft = await Craft.findById(req.params.id);
  if (!craft) throw createError(404, "Craft not found");

  for (const field of ["name", "description", "image", "isActive"]) {
    if (req.body[field] !== undefined) craft[field] = req.body[field];
  }
  await craft.save();
  res.status(200).json({ success: true, data: craft });
}

// DELETE /api/crafts/:id  (admin)
// A craft that craftspeople or lessons still use cannot be deleted; hide it instead.
export async function deleteCraft(req, res) {
  const craft = await Craft.findById(req.params.id);
  if (!craft) throw createError(404, "Craft not found");

  const [people, lessons] = await Promise.all([
    User.countDocuments({ "craftspersonProfile.craft": craft._id }),
    Lesson.countDocuments({ craft: craft._id }),
  ]);
  if (people > 0 || lessons > 0) {
    throw createError(
      409,
      `"${craft.name}" is used by ${people} craftsperson(s) and ${lessons} lesson(s). Hide it instead (isActive: false).`
    );
  }

  await craft.deleteOne();
  res.status(200).json({ success: true, data: { id: craft.id } });
}
