import { useCallback, useEffect, useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import { analyzeProject, listInvestigationProjects, listInvestigations } from '../services/investigationApi.js'

const getError = (error) => error.response?.data?.error?.message || 'Investigation data could not be loaded. Check the API connection and try again.'

function FindingCard({ finding }) {
  const workflowName = finding.relatedWorkflowId?.name || 'Workflow'
  const comparison = finding.relatedConfigComparisonId
  const event = finding.evidence?.eventId
  return (
    <article className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Glyph name="search" /></div><div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-amber-800">Possible correlation</span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium capitalize text-slate-500">{finding.confidenceLevel} confidence</span></div><h2 className="mt-2 text-sm font-semibold text-slate-900">{finding.possibleIssue}</h2></div></div><span className="text-[10px] text-slate-400">{finding.createdAt ? new Date(finding.createdAt).toLocaleString() : ''}</span></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Failed step</p><p className="mt-1 text-xs font-semibold text-rose-700">{finding.failedStepName}</p><p className="mt-1 text-[10px] text-slate-500">Component: {finding.suspectedComponent}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Related workflow</p><p className="mt-1 text-xs font-semibold text-slate-800">{workflowName}</p><p className="mt-1 text-[10px] text-slate-500">Version {finding.workflowVersion}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Configuration difference</p><p className="mt-1 break-words text-xs font-semibold text-slate-800">{finding.configurationKeyName}</p><p className="mt-1 text-[10px] text-slate-500">{finding.environmentNames?.join(' ↔ ') || 'Compared environments'}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Comparison evidence</p><p className="mt-1 text-xs font-semibold text-slate-800">{comparison?.comparisonStatus || 'Completed comparison'}</p><p className="mt-1 text-[10px] text-slate-500">{comparison?.mismatchedKeys?.length || 0} mismatched keys in report</p></div>
      </div>
      <div className="mt-4 rounded-xl border border-slate-100 p-4"><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Why this was flagged</p><p className="mt-2 text-xs leading-5 text-slate-600">{finding.explanation}</p><p className="mt-3 text-[10px] text-slate-400">Evidence event: {event?.status || finding.evidence?.executionStatus} · {event?.timestamp ? new Date(event.timestamp).toLocaleString() : finding.evidence?.eventTimestamp ? new Date(finding.evidence.eventTimestamp).toLocaleString() : ''}</p></div>
      <div className="mt-3 flex items-start gap-2 rounded-xl bg-cyan-50 px-4 py-3"><Glyph name="activity" className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" /><p className="text-xs leading-5 text-cyan-950"><span className="font-semibold">Suggested investigation: </span>{finding.suggestedInvestigation}</p></div>
      <p className="mt-3 text-[10px] leading-5 text-slate-400">This rule-based finding indicates a possible correlation only. It does not determine or prove a root cause. Configuration values are not shown.</p>
    </article>
  )
}

export default function InvestigationsPage() {
  const ownerId = localStorage.getItem('envflow.ownerId') || ''
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [findings, setFindings] = useState([])
  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadFindings = useCallback(async (id) => {
    if (!id) return
    setLoading(true)
    setError('')
    try { setFindings(await listInvestigations(id)) }
    catch (loadError) { setError(getError(loadError)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(ownerId)) return
    Promise.resolve().then(async () => {
      try {
        const available = await listInvestigationProjects(ownerId)
        setProjects(available)
        const savedId = localStorage.getItem('envflow.projectId') || ''
        const selected = available.find((item) => item._id === savedId) || available[0]
        if (selected) { setProjectId(selected._id); localStorage.setItem('envflow.projectId', selected._id); await loadFindings(selected._id) }
      } catch (loadError) { setError(getError(loadError)) }
    })
  }, [ownerId, loadFindings])

  async function changeProject(id) {
    setProjectId(id)
    localStorage.setItem('envflow.projectId', id)
    await loadFindings(id)
  }

  async function runAnalysis() {
    if (!projectId) return
    setAnalyzing(true); setError(''); setNotice('')
    try {
      const result = await analyzeProject(projectId)
      setNotice(`Analysis complete: ${result.createdFindings} new finding(s); ${result.matchingFindings} matching evidence pattern(s).`)
      await loadFindings(projectId)
    } catch (analysisError) { setError(getError(analysisError)) }
    finally { setAnalyzing(false) }
  }

  return (
    <AppShell>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Rule-based correlation</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Investigations</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Review possible relationships between failed workflow components and explicitly matching configuration differences.</p></div><div className="flex flex-wrap gap-2">{projects.length > 0 && <select aria-label="Select project" value={projectId} onChange={(event) => changeProject(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700">{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select>}{projectId && <button type="button" disabled={analyzing || loading} onClick={runAnalysis} className="rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{analyzing ? 'Analyzing…' : 'Analyze correlations'}</button>}</div></div>
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-cyan-100 bg-cyan-50/70 p-4"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-cyan-700"><Glyph name="activity" className="h-4 w-4" /></div><p className="text-xs leading-5 text-cyan-950"><span className="font-semibold">Investigation aid, not root-cause analysis.</span> Findings require an explicitly matching workflow component and configuration key, plus a recorded value mismatch. A matching pattern is not proof of causation.</p></div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
      {!ownerId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Configure a workspace from the dashboard to review investigations.</section> : !projectId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Create a project before running correlation analysis.</section> : loading ? <div className="space-y-4" role="status" aria-label="Loading investigations">{[1, 2].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-white" />)}</div> : findings.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><Glyph name="search" /></div><h2 className="mt-4 text-sm font-semibold text-slate-800">No possible correlations found</h2><p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">Run analysis to inspect failed workflow steps against available environment comparisons. Findings are only generated when component and key names explicitly match.</p><button disabled={analyzing} onClick={runAnalysis} className="mt-4 rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{analyzing ? 'Analyzing…' : 'Run analysis'}</button></section> : <div className="space-y-4">{findings.map((finding) => <FindingCard key={finding._id} finding={finding} />)}</div>}
    </AppShell>
  )
}