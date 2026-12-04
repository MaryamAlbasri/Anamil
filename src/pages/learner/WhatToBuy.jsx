import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

function WhatToBuy() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState("");
  const storageKey = `anamil-starter-checklist-${id}`;

  // Lesson and its checklist from the API: GET /api/lessons/:id
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Ticked items are remembered on this device for this lesson
  const [checkedItems, setCheckedItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/lessons/${id}`)
      .then((data) => !cancelled && setLesson(data))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const starterItems = lesson?.checklist || [];
  // Each checklist item needs its own key. Items from the API have "_id" (not "id"),
  // so without this every item had the same undefined key and ticking one ticked all.
  const itemKey = (item) => String(item._id || item.id || item.name);

  const toggleItem = (itemId) => {
    const nextItems = checkedItems.includes(itemId)
      ? checkedItems.filter((x) => x !== itemId)
      : [...checkedItems, itemId];
    setCheckedItems(nextItems);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextItems));
    } catch {
      // Storage unavailable: the ticks still work until the page is closed
    }
  };

  const readyCount = starterItems.filter((item) => checkedItems.includes(itemKey(item))).length;
  const progress = starterItems.length ? (readyCount / starterItems.length) * 100 : 0;

  // Items the learner still needs to buy (not checked and not provided)
  const missingItems = starterItems.filter((item) => !checkedItems.includes(itemKey(item)) && !item.provided);
  // Only items linked to an in-stock shop product can go in the cart
  const canBuy = (item) => item.product && item.product.stock > 0;
  const buyableItems = missingItems.filter(canBuy);
  const missingTotal = buyableItems.reduce((sum, item) => sum + item.product.price, 0);

  // POST /api/cart/items for each missing item sold on Anamil, then open the cart
  const addMissingToCart = async () => {
    setAdding(true);
    setAddError("");
    const failed = [];
    for (const item of buyableItems) {
      try {
        await api.post("/cart/items", { productId: item.product.id, quantity: 1 });
      } catch (err) {
        failed.push(`${item.name}: ${err.message}`);
      }
    }
    setAdding(false);
    if (failed.length > 0 && failed.length === buyableItems.length) {
      setAddError(failed.join(" · "));
      return;
    }
    navigate("/cart");
  };

  const booking = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("pendingBooking") || "null");
    } catch {
      return null;
    }
  })();

  const displayDate = booking?.date
    ? new Date(`${booking.date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "Date to be confirmed";

  if (loading || error || !lesson) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[70vh] items-center justify-center bg-cream px-6 py-12 text-center">
          <div>
            <h1 className="font-serif text-4xl italic text-ink">
              {loading ? "Loading checklist..." : "Checklist not available"}
            </h1>
            {error && <p className="mt-3 text-muted">{error}</p>}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const craftName = lesson.craft?.name?.toLowerCase() || "first";

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-cream px-6 py-10">
        <div className="mx-auto max-w-3xl">
          <Link to={`/lessons/${id}`} className="text-sm text-muted hover:text-clay">
            ← Back to lesson
          </Link>

          <h1 className="mt-6 font-serif text-4xl italic text-ink">
            Before your first <span className="text-clay">{craftName}</span> lesson
          </h1>
          <p className="mt-2 text-sm text-muted">
            {lesson.title} · {displayDate} with {lesson.craftsperson?.name}
          </p>

          {/* Progress */}
          <div className="my-6">
            <p className="mb-2 text-sm font-medium text-ink">
              {readyCount} of {starterItems.length} items ready
            </p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-blush">
              <div className="h-full rounded-full bg-clay transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>

          {/* Checklist */}
          {starterItems.length === 0 && (
            <p className="rounded-2xl bg-white p-4 text-sm text-muted">Nothing to buy for this lesson.</p>
          )}
          <div className="space-y-3">
            {starterItems.map((item) => {
              const checked = checkedItems.includes(itemKey(item));

              return (
                <div
                  key={itemKey(item)}
                  className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4 transition ${
                    checked ? "border-clay" : "border-transparent"
                  }`}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(itemKey(item))}
                      className="h-5 w-5 shrink-0 accent-clay"
                    />
                    <span className="min-w-0">
                      <span className={`block font-medium ${checked ? "text-muted line-through" : "text-ink"}`}>
                        {item.name}
                      </span>
                      <span className="block text-xs text-muted">{item.description}</span>
                    </span>
                  </label>

                  <div className="ml-auto flex items-center gap-3">
                    {item.provided ? (
                      <span className="rounded-full bg-blush px-3 py-1 text-xs text-clay">Provided</span>
                    ) : (
                      <>
                        <span className="text-sm text-ink">~{item.product?.price ?? item.price} SAR</span>
                        {!item.product ? (
                          <span className="text-xs text-muted">Not sold on Anamil</span>
                        ) : item.product.stock > 0 ? (
                          <span className="text-xs text-clay">In the shop</span>
                        ) : (
                          <span className="text-xs text-red-600">Out of stock</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-5 text-xs text-muted">
            Tick the items you already have. Prices are approximate and set by the craftsperson.
          </p>

          {addError && (
            <p role="alert" className="mt-4 rounded-2xl bg-red-50 p-3 text-sm text-red-700">{addError}</p>
          )}

          {/* Actions */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={addMissingToCart}
              disabled={adding || buyableItems.length === 0}
              className="flex-1 rounded-full bg-clay px-5 py-3 text-center font-medium text-white hover:opacity-90 disabled:opacity-40"
            >
              {adding
                ? "Adding to cart..."
                : buyableItems.length === 0
                ? "Nothing to add from the shop"
                : `Add ${buyableItems.length} missing item${buyableItems.length > 1 ? "s" : ""} to cart · ${missingTotal} SAR`}
            </button>
            <Link
              to={`/lessons/${id}`}
              className="flex-1 rounded-full border border-ink px-5 py-3 text-center font-medium text-ink hover:bg-white"
            >
              Back to lesson details
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

export default WhatToBuy;