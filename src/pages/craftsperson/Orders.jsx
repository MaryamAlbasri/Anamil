import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Tag from "../../components/Tag";
import CraftspersonLayout from "../../components/CraftspersonLayout";
import { api } from "../../api/client";

// Owner: Walaa (Phase 4 page). Connected to the orders API by Hawra (Phase 5/6).
// AI Assistance: ChatGPT helped implement the Orders page (W01).
// Claude (Opus 5.5) helped Hawra replace the demo orders with the API (H07).

// Same rules as the server: shipped is for delivery, ready is for pickup.
function getNextStatuses(order) {
  if (order.status === "new") return ["preparing"];
  if (order.status === "preparing") return [order.method === "pickup" ? "ready" : "shipped"];
  if (order.status === "ready" || order.status === "shipped") return ["delivered"];
  return [];
}

function getTagVariant(status) {
  if (status === "delivered" || status === "shipped" || status === "ready") return "success";
  if (status === "preparing") return "pending";
  if (status === "cancelled") return "danger";
  return "default";
}

// Short order number from the database id, e.g. #A1B2C3
const orderNumber = (id) => `#${String(id).slice(-6).toUpperCase()}`;

function formatAddress(address) {
  if (!address) return "";
  return ["building", "street", "district", "city"]
    .map((field) => address[field])
    .filter(Boolean)
    .join(", ");
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api
      .get("/orders/incoming")
      .then((data) => setOrders(data))
      .catch((err) => setError(err.message || "Could not load your orders."))
      .finally(() => setLoading(false));
  }, []);

  function handleStatusSelection(id, value) {
    setSelectedStatuses((previous) => ({ ...previous, [id]: value }));
  }

  async function updateOrderStatus(id) {
    const order = orders.find((item) => item.id === id);
    if (!order) return;

    const newStatus = selectedStatuses[id];
    if (!getNextStatuses(order).includes(newStatus)) {
      setMessage("Please select a valid next status.");
      return;
    }

    setSavingId(id);
    setMessage("");
    try {
      const saved = await api.patch(`/orders/${id}/status`, { status: newStatus });
      // Keep the learner name we already have (the PATCH response is not populated)
      setOrders((previous) =>
        previous.map((item) => (item.id === id ? { ...item, status: saved.status } : item))
      );
      setSelectedStatuses((previous) => ({ ...previous, [id]: "" }));
      setMessage(`Order ${orderNumber(id)} updated to ${newStatus}.`);
    } catch (err) {
      setMessage(err.message || "Could not update the order. Please try again.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <CraftspersonLayout>

      <main className="min-h-screen flex-1 bg-cream px-4 py-10 text-ink">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-serif text-4xl text-clay">Manage Orders</h1>
          <p className="mb-8 mt-2 text-sm text-muted">Track and update orders for your handmade products.</p>

          {message && (
            <p role="status" className="mb-6 rounded-lg bg-blush p-4 text-sm">{message}</p>
          )}

          {loading && <p className="text-muted">Loading your orders...</p>}

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
          )}

          {!loading && !error && (
            <>
              <div className="mb-6 grid gap-4 sm:grid-cols-3">
                {[
                  { label: "New", statuses: ["new"] },
                  { label: "In progress", statuses: ["preparing", "ready", "shipped"] },
                  { label: "Delivered", statuses: ["delivered"] },
                ].map((card) => (
                  <div key={card.label} className="rounded-xl bg-white p-5 shadow-sm">
                    <p className="text-sm text-muted">{card.label}</p>
                    <p className="mt-2 text-3xl font-semibold">
                      {orders.filter((order) => card.statuses.includes(order.status)).length}
                    </p>
                  </div>
                ))}
              </div>

              {orders.length === 0 && (
                <p className="rounded-2xl bg-white p-6 text-muted shadow-sm">No orders yet.</p>
              )}

              <div className="space-y-5">
                {orders.map((order) => {
                  const nextStatuses = getNextStatuses(order);

                  return (
                    <article key={order.id} className="rounded-2xl bg-white p-6 shadow-sm">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-semibold">Order {orderNumber(order.id)}</h2>
                        <Tag variant={getTagVariant(order.status)}>{order.status}</Tag>
                      </div>

                      <div className="space-y-3 text-sm">
                        <p><strong>Learner:</strong> {order.learner?.name || "Learner"}</p>
                        <p><strong>Date:</strong> {new Date(order.createdAt).toLocaleDateString("en-GB")}</p>
                        <div>
                          <strong>Products:</strong>
                          <ul className="mt-1 list-disc pl-5">
                            {order.items.map((item) => (
                              <li key={item.product}>
                                {item.name} × {item.quantity} ({item.price * item.quantity} SAR)
                              </li>
                            ))}
                          </ul>
                        </div>
                        <p><strong>Total:</strong> {order.total} SAR</p>
                        <p><strong>Delivery method:</strong> <span className="capitalize">{order.method}</span></p>
                        {order.method === "delivery" && <p><strong>Address:</strong> {formatAddress(order.address)}</p>}
                      </div>

                      <div className="mt-6 border-t border-gray-200 pt-5">
                        {nextStatuses.length > 0 ? (
                          <div className="flex flex-wrap items-end gap-3">
                            <div className="min-w-48 flex-1 space-y-2">
                              <label htmlFor={`status-${order.id}`} className="anamil-input-label">
                                Update order status
                              </label>
                              <select
                                id={`status-${order.id}`}
                                value={selectedStatuses[order.id] || ""}
                                onChange={(event) => handleStatusSelection(order.id, event.target.value)}
                                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3.5 text-base text-ink outline-none focus:border-clay"
                              >
                                <option value="">Select next status</option>
                                {nextStatuses.map((status) => (
                                  <option key={status} value={status}>
                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <Button
                              type="button"
                              disabled={!selectedStatuses[order.id] || savingId === order.id}
                              onClick={() => updateOrderStatus(order.id)}
                            >
                              {savingId === order.id ? "Saving..." : "Update Status"}
                            </Button>
                          </div>
                        ) : (
                          <p className="font-medium text-clay">
                            {order.status === "cancelled" ? "Order cancelled." : "Order completed — no further updates."}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>
    </CraftspersonLayout>
  );
}
