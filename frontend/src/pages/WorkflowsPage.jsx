import { useCallback, useEffect, useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { createWorkflow, deleteWorkflow, listWorkflowProjects, listWorkflows, startExecution, updateWorkflow } from '../services/workflowApi.js'

const defaultSteps = [{ stepId: 'build', stepName: 'Build application', component: 'Build', expectedDuration: 10, isRequired: true }]
const getError = (error) => error.response?.data?.error?.message || 'Workflow request failed. Check your API connection and try again.'

function WorkflowForm({ workflow, busy, onCancel, onSubmit }) {
  const [name, setName] = useState(workflow?.name || '')
  const [description, setDescription] = useState(workflow?.description || '')
  const [timeoutMinutes, setTimeoutMinutes] = useState(workflow?.timeoutMinutes || 60)
  const [steps, setSteps] = useState(() => (workflow?.steps || defaultSteps).map((step, index) => ({ ...step, sequence: index + 1 })))
  const [validationError, setValidationError] = useState('')

  function updateStep(index, field, value) {
    setSteps((current) => current.map((step, stepIndex) => stepIndex === index ? { ...step, [field]: value } : step))
  }

  function moveStep(index, offset) {
    const destination = index + offset
    if (destination < 0 || destination >= steps.length) return
    setSteps((current) => {
      const reordered = [...current]
      ;[reordered[index], reordered[destination]] = [reordered[destination], reordered[index]]
      return reordered.map((step, stepIndex) => ({ ...step, sequence: stepIndex + 1 }))
    })
  }

  function submit(event) {
    event.preventDefault()
    if (steps.length === 0) {
      setValidationError('Add at least one workflow step.')
      return
    }
    const normalizedSteps = steps.map((step, index) => ({
      ...step,
      stepId: step.stepId.trim(),
      stepName: step.stepName.trim(),
      component: step.component.trim(),
      sequence: index + 1,
      expectedDuration: Number(step.expectedDuration),
    }))
    if (normalizedSteps.some((step) => !step.stepId || !step.stepName || !step.component || !Number.isFinite(step.expectedDuration) || step.expectedDuration < 1)) {
      setValidationError('Each step needs an ID, name, component, and expected duration of at least one minute.')
      return
    }
    if (new Set(normalizedSteps.map((step) => step.stepId)).size !== normalizedSteps.length) {
      setValidationError('Step IDs must be unique.')
      return
    }
    setValidationError('')
    onSubmit({ name: name.trim(), description: description.trim(), timeoutMinutes: Number(timeoutMinutes), steps: normalizedSteps })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="workflow-name" className="mb-1.5 block text-xs font-medium text-slate-700">Workflow name</label><input id="workflow-name" required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500" /></div><div><label htmlFor="workflow-timeout" className="mb-1.5 block text-xs font-medium text-slate-700">Timeout (minutes)</label><input id="workflow-timeout" type="number" min="1" max="10080" required value={timeoutMinutes} onChange={(event) => setTimeoutMinutes(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500" /></div></div>
      <div><label htmlFor="workflow-description" className="mb-1.5 block text-xs font-medium text-slate-700">Description</label><textarea id="workflow-description" rows={2} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500" /></div>
      <section aria-label="Workflow steps">
        <div className="mb-2 flex items-center justify-between"><div><h3 className="text-xs font-medium text-slate-700">Workflow steps</h3><p className="mt-1 text-[10px] text-slate-400">Arrange steps in execution order; duration is in minutes.</p></div><button type="button" disabled={steps.length >= 100} onClick={() => setSteps((current) => [...current, { stepId: `step-${current.length + 1}`, stepName: '', component: '', expectedDuration: 5, isRequired: true, sequence: current.length + 1 }])} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">+ Add step</button></div>
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {steps.map((step, index) => <fieldset key={`${index}-${step.stepId}`} className="rounded-xl border border-slate-200 p-3"><legend className="px-1 text-[10px] font-semibold text-slate-500">Step {index + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-2"><div><label htmlFor={`step-name-${index}`} className="mb-1 block text-[10px] font-medium text-slate-600">Step name</label><input id={`step-name-${index}`} required maxLength={160} value={step.stepName} onChange={(event) => updateStep(index, 'stepName', event.target.value)} placeholder="Payment processed" className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-cyan-500" /></div><div><label htmlFor={`step-component-${index}`} className="mb-1 block text-[10px] font-medium text-slate-600">Component / service</label><input id={`step-component-${index}`} required maxLength={120} value={step.component} onChange={(event) => updateStep(index, 'component', event.target.value)} placeholder="Payments" className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-cyan-500" /></div><div><label htmlFor={`step-id-${index}`} className="mb-1 block text-[10px] font-medium text-slate-600">Step ID</label><input id={`step-id-${index}`} required maxLength={100} value={step.stepId} onChange={(event) => updateStep(index, 'stepId', event.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs outline-none focus:border-cyan-500" /></div><div><label htmlFor={`step-duration-${index}`} className="mb-1 block text-[10px] font-medium text-slate-600">Expected duration (minutes)</label><input id={`step-duration-${index}`} type="number" min="1" max="10080" required value={step.expectedDuration} onChange={(event) => updateStep(index, 'expectedDuration', event.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-cyan-500" /></div></div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2"><label className="flex items-center gap-2 text-[10px] text-slate-600"><input type="checkbox" checked={step.isRequired !== false} onChange={(event) => updateStep(index, 'isRequired', event.target.checked)} className="rounded border-slate-300 text-cyan-700" />Required step</label><div className="flex gap-1"><button type="button" disabled={index === 0} onClick={() => moveStep(index, -1)} aria-label={`Move step ${index + 1} up`} className="rounded-md px-2 py-1 text-[10px] text-slate-600 hover:bg-slate-100 disabled:opacity-30">↑</button><button type="button" disabled={index === steps.length - 1} onClick={() => moveStep(index, 1)} aria-label={`Move step ${index + 1} down`} className="rounded-md px-2 py-1 text-[10px] text-slate-600 hover:bg-slate-100 disabled:opacity-30">↓</button><button type="button" onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))} aria-label={`Remove step ${index + 1}`} className="rounded-md px-2 py-1 text-[10px] font-medium text-rose-600 hover:bg-rose-50">Remove</button></div></div>
          </fieldset>)}
        </div>
      </section>
      {validationError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{validationError}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button disabled={busy || !name.trim()} className="rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : workflow ? 'Create new version' : 'Create workflow'}</button></div>
    </form>
  )
}

function WorkflowCard({ workflow, onEdit, onDelete, onRun, running }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)]"><div className="flex items-start justify-between gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Glyph name="workflow" /></div><StatusBadge status="completed" /></div><div className="mt-4 flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">{workflow.name}</h2><p className="mt-1 text-[10px] text-slate-400">Version {workflow.version} · {workflow.steps.length} steps · {workflow.timeoutMinutes} min timeout</p></div></div><p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{workflow.description || 'No description added.'}</p><div className="mt-3 flex flex-wrap gap-1.5">{workflow.steps.slice(0, 4).map((step) => <span key={step.stepId} className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{step.sequence}. {step.stepName}</span>)}{workflow.steps.length > 4 && <span className="px-1 py-1 text-[10px] text-slate-400">+{workflow.steps.length - 4} more</span>}</div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><div className="flex gap-1"><button type="button" aria-label={`Edit ${workflow.name}`} onClick={() => onEdit(workflow)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-medium text-slate-500 hover:bg-slate-100">Edit</button><button type="button" aria-label={`Delete ${workflow.name}`} onClick={() => onDelete(workflow)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-medium text-rose-600 hover:bg-rose-50">Delete</button></div><button type="button" disabled={running} onClick={() => onRun(workflow)} className="rounded-lg bg-cyan-50 px-3 py-1.5 text-[10px] font-semibold text-cyan-800 hover:bg-cyan-100 disabled:opacity-50">{running ? 'Starting…' : 'Run workflow'}</button></div></article>
  )
}

