import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { api, getToken, clearToken } from '../api/client'

// Account menu used by the site Navbar and the craftsperson studio header.
// Logged in:  initials + first name, with links for the user's role and Log out.
// Logged out: an "Account" link to the login page.
const DEV_USER_KEY = 'anamil-dev-user'

const ROLE_LINKS = {
  craftsperson: [
    { to: '/dashboard', label: 'My studio', studio: false },
    { to: '/', label: 'Visit Anamil', studio: true },
    { to: 'PUBLIC_PAGE', label: 'View my public page' },
  ],
    learner: [
    { to: '/my-learning', label: 'My learning' },
    { to: '/my-bookings', label: 'My bookings' },
    { to: '/cart', label: 'My cart' },
  ],
  admin: [{ to: '/admin', label: 'Admin dashboard' }],
}

function readDevUser() {
  try {
    const devUser = JSON.parse(localStorage.getItem(DEV_USER_KEY))
    return devUser?.id && devUser?.role ? devUser : null
  } catch {
    return null
  }
}

// Who is logged in: GET /api/auth/me once real login is merged (Walaa).
// Until then, the dev user from localStorage ({ id, role, name? }); a
// craftsperson's name comes from her public profile.
async function loadCurrentUser() {
  if (getToken()) {
    try {
      return await api.get('/auth/me')
    } catch {
      return null
    }
  }
  const devUser = readDevUser()
  if (!devUser) return null
  if (!devUser.name && devUser.role === 'craftsperson') {
    try {
      const profile = await api.get(`/craftspeople/${devUser.id}`)
      return { ...devUser, name: profile.name }
    } catch {
      // Not an approved craftsperson yet: no public profile
    }
  }
  return devUser
}

const initials = (name) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

export default function AccountMenu({ inStudio = false }) {
  const [user, setUser] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadCurrentUser().then((u) => {
      setUser(u)
      setLoaded(true)
    })
  }, [])

  // Close the menu when clicking outside it
  useEffect(() => {
    if (!open) return
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  function logOut() {
    clearToken()
    localStorage.removeItem(DEV_USER_KEY)
    setUser(null)
    setOpen(false)
    navigate('/')
  }

  if (!loaded) return <span className="h-9 w-9" aria-hidden="true" />

  if (!user) {
    return (
      <NavLink to="/login" className={({ isActive }) => `whitespace-nowrap text-sm font-medium ${isActive ? 'text-clay' : 'text-ink'}`}>
        Account
      </NavLink>
    )
  }

  const name = user.name || (user.role === 'admin' ? 'Admin' : 'My account')
  const links = (ROLE_LINKS[user.role] || [])
    // In the studio show "Visit Anamil"; on the site show "My studio"
    .filter((l) => l.studio === undefined || l.studio === inStudio)
    .map((l) => (l.to === 'PUBLIC_PAGE' ? { ...l, to: `/craftspeople/${user.id}` } : l))

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1 hover:bg-cream sm:pr-3"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush text-sm font-medium text-clay">
          {user.name ? initials(user.name) : name[0]}
        </span>
        <span className="hidden text-sm font-medium text-ink sm:block">{name.split(' ')[0]}</span>
        <span aria-hidden="true" className="hidden text-xs text-muted sm:block">▾</span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-56 rounded-xl bg-white p-2 text-sm text-ink shadow-lg ring-1 ring-blush">
          <p className="px-3 pb-2 pt-1 text-xs text-muted">
            Signed in as <span className="font-medium text-ink">{name}</span>
          </p>
          {links.map((l) => (
            <Link key={l.label} role="menuitem" to={l.to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 hover:bg-cream">
              {l.label}
            </Link>
          ))}
          <div className="my-1 border-t border-cream" />
          <button role="menuitem" onClick={logOut} className="block w-full rounded-lg px-3 py-2 text-left text-clay hover:bg-cream">
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
