// Owner: Hawra
// Turns an order from the API into the shape the order pages use.
const capitalize = (text = "") => text.charAt(0).toUpperCase() + text.slice(1);

export function toPageOrder(order) {
  return {
    id: order.id,
    items: (order.items || []).map((item) => ({
      id: item.product,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
    craftspersonName: order.craftsperson?.name || "",
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    deliveryMethod: order.method,
    address: order.address,
    paymentMethod: order.paymentMethod,
    paymentStatus: capitalize(order.paymentStatus),
    status: capitalize(order.status),
    createdAt: order.createdAt,
  };
}

// Checkout can create one order per craftsperson: show them as one confirmation.
export function combineOrders(orders) {
  const pageOrders = orders.map(toPageOrder);
  const first = pageOrders[0];
  return {
    ...first,
    orderIds: pageOrders.map((o) => o.id),
    items: pageOrders.flatMap((o) => o.items),
    subtotal: pageOrders.reduce((sum, o) => sum + o.subtotal, 0),
    shipping: pageOrders.reduce((sum, o) => sum + o.shipping, 0),
    total: pageOrders.reduce((sum, o) => sum + o.total, 0),
  };
}
