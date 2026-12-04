import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import { api } from '../../api/client'

// Craft photo, or a soft placeholder with the craft's initial if the photo is missing
function CraftImage({ src, name }) {
  const [failed, setFailed] = useState(false)
  if (failed || !src) {
    return (
      <div className="flex h-36 w-full items-center justify-center bg-cream font-serif text-5xl italic text-clay">
        {name.charAt(0)}
      </div>
    )
  }
  return <img src={src} alt={name} onError={() => setFailed(true)} className="h-36 w-full object-cover" />
}

export default function AiFinder() {
  const [searchParams] = useSearchParams()
  const initialText = searchParams.get('q') || ''
  const [text, setText] = useState(initialText)
  // idle | loading | results | error. Starts as "loading" when Home sent a search (?q=...)
  const [status, setStatus] = useState(initialText.trim().length >= 10 ? 'loading' : 'idle')
  const [results, setResults] = useState([])
  const [errorMessage, setErrorMessage] = useState('')

  const tooShort = text.trim().length < 10

  // POST /api/ai/match: the server asks Gemini and checks the answer against our crafts list
  function askAssistant(description) {
    return api.post('/ai/match', { description })
      .then((data) => {
        setResults(data.matches)
        setStatus('results')
      })
      .catch((err) => {
        setErrorMessage(err.message)
        setStatus('error')
      })
  }

  function handleFind() {
    setStatus('loading')
    askAssistant(text.trim())
  }

  // Search straight away when coming from the Home search box (/find-my-hobby?q=...)
  useEffect(() => {
    if (initialText.trim().length < 10) return
    let cancelled = false // ignore the answer if the user left the page
    api.post('/ai/match', { description: initialText.trim() })
      .then((data) => {
        if (cancelled) return
        setResults(data.matches)
        setStatus('results')
      })
      .catch((err) => {
        if (cancelled) return
        setErrorMessage(err.message)
        setStatus('error')
      })
    return () => { cancelled = true }
  }, [initialText])

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-12 md:py-16">
        <h1 className="text-3xl font-light text-ink md:text-4xl">Tell us what you're looking for</h1>
        <p className="mt-3 text-muted">
          Describe in your own words what you would enjoy. Our AI assistant suggests up to 3 hobbies.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={status === 'loading'}
          maxLength={500}
          placeholder="e.g. something calm I can do with my hands on weekends"
          className="mt-6 h-32 w-full rounded-2xl border border-blush bg-cream p-4 text-ink md:h-36"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted">
            {text.length}/500 {tooShort && text.length > 0 && '· Please write a bit more'}
          </span>
          {status === 'loading' ? (
            <span className="text-clay">⏳ Finding hobbies for you…</span>
          ) : (
            <button onClick={handleFind} disabled={tooShort}
              className="rounded-full bg-clay px-6 py-3 text-sm font-medium text-white disabled:opacity-40">
              {status === 'results' ? 'Find again' : '✦ Find my hobby'}
            </button>
          )}
        </div>

        {status === 'error' && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="font-medium text-red-800">We couldn't reach the assistant right now</p>
            <p className="mt-1 text-sm text-red-700">{errorMessage || 'Please try again, or browse all hobbies yourself.'}</p>
            <Link to="/browse" className="mt-2 inline-block text-sm text-red-800 underline">Browse all hobbies</Link>
          </div>
        )}

        {status === 'results' && results.length === 0 && (
          <div className="mt-6 rounded-2xl bg-cream p-5">
            <p className="font-medium text-ink">No match this time</p>
            <p className="mt-1 text-sm text-muted">Try describing what you enjoy in a different way, or browse all hobbies.</p>
            <Link to="/browse" className="mt-2 inline-block text-sm text-clay underline">Browse all hobbies</Link>
          </div>
        )}

        {status === 'results' && results.length > 0 && (
          <section className="mt-10 md:mt-12">
            <h2 className="text-2xl text-ink">
              {results.length} {results.length === 1 ? 'hobby that matches' : 'hobbies that match'} you
            </h2>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {results.map((r) => (
                <div key={r.slug} className="overflow-hidden rounded-2xl border border-cream">
                  <CraftImage src={r.image} name={r.name} />
                  <div className="p-4">
                    <h3 className="text-lg font-medium text-ink">{r.name}</h3>
                    <p className="mt-1 text-sm text-muted">{r.reason}</p>
                    <p className="mt-2 text-xs text-muted">
                      {r.teacherCount === 0
                        ? 'No teachers yet'
                        : `${r.teacherCount} ${r.teacherCount === 1 ? 'teacher' : 'teachers'} on Anamil`}
                    </p>
                    <Link to={`/browse?craft=${r.slug}`}
                      className="mt-4 inline-block rounded-full border border-ink px-4 py-2 text-sm">
                      See teachers near me
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs text-muted">Suggestions are generated by AI and may not be perfect.</p>
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}
