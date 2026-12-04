import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CraftspersonLayout from '../../components/CraftspersonLayout'
import { api } from '../../api/client'

// Craftsperson Insights tab: how each product is selling (like a shop
// owner's product report), and which lesson tools learners with upcoming
// bookings will need, so the craftsperson can stock and sell them.
// Data: GET /api/dashboard/craftsperson/products

const sar = (n) => `${n.toLocaleString('en')} SAR`

const DEMAND = {
  'selling-fast': { label: 'Selling fast', cls: 'bg-green-50 text-green-800' },
  steady: { label: 'Steady', cls: 'bg-cream text-ink' },
  slow: { label: 'Slow', cls: 'bg-cream text-muted' },
  'sold-out': { label: 'Sold out', cls: 'bg-red-50 text-red-700' },
}

function Badge({ demand }) {
  const d = DEMAND[demand]
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${d.cls}`}>{d.label}</span>
}

function StatCard({ label, value, note }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-2xl font-light text-ink sm:text-3xl">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  )
}

function stockNote(p) {
  if (p.stock === 0) return 'Restock to keep selling'
  if (p.daysLeft === null) return `${p.stock} in stock`
  if (p.daysLeft > 60) return `${p.stock} in stock · plenty`
  return `${p.stock} in stock · about ${p.daysLeft} day${p.daysLeft === 1 ? '' : 's'} left`
}

function ToolStatus({ tool }) {
  if (tool.status === 'enough') {
    return <p className="text-sm text-green-800">You have {tool.product.stock} in stock: enough</p>
  }
  if (tool.status === 'short') {
    return (
      <p className="text-sm text-clay">
        {tool.product.stock === 0 ? 'Sold out' : `Only ${tool.product.stock} in stock`}: short by {tool.shortBy}
      </p>
    )
  }
  return <p className="text-sm text-muted">You don't sell this yet. An idea for a new product?</p>
}

export default function Insights() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard/craftsperson/products')
      .then(setData)
      .catch((err) =>
        setError(err.status === 401 || err.status === 403 ? 'Please log in as a craftsperson to see this page.' : err.message)
      )
  }, [])

  return (
    <CraftspersonLayout>
      <main className="px-4 py-10 text-ink">
        <div className="mx-auto max-w-4xl">
          <h1 className="font-serif text-4xl text-clay">Insights</h1>
          <p className="mb-8 mt-2 text-sm text-muted">How your products are selling, and what your learners will need.</p>

          {error ? (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
          ) : !data ? (
            <p className="text-muted">Loading…</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard label="Products" value={data.summary.products} note="In your shop" />
                <StatCard label="Units sold" value={data.summary.unitsSold} note="All time" />
                <StatCard label="Product sales" value={sar(data.summary.revenue)} note="Orders not cancelled" />
                <StatCard label="Sold out" value={data.summary.soldOut} note={data.summary.soldOut ? 'Need restocking' : 'All in stock'} />
              </div>

              {/* Product stats */}
              <section className="mt-8">
                <h2 className="text-lg font-medium text-ink">Product stats</h2>
                <p className="mt-1 text-sm text-muted">Demand is based on the last 30 days.</p>

                {data.products.length === 0 ? (
                  <div className="mt-4 rounded-2xl bg-white p-5 text-sm text-muted shadow-sm">
                    You have no products yet.{' '}
                    <Link to="/dashboard/products" className="text-clay underline">Add your first product</Link>
                  </div>
                ) : (
                  <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm">
                    <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 border-b border-cream px-5 py-3 text-xs uppercase tracking-wide text-muted sm:grid">
                      <span>Product</span>
                      <span>Sold (30 days)</span>
                      <span>Sales</span>
                      <span>Price</span>
                      <span className="w-24">Demand</span>
                    </div>
                    {data.products.map((p) => (
                      <div
                        key={p.id}
                        className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-b border-cream px-5 py-4 last:border-b-0 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-center"
                      >
                        <div>
                          <p className="font-medium text-ink">{p.name}</p>
                          <p className={`text-xs ${p.stock === 0 ? 'text-clay' : 'text-muted'}`}>{stockNote(p)}</p>
                        </div>
                        <div className="sm:hidden"><Badge demand={p.demand} /></div>
                        <p className="text-sm text-ink">
                          <span className="text-muted sm:hidden">Sold: </span>
                          {p.sold30} <span className="text-xs text-muted">({p.sold} total)</span>
                        </p>
                        <p className="text-sm text-ink"><span className="text-muted sm:hidden">Sales: </span>{sar(p.revenue)}</p>
                        <p className="hidden text-sm text-ink sm:block">{sar(p.price)}</p>
                        <div className="hidden w-24 sm:block"><Badge demand={p.demand} /></div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Tools in demand */}
              <section className="mt-10">
                <h2 className="text-lg font-medium text-ink">Tools in demand</h2>
                <p className="mt-1 text-sm text-muted">
                  {data.upcomingLearners
                    ? `${data.upcomingLearners} learner${data.upcomingLearners === 1 ? ' has' : 's have'} upcoming lessons with you. These are the tools on your lessons' "what to buy" lists.`
                    : 'When learners book your lessons, the tools they need to buy will show here.'}
                </p>

                {data.tools.length > 0 && (
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {data.tools.map((t) => (
                      <li key={t.name} className="rounded-2xl bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-medium text-ink">{t.name}</p>
                          <span className="whitespace-nowrap rounded-full bg-blush px-3 py-1 text-xs font-medium text-clay">
                            {t.needed} learner{t.needed === 1 ? '' : 's'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">For: {t.lessons.join(', ')}</p>
                        <div className="mt-3">
                          <ToolStatus tool={t} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {data.tools.some((t) => t.status !== 'enough') && (
                  <Link to="/dashboard/products" className="mt-4 inline-block text-sm text-clay underline">Manage products</Link>
                )}
              </section>
            </>
          )}
        </div>
      </main>
    </CraftspersonLayout>
  )
}
