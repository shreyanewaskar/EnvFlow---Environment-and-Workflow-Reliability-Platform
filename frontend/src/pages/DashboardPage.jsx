import { useCallback, useEffect, useMemo, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import MetricCard from '../components/MetricCard.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { fetchProjectDashboard, fetchProjects, fetchWorkspaceEnvironmentCount } from '../services/dashboardApi.js'

const chartColors = { succeeded: '#10b981', failed: '#f43f5e', stuck: '#f59e0b', incomplete: '#f97316', running: '#3b82f6', queued: '#cbd5e1' }

function errorMessage(error) {
  return error.response?.data?.error?.message || 'Could not load dashboard data. Check your API connection and try again.'
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}

function LoadingCards() {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" role="status" aria-label="Loading dashboard">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}<span className="sr-only">Loading dashboard data…</span></div>
}

function EmptyState({ title, children }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200"><Glyph name="activity" /></div>
      <p className="mt-3 text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">{children}</p>
    </div>
  )
}

function SectionHeading({ title, subtitle, action }) {
  return <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="text-sm font-semibold tracking-tight text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div>{action}</div>
}

function ProjectSetup({ onLoad, initialOwnerId, error, loading }) {
  const [ownerId, setOwnerId] = useState(initialOwnerId)
  const [validationError, setValidationError] = useState('')

  function submit(event) {
    event.preventDefault()
    const value = ownerId.trim()
    if (!/^[a-f\d]{24}$/i.test(value)) {
      setValidationError('Enter a valid 24-character MongoDB User ID.')
      return
    }
    setValidationError('')
    onLoad(value)
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100"><Glyph name="layers" className="h-6 w-6" /></div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">Connect your workspace</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">This API currently identifies projects by owner ID. Enter the MongoDB User ID associated with your projects to load live dashboard data.</p>
        <form className="mt-6 text-left" onSubmit={submit}>
          <label htmlFor="owner-id" className="mb-2 block text-xs font-medium text-slate-700">Workspace owner ID</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="owner-id" value={ownerId} onChange={(event) => setOwnerId(event.target.value)} placeholder="24-character MongoDB ObjectId" autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-800 outline-none transition placeholder:text-slate-300 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10" />
            <button disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#203754] disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Connecting…' : 'Load dashboard'}<Glyph name="chevron" className="h-4 w-4" /></button>
          </div>
          {validationError && <p className="mt-2 text-xs text-rose-600" role="alert">{validationError}</p>}
          {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">{error}</p>}
          <p className="mt-3 text-[11px] leading-5 text-slate-400">Saved in this browser only. The API does not include authentication yet; only use this on a trusted local environment.</p>
        </form>
      </div>
    </section>
  )
}

function ExecutionChart({ counts }) {
  const data = Object.entries(counts).filter(([, value]) => Number(value) > 0).map(([name, value]) => ({ name, value }))
  const total = data.reduce((sum, entry) => sum + entry.value, 0)
  const successRate = total ? Math.round(((counts.succeeded || 0) / total) * 100) : 0

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6">
      <SectionHeading title="Workflow reliability" subtitle="Execution outcomes for this project" />
      {total === 0 ? <EmptyState title="No workflow runs yet">Execution health will appear here after a workflow has been run.</EmptyState> : (
        <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
          <div className="h-[210px] min-w-0"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={57} outerRadius={82} paddingAngle={3} stroke="none">{data.map((entry) => <Cell key={entry.name} fill={chartColors[entry.name] || '#94a3b8'} />)}</Pie><Tooltip formatter={(value, name) => [value, name.charAt(0).toUpperCase() + name.slice(1)]} /></PieChart></ResponsiveContainer></div>
          <div className="space-y-3"><div className="pb-2"><p className="text-3xl font-semibold tracking-tight text-slate-900">{successRate}%</p><p className="mt-1 text-[11px] text-slate-400">successful executions</p></div>{data.map((entry) => <div key={entry.name} className="flex items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2 capitalize text-slate-500"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: chartColors[entry.name] || '#94a3b8' }} />{entry.name}</span><span className="font-semibold tabular-nums text-slate-700">{entry.value}</span></div>)}</div>
        </div>
      )}
    </section>
  )
}

