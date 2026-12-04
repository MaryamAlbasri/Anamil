import { User, Craft, Lesson, Product, Review, Report } from "../models/index.js";
import { createError } from "../utils/httpError.js";

// ---------- Verifications ----------

// GET /api/admin/verifications  (craftspeople waiting for approval)
export async function listVerifications(req, res) {
  const people = await User.find({
    role: "craftsperson",
    "craftspersonProfile.verification.status": "pending",
  })
    .populate("craftspersonProfile.craft", "slug name")
    .sort({ updatedAt: 1 });

  res.status(200).json({
    success: true,
    data: people.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      city: u.city,
      craftName: u.craftspersonProfile?.craft?.name || "",
      img: u.craftspersonProfile?.image || "",
      bio: u.craftspersonProfile?.bio || "",
      experience: u.craftspersonProfile?.experience || "",
      photos: u.craftspersonProfile?.photos || [],
      submittedAt: u.updatedAt,
    })),
  });
}

// PATCH /api/admin/verifications/:userId   body: { status: "approved" | "rejected", reason }
export async function decideVerification(req, res) {
  const { status, reason = "" } = req.body;
  const user = await User.findOne({ _id: req.params.userId, role: "craftsperson" });
  if (!user) throw createError(404, "Craftsperson not found");

  const current = user.craftspersonProfile?.verification?.status;
  if (current !== "pending") {
    throw createError(409, `This profile is not waiting for verification (status: ${current || "none"})`);
  }

  user.craftspersonProfile.verification = {
    status,
    reason: status === "rejected" ? reason.trim() : "",
  };
  await user.save();

  res.status(200).json({
    success: true,
    data: { id: user.id, name: user.name, verification: user.craftspersonProfile.verification },
  });
}

// ---------- Reports ----------

// A short description of the reported item for the admin list
async function describeTarget(report) {
  switch (report.targetType) {
    case "Profile":
      return "Craftsperson profile";
    case "Lesson":
      return (await Lesson.findById(report.targetId))?.title || "Deleted lesson";
    case "Product":
      return (await Product.findById(report.targetId))?.name || "Deleted product";
    case "Review": {
      const review = await Review.findById(report.targetId);
      return review ? `"${review.comment.slice(0, 80)}"` : "Deleted review";
    }
    default:
      return "";
  }
}

// GET /api/admin/reports?status=open
export async function listReports(req, res) {
  const filter = req.query.status ? { status: req.query.status } : {};
  const reports = await Report.find(filter)
    .populate("reporter", "name")
    .populate("targetUser", "name role status")
    .sort({ createdAt: -1 });

  const data = await Promise.all(
    reports.map(async (r) => ({
      id: r.id,
      targetType: r.targetType,
      targetId: r.targetId,
      target: await describeTarget(r),
      user: r.targetUser
        ? { id: r.targetUser.id, name: r.targetUser.name, role: r.targetUser.role, status: r.targetUser.status }
        : null,
      reporterName: r.reporter?.name || "",
      reason: r.reason,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt,
    }))
  );

  res.status(200).json({ success: true, data });
}

// PATCH /api/admin/reports/:id   body: { status: "resolved" | "dismissed", adminNote, suspendUser }
export async function decideReport(req, res) {
  const { status, adminNote = "", suspendUser = false } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) throw createError(404, "Report not found");
  if (report.status !== "open") throw createError(409, `This report is already ${report.status}`);

  if (suspendUser) {
    if (status !== "resolved") throw createError(400, "A report must be resolved to suspend the user");
    const user = await User.findById(report.targetUser);
    if (!user) throw createError(404, "The reported user no longer exists");
    if (user.role === "admin") throw createError(403, "Admin accounts cannot be suspended");
    user.status = "suspended";
    await user.save();
  }

  report.status = status;
  report.adminNote = adminNote.trim();
  report.resolvedBy = req.user.id;
  await report.save();

  res.status(200).json({ success: true, data: { id: report.id, status: report.status, userSuspended: Boolean(suspendUser) } });
}

// ---------- Users ----------

// PATCH /api/admin/users/:id/status   body: { status: "active" | "suspended" }
export async function setUserStatus(req, res) {
  if (req.params.id === String(req.user.id)) throw createError(400, "You cannot change your own account status");
  const user = await User.findById(req.params.id);
  if (!user) throw createError(404, "User not found");
  if (user.role === "admin") throw createError(403, "Admin accounts cannot be suspended");

  user.status = req.body.status;
  await user.save();
  res.status(200).json({ success: true, data: { id: user.id, name: user.name, status: user.status } });
}

// ---------- Crafts (admin view) ----------

// GET /api/admin/crafts  (all crafts, including hidden ones, with how many use each)
export async function listAllCrafts(req, res) {
  const [crafts, teacherCounts, lessonCounts] = await Promise.all([
    Craft.find().sort({ createdAt: 1 }),
    User.aggregate([
      { $match: { role: "craftsperson" } },
      { $group: { _id: "$craftspersonProfile.craft", count: { $sum: 1 } } },
    ]),
    Lesson.aggregate([{ $group: { _id: "$craft", count: { $sum: 1 } } }]),
  ]);

  const teachers = new Map(teacherCounts.map((c) => [String(c._id), c.count]));
  const lessons = new Map(lessonCounts.map((c) => [String(c._id), c.count]));

  res.status(200).json({
    success: true,
    data: crafts.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      isActive: c.isActive,
      teacherCount: teachers.get(String(c._id)) || 0,
      lessonCount: lessons.get(String(c._id)) || 0,
    })),
  });
}
