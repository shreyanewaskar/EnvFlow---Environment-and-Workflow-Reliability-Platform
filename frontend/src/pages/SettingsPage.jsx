import { useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import { getApiBaseUrl, listSettingsProjects } from '../services/settingsApi.js'

const getAccount = () => {
  try { return JSON.parse(localStorage.getItem('envflow.user') || '{}') }
  catch { return {} }
}
const getError = (error) => error.response?.data?.error?.message || 'Account settings could not be loaded from the API.'

export default function SettingsPage() {
  const account = getAccount()
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('envflow.displayName') || account.name || '')
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [projects, setProjects] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadProjects() {
    setError(''); setNotice(''); setLoadingProjects(true)
    try {
      const results = await listSettingsProjects(account.id)
      setProjects(results)
      if (!results.some((project) => project._id === projectId)) setProjectId(results[0]?._id || '')
      setNotice(`${results.length} project${results.length === 1 ? '' : 's'} loaded from your account.`)
    } catch (loadError) { setError(getError(loadError)) }
    finally { setLoadingProjects(false) }
  }

  function saveSettings(event) {
    event.preventDefault()
    setError('')
    if (projects.some((project) => project._id === projectId)) localStorage.setItem('envflow.projectId', projectId)
    else localStorage.removeItem('envflow.projectId')
    if (displayName.trim()) localStorage.setItem('envflow.displayName', displayName.trim())
    else localStorage.setItem('envflow.displayName', account.name || '')
    setNotice('Preferences saved in this browser.')
  }

  return (
    <AppShell>
      <div className="mb-7"><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Preferences</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Settings</h1><p className="mt-2 text-sm text-slate-500">Manage your signed-in account and this browser’s workspace preferences.</p></div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
      <form onSubmit={saveSettings} className="max-w-3xl space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3 border-b border-slate-100 pb-4"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><span className="text-sm font-bold">A</span></div><div><h2 className="text-sm font-semibold text-slate-900">Signed-in account</h2><p className="mt-1 text-[11px] text-slate-400">Identity and permissions provided by the EnvFlow API.</p></div></div><dl className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">Account name</dt><dd className="mt-1 text-xs font-medium text-slate-800">{account.name || 'Account'}</dd></div><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">Email</dt><dd className="mt-1 break-all text-xs text-slate-700">{account.email || '—'}</dd></div><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">Role</dt><dd className="mt-1 text-xs capitalize text-slate-700">{account.role || 'member'}</dd></div><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">Session</dt><dd className="mt-1 text-xs text-emerald-700">Authenticated</dd></div></dl></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3 border-b border-slate-100 pb-4"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><Glyph name="layers" className="h-4 w-4" /></div><div><h2 className="text-sm font-semibold text-slate-900">Workspace preferences</h2><p className="mt-1 text-[11px] text-slate-400">Customize your display and default project for this browser.</p></div></div><div className="mt-4 max-w-md"><label htmlFor="display-name" className="mb-1.5 block text-xs font-medium text-slate-700">Display name</label><input id="display-name" maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder={account.name || 'Your name'} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" /><p className="mt-1.5 text-[10px] text-slate-400">This display preference is stored locally; your account identity remains server-managed.</p></div><div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"><div><label htmlFor="default-project" className="mb-1.5 block text-xs font-medium text-slate-700">Default project</label><select id="default-project" value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={projects.length === 0} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 disabled:bg-slate-50"><option value="">{projects.length ? 'Select project' : 'Load your projects to choose one'}</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></div><button type="button" disabled={loadingProjects} onClick={loadProjects} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{loadingProjects ? 'Loading…' : 'Load projects'}</button></div></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><Glyph name="activity" className="h-4 w-4" /></div><div><h2 className="text-sm font-semibold text-slate-900">Application</h2><p className="mt-1 text-[11px] text-slate-400">Connection and storage details for this frontend.</p></div></div><dl className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">API base URL</dt><dd className="mt-1 break-all font-mono text-[11px] text-slate-700">{getApiBaseUrl()}</dd></div><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">Session storage</dt><dd className="mt-1 text-[11px] text-slate-700">Signed bearer token in this browser</dd></div></dl></section>
        <div className="flex justify-end"><button className="rounded-xl bg-[#14243a] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#203754]">Save preferences</button></div>
      </form>
    </AppShell>
  )
}
