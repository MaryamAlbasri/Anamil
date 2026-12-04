import { User, Craft, Booking, Order, Report } from "../../models/index.js";

// GET /api/dashboard/admin
// Numbers for the admin Overview page. Everything is counted from the
// existing collections; nothing extra is stored.
export async function adminStats(req, res) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth = { createdAt: { $gte: monthStart } };

  const [
    usersByRole,
    suspended,
    pendingVerifications,
    openReports,
    activeCrafts,
    hiddenCrafts,
    bookingsThisMonth,
    ordersThisMonth,
    bookingRevenue,
    orderRevenue,
    latestReports,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.countDocuments({ status: "suspended" }),
    User.countDocuments({ role: "craftsperson", "craftspersonProfile.verification.status": "pending" }),
    Report.countDocuments({ status: "open" }),
    Craft.countDocuments({ isActive: true }),
    Craft.countDocuments({ isActive: false }),
    Booking.countDocuments({ ...thisMonth, status: { $nin: ["Cancelled", "Declined"] } }),
    Order.countDocuments({ ...thisMonth, status: { $ne: "cancelled" } }),
    Booking.aggregate([
      { $match: { ...thisMonth, paymentStatus: "paid", status: { $nin: ["Cancelled", "Declined"] } } },
      { $group: { _id: null, total: { $sum: "$price" } } },
    ]),
    Order.aggregate([
      { $match: { ...thisMonth, paymentStatus: "paid", status: { $ne: "cancelled" } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    Report.find({ status: "open" }).populate("targetUser", "name").sort({ createdAt: -1 }).limit(3),
  ]);

  const roles = Object.fromEntries(usersByRole.map((r) => [r._id, r.count]));

  res.status(200).json({
    success: true,
    data: {
      users: {
        learners: roles.learner || 0,
        craftspeople: roles.craftsperson || 0,
        admins: roles.admin || 0,
        suspended,
      },
      pendingVerifications,
      openReports,
      crafts: { active: activeCrafts, hidden: hiddenCrafts },
      thisMonth: {
        month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`, // e.g. "2026-12"
        bookings: bookingsThisMonth,
        orders: ordersThisMonth,
        // Paid lessons and paid orders together (SAR)
        sales: (bookingRevenue[0]?.total || 0) + (orderRevenue[0]?.total || 0),
      },
      latestReports: latestReports.map((r) => ({
        id: r.id,
        targetType: r.targetType,
        userName: r.targetUser?.name || "Unknown user",
        reason: r.reason,
        createdAt: r.createdAt,
      })),
    },
  });
}
