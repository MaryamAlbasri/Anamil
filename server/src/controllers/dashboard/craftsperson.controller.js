import mongoose from "mongoose";
import { Booking, Order, Product, Review, Lesson } from "../../models/index.js";

const LOW_STOCK = 2; // products with this many or fewer left are flagged

// "2026-12" style month key and "2026-12-04" style date, in server local time
const pad = (n) => String(n).padStart(2, "0");
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const dayKey = (d) => `${monthKey(d)}-${pad(d.getDate())}`;

// Paid lessons + paid products (subtotal only: the delivery fee is not the craftsperson's money)
async function earningsBetween(craftsperson, from, to) {
  const createdAt = { $gte: from, $lt: to };
  const [lessons, products] = await Promise.all([
    Booking.aggregate([
      { $match: { craftsperson, createdAt, paymentStatus: "paid", status: { $nin: ["Cancelled", "Declined"] } } },
      { $group: { _id: null, total: { $sum: "$price" } } },
    ]),
    Order.aggregate([
      { $match: { craftsperson, createdAt, paymentStatus: "paid", status: { $ne: "cancelled" } } },
      { $group: { _id: null, total: { $sum: "$subtotal" }, delivery: { $sum: "$shipping" } } },
    ]),
  ]);
  return {
    lessons: lessons[0]?.total || 0,
    products: products[0]?.total || 0,
    delivery: products[0]?.delivery || 0,
  };
}

