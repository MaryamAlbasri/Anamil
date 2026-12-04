import { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import { api } from '../../api/client'

export const adminLinks = [
  { to: '/admin', label: 'Overview', end: true }, // end: only active on /admin itself
  { to: '/admin/verification', label: 'Verification' },
  { to: '/admin/reports', label: 'Reports' },
  { to: '/admin/crafts', label: 'Crafts' },
]

export default function AdminVerification() {
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [rejecting, setRejecting] = useState(null)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)

  // GET /api/admin/verifications: craftspeople waiting for approval
  useEffect(() => {
    api.get('/admin/verifications')
      .then(setPending)
      .catch((err) => setLoadError(err.status === 401 || err.status === 403 ? 'Please log in as an admin to see this page.' : err.message))
      .finally(() => setLoading(false))
  }, [])

  // PATCH /api/admin/verifications/:id
  async function decide(person, status, rejectReason = '') {
    setBusyId(person.id)
    setActionError('')
    try {
      await api.patch(`/admin/verifications/${person.id}`, { status, reason: rejectReason })
      setPending((list) => list.filter((p) => p.id !== person.id))
      setMessage(status === 'approved'
        ? `${person.name} was approved and is now visible to learners.`
        : `${person.name} was rejected. The reason was saved for them.`)
      setRejecting(null)
      setReason('')
    } catch (err) {
      setActionError(err.details?.[0]?.message || err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="md:flex">
      <Sidebar title="ADMIN" links={adminLinks} />
      <main className="flex-1 p-6 md:p-10">
        <h1 className="text-3xl font-light text-ink">Verification requests</h1>
        {message && <p className="mt-4 rounded-lg bg-[#DCE6D4] p-3 text-sm text-[#3F5A3A]">{message}</p>}
        {actionError && !rejecting && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

        {loading ? (
          <p className="mt-8 text-muted">Loading requests…</p>
        ) : loadError ? (
          <p className="mt-8 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>
        ) : pending.length === 0 ? (
          <p className="mt-8 text-muted">No pending requests. 🎉</p>
        ) : (
          <div className="mt-8 space-y-4">
            {pending.map((p) => (
              <div key={p.id} className="flex flex-col gap-4 rounded-2xl border border-cream p-5 sm:flex-row sm:items-center">
                {p.img
                  ? <img src={p.img} alt={p.name} className="h-14 w-14 rounded-full object-cover" />
                  : <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream font-serif text-xl italic text-clay">{p.name.charAt(0)}</div>}
                <div className="flex-1">
                  <p className="font-medium text-ink">{p.name}</p>
                  <p className="text-sm text-muted">{p.craftName} · {p.city}</p>
                  {p.bio && <p className="mt-1 text-sm text-muted">{p.bio}</p>}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => decide(p, 'approved')} disabled={busyId === p.id}
                    className="rounded-full bg-clay px-5 py-2 text-sm text-white disabled:opacity-40">Approve</button>
                  <button onClick={() => { setRejecting(p); setActionError('') }} disabled={busyId === p.id}
                    className="rounded-full border border-ink px-5 py-2 text-sm disabled:opacity-40">Reject</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {rejecting && (
        <div className="fixed inset-0 flex items-center justify-center bg-clay/50 p-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-8">
            <h2 className="text-xl font-medium text-ink">Reject {rejecting.name}?</h2>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for rejection (sent to the craftsperson)"
              className="mt-4 h-28 w-full rounded-xl border border-blush p-3" />
            {actionError && <p className="mt-2 text-sm text-red-700">{actionError}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setRejecting(null); setActionError('') }} className="rounded-full border border-ink px-5 py-2 text-sm">Cancel</button>
              <button onClick={() => decide(rejecting, 'rejected', reason.trim())}
                disabled={reason.trim().length < 5 || busyId === rejecting.id}
                className="rounded-full bg-red-700 px-5 py-2 text-sm text-white disabled:opacity-40">Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
