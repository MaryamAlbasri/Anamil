import { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import { adminLinks } from './AdminVerification'
import { api } from '../../api/client'

const typeLabels = { Profile: 'Profile', Lesson: 'Lesson', Product: 'Product listing', Review: 'Review' }

export default function AdminReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [suspending, setSuspending] = useState(null)
  const [log, setLog] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)

  // GET /api/admin/reports?status=open
  useEffect(() => {
    api.get('/admin/reports?status=open')
      .then(setReports)
      .catch((err) => setLoadError(err.status === 401 || err.status === 403 ? 'Please log in as an admin to see this page.' : err.message))
      .finally(() => setLoading(false))
  }, [])

  // PATCH /api/admin/reports/:id
  async function decide(report, body, doneMessage) {
    setBusyId(report.id)
    setActionError('')
    try {
      await api.patch(`/admin/reports/${report.id}`, body)
      setReports((list) => list.filter((r) => r.id !== report.id))
      setLog(doneMessage)
      setSuspending(null)
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const userName = (r) => r.user?.name || 'Unknown user'

  return (
    <div className="md:flex">
      <Sidebar title="ADMIN" links={adminLinks} />
      <main className="flex-1 p-6 md:p-10">
        <h1 className="text-3xl font-light text-ink">Reported content</h1>
        {log && <p className="mt-4 rounded-lg bg-cream p-3 text-sm text-ink">✓ {log}</p>}
        {actionError && !suspending && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</p>}

        {loading ? (
          <p className="mt-8 text-muted">Loading reports…</p>
        ) : loadError ? (
          <p className="mt-8 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>
        ) : reports.length === 0 ? (
          <p className="mt-8 text-muted">No open reports.</p>
        ) : (
          <div className="mt-8 space-y-4">
            {reports.map((r) => (
              <div key={r.id} className="flex flex-col gap-4 rounded-2xl border border-cream p-5 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <p className="font-medium text-ink">
                    {userName(r)}
                    <span className="ml-2 rounded-full bg-cream px-3 py-1 text-xs">{typeLabels[r.targetType] || r.targetType}</span>
                    {r.user?.status === 'suspended' && <span className="ml-2 rounded-full bg-red-50 px-3 py-1 text-xs text-red-700">Suspended</span>}
                  </p>
                  {r.target && <p className="mt-1 text-sm text-ink">{r.target}</p>}
                  <p className="mt-1 text-sm text-muted">{r.reason}</p>
                  <p className="mt-1 text-xs text-muted">Reported by {r.reporterName || 'a user'}</p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => decide(r, { status: 'dismissed' }, `Report about ${userName(r)} was dismissed.`)}
                    disabled={busyId === r.id}
                    className="rounded-full border border-ink px-5 py-2 text-sm disabled:opacity-40">Dismiss</button>
                  <button onClick={() => { setSuspending(r); setActionError('') }}
                    disabled={busyId === r.id || r.user?.role === 'admin'}
                    className="rounded-full bg-red-700 px-5 py-2 text-sm text-white disabled:opacity-40">Suspend</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {suspending && (
        <div className="fixed inset-0 flex items-center justify-center bg-clay/50 p-6">
          <div className="w-full max-w-md rounded-2xl bg-white p-8">
            <h2 className="text-xl font-medium text-ink">Suspend {userName(suspending)}?</h2>
            <p className="mt-2 text-muted">They won't be able to log in, teach or sell until an admin restores the account.</p>
            {actionError && <p className="mt-2 text-sm text-red-700">{actionError}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setSuspending(null); setActionError('') }} className="rounded-full border border-ink px-5 py-2 text-sm">Cancel</button>
              <button
                onClick={() => decide(suspending, { status: 'resolved', suspendUser: true }, `${userName(suspending)}'s account was suspended. Action logged.`)}
                disabled={busyId === suspending.id}
                className="rounded-full bg-red-700 px-5 py-2 text-sm text-white disabled:opacity-40">Suspend account</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
