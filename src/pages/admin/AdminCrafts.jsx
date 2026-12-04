import { useEffect, useState } from 'react'
import Sidebar from '../../components/Sidebar'
import { adminLinks } from './AdminVerification'
import { api } from '../../api/client'

export default function AdminCrafts() {
  const [crafts, setCrafts] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [newName, setNewName] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null)

  // GET /api/admin/crafts: all crafts, including hidden ones, with how many teachers and lessons use each
  function load() {
    return api.get('/admin/crafts')
      .then(setCrafts)
      .catch((err) => setLoadError(err.status === 401 || err.status === 403 ? 'Please log in as an admin to see this page.' : err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  // POST /api/crafts
  async function addCraft(e) {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return setError('Please enter a craft name.')
    setError('')
    try {
      const craft = await api.post('/crafts', { name })
      setCrafts((list) => [...list, { ...craft, teacherCount: 0, lessonCount: 0 }])
      setNewName('')
      setNotice(`${craft.name} was added. It appears in the AI finder once a teacher teaches it.`)
    } catch (err) {
      setError(err.details?.[0]?.message || err.message)
    }
  }

  // PATCH /api/crafts/:id  { isActive }
  async function toggleHidden(craft) {
    setBusyId(craft.id)
    setNotice('')
    try {
      await api.patch(`/crafts/${craft.id}`, { isActive: !craft.isActive })
      setCrafts((list) => list.map((c) => (c.id === craft.id ? { ...c, isActive: !c.isActive } : c)))
      setNotice(craft.isActive ? `${craft.name} is now hidden from learners.` : `${craft.name} is visible again.`)
    } catch (err) {
      setNotice(err.message)
    } finally {
      setBusyId(null)
    }
  }

  // DELETE /api/crafts/:id  (only allowed when nobody uses it)
  async function removeCraft(craft) {
    setBusyId(craft.id)
    setNotice('')
    try {
      await api.delete(`/crafts/${craft.id}`)
      setCrafts((list) => list.filter((c) => c.id !== craft.id))
      setNotice(`${craft.name} was removed.`)
    } catch (err) {
      setNotice(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="md:flex">
      <Sidebar title="ADMIN" links={adminLinks} />
      <main className="flex-1 p-6 md:p-10">
        <h1 className="text-3xl font-light text-ink">Crafts list</h1>
        <p className="mt-2 text-muted">The AI finder only suggests visible crafts that at least one approved teacher teaches.</p>

        <form onSubmit={addCraft} className="mt-6 flex max-w-lg gap-3">
          <input value={newName} onChange={(e) => { setNewName(e.target.value); setError('') }}
            placeholder="New craft, e.g. Mosaic art" maxLength={60}
            className="flex-1 rounded-full border border-blush px-5 py-3" />
          <button className="rounded-full bg-clay px-6 py-3 text-sm text-white">Add</button>
        </form>
        {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        {notice && <p className="mt-4 max-w-2xl rounded-lg bg-cream p-3 text-sm text-ink">{notice}</p>}

        {loading ? (
          <p className="mt-8 text-muted">Loading crafts…</p>
        ) : loadError ? (
          <p className="mt-8 rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>
        ) : (
          <ul className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
            {crafts.map((c) => {
              const inUse = c.teacherCount > 0 || c.lessonCount > 0
              return (
                <li key={c.id} className={`flex items-center justify-between gap-3 rounded-xl border border-cream px-4 py-3 ${c.isActive ? '' : 'opacity-60'}`}>
                  <div>
                    <span className="text-ink">{c.name}</span>
                    {!c.isActive && <span className="ml-2 rounded-full bg-cream px-2 py-0.5 text-xs text-muted">Hidden</span>}
                    <p className="text-xs text-muted">{c.teacherCount} teachers · {c.lessonCount} lessons</p>
                  </div>
                  <div className="flex shrink-0 gap-3 text-sm">
                    <button onClick={() => toggleHidden(c)} disabled={busyId === c.id} className="text-muted hover:text-ink disabled:opacity-40">
                      {c.isActive ? 'Hide' : 'Show'}
                    </button>
                    <button onClick={() => removeCraft(c)} disabled={busyId === c.id || inUse}
                      title={inUse ? 'In use: hide it instead' : 'Remove this craft'}
                      className="text-muted hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30">Remove</button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </div>
  )
}