export default function WorkflowsPage() {
  const ownerId = localStorage.getItem('envflow.ownerId') || ''
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [workflows, setWorkflows] = useState([])
  const [showVersions, setShowVersions] = useState(false)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [runningId, setRunningId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState(null)

  const loadWorkflows = useCallback(async (id, allVersions = false) => {
    if (!id) return
    setLoading(true); setError('')
    try { setWorkflows(await listWorkflows(id, !allVersions)) }
    catch (loadError) { setError(getError(loadError)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(ownerId)) return
    Promise.resolve().then(async () => {
      try {
        const available = await listWorkflowProjects(ownerId)
        setProjects(available)
        const savedId = localStorage.getItem('envflow.projectId') || ''
        const selected = available.find((item) => item._id === savedId) || available[0]
        if (selected) { setProjectId(selected._id); localStorage.setItem('envflow.projectId', selected._id); await loadWorkflows(selected._id) }
      } catch (loadError) { setError(getError(loadError)) }
    })
  }, [ownerId, loadWorkflows])

  async function changeProject(id) { setProjectId(id); localStorage.setItem('envflow.projectId', id); await loadWorkflows(id, showVersions) }
  async function save(values) {
    setBusy(true); setError(''); setNotice('')
    try {
      const result = editing?._id ? await updateWorkflow(editing._id, values) : await createWorkflow(projectId, values)
      setEditing(null); setNotice(`Saved ${result.name} as version ${result.version}.`); await loadWorkflows(projectId, showVersions)
    } catch (saveError) { setError(getError(saveError)) }
    finally { setBusy(false) }
  }
  async function remove(workflow) {
    if (!window.confirm(`Delete workflow “${workflow.name}” version ${workflow.version}?`)) return
    try { await deleteWorkflow(workflow._id); setNotice('Workflow version deleted.'); await loadWorkflows(projectId, showVersions) }
    catch (deleteError) { setError(getError(deleteError)) }
  }
  async function run(workflow) {
    setRunningId(workflow._id); setError(''); setNotice('')
    try { const execution = await startExecution(workflow._id); setNotice(`Execution queued: ${execution._id}`) }
    catch (runError) { setError(getError(runError)) }
    finally { setRunningId('') }
  }

  return (
    <AppShell>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Workflow orchestration</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Workflows</h1><p className="mt-2 text-sm text-slate-500">Define versioned processes and track each execution against its steps.</p></div><div className="flex flex-wrap gap-2">{projects.length > 0 && <select aria-label="Select project" value={projectId} onChange={(event) => changeProject(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700">{projects.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select>}{projectId && <button type="button" onClick={() => setEditing({})} className="rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white">+ New workflow</button>}</div></div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
      {!ownerId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Configure a workspace from the dashboard to manage workflows.</section> : !projectId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Create a project before adding workflows.</section> : <>
        <div className="mb-4 flex items-center justify-between"><p className="text-xs text-slate-400">{workflows.length} workflow{workflows.length === 1 ? '' : 's'}{showVersions ? ' · all versions' : ' · latest versions'}</p><label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500"><input type="checkbox" checked={showVersions} onChange={async (event) => { setShowVersions(event.target.checked); await loadWorkflows(projectId, event.target.checked) }} className="rounded border-slate-300 text-cyan-700 focus:ring-cyan-600" />Show version history</label></div>
        {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-white" />)}</div> : workflows.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><Glyph name="workflow" /></div><h2 className="mt-4 text-sm font-semibold text-slate-800">No workflows defined</h2><p className="mt-1 text-xs text-slate-500">Create a workflow to start monitoring end-to-end execution.</p><button type="button" onClick={() => setEditing({})} className="mt-4 rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white">Create workflow</button></section> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{workflows.map((workflow) => <WorkflowCard key={workflow._id} workflow={workflow} onEdit={(item) => setEditing(item)} onDelete={remove} onRun={run} running={runningId === workflow._id} />)}</div>}
      </>}
      {editing && <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4"><section role="dialog" aria-modal="true" aria-labelledby="workflow-dialog-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5"><h2 id="workflow-dialog-title" className="text-base font-semibold text-slate-900">{editing._id ? `Create version ${editing.version + 1}` : 'New workflow'}</h2><p className="mt-1 text-xs text-slate-400">Workflow versions are immutable once saved.</p></div><WorkflowForm key={editing._id || 'new'} workflow={editing._id ? editing : null} busy={busy} onCancel={() => setEditing(null)} onSubmit={save} /></section></div>}
    </AppShell>
  )
}