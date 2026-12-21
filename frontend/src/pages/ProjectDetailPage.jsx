import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import { getProject } from '../services/projectApi.js'

const getError = (error) => error.response?.data?.error?.message || 'Project details could not be loaded. Check the API connection and try again.'
const formatDate = (value) => value ? new Date(value).toLocaleString() : '—'

export default function ProjectDetailPage() {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.resolve().then(async () => {
      setLoading(true); setError('')
      try {
        const result = await getProject(projectId)
        if (active) {
          setProject(result)
          localStorage.setItem('envflow.projectId', result._id)
        }
      } catch (loadError) {
        if (active) { setProject(null); setError(getError(loadError)) }
      } finally { if (active) setLoading(false) }
    })
    return () => { active = false }
  }, [projectId])

  return (
    <AppShell>
      <Link to="/projects" className="mb-5 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"><Glyph name="chevron" className="h-3 w-3 rotate-180" />All projects</Link>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {loading ? <div role="status" aria-label="Loading project details" className="h-80 animate-pulse rounded-2xl bg-white" /> : !project ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><h1 className="text-sm font-semibold text-slate-800">Project unavailable</h1><p className="mt-2 text-xs text-slate-500">The project may have been deleted, or the API could not be reached.</p></section> : <>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Project details</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">{project.name}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">{project.description || 'No project description has been added.'}</p></div><Link to="/" onClick={() => localStorage.setItem('envflow.projectId', project._id)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white">Open dashboard<Glyph name="chevron" className="h-4 w-4" /></Link></div>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6"><div className="flex items-center gap-3 border-b border-slate-100 pb-4"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Glyph name="layers" /></div><div><h2 className="text-sm font-semibold text-slate-900">Project information</h2><p className="mt-1 text-[11px] text-slate-400">Current values from the EnvFlow API.</p></div></div><dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2"><div><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Project ID</dt><dd className="mt-1 break-all font-mono text-xs text-slate-700">{project._id}</dd></div><div><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Owner ID</dt><dd className="mt-1 break-all font-mono text-xs text-slate-700">{project.ownerId}</dd></div><div><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Created</dt><dd className="mt-1 text-xs text-slate-700">{formatDate(project.createdAt)}</dd></div><div><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Last updated</dt><dd className="mt-1 text-xs text-slate-700">{formatDate(project.updatedAt)}</dd></div></dl></section>
        <section className="mt-5"><h2 className="mb-3 text-sm font-semibold text-slate-900">Project workspace</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Link to="/environments" onClick={() => localStorage.setItem('envflow.projectId', project._id)} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-cyan-200"><p className="text-xs font-semibold text-slate-800">Environment analyzer</p><p className="mt-1 text-[11px] text-slate-400">Review environments and configuration comparisons.</p></Link><Link to="/workflows" onClick={() => localStorage.setItem('envflow.projectId', project._id)} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-cyan-200"><p className="text-xs font-semibold text-slate-800">Workflows</p><p className="mt-1 text-[11px] text-slate-400">Manage versioned workflow definitions.</p></Link><Link to="/executions" onClick={() => localStorage.setItem('envflow.projectId', project._id)} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-cyan-200"><p className="text-xs font-semibold text-slate-800">Executions</p><p className="mt-1 text-[11px] text-slate-400">Inspect execution history and step timelines.</p></Link><Link to="/requirements" onClick={() => localStorage.setItem('envflow.projectId', project._id)} className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-cyan-200"><p className="text-xs font-semibold text-slate-800">Requirement Reality Checker</p><p className="mt-1 text-[11px] text-slate-400">Track requirement implementation and test coverage.</p></Link></div></section>
      </>}
    </AppShell>
  )
}