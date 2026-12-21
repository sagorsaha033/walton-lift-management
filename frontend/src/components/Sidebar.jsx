import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import { navItems } from './navItems'
import { useAuth } from '../hooks/useAuth'

function Sidebar({ open, onClose }) {
  const { user } = useAuth()
  const visibleItems = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  )

  return (
    <>
      {/* Dark overlay on mobile when the menu is open */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-navy text-white transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
          <div>
            <p className="text-lg font-bold leading-tight">Walton Lift</p>
            <p className="text-xs text-slate-300">Project & Tender System</p>
          </div>
          <button
            onClick={onClose}
            className="rounded p-1 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-blue text-white'
                    : 'text-slate-200 hover:bg-brand-navy-light'
                }`
              }
            >
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-5 py-3 text-xs text-slate-400">
          Version 0.1.0
        </div>
      </aside>
    </>
  )
}

export default Sidebar