// GET /api/dashboard/craftsperson
// Numbers for the craftsperson Overview tab (like a shop owner's dashboard).
// Only the logged-in craftsperson's own data is counted.
export async function craftspersonStats(req, res) {
  const me = new mongoose.Types.ObjectId(req.user.id);
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const today = dayKey(now);

  const [
    thisMonth,
    lastMonth,
    orderStatuses,
    pendingRequests,
    upcoming,
    ratingStats,
    latestReviews,
    activeProducts,
    lowStock,
    bestSellers,
    activeLessons,
  ] = await Promise.all([
    earningsBetween(me, thisMonthStart, nextMonthStart),
    earningsBetween(me, lastMonthStart, thisMonthStart),
    Order.aggregate([{ $match: { craftsperson: me } }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.countDocuments({ craftsperson: me, status: "Pending" }),
    Booking.find({ craftsperson: me, status: "Confirmed", "slot.date": { $gte: today } })
      .populate("lesson", "title")
      .populate("learner", "name")
      .sort({ "slot.date": 1 })
      .limit(3),
    Review.aggregate([
      { $match: { craftsperson: me } },
      { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]),
    Review.find({ craftsperson: me }).populate("learner", "name").sort({ createdAt: -1 }).limit(2),
    Product.countDocuments({ craftsperson: me, isActive: true }),
    Product.find({ craftsperson: me, isActive: true, stock: { $lte: LOW_STOCK } }).sort({ stock: 1 }).limit(5),
    Order.aggregate([
      { $match: { craftsperson: me, status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", name: { $last: "$items.name" }, sold: { $sum: "$items.quantity" } } },
      { $sort: { sold: -1, name: 1 } },
      { $limit: 3 },
    ]),
    Lesson.countDocuments({ craftsperson: me, isActive: true }),
  ]);

  const orders = Object.fromEntries(orderStatuses.map((s) => [s._id, s.count]));
  const totalThis = thisMonth.lessons + thisMonth.products;
  const totalLast = lastMonth.lessons + lastMonth.products;

  res.status(200).json({
    success: true,
    data: {
      month: monthKey(now), // e.g. "2026-12"
      earnings: {
        total: totalThis,
        lessons: thisMonth.lessons,
        products: thisMonth.products,
        delivery: thisMonth.delivery, // shown for clarity, not part of total
        lastMonth: totalLast,
        // null when there was nothing last month (no fair percentage)
        changePercent: totalLast > 0 ? Math.round(((totalThis - totalLast) / totalLast) * 100) : null,
      },
      orders: {
        toPrepare: (orders.new || 0) + (orders.preparing || 0),
        onTheWay: (orders.shipped || 0) + (orders.ready || 0),
        delivered: orders.delivered || 0,
      },
      bookings: {
        pendingRequests,
        upcoming: upcoming.map((b) => ({
          id: b.id,
          lesson: b.lesson?.title || "Lesson",
          learner: b.learner?.name || "Learner",
          date: b.slot.date,
          time: b.slot.time,
        })),
      },
      rating: {
        average: ratingStats[0] ? Math.round(ratingStats[0].average * 10) / 10 : 0,
        count: ratingStats[0]?.count || 0,
        latest: latestReviews.map((r) => ({
          id: r.id,
          learner: r.learner?.name || "Learner",
          rating: r.rating,
          comment: r.comment,
        })),
      },
      products: {
        active: activeProducts,
        lowStock: lowStock.map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
        bestSellers: bestSellers.map((p) => ({ id: String(p._id), name: p.name, sold: p.sold })),
      },
      lessons: { active: activeLessons },
    },
  });
}

// ---------------------------------------------------------------------------
// GET /api/dashboard/craftsperson/products
// Insights tab: how each product is selling, and which lesson tools learners
// with upcoming bookings will need (so the craftsperson can stock and sell them).

const DAY = 24 * 60 * 60 * 1000;

// Demand label from the last 30 days of sales and the stock left
function demandOf(stock, sold30) {
  if (stock === 0) return "sold-out";
  if (sold30 >= 5 || (sold30 > 0 && stock <= sold30)) return "selling-fast";
  if (sold30 > 0) return "steady";
  return "slow";
}

// A checklist item matches one of my products if it is linked to it,
// or if one name contains the other ("Apron" <-> "Pottery apron")
function findProduct(item, products) {
  if (item.product) return products.find((p) => p.id === String(item.product)) || null;
  const name = item.name.trim().toLowerCase();
  return (
    products.find((p) => p.name.toLowerCase() === name) ||
    products.find((p) => p.name.toLowerCase().includes(name) || name.includes(p.name.toLowerCase())) ||
    null
  );
}

export async function productInsights(req, res) {
  const me = new mongoose.Types.ObjectId(req.user.id);
  const since30 = new Date(Date.now() - 30 * DAY);
  const today = dayKey(new Date());

  const [products, sales, upcomingByLesson] = await Promise.all([
    Product.find({ craftsperson: me, isActive: true }).sort({ name: 1 }),
    // Units and money per product, from orders that were not cancelled
    Order.aggregate([
      { $match: { craftsperson: me, status: { $ne: "cancelled" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          sold: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          sold30: { $sum: { $cond: [{ $gte: ["$createdAt", since30] }, "$items.quantity", 0] } },
        },
      },
    ]),
    // Learners booked into my lessons from today on
    Booking.aggregate([
      { $match: { craftsperson: me, status: { $in: ["Pending", "Confirmed"] }, "slot.date": { $gte: today } } },
      { $group: { _id: "$lesson", learners: { $sum: 1 } } },
    ]),
  ]);

  const salesById = Object.fromEntries(sales.map((s) => [String(s._id), s]));

  const productRows = products.map((p) => {
    const s = salesById[p.id] || { sold: 0, revenue: 0, sold30: 0 };
    return {
      id: p.id,
      name: p.name,
      price: p.price,
      stock: p.stock,
      sold: s.sold,
      sold30: s.sold30,
      revenue: s.revenue,
      demand: demandOf(p.stock, s.sold30),
      // Rough days of stock left at the last 30 days' pace (null = no recent sales)
      daysLeft: s.sold30 > 0 && p.stock > 0 ? Math.round(p.stock / (s.sold30 / 30)) : null,
    };
  });

  // Tools in demand: add up the "what to buy" items of upcoming lessons
  const lessons = await Lesson.find({ _id: { $in: upcomingByLesson.map((l) => l._id) } }, "title checklist");
  const learnersByLesson = Object.fromEntries(upcomingByLesson.map((l) => [String(l._id), l.learners]));
  const tools = new Map();
  for (const lesson of lessons) {
    const learners = learnersByLesson[lesson.id] || 0;
    for (const item of lesson.checklist) {
      if (item.provided) continue; // the craftsperson brings it, learners don't buy it
      const product = findProduct(item, products);
      const key = product ? `p:${product.id}` : `n:${item.name.trim().toLowerCase()}`;
      const tool = tools.get(key) || {
        name: product ? product.name : item.name,
        needed: 0,
        lessons: [],
        product: product ? { id: product.id, stock: product.stock, price: product.price } : null,
      };
      tool.needed += learners;
      if (!tool.lessons.includes(lesson.title)) tool.lessons.push(lesson.title);
      tools.set(key, tool);
    }
  }

  const toolRows = [...tools.values()]
    .map((t) => ({
      ...t,
      // "enough" | "short" (sell it but not enough stock) | "not-sold" (an idea for a new product)
      status: !t.product ? "not-sold" : t.product.stock >= t.needed ? "enough" : "short",
      shortBy: t.product ? Math.max(t.needed - t.product.stock, 0) : null,
    }))
    .sort((a, b) => b.needed - a.needed || a.name.localeCompare(b.name));

  res.status(200).json({
    success: true,
    data: {
      summary: {
        products: productRows.length,
        unitsSold: productRows.reduce((sum, p) => sum + p.sold, 0),
        revenue: productRows.reduce((sum, p) => sum + p.revenue, 0),
        soldOut: productRows.filter((p) => p.stock === 0).length,
      },
      products: productRows.sort((a, b) => b.sold30 - a.sold30 || b.sold - a.sold || a.name.localeCompare(b.name)),
      upcomingLearners: upcomingByLesson.reduce((sum, l) => sum + l.learners, 0),
      tools: toolRows,
    },
  });
}
