// Owner: Hawra. Demo orders (one order per craftsperson)
import { Order } from "../models/index.js";

// Returns { o1, o2, o3 }
export async function seedOrders({ create, users, products }) {
  const item = (product, quantity) => ({ product: product._id, name: product.name, price: product.price, quantity });
  const order = (key, learner, craftsperson, items, method, address, status, paymentStatus) => ({
    key,
    learner: learner._id,
    craftsperson: craftsperson._id,
    items,
    total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    method,
    address,
    status,
    paymentStatus,
  });

  const orders = [
    order("o1", users.sara, users.noura, [item(products.vase, 1)], "delivery", "Dammam, Saudi Arabia", "new", "paid"),
    order("o2", users.fatima, users.noura, [item(products.bowl, 2)], "pickup", "", "preparing", "paid"),
    order("o3", users.sara, users.lina, [item(products.yarn, 1)], "delivery", "Dammam, Saudi Arabia", "shipped", "paid"),
  ];

  const docs = await create(Order, orders.map(({ key, ...rest }) => rest));
  return Object.fromEntries(orders.map((o, i) => [o.key, docs[i]]));
}
