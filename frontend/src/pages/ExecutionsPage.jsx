import { useCallback, useEffect, useMemo, useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { getExecution, listExecutionProjects, listExecutions } from '../services/executionApi.js'

const getError = (error) => error.response?.data?.error?.message || 'Execution data could not be loaded. Check the API connection and try again.'

function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function durationLabel(start, end) {
  if (!start) return 'Not started'
  const milliseconds = new Date(end || Date.now()) - new Date(start)
  if (!Number.isFinite(milliseconds) || milliseconds < 0) return '—'
  const seconds = Math.floor(milliseconds / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  return minutes < 60 ? `${minutes}m ${seconds % 60}s` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

function statusIcon(status) {
  if (status === 'succeeded') return '✓'
  if (status === 'failed') return '×'
  if (status === 'running') return '…'
  if (status === 'skipped') return '–'
  return '·'
}

function StepTimeline({ detail }) {
  const steps = [...(detail.workflow?.steps || [])].sort((a, b) => a.sequence - b.sequence)
  const eventsByStep = useMemo(() => {
    const map = new Map()
    for (const event of detail.events || []) {
      const current = map.get(event.stepId) || []
      current.push(event)
      map.set(event.stepId, current)
    }
    return map
  }, [detail.events])

  if (!steps.length) return <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-400">No workflow step definition is available for this execution.</div>

  return (
    <ol className="space-y-0">
      {steps.map((step, index) => {
        const status = detail.stepStatuses?.[step.stepId] || 'pending'
        const events = eventsByStep.get(step.stepId) || []
        const color = status === 'succeeded' ? 'border-emerald-500 bg-emerald-500 text-white' : status === 'failed' ? 'border-rose-500 bg-rose-500 text-white' : status === 'running' ? 'border-blue-500 bg-blue-500 text-white' : 'border-slate-300 bg-white text-slate-400'
        return <li key={step.stepId} className="relative flex gap-4 pb-6 last:pb-0">
          {index < steps.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-px bg-slate-200" aria-hidden="true" />}
          <span className={`relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${color}`} aria-label={`${step.stepName}: ${status}`}>{statusIcon(status)}</span>
          <div className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold text-slate-800">{step.sequence}. {step.stepName}</p><p className="mt-1 text-[10px] text-slate-500">Component: {step.component} · Expected: {step.expectedDuration} min{step.isRequired ? ' · Required' : ' · Optional'}</p></div><StatusBadge status={status} /></div>
            {events.length > 0 && <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-2.5">{events.map((event) => <div key={event._id} className="flex flex-wrap items-start justify-between gap-2 text-[10px]"><span className="font-medium capitalize text-slate-600">{event.status}{event.message ? ` · ${event.message}` : ''}</span><time className="shrink-0 text-slate-400">{formatTime(event.timestamp)}</time></div>)}</div>}
          </div>
        </li>
      })}
    </ol>
  )
}

function ExecutionDetail({ detail }) {
  const workflow = detail.workflow || {}
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-700">Execution detail</p><h2 className="mt-1 text-base font-semibold text-slate-900">{workflow.name || 'Workflow'} <span className="text-xs font-medium text-slate-400">v{detail.workflowVersion}</span></h2><p className="mt-1 font-mono text-[10px] text-slate-400">{detail._id}</p></div><StatusBadge status={detail.executionStatus} /></div>
      <div className="grid grid-cols-2 gap-3 py-4 sm:grid-cols-4"><div><p className="text-[10px] text-slate-400">Started</p><p className="mt-1 text-xs font-medium text-slate-700">{formatTime(detail.startedAt)}</p></div><div><p className="text-[10px] text-slate-400">Completed</p><p className="mt-1 text-xs font-medium text-slate-700">{formatTime(detail.completedAt)}</p></div><div><p className="text-[10px] text-slate-400">Duration</p><p className="mt-1 text-xs font-medium text-slate-700">{durationLabel(detail.startedAt, detail.completedAt)}</p></div><div><p className="text-[10px] text-slate-400">Latest event</p><p className="mt-1 text-xs font-medium text-slate-700">{formatTime(detail.lastEventAt)}</p></div></div>
      <div className="border-t border-slate-100 pt-4"><div className="mb-4"><h3 className="text-xs font-semibold text-slate-800">Step timeline</h3><p className="mt-1 text-[10px] text-slate-400">Workflow version {detail.workflowVersion} · events shown in step order</p></div><StepTimeline detail={detail} /></div>
    </section>
  )
}

export default function ExecutionsPage() {
  const ownerId = localStorage.getItem('envflow.ownerId') || ''
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [executions, setExecutions] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')

  const loadProjectExecutions = useCallback(async (id) => {
    if (!id) return
    setLoading(true); setError(''); setDetail(null)
    try {
      const result = await listExecutions(id)
      setExecutions(result)
      setSelectedId((current) => result.some((item) => item._id === current) ? current : result[0]?._id || '')
    } catch (loadError) { setExecutions([]); setSelectedId(''); setError(getError(loadError)) }
    finally { setLoading(false) }
  }, [])

  const loadDetail = useCallback(async (id) => {
    if (!id) return
    setDetailLoading(true); setError('')
    try { setDetail(await getExecution(id)) }
    catch (loadError) { setDetail(null); setError(getError(loadError)) }
    finally { setDetailLoading(false) }
  }, [])

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(ownerId)) return
    Promise.resolve().then(async () => {
      try {
        const available = await listExecutionProjects(ownerId)
        setProjects(available)
        const savedId = localStorage.getItem('envflow.projectId') || ''
        const selected = available.find((item) => item._id === savedId) || available[0]
        if (selected) { setProjectId(selected._id); localStorage.setItem('envflow.projectId', selected._id); await loadProjectExecutions(selected._id) }
      } catch (loadError) { setError(getError(loadError)) }
    })
  }, [ownerId, loadProjectExecutions])

  useEffect(() => {
    if (selectedId) Promise.resolve().then(() => loadDetail(selectedId))
  }, [selectedId, loadDetail])

  async function changeProject(id) {
    setProjectId(id); localStorage.setItem('envflow.projectId', id); setSelectedId(''); setDetail(null)
    await loadProjectExecutions(id)
  }

  const selectedProject = projects.find((project) => project._id === projectId)
  const workflowName = (execution) => execution.workflowId?.name || `Workflow ${String(execution.workflowId || '').slice(-6)}`

  return (
    <AppShell>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Workflow operations</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Execution monitoring</h1><p className="mt-2 text-sm text-slate-500">Follow workflow runs, inspect step outcomes, and review their event timelines.</p></div><div className="flex gap-2">{projects.length > 0 && <select aria-label="Select project" value={projectId} onChange={(event) => changeProject(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700">{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select>}<button type="button" disabled={!projectId || loading} onClick={() => loadProjectExecutions(projectId)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Refresh</button></div></div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {!ownerId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Configure a workspace from the dashboard to monitor executions.</section> : !projectId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Create a project before viewing execution history.</section> : loading ? <div className="grid gap-5 xl:grid-cols-[minmax(300px,0.8fr)_minmax(0,1.2fr)]" role="status" aria-label="Loading executions"><div className="h-96 animate-pulse rounded-2xl bg-white" /><div className="h-96 animate-pulse rounded-2xl bg-white" /></div> : executions.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><Glyph name="activity" /></div><h2 className="mt-4 text-sm font-semibold text-slate-800">No executions yet</h2><p className="mt-1 text-xs text-slate-500">Start a workflow run from Workflow Management to see its step-by-step timeline.</p></section> : <div className="grid items-start gap-5 xl:grid-cols-[minmax(290px,0.72fr)_minmax(0,1.28fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_14px_rgba(15,23,42,0.035)]"><div className="border-b border-slate-100 px-4 py-4"><h2 className="text-xs font-semibold text-slate-800">Execution history</h2><p className="mt-1 text-[10px] text-slate-400">{selectedProject?.name || 'Selected project'} · {executions.length} runs</p></div><ul className="max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">{executions.map((execution) => <li key={execution._id}><button type="button" onClick={() => setSelectedId(execution._id)} aria-current={selectedId === execution._id ? 'true' : undefined} className={`w-full px-4 py-3.5 text-left transition ${selectedId === execution._id ? 'bg-cyan-50/70' : 'hover:bg-slate-50'}`}><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-semibold text-slate-800">{workflowName(execution)}</p><StatusBadge status={execution.executionStatus} /></div><p className="mt-1 text-[10px] text-slate-400">Version {execution.workflowVersion} · {formatTime(execution.startedAt || execution.createdAt)}</p><p className="mt-1 font-mono text-[9px] text-slate-300">{execution._id}</p></button></li>)}</ul></section>
        <div>{detailLoading ? <div role="status" className="h-96 animate-pulse rounded-2xl bg-white"> <span className="sr-only">Loading execution detail…</span></div> : detail ? <ExecutionDetail detail={detail} /> : <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">Select an execution to inspect its timeline.</section>}</div>
      </div>}
    </AppShell>
  )
}