import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

function WhatToBuy() {
  const { id } = useParams();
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

  const readyCount = starterItems.filter((item) => checkedItems.includes(item.id)).length;
  const progress = starterItems.length ? (readyCount / starterItems.length) * 100 : 0;

  // Items the learner still needs to buy (not checked and not provided)
  const missingTotal = starterItems
    .filter((item) => !checkedItems.includes(item.id) && !item.provided)
    .reduce((sum, item) => sum + item.price, 0);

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
              const checked = checkedItems.includes(item.id);

              return (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4 transition ${
                    checked ? "border-clay" : "border-transparent"
                  }`}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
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
                        <span className="text-sm text-ink">~{item.price} SAR</span>
                        {item.product && (
                          <span className="text-xs text-clay" title="Shop link coming soon">
                            View in shop
                          </span>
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

          {/* Actions */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/cart"
              className="flex-1 rounded-full bg-clay px-5 py-3 text-center font-medium text-white hover:opacity-90"
            >
              Add missing items to cart · {missingTotal} SAR
            </Link>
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