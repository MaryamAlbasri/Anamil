import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'

// Small "Report" link that opens a form and sends POST /api/reports.
// targetType: "Profile" | "Lesson" | "Product" | "Review"
export default function ReportButton({ targetType, targetId, label = 'Report', className = '' }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [error, setError] = useState('')
  const [needsLogin, setNeedsLogin] = useState(false)

  function close() {
    setOpen(false)
    setReason('')
    setStatus('idle')
    setError('')
    setNeedsLogin(false)
  }

  async function send(e) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      await api.post('/reports', { targetType, targetId, reason: reason.trim() })
      setStatus('sent')
    } catch (err) {
      setNeedsLogin(err.status === 401)
      setError(err.status === 401 ? 'Please log in to report content.' : err.details?.[0]?.message || err.message)
      setStatus('error')
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`text-xs text-muted underline hover:text-red-700 ${className}`}>
        {label}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6" onClick={close}>
          <div className="w-full max-w-md rounded-2xl bg-white p-8" onClick={(e) => e.stopPropagation()}>
            {status === 'sent' ? (
              <>
                <h2 className="text-xl font-medium text-ink">Thank you</h2>
                <p className="mt-3 text-muted">Your report was sent. An admin will review it.</p>
                <button onClick={close} className="mt-6 rounded-full bg-clay px-5 py-2 text-sm text-white">Close</button>
              </>
            ) : (
              <form onSubmit={send}>
                <div className="flex justify-between">
                  <h2 className="text-xl font-medium text-ink">Report this {targetType.toLowerCase()}</h2>
                  <button type="button" onClick={close}>✕</button>
                </div>
                <p className="mt-2 text-sm text-muted">Tell us what's wrong. Admins review every report.</p>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500}
                  placeholder="e.g. The price looks misleading"
                  className="mt-4 h-28 w-full rounded-xl border border-blush p-3" />
                {error && (
                  <p className="mt-2 text-sm text-red-700">
                    {error} {needsLogin && <Link to="/login" className="underline">Log in</Link>}
                  </p>
                )}
                <div className="mt-6 flex justify-end gap-3">
                  <button type="button" onClick={close} className="rounded-full border border-ink px-5 py-2 text-sm">Cancel</button>
                  <button disabled={reason.trim().length < 5 || status === 'sending'}
                    className="rounded-full bg-red-700 px-5 py-2 text-sm text-white disabled:opacity-40">
                    {status === 'sending' ? 'Sending…' : 'Send report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
