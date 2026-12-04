import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Sidebar from '../../components/Sidebar'
import { adminLinks } from './AdminVerification'
import { api } from '../../api/client'

function StatCard({ label, value, note, to }) {
  const content = (
    <>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-4xl font-light text-ink">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </>
  )
  return to ? (
    <Link to={to} className="rounded-2xl border border-cream bg-white p-5 transition hover:shadow-md">{content}</Link>
  ) : (
    <div className="rounded-2xl border border-cream bg-white p-5">{content}</div>
  )
}

export default function AdminOverview() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  // GET /api/dashboard/admin
  useEffect(() => {
    api.get('/dashboard/admin')
      .then(setStats)
      .catch((err) => setError(err.status === 401 || err.status === 403 ? 'Please log in as an admin to see this page.' : err.message))
  }, [])

  const monthName = stats
    ? new Date(`${stats.thisMonth.month}-01T12:00:00`).toLocaleString('en', { month: 'long', year: 'numeric' })
    : ''

  return (
    <div className="md:flex">
      <Sidebar title="ADMIN" links={adminLinks} />
      <main className="flex-1 bg-cream/40 p-6 md:p-10">
        <h1 className="text-3xl font-light text-ink">Overview</h1>
        <p className="mt-2 text-muted">What needs your attention, and how Anamil is doing this month.</p>

        {error ? (
          <p className="mt-8 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        ) : !stats ? (
          <p className="mt-8 text-muted">Loading…</p>
        ) : (
          <>
            <h2 className="mt-8 text-sm font-medium uppercase tracking-wide text-muted">Needs attention</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard label="Pending verifications" value={stats.pendingVerifications} note="Craftspeople waiting for approval" to="/admin/verification" />
              <StatCard label="Open reports" value={stats.openReports} note="Reported profiles, products and reviews" to="/admin/reports" />
              <StatCard label="Suspended accounts" value={stats.users.suspended} />
            </div>

            <h2 className="mt-8 text-sm font-medium uppercase tracking-wide text-muted">{monthName}</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <StatCard label="Lesson bookings" value={stats.thisMonth.bookings} note="Not cancelled or declined" />
              <StatCard label="Shop orders" value={stats.thisMonth.orders} note="Not cancelled" />
              <StatCard label="Sales" value={`${stats.thisMonth.sales} SAR`} note="Paid lessons and orders" />
            </div>

            <h2 className="mt-8 text-sm font-medium uppercase tracking-wide text-muted">Community</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Learners" value={stats.users.learners} />
              <StatCard label="Craftspeople" value={stats.users.craftspeople} />
              <StatCard label="Crafts" value={stats.crafts.active} note={stats.crafts.hidden ? `${stats.crafts.hidden} hidden` : 'All visible'} to="/admin/crafts" />
              <StatCard label="Admins" value={stats.users.admins} />
            </div>

            {stats.latestReports.length > 0 && (
              <>
                <h2 className="mt-8 text-sm font-medium uppercase tracking-wide text-muted">Latest reports</h2>
                <ul className="mt-3 space-y-3">
                  {stats.latestReports.map((r) => (
                    <li key={r.id} className="rounded-2xl border border-cream bg-white p-4">
                      <p className="font-medium text-ink">
                        {r.userName} <span className="ml-2 rounded-full bg-cream px-3 py-1 text-xs">{r.targetType}</span>
                      </p>
                      <p className="mt-1 text-sm text-muted">{r.reason}</p>
                    </li>
                  ))}
                </ul>
                <Link to="/admin/reports" className="mt-3 inline-block text-sm text-clay underline">See all reports</Link>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
