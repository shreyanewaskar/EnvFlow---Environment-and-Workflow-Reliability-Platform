import { useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import { getApiBaseUrl, listSettingsProjects } from '../services/settingsApi.js'

const ownerPattern = /^[a-f\d]{24}$/i
const getError = (error) => error.response?.data?.error?.message || 'Workspace settings could not be loaded from the API.'

export default function SettingsPage() {
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('envflow.displayName') || '')
  const [ownerId, setOwnerId] = useState(() => localStorage.getItem('envflow.ownerId') || '')
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [projects, setProjects] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [error, setError] = useState('')
  const [validationError, setValidationError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadProjects() {
    setError(''); setNotice('')
    if (!ownerPattern.test(ownerId.trim())) {
      setValidationError('Enter a valid 24-character MongoDB User ID first.')
      return
    }
    setValidationError(''); setLoadingProjects(true)
    try {
      const results = await listSettingsProjects(ownerId.trim())
      setProjects(results)
      if (!results.some((project) => project._id === projectId)) setProjectId(results[0]?._id || '')
      setNotice(`${results.length} project${results.length === 1 ? '' : 's'} loaded from the API.`)
    } catch (loadError) { setError(getError(loadError)) }
    finally { setLoadingProjects(false) }
  }

  function saveSettings(event) {
    event.preventDefault()
    if (ownerId.trim() && !ownerPattern.test(ownerId.trim())) {
      setValidationError('Enter a valid 24-character MongoDB User ID or leave it blank.')
      return
    }
    setValidationError(''); setError('')
    if (ownerId.trim()) localStorage.setItem('envflow.ownerId', ownerId.trim())
    else localStorage.removeItem('envflow.ownerId')
    if (projectId && projects.some((project) => project._id === projectId)) localStorage.setItem('envflow.projectId', projectId)
    else if (!ownerId.trim()) localStorage.removeItem('envflow.projectId')
    if (displayName.trim()) localStorage.setItem('envflow.displayName', displayName.trim())
    else localStorage.removeItem('envflow.displayName')
    setNotice('Settings saved in this browser.')
  }

  return (
    <AppShell>
      <div className="mb-7"><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Preferences</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Settings</h1><p className="mt-2 text-sm text-slate-500">Manage local profile preferences and the EnvFlow API workspace connection.</p></div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{validationError && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{validationError}</div>}{notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
      <form onSubmit={saveSettings} className="max-w-3xl space-y-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3 border-b border-slate-100 pb-4"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><span className="text-sm font-bold">P</span></div><div><h2 className="text-sm font-semibold text-slate-900">Profile preferences</h2><p className="mt-1 text-[11px] text-slate-400">Personal display preference for this browser.</p></div></div><div className="mt-4 max-w-md"><label htmlFor="display-name" className="mb-1.5 block text-xs font-medium text-slate-700">Display name</label><input id="display-name" maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Workspace member" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" /><p className="mt-1.5 text-[10px] text-slate-400">Stored locally only. EnvFlow authentication and server-side profiles are not implemented yet.</p></div></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3 border-b border-slate-100 pb-4"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><Glyph name="layers" className="h-4 w-4" /></div><div><h2 className="text-sm font-semibold text-slate-900">Workspace connection</h2><p className="mt-1 text-[11px] text-slate-400">Choose the owner and project used across EnvFlow pages.</p></div></div><div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"><div><label htmlFor="settings-owner-id" className="mb-1.5 block text-xs font-medium text-slate-700">Workspace owner ID</label><input id="settings-owner-id" autoComplete="off" value={ownerId} onChange={(event) => setOwnerId(event.target.value)} placeholder="24-character MongoDB User ID" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" /></div><button type="button" disabled={loadingProjects} onClick={loadProjects} className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{loadingProjects ? 'Loading…' : 'Load projects'}</button></div><div className="mt-4 max-w-md"><label htmlFor="default-project" className="mb-1.5 block text-xs font-medium text-slate-700">Default project</label><select id="default-project" value={projectId} onChange={(event) => setProjectId(event.target.value)} disabled={projects.length === 0} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 disabled:bg-slate-50"><option value="">{projects.length ? 'Select project' : 'Load projects to choose one'}</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select><p className="mt-1.5 text-[10px] text-slate-400">Owner IDs are required by the current API. No credentials or secrets are stored here.</p></div></section>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><Glyph name="activity" className="h-4 w-4" /></div><div><h2 className="text-sm font-semibold text-slate-900">Application</h2><p className="mt-1 text-[11px] text-slate-400">Connection and storage details for this frontend.</p></div></div><dl className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">API base URL</dt><dd className="mt-1 break-all font-mono text-[11px] text-slate-700">{getApiBaseUrl()}</dd></div><div className="rounded-xl bg-slate-50 p-3"><dt className="text-[10px] font-medium text-slate-400">Preference storage</dt><dd className="mt-1 text-[11px] text-slate-700">Browser local storage</dd></div></dl><p className="mt-3 text-[10px] leading-5 text-amber-700">Authentication is not available in this build. Use only in a trusted local or development environment.</p></section>
        <div className="flex justify-end"><button className="rounded-xl bg-[#14243a] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#203754]">Save settings</button></div>
      </form>
    </AppShell>
  )
}