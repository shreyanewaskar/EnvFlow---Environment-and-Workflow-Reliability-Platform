import { useCallback, useEffect, useMemo, useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { listAlertProjects, listAlerts, resolveAlert } from '../services/alertApi.js'

const getError = (error) => error.response?.data?.error?.message || 'Alerts could not be loaded. Check the API connection and try again.'

function formatTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function AlertCard({ alert, onResolve, resolving }) {
  return (
    <article className={`rounded-2xl border bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] ${alert.isResolved ? 'border-slate-200 opacity-75' : alert.severity === 'critical' ? 'border-rose-200' : alert.severity === 'warning' ? 'border-amber-200' : 'border-slate-200'}`}>
      <div className="flex items-start gap-3"><div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${alert.severity === 'critical' ? 'bg-rose-50 text-rose-600' : alert.severity === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-600'}`}><Glyph name="bell" className="h-4 w-4" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-xs font-semibold capitalize text-slate-900">{alert.alertType?.replaceAll('_', ' ') || 'Reliability alert'}</h2><StatusBadge status={alert.severity} /><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${alert.isResolved ? 'bg-slate-100 text-slate-500' : 'bg-cyan-50 text-cyan-700'}`}>{alert.isResolved ? 'Resolved' : 'Open'}</span></div><p className="mt-2 text-xs leading-5 text-slate-600">{alert.message}</p><div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400"><span>{formatTime(alert.createdAt)}</span>{alert.executionId && <span className="font-mono">Execution {String(alert.executionId).slice(-8)}</span>}</div></div>{!alert.isResolved && <button type="button" disabled={resolving} onClick={() => onResolve(alert)} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{resolving ? 'Resolving…' : 'Resolve'}</button>}</div>
    </article>
  )
}

export default function AlertsPage() {
  const ownerId = localStorage.getItem('envflow.ownerId') || ''
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [alerts, setAlerts] = useState([])
  const [severityFilter, setSeverityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('open')
  const [loading, setLoading] = useState(false)
  const [resolvingId, setResolvingId] = useState('')
  const [error, setError] = useState('')

  const loadAlerts = useCallback(async (id) => {
    if (!id) return
    setLoading(true); setError('')
    try { setAlerts(await listAlerts(id)) }
    catch (loadError) { setError(getError(loadError)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(ownerId)) return
    Promise.resolve().then(async () => {
      try {
        const available = await listAlertProjects(ownerId)
        setProjects(available)
        const savedId = localStorage.getItem('envflow.projectId') || ''
        const selected = available.find((item) => item._id === savedId) || available[0]
        if (selected) { setProjectId(selected._id); localStorage.setItem('envflow.projectId', selected._id); await loadAlerts(selected._id) }
      } catch (loadError) { setError(getError(loadError)) }
    })
  }, [ownerId, loadAlerts])

  async function changeProject(id) { setProjectId(id); localStorage.setItem('envflow.projectId', id); await loadAlerts(id) }

  async function handleResolve(alert) {
    setResolvingId(alert._id); setError('')
    try {
      const updated = await resolveAlert(alert._id)
      setAlerts((current) => current.map((item) => item._id === alert._id ? updated : item))
    } catch (resolveError) { setError(getError(resolveError)) }
    finally { setResolvingId('') }
  }

  const filteredAlerts = useMemo(() => alerts.filter((alert) => {
    const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'open' ? !alert.isResolved : alert.isResolved)
    return matchesSeverity && matchesStatus
  }), [alerts, severityFilter, statusFilter])

  const openCount = alerts.filter((alert) => !alert.isResolved).length
  const criticalCount = alerts.filter((alert) => !alert.isResolved && alert.severity === 'critical').length

  return (
    <AppShell>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Reliability signals</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Alerts</h1><p className="mt-2 text-sm text-slate-500">Review workflow reliability events and resolve alerts when addressed.</p></div><div className="flex flex-wrap gap-2">{projects.length > 0 && <select aria-label="Select project" value={projectId} onChange={(event) => changeProject(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700">{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select>}<button type="button" disabled={!projectId || loading} onClick={() => loadAlerts(projectId)} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Refresh</button></div></div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}
      {!ownerId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Configure a workspace from the dashboard to review alerts.</section> : !projectId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Create a project before viewing alerts.</section> : <>
        <div className="mb-5 grid gap-3 sm:grid-cols-3"><article className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-medium text-slate-400">Open alerts</p><p className="mt-2 text-2xl font-semibold text-slate-900">{openCount}</p></article><article className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-medium text-slate-400">Critical open</p><p className="mt-2 text-2xl font-semibold text-rose-600">{criticalCount}</p></article><article className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-[10px] font-medium text-slate-400">Total alerts</p><p className="mt-2 text-2xl font-semibold text-slate-900">{alerts.length}</p></article></div>
        <section className="mb-4 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"><div><label htmlFor="alert-severity" className="mb-1.5 block text-[10px] font-medium text-slate-500">Severity</label><select id="alert-severity" value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"><option value="all">All severities</option><option value="critical">Critical</option><option value="warning">Warning</option><option value="info">Info</option></select></div><div><label htmlFor="alert-status" className="mb-1.5 block text-[10px] font-medium text-slate-500">Status</label><select id="alert-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"><option value="open">Open</option><option value="resolved">Resolved</option><option value="all">All statuses</option></select></div><p className="ml-auto text-[11px] text-slate-400">{filteredAlerts.length} shown</p></section>
        {loading ? <div className="space-y-3" role="status" aria-label="Loading alerts">{[1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded-2xl bg-white" />)}</div> : filteredAlerts.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><Glyph name="bell" /></div><h2 className="mt-4 text-sm font-semibold text-slate-800">{alerts.length === 0 ? 'No alerts recorded' : 'No alerts match these filters'}</h2><p className="mt-1 text-xs text-slate-500">{alerts.length === 0 ? 'Workflow failures, incomplete runs, and stuck executions will appear here.' : 'Try changing the severity or status filters.'}</p></section> : <div className="space-y-3">{filteredAlerts.map((alert) => <AlertCard key={alert._id} alert={alert} onResolve={handleResolve} resolving={resolvingId === alert._id} />)}</div>}
      </>}
    </AppShell>
  )
}