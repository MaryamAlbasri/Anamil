import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../../api/client";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

const CHECKOUT_KEY = "anamil-checkout";
const DELIVERY_FEE = 25; // per craftsperson order, same as the server

const addressFields = [
  { key: "city", label: "City" },
  { key: "district", label: "District" },
  { key: "street", label: "Street" },
  { key: "building", label: "Building no." },
];

const deliveryMethods = [
  { id: "pickup", label: "Pickup from craftsperson", description: "Free · Al Olaya, Riyadh" },
  { id: "delivery", label: "Delivery", description: "25 SAR per seller · 2–4 days" },
];

// Turns the API cart ({ items: [{ product, quantity }] }) into simple rows for this page.
const toRows = (cart) =>
  (cart?.items || []).map(({ product, quantity }) => ({
    id: product.id || product._id,
    name: product.name,
    craftspersonId: product.craftsperson?._id || product.craftsperson,
    craftsperson: product.craftsperson?.name || "",
    image: product.images?.[0] || "/images/pottery.png",
    price: product.price,
    stock: product.stock,
    quantity,
  }));

function Cart() {
  const navigate = useNavigate();

  // Cart from the API: GET /api/cart (saved on the learner's account)
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [deliveryMethod, setDeliveryMethod] = useState("delivery");
  const [address, setAddress] = useState({ city: "Riyadh", district: "Al Malqa", street: "Anas Bin Malik Rd", building: "4521" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [stockWarnings, setStockWarnings] = useState({});
  const [generalError, setGeneralError] = useState("");

  useEffect(() => {
    api
      .get("/cart")
      .then((cart) => setItems(toRows(cart)))
      .catch((err) => setLoadError(err.status === 401 ? "Please log in to see your cart." : err.message))
      .finally(() => setLoading(false));
  }, []);

  // PATCH /api/cart/items/:productId
  const changeQuantity = async (id, amount) => {
    const item = items.find((i) => i.id === id);
    const quantity = item.quantity + amount;
    if (quantity < 1) return;

    setBusyId(id);
    setGeneralError("");
    try {
      const cart = await api.patch(`/cart/items/${id}`, { quantity });
      setItems(toRows(cart));
      setStockWarnings((previous) => ({ ...previous, [id]: "" }));
    } catch (err) {
      if (err.status === 409) setStockWarnings((previous) => ({ ...previous, [id]: err.message }));
      else setGeneralError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  // DELETE /api/cart/items/:productId
  const removeItem = async (id) => {
    setBusyId(id);
    setGeneralError("");
    try {
      const cart = await api.delete(`/cart/items/${id}`);
      setItems(toRows(cart));
      window.dispatchEvent(new Event("anamil:cart-changed")); // update the cart badge
    } catch (err) {
      setGeneralError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const sellers = new Set(items.map((item) => String(item.craftspersonId))).size;
  const shipping = deliveryMethod === "delivery" ? sellers * DELIVERY_FEE : 0;
  const total = subtotal + shipping;

  const updateAddress = (field, value) => {
    setAddress((previous) => ({ ...previous, [field]: value }));
    setFieldErrors((previous) => ({ ...previous, [field]: "" }));
  };

  // The order is created on the payment page (POST /api/orders/checkout).
  const handleCheckout = () => {
    setGeneralError("");
    if (items.length === 0) {
      setGeneralError("Your cart is empty.");
      return;
    }

    const errors = {};
    if (deliveryMethod === "delivery") {
      addressFields.forEach(({ key, label }) => {
        if (!address[key].trim()) errors[key] = `${label} is required`;
      });
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const order = {
      items,
      deliveryMethod,
      address: deliveryMethod === "delivery" ? address : null,
      subtotal,
      shipping,
      total,
    };
    sessionStorage.setItem("pendingOrder", JSON.stringify(order));
    sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(order));
    navigate("/checkout/payment");
  };

  if (loading || loadError) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[70vh] items-center justify-center bg-cream px-6 py-12 text-center">
          <div>
            <h1 className="font-serif text-4xl italic text-ink">{loading ? "Loading your cart..." : "Cart not available"}</h1>
            {loadError && <p className="mt-3 text-muted">{loadError}</p>}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-cream px-6 py-10">
        <div className="mx-auto max-w-6xl">
          <h1 className="mb-7 font-serif text-4xl italic text-ink">Your cart</h1>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Items */}
            <section className="space-y-4 lg:col-span-2">
              {items.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center">
                  <h2 className="text-xl font-medium text-ink">Your cart is empty</h2>
                  <Link to="/browse" className="mt-4 inline-block rounded-full bg-clay px-6 py-3 text-sm font-medium text-white">
                    Browse hobbies
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <article
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-white p-5 ${
                      stockWarnings[item.id] ? "border-red-400" : "border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <img src={item.image} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
                      <div>
                        <h2 className="font-medium text-ink">{item.name}</h2>
                        {item.craftsperson && <p className="mt-1 text-sm text-muted">Sold by {item.craftsperson}</p>}
                        {stockWarnings[item.id] && (
                          <p role="alert" className="mt-2 text-sm text-red-600">{stockWarnings[item.id]}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center rounded-full bg-cream">
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, -1)}
                          disabled={busyId === item.id || item.quantity <= 1}
                          className="px-3 py-2 text-ink disabled:opacity-30"
                        >
                          −
                        </button>
                        <span className="min-w-7 text-center text-sm text-ink">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeQuantity(item.id, 1)}
                          disabled={busyId === item.id || item.quantity >= item.stock}
                          className="px-3 py-2 text-ink disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-medium text-ink">{item.price} SAR</span>
                      <button type="button" onClick={() => removeItem(item.id)} disabled={busyId === item.id} className="text-sm text-muted hover:text-red-600 disabled:opacity-40">
                        Remove
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>

            {/* Summary */}
            <aside className="h-fit rounded-3xl bg-white p-6">
              <h2 className="mb-4 text-lg font-medium text-ink">Delivery method</h2>

              <div className="space-y-3">
                {deliveryMethods.map((method) => (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${
                      deliveryMethod === method.id ? "border-clay bg-cream" : "border-blush"
                    }`}
                  >
                    <input
                      type="radio"
                      name="deliveryMethod"
                      checked={deliveryMethod === method.id}
                      onChange={() => {
                        setDeliveryMethod(method.id);
                        setFieldErrors({});
                      }}
                      className="mt-1 accent-clay"
                    />
                    <span>
                      <span className="block font-medium text-ink">{method.label}</span>
                      <span className="text-xs text-muted">{method.description}</span>
                    </span>
                  </label>
                ))}
              </div>

              {deliveryMethod === "delivery" && (
                <div className="mt-6 space-y-3">
                  <h3 className="font-medium text-ink">Delivery address</h3>
                  {addressFields.map(({ key, label }) => (
                    <label key={key} className="block text-sm">
                      <span className="mb-1 block text-muted">{label}</span>
                      <input
                        type="text"
                        value={address[key]}
                        placeholder={`Enter ${label.toLowerCase()}`}
                        onChange={(event) => updateAddress(key, event.target.value)}
                        className={`w-full rounded-2xl border p-3 outline-none focus:border-clay ${
                          fieldErrors[key] ? "border-red-500" : "border-blush"
                        }`}
                      />
                      {fieldErrors[key] && <span className="mt-1 block text-xs text-red-600">{fieldErrors[key]}</span>}
                    </label>
                  ))}
                </div>
              )}

              <div className="mt-6 space-y-3 border-t border-blush pt-5 text-sm text-ink">
                <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{subtotal} SAR</span></div>
                <div className="flex justify-between"><span className="text-muted">Delivery</span><span>{shipping} SAR</span></div>
                <div className="flex justify-between border-t border-blush pt-3 text-lg font-medium">
                  <span>Total</span><span className="text-clay">{total} SAR</span>
                </div>
              </div>

              {generalError && <p className="mt-4 text-sm text-red-600">{generalError}</p>}

              <button
                type="button"
                onClick={handleCheckout}
                disabled={items.length === 0}
                className="mt-5 w-full rounded-full bg-clay py-3 font-medium text-white hover:opacity-90 disabled:opacity-40"
              >
                Continue to payment
              </button>
              <p className="mt-3 text-center text-xs text-muted">Demo only. No real payment is taken.</p>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Cart;