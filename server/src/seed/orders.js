// Owner: Hawra. Demo orders (one order per craftsperson)
import { Order } from "../models/index.js";
import { DELIVERY_FEE } from "../models/Order.js";

const dammamAddress = { city: "Dammam", district: "Al Faisaliyah", street: "King Saud St", building: "2207" };

// Returns { o1, o2, o3 }
export async function seedOrders({ create, users, products }) {
  const item = (product, quantity) => ({ product: product._id, name: product.name, price: product.price, quantity });
  const order = (key, learner, craftsperson, items, method, address, paymentMethod, status, paymentStatus) => {
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shipping = method === "delivery" ? DELIVERY_FEE : 0;
    return {
      key,
      learner: learner._id,
      craftsperson: craftsperson._id,
      items,
      subtotal,
      shipping,
      total: subtotal + shipping,
      method,
      address,
      paymentMethod,
      status,
      paymentStatus,
    };
  };

  const orders = [
    order("o1", users.sara, users.noura, [item(products.vase, 1)], "delivery", dammamAddress, "Card", "new", "paid"),
    order("o2", users.fatima, users.noura, [item(products.bowl, 2)], "pickup", undefined, "Apple Pay", "preparing", "paid"),
    order("o3", users.sara, users.lina, [item(products.yarn, 1)], "delivery", dammamAddress, "Card", "shipped", "paid"),
  ];

  const docs = await create(Order, orders.map(({ key, ...rest }) => rest));
  return Object.fromEntries(orders.map((o, i) => [o.key, docs[i]]));
}
