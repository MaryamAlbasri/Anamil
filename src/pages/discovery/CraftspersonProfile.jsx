import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import { api, getToken } from '../../api/client'
import ReportButton from '../../components/ReportButton'

export default function CraftspersonProfile() {
  const { id } = useParams()
  // Result of the last request: which id it was for, and the profile or the error
  const [result, setResult] = useState({ id: null, person: null, error: null })
  const [tab, setTab] = useState('lessons')
  // Which lesson a logged-out visitor clicked "Book" on (null = modal closed)
  const [bookingLessonId, setBookingLessonId] = useState(null)
  // Add to cart: which product is being added, and the result per product
  const [adding, setAdding] = useState(null)
  const [cartResult, setCartResult] = useState({})
  const navigate = useNavigate()

  // Logged in = a real login token, or (in development) the test user
  const isLoggedIn = () => {
    if (getToken()) return true
    if (!import.meta.env.DEV) return false
    try {
      return Boolean(JSON.parse(localStorage.getItem('anamil-dev-user'))?.id)
    } catch {
      return false
    }
  }

  // "Book": logged in -> the lesson page (Hawra's booking flow); otherwise ask to log in
  function book(lessonId) {
    if (isLoggedIn()) navigate(`/lessons/${lessonId}`)
    else setBookingLessonId(lessonId)
  }

  // "Add to cart": POST /api/cart/items (Hawra's cart API, learners only)
  async function addToCart(productId) {
    if (!isLoggedIn()) {
      navigate('/login')
      return
    }
    setAdding(productId)
    try {
      await api.post('/cart/items', { productId, quantity: 1 })
      window.dispatchEvent(new Event('anamil:cart-changed')) // update the cart badge
      setCartResult((r) => ({ ...r, [productId]: { ok: true } }))
    } catch (err) {
      const message =
        err.status === 401 ? 'Please log in to buy.'
        : err.status === 403 ? 'Only learner accounts can buy.'
        : err.message
      setCartResult((r) => ({ ...r, [productId]: { ok: false, message } }))
    } finally {
      setAdding(null)
    }
  }

  // GET /api/craftspeople/:id returns the profile with lessons, products and reviews
  useEffect(() => {
    let cancelled = false // ignore an old answer if the user already opened another profile
    api.get(`/craftspeople/${id}`)
      .then((person) => !cancelled && setResult({ id, person, error: null }))
      .catch((err) => !cancelled && setResult({ id, person: null, error: { status: err.status, message: err.message } }))
    return () => { cancelled = true }
  }, [id])

  const loading = result.id !== id
  const { person, error } = result

  if (loading) {
    return (
      <>
        <Navbar />
        <p className="p-16 text-center text-muted">Loading profile…</p>
        <Footer />
      </>
    )
  }

  if (error || !person) {
    const notFound = error?.status === 404 || error?.status === 400
    return (
      <>
        <Navbar />
        <div className="p-16 text-center">
          <p className="text-xl">{notFound ? 'Craftsperson not found.' : 'This profile could not be loaded.'}</p>
          {!notFound && <p className="mt-2 text-sm text-muted">{error?.message}</p>}
          <Link to="/browse" className="mt-6 inline-block text-clay underline">Browse all teachers</Link>
        </div>
        <Footer />
      </>
    )
  }

  return (
    <>
      <Navbar />
      <main className="px-6 py-12 md:px-16">
        <section className="flex flex-col gap-8 md:flex-row md:items-center">
          <img src={person.img} alt={person.name} className="h-40 w-40 rounded-full object-cover" />
          <div>
            <h1 className="text-4xl font-light text-ink">{person.name}</h1>
            <p className="mt-1 text-muted">{person.craftName} · {person.city}</p>
            <div className="mt-3 flex items-center gap-3 text-sm">
              <span className="text-clay">★ {person.rating} ({person.reviews} reviews)</span>
              {person.verified && (
                <span className="rounded-full bg-[#DCE6D4] px-3 py-1 text-[#3F5A3A]">✓ Verified</span>
              )}
            </div>
            {person.bio && <p className="mt-4 max-w-xl text-muted">{person.bio}</p>}
            <ReportButton targetType="Profile" targetId={person.id} label="Report this profile" className="mt-3 inline-block" />
          </div>
        </section>

        <nav className="mt-12 flex gap-8 border-b border-cream">
          {['lessons', 'shop', 'reviews'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-3 capitalize ${tab === t ? 'border-b-2 border-clay font-medium text-ink' : 'text-muted'}`}
            >
              {t}
            </button>
          ))}
        </nav>

        {tab === 'lessons' && (
          person.lessons.length === 0 ? (
            <p className="mt-8 text-muted">No lessons yet.</p>
          ) : (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {person.lessons.map((l) => (
                <div key={l.id} className="rounded-2xl border border-cream p-5">
                  <h3 className="text-lg font-medium text-ink">{l.title}</h3>
                  <div className="mt-2 flex gap-2 text-xs">
                    <span className="rounded-full bg-cream px-3 py-1">{l.level}</span>
                    <span className="rounded-full bg-cream px-3 py-1">{l.duration}</span>
                  </div>
                  <div className="mt-5 flex items-center justify-between">
                    <span className="font-medium">{l.price} SAR</span>
                    <button
                      onClick={() => book(l.id)}
                      className="rounded-full bg-clay px-5 py-2 text-sm text-white"
                    >
                      Book
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'shop' && (
          person.products.length === 0 ? (
            <p className="mt-8 text-muted">No products yet.</p>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
              {person.products.map((p) => (
                <div key={p.id} className="overflow-hidden rounded-2xl border border-cream">
                  {p.image && <img src={p.image} alt={p.name} className="h-40 w-full object-cover" />}
                  <div className="p-5">
                    <h3 className="text-lg font-medium text-ink">{p.name}</h3>
                    {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="font-medium">{p.price} SAR</span>
                      <span className={p.stock > 0 ? 'text-muted' : 'text-clay'}>
                        {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    {p.stock > 0 && (
                      <button
                        onClick={() => addToCart(p.id)}
                        disabled={adding === p.id}
                        className="mt-4 w-full rounded-full bg-clay py-2 text-sm text-white disabled:opacity-60"
                      >
                        {adding === p.id ? 'Adding…' : 'Add to cart'}
                      </button>
                    )}
                    {cartResult[p.id]?.ok && (
                      <p className="mt-2 text-sm text-ink">
                        Added to your cart. <Link to="/cart" className="text-clay underline">View cart</Link>
                      </p>
                    )}
                    {cartResult[p.id] && !cartResult[p.id].ok && (
                      <p className="mt-2 text-sm text-red-700">{cartResult[p.id].message}</p>
                    )}
                    <ReportButton targetType="Product" targetId={p.id} className="mt-3" />
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'reviews' && (
          person.reviewList.length === 0 ? (
            <p className="mt-8 text-muted">No reviews yet.</p>
          ) : (
            <div className="mt-8 space-y-4">
              {person.reviewList.map((r) => (
                <div key={r.id} className="rounded-2xl border border-cream p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-ink">{r.learnerName}</p>
                    <span className="text-clay">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                  </div>
                  {r.lessonTitle && <p className="text-xs text-muted">{r.lessonTitle}</p>}
                  <p className="mt-2 text-muted">{r.comment}</p>
                  <ReportButton targetType="Review" targetId={r.id} className="mt-2" />
                </div>
              ))}
            </div>
          )
        )}
      </main>

      {bookingLessonId && (
        <div
          className="fixed inset-0 flex items-center justify-center bg-black/50 p-6"
          onClick={() => setBookingLessonId(null)}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between">
              <h2 className="text-xl font-medium text-ink">Log in to book this lesson</h2>
              <button onClick={() => setBookingLessonId(null)}>✕</button>
            </div>
            <p className="mt-3 text-muted">Create a free account to book lessons and buy from craftspeople.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Link to="/login" className="rounded-full bg-clay py-3 text-center text-white">Log in</Link>
              <Link to="/signup" className="rounded-full border border-ink py-3 text-center">Sign up</Link>
            </div>
            <Link
              to={`/lessons/${bookingLessonId}`}
              className="mt-4 block text-center text-sm text-clay"
            >
              See the lesson details first →
            </Link>
          </div>
        </div>
      )}
      <Footer />
    </>
  )
}