function RecentAlerts({ alerts }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6">
      <SectionHeading title="Recent alerts" subtitle="Latest reliability signals" action={<span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">{alerts.length} recent</span>} />
      {alerts.length === 0 ? <EmptyState title="You're all caught up">New workflow alerts will show up here when they need attention.</EmptyState> : (
        <ul className="divide-y divide-slate-100">{alerts.slice(0, 5).map((alert) => <li key={alert._id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"><div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${alert.severity === 'critical' ? 'bg-rose-50 text-rose-600' : alert.severity === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-600'}`}><Glyph name="bell" className="h-4 w-4" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-xs font-medium capitalize text-slate-800">{alert.alertType?.replaceAll('_', ' ') || 'Reliability alert'}</p><StatusBadge status={alert.severity} /></div><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-500">{alert.message}</p><p className="mt-1 text-[10px] text-slate-400">{formatDate(alert.createdAt)}</p></div></li>)}</ul>
      )}
    </section>
  )
}

function RecentExecutions({ executions }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6">
      <SectionHeading title="Recent executions" subtitle="Latest workflow activity" />
      {executions.length === 0 ? <EmptyState title="No execution history">Once you start a workflow, its latest runs will be listed here.</EmptyState> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[470px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400"><th className="pb-3 pr-4">Workflow</th><th className="pb-3 pr-4">Status</th><th className="pb-3 text-right">Started</th></tr></thead><tbody className="divide-y divide-slate-100">{executions.slice(0, 6).map((execution) => <tr key={execution._id}><td className="max-w-[200px] truncate py-3 pr-4 text-xs font-medium text-slate-700">Workflow v{execution.workflowVersion}</td><td className="py-3 pr-4"><StatusBadge status={execution.executionStatus} /></td><td className="whitespace-nowrap py-3 text-right text-[11px] text-slate-400">{formatDate(execution.startedAt || execution.createdAt)}</td></tr>)}</tbody></table></div>
      )}
    </section>
  )
}

function MetricIcon({ type }) {
  const name = { projects: 'layers', environments: 'sliders', config: 'search', failed: 'bell', stuck: 'activity' }[type]
  return <Glyph name={name} />
}

function ProjectDashboard({ project, dashboard, projects, projectCount, environmentCount, onSelectProject, onRefresh, refreshing }) {
  const counts = dashboard.statistics?.executionCounts || {}
  const configurationIssueCount = useMemo(() => (dashboard.configurationIssues || []).reduce((total, comparison) => total + (comparison.missingKeys?.length || 0) + (comparison.extraKeys?.length || 0) + (comparison.mismatchedKeys?.length || 0), 0), [dashboard.configurationIssues])
  const metrics = [
    { label: 'Total projects', value: projectCount, note: 'In this owner workspace', type: 'projects', tone: 'indigo' },
    { label: 'Total environments', value: environmentCount, note: 'Across this owner workspace', type: 'environments', tone: 'cyan' },
    { label: 'Config findings', value: configurationIssueCount, note: 'Across recent comparisons', type: 'config', tone: 'amber' },
    { label: 'Failed executions', value: counts.failed || 0, note: 'Require investigation', type: 'failed', tone: 'rose' },
    { label: 'Stuck workflows', value: counts.stuck || 0, note: 'No recent step progress', type: 'stuck', tone: 'violet' },
  ]

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Reliability overview</p><h1 className="text-[26px] font-semibold tracking-tight text-slate-900 sm:text-[30px]">Good morning, team <span aria-hidden="true">✦</span></h1><p className="mt-1.5 text-sm text-slate-500">Understand the environment. Track the workflow. Find the failure.</p></div><div className="flex flex-wrap items-center gap-2"><label htmlFor="project-select" className="sr-only">Select project</label><select id="project-select" value={project._id} onChange={(event) => onSelectProject(event.target.value)} className="max-w-[240px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10">{projects.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select><button type="button" onClick={onRefresh} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"><span className={refreshing ? 'animate-spin' : ''}><svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></svg></span>Refresh</button></div></div>
      <div className="mb-5 flex items-center gap-2 text-[11px] text-slate-400"><span className="font-medium text-slate-600">{project.name}</span><Glyph name="chevron" className="h-3 w-3" /><span>Overview</span><span className="ml-auto hidden sm:inline">Updated {formatDate(new Date())}</span></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{metrics.map(({ type, ...metric }) => <MetricCard key={metric.label} {...metric} icon={MetricIcon} type={type} />)}</div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]"><ExecutionChart counts={counts} /><RecentAlerts alerts={dashboard.recentAlerts || []} /></div>
      <div className="mt-5"><RecentExecutions executions={dashboard.recentExecutions || []} /></div>
      <p className="mt-4 text-[10px] leading-5 text-slate-400">Configuration findings are based on recent comparisons returned by the API. Sensitive values are never displayed.</p>
    </>
  )
}

export default function DashboardPage() {
  const [ownerId, setOwnerId] = useState(() => localStorage.getItem('envflow.ownerId') || '')
  const [projects, setProjects] = useState([])
  const [projectCount, setProjectCount] = useState(0)
  const [environmentCount, setEnvironmentCount] = useState(0)
  const [project, setProject] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [configured, setConfigured] = useState(false)

  const loadWorkspace = useCallback(async (nextOwnerId, preferredProjectId) => {
    setLoading(true)
    setError('')
    try {
      const projectResponse = await fetchProjects(nextOwnerId)
      const nextProjects = projectResponse.data || []
      const total = projectResponse.pagination?.total ?? nextProjects.length
      setProjects(nextProjects)
      setProjectCount(total)
      const workspaceEnvironmentCount = await fetchWorkspaceEnvironmentCount(nextProjects.map((item) => item._id))
      setEnvironmentCount(workspaceEnvironmentCount)
      localStorage.setItem('envflow.ownerId', nextOwnerId)
      setOwnerId(nextOwnerId)
      setConfigured(true)
      if (nextProjects.length === 0) {
        setProject(null)
        setDashboard(null)
        setError('No projects were found for this owner ID. Create a project in the API first.')
        return
      }
      const selectedProject = nextProjects.find((item) => item._id === preferredProjectId) || nextProjects[0]
      setProject(selectedProject)
      localStorage.setItem('envflow.projectId', selectedProject._id)
      setDashboard(await fetchProjectDashboard(selectedProject._id))
    } catch (loadError) {
      setProject(null)
      setDashboard(null)
      setError(errorMessage(loadError))
      setConfigured(true)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    const savedOwnerId = localStorage.getItem('envflow.ownerId') || ''
    if (/^[a-f\d]{24}$/i.test(savedOwnerId)) {
      Promise.resolve().then(() => loadWorkspace(savedOwnerId, localStorage.getItem('envflow.projectId')))
    }
  }, [loadWorkspace])

  async function selectProject(projectId) {
    const selectedProject = projects.find((item) => item._id === projectId)
    if (!selectedProject) return
    setProject(selectedProject)
    setDashboard(null)
    setLoading(true)
    setError('')
    localStorage.setItem('envflow.projectId', projectId)
    try { setDashboard(await fetchProjectDashboard(projectId)) }
    catch (loadError) { setError(errorMessage(loadError)) }
    finally { setLoading(false) }
  }

  function refreshDashboard() {
    if (!ownerId) return
    setRefreshing(true)
    loadWorkspace(ownerId, project?._id)
  }

  return (
    <AppShell>
      {!configured ? <div className="mx-auto max-w-4xl"><div className="mb-7"><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Reliability overview</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Your systems, at a glance</h1><p className="mt-2 text-sm text-slate-500">Understand the environment. Track the workflow. Find the failure.</p></div><ProjectSetup onLoad={loadWorkspace} initialOwnerId={ownerId} error={error} loading={loading} /></div>
        : loading && !dashboard ? <LoadingCards />
          : project && dashboard ? <>{error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}<ProjectDashboard project={project} dashboard={dashboard} projects={projects} projectCount={projectCount} environmentCount={environmentCount} onSelectProject={selectProject} onRefresh={refreshDashboard} refreshing={refreshing} /></>
            : <div className="mx-auto max-w-4xl"><div className="mb-7"><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Reliability overview</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Your systems, at a glance</h1><p className="mt-2 text-sm text-slate-500">Understand the environment. Track the workflow. Find the failure.</p></div><ProjectSetup onLoad={loadWorkspace} initialOwnerId={ownerId} error={error} loading={loading} /></div>}
    </AppShell>
  )
}