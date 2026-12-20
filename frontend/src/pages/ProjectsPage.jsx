import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import { createProject, deleteProject, listProjects, updateProject } from '../services/projectApi.js'

function getError(error) {
  return error.response?.data?.error?.message || 'The project request could not be completed. Check the API connection and try again.'
}

function ProjectForm({ initial = { name: '', description: '' }, busy, onCancel, onSubmit, submitLabel }) {
  const [name, setName] = useState(initial.name)
  const [description, setDescription] = useState(initial.description || '')
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit({ name: name.trim(), description: description.trim() }) }} className="space-y-4">
      <div><label htmlFor="project-name" className="mb-1.5 block text-xs font-medium text-slate-700">Project name</label><input id="project-name" autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" /></div>
      <div><label htmlFor="project-description" className="mb-1.5 block text-xs font-medium text-slate-700">Description <span className="font-normal text-slate-400">(optional)</span></label><textarea id="project-description" maxLength={2000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" /></div>
      <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={onCancel} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button disabled={busy || !name.trim()} className="rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#203754] disabled:opacity-50">{busy ? 'Saving…' : submitLabel}</button></div>
    </form>
  )
}

function ProjectCard({ project, onEdit, onDelete }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Glyph name="layers" /></div><div className="flex gap-1"><button type="button" aria-label={`Edit ${project.name}`} onClick={() => onEdit(project)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><span aria-hidden="true">✎</span></button><button type="button" aria-label={`Delete ${project.name}`} onClick={() => onDelete(project)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><span aria-hidden="true">×</span></button></div></div>
      <h2 className="mt-4 truncate text-sm font-semibold text-slate-900">{project.name}</h2><p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{project.description || 'No description added.'}</p>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-[10px] text-slate-400">Created {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : '—'}</span><Link to={`/projects/${project._id}`} onClick={() => localStorage.setItem('envflow.projectId', project._id)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 hover:text-cyan-900">Project details<Glyph name="chevron" className="h-3 w-3" /></Link></div>
    </article>
  )
}

export default function ProjectsPage() {
  const [ownerId] = useState(() => localStorage.getItem('envflow.ownerId') || '')
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)

  const load = useCallback(async (id) => {
    if (!/^[a-f\d]{24}$/i.test(id)) return
    setLoading(true)
    setError('')
    try { setProjects((await listProjects(id)).data || []) }
    catch (loadError) { setError(getError(loadError)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    const savedId = localStorage.getItem('envflow.ownerId') || ''
    if (/^[a-f\d]{24}$/i.test(savedId)) Promise.resolve().then(() => load(savedId))
  }, [load])

  async function save(values) {
    setBusy(true)
    setError('')
    try {
      if (modal.project) await updateProject(modal.project._id, values)
      else await createProject({ ...values, ownerId })
      setModal(null)
      await load(ownerId)
    } catch (saveError) { setError(getError(saveError)) }
    finally { setBusy(false) }
  }

  async function remove(project) {
    if (!window.confirm(`Delete “${project.name}” and its associated data? This cannot be undone.`)) return
    setError('')
    try { await deleteProject(project._id); await load(ownerId) }
    catch (deleteError) { setError(getError(deleteError)) }
  }

  return (
    <AppShell>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Workspace organization</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Projects</h1><p className="mt-2 text-sm text-slate-500">Group environments, workflows, and reliability signals by project.</p></div>{ownerId && <button type="button" onClick={() => setModal({ project: null })} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#203754]"><span className="text-base leading-none">+</span>New project</button>}</div>
      {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {!ownerId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><h2 className="text-sm font-semibold text-slate-800">Workspace owner ID required</h2><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">The current API has no sign-in flow. Configure the workspace owner ID from the dashboard before managing projects.</p><Link to="/" className="mt-4 inline-flex rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white">Go to dashboard</Link></section>
        : loading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}</div>
          : projects.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><Glyph name="layers" /></div><h2 className="mt-4 text-sm font-semibold text-slate-800">No projects yet</h2><p className="mt-1 text-xs text-slate-500">Create a project to start organizing reliability data.</p><button type="button" onClick={() => setModal({ project: null })} className="mt-4 rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white">Create first project</button></section>
            : <><div className="mb-4 text-xs text-slate-400">{projects.length} {projects.length === 1 ? 'project' : 'projects'} loaded</div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{projects.map((project) => <ProjectCard key={project._id} project={project} onEdit={(item) => setModal({ project: item })} onDelete={remove} />)}</div></>}
      {modal && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setModal(null) }}><section role="dialog" aria-modal="true" aria-labelledby="project-dialog-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-start justify-between"><div><h2 id="project-dialog-title" className="text-base font-semibold text-slate-900">{modal.project ? 'Edit project' : 'Create project'}</h2><p className="mt-1 text-xs text-slate-400">Project details are stored in the EnvFlow API.</p></div><button type="button" aria-label="Close dialog" onClick={() => setModal(null)} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100">×</button></div><ProjectForm initial={modal.project || undefined} busy={busy} onCancel={() => setModal(null)} onSubmit={save} submitLabel={modal.project ? 'Save changes' : 'Create project'} /></section></div>}
    </AppShell>
  )
}