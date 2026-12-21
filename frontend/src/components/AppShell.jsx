import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clearSession } from '../services/session.js'

const navigation = [
  ['Dashboard', 'grid', '/', true],
  ['Projects', 'layers', '/projects'],
  ['Environment analyzer', 'sliders', '/environments'],
  ['Workflows', 'workflow', '/workflows'],
  ['Executions', 'activity', '/executions'],
  ['Alerts', 'bell', '/alerts'],
  ['Investigations', 'search', '/investigations'],
  ['Requirement Reality Checker', 'requirements', '/requirements'],
  ['Settings', 'settings', '/settings'],
]

const icons = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
  sliders: <><path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4" /></>,
  workflow: <><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="15" width="6" height="6" rx="1" /><path d="M9 6h3a3 3 0 0 1 3 3v6" /></>,
  activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  requirements: <><path d="M9 5h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /><path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h10v2M11 10h6m-6 4h6m-6 4h4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1) scale(.92)" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevron: <path d="m9 18 6-6-6-6" />,
}

export function Glyph({ name, className = 'h-5 w-5' }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}

function Sidebar({ close, pathname }) {
  const displayName = localStorage.getItem('envflow.displayName') || 'EnvFlow member'
  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[248px] flex-col border-r border-white/5 bg-[#101b2d] px-4 py-6">
      <div className="flex items-center gap-3 px-2 py-1">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-950/30"><span className="text-lg font-black">E</span></div>
        <div><p className="text-[15px] font-semibold tracking-tight text-white">EnvFlow</p><p className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">Reliability intelligence</p></div>
      </div>
      <div className="mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</div>
      <nav className="mt-3 space-y-1" aria-label="Main navigation">
        {navigation.map(([label, icon, path]) => {
          const active = pathname === path || (path !== '/' && pathname.startsWith(path))
          return <Link key={label} to={path} aria-current={active ? 'page' : undefined} onClick={close} className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${active ? 'bg-cyan-400/10 text-cyan-300 ring-1 ring-inset ring-cyan-300/10' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'}`}>
            <Glyph name={icon} className="h-[17px] w-[17px]" /><span>{label}</span>{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300" />}
          </Link>
        })}
      </nav>
      <div className="mt-auto space-y-4">
        <div className="rounded-2xl border border-white/5 bg-white/[0.035] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-300"><span className="h-2 w-2 rounded-full bg-emerald-400" />API workspace</div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">Dashboard data is loaded from your EnvFlow API.</p>
        </div>
        <div className="flex items-center gap-3 border-t border-white/10 px-2 pt-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-slate-200">EF</div>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-slate-200">{displayName}</p><p className="mt-0.5 text-[10px] text-slate-500">Signed in</p></div>
          <Glyph name="chevron" className="h-4 w-4 text-slate-600" />
        </div>
      </div>
    </aside>
  )
}

export default function AppShell({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  async function signOut() {
    try { await (await import('../services/authApi.js')).logoutAccount() }
    catch { /* Local credentials are always cleared, even if the API is unreachable. */ }
    finally {
      clearSession()
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <div className={`fixed inset-y-0 left-0 z-30 transition-transform duration-200 lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}><Sidebar close={() => setMenuOpen(false)} pathname={pathname} /></div>
      {menuOpen && <button className="fixed inset-0 z-20 bg-slate-950/50 lg:hidden" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-7 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Glyph name="menu" /></button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span>Workspace</span><Glyph name="chevron" className="h-3 w-3" /><span className="font-medium text-slate-700">Overview</span></div>
            <span className="text-sm font-semibold text-slate-800 sm:hidden">EnvFlow</span>
          </div>
          <div className="flex items-center gap-3"><div className="hidden items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-medium text-emerald-700 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />API workspace</div><button type="button" onClick={signOut} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700">Sign out</button><div className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-[10px] font-semibold text-slate-600" aria-hidden="true">EF</div></div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-7 sm:py-9 lg:px-9">{children}</main>
      </div>
    </div>
  )
}