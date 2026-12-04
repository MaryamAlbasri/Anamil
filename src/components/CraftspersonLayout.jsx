import { Link, NavLink } from 'react-router-dom'
import AccountMenu from './AccountMenu'

// Layout for the craftsperson pages: a "studio" like a shop owner's panel
// (e.g. Salla), separate from the public site. It has its own header with the
// account menu (public page, visit the site, log out), the section tabs, and
// a small footer. The public hobby search and categories are not shown here.
const tabs = [
  { to: '/dashboard', label: 'Overview', end: true },
  { to: '/dashboard/insights', label: 'Insights' },
  { to: '/dashboard/profile', label: 'My profile' },
  { to: '/dashboard/lessons', label: 'Lessons' },
  { to: '/dashboard/bookings', label: 'Bookings' },
  { to: '/dashboard/products', label: 'Products' },
  { to: '/dashboard/orders', label: 'Orders' },
]

export default function CraftspersonLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="border-b border-blush bg-white px-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between py-3">
          <Link to="/dashboard" className="flex items-center gap-3">
            <img src="/images/logo.png" alt="Anamil" className="h-10 w-auto" />
            <span className="rounded-full bg-cream px-3 py-1 text-xs font-medium uppercase tracking-widest text-muted">
              Studio
            </span>
          </Link>
          <AccountMenu inStudio />
        </div>
        <nav aria-label="Craftsperson sections" className="mx-auto flex max-w-4xl gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 pb-3 pt-1 text-sm ${
                  isActive ? 'border-clay font-medium text-ink' : 'border-transparent text-muted hover:text-ink'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-blush px-4 py-6 text-xs text-muted">
        <div className="mx-auto flex max-w-4xl flex-wrap justify-between gap-2">
          <span>© 2026 Anamil · Craftsperson studio</span>
          <a href="mailto:hello@anamil.sa" className="hover:text-clay">Need help? hello@anamil.sa</a>
        </div>
      </footer>
    </div>
  )
}
