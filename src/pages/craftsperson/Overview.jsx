import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CraftspersonLayout from '../../components/CraftspersonLayout'
import { api } from '../../api/client'

// Craftsperson Overview tab: like a shop owner's dashboard (e.g. Salla),
// the craftsperson sees her own earnings, orders, bookings and rating.
// Data: GET /api/dashboard/craftsperson

function StatCard({ label, value, note, noteClass = 'text-muted', to }) {
  const content = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-light text-ink sm:text-3xl">{value}</p>
      {note && <p className={`mt-1 text-xs ${noteClass}`}>{note}</p>}
    </>
  )
  return to ? (
    <Link to={to} className="rounded-2xl bg-white p-5 shadow-sm transition hover:shadow-md">{content}</Link>
  ) : (
    <div className="rounded-2xl bg-white p-5 shadow-sm">{content}</div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-base font-medium text-ink">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  )
}

function Row({ left, right, rightClass = 'text-ink' }) {
  return (
    <div className="flex justify-between gap-4 border-t border-cream py-2 text-sm first:border-t-0">
      <span className="text-ink">{left}</span>
      <span className={rightClass}>{right}</span>
    </div>
  )
}

const sar = (n) => `${n.toLocaleString('en')} SAR`

function changeNote(percent) {
  if (percent === null) return { text: 'Nothing to compare with last month', cls: 'text-muted' }
  if (percent >= 0) return { text: `↑ ${percent}% vs last month`, cls: 'text-green-700' }
  return { text: `↓ ${Math.abs(percent)}% vs last month`, cls: 'text-red-700' }
}

const formatDate = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })

export default function Overview() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard/craftsperson')
      .then(setStats)
      .catch((err) =>
        setError(err.status === 401 || err.status === 403 ? 'Please log in as a craftsperson to see this page.' : err.message)
      )
  }, [])

  const monthName = stats
    ? new Date(`${stats.month}-01T12:00:00`).toLocaleString('en', { month: 'long', year: 'numeric' })
    : ''

  return (
    <CraftspersonLayout>
      <main className="min-h-screen bg-cream px-4 py-10 text-ink">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-serif text-4xl text-clay">Overview</h1>
          <p className="mb-8 mt-2 text-sm text-muted">
            {monthName ? `How your lessons and shop are doing in ${monthName}.` : 'How your lessons and shop are doing.'}
          </p>

          {error ? (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          ) : !stats ? (
            <p className="text-muted">Loading…</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                  label="Earnings this month"
                  value={sar(stats.earnings.total)}
                  note={changeNote(stats.earnings.changePercent).text}
                  noteClass={changeNote(stats.earnings.changePercent).cls}
                />
                <StatCard
                  label="Orders to prepare"
                  value={stats.orders.toPrepare}
                  note={`${stats.orders.onTheWay} on the way · ${stats.orders.delivered} delivered`}
                  to="/dashboard/orders"
                />
                <StatCard
                  label="Booking requests"
                  value={stats.bookings.pendingRequests}
                  note={stats.bookings.pendingRequests ? 'Waiting for your answer' : 'All answered'}
                  noteClass={stats.bookings.pendingRequests ? 'text-clay' : 'text-muted'}
                  to="/dashboard/bookings"
                />
                <StatCard
                  label="Rating"
                  value={stats.rating.count ? <><span className="text-clay">★</span> {stats.rating.average}</> : '—'}
                  note={stats.rating.count ? `${stats.rating.count} review${stats.rating.count === 1 ? '' : 's'}` : 'No reviews yet'}
                />
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <Panel title="Where the money came from">
                  <Row left="Lessons" right={sar(stats.earnings.lessons)} />
                  <Row left="Products" right={sar(stats.earnings.products)} />
                  <Row
                    left="Delivery fees (not included)"
                    right={sar(stats.earnings.delivery)}
                    rightClass="text-muted"
                  />
                  <p className="mt-2 text-xs text-muted">Only paid bookings and orders are counted.</p>
                </Panel>

                <Panel title="Coming up">
                  {stats.bookings.upcoming.length === 0 ? (
                    <p className="text-sm text-muted">No confirmed lessons coming up.</p>
                  ) : (
                    stats.bookings.upcoming.map((b) => (
                      <Row key={b.id} left={`${b.lesson} · ${b.learner}`} right={`${formatDate(b.date)}, ${b.time}`} rightClass="text-muted" />
                    ))
                  )}
                </Panel>

                <Panel title="Best sellers">
                  {stats.products.bestSellers.length === 0 ? (
                    <p className="text-sm text-muted">No products sold yet.</p>
                  ) : (
                    stats.products.bestSellers.map((p) => <Row key={p.id} left={p.name} right={`${p.sold} sold`} />)
                  )}
                </Panel>

                <Panel title="Low stock">
                  {stats.products.lowStock.length === 0 ? (
                    <p className="text-sm text-muted">
                      {stats.products.active ? 'All your products have enough stock.' : 'You have no products yet.'}
                    </p>
                  ) : (
                    stats.products.lowStock.map((p) => (
                      <Row key={p.id} left={p.name} right={p.stock === 0 ? 'Sold out' : `Only ${p.stock} left`} rightClass="text-clay" />
                    ))
                  )}
                  <Link to="/dashboard/products" className="mt-2 inline-block text-sm text-clay underline">Manage products</Link>
                </Panel>
              </div>

              {stats.rating.latest.length > 0 && (
                <div className="mt-6">
                  <Panel title="Latest reviews">
                    {stats.rating.latest.map((r) => (
                      <div key={r.id} className="border-t border-cream py-3 text-sm first:border-t-0">
                        <p className="font-medium text-ink">
                          {r.learner} <span className="ml-1 text-clay">{'★'.repeat(r.rating)}</span>
                        </p>
                        <p className="mt-1 text-muted">{r.comment}</p>
                      </div>
                    ))}
                  </Panel>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </CraftspersonLayout>
  )
}
