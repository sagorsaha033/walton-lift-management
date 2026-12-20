import { Menu, Search, Bell } from 'lucide-react'

function TopBar({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      <div className="relative hidden max-w-md flex-1 sm:block">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          placeholder="Search tenders, projects..."
          className="w-full rounded-lg border border-slate-300 py-2 pl-10 pr-3 text-[15px] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <button
          className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Notifications"
        >
          <Bell size={21} />
          <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blue text-sm font-semibold text-white">
            SS
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold">Sagor Saha</p>
            <p className="text-xs text-slate-500">Admin</p>
          </div>
        </div>
      </div>
    </header>
  )
}

export default TopBar