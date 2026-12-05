// Owner: Hawra
// Shared rules for a lesson's "what to bring" items (lesson page, checklist, booking success).

// Status of one item: provided by the teacher, sold in the shop, out of stock, or not sold here.
export function itemStatus(item) {
  if (item.provided) return { label: "Provided", tone: "provided" };
  if (item.product && item.product.stock > 0) {
    return { label: `In the shop · ${item.product.price} SAR`, tone: "shop" };
  }
  if (item.product) return { label: "Out of stock", tone: "out" };
  return { label: "Not sold on Anamil", tone: "none" };
}

// Items the learner can buy now, and their total price.
export function shopSummary(items = []) {
  const buyable = items.filter((item) => !item.provided && item.product && item.product.stock > 0);
  return { count: buyable.length, total: buyable.reduce((sum, item) => sum + item.product.price, 0) };
}

export const statusTone = {
  provided: "bg-green-100 text-green-700",
  shop: "bg-blush text-clay",
  out: "bg-red-50 text-red-700",
  none: "bg-cream text-muted",
};
