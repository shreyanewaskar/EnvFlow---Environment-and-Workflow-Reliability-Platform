import { useCallback, useEffect, useMemo, useState } from 'react'
import AppShell from '../components/AppShell.jsx'
import {
  createFeature, createRequirement, createTestCase, deleteFeature, deleteRequirement, deleteTestCase,
  downloadRequirementReport, fetchRequirementAnalysis, listFeatures, listRequirementProjects, listRequirements, listTestCases,
  listTestExecutions, mapRequirementFeatures, mapRequirementTestCases, recordTestExecution, updateFeature, updateRequirement,
  updateTestCase, verifyRequirement,
} from '../services/requirementApi.js'

const tabs = ['Overview Dashboard', 'Requirements Management', 'Feature Mapping', 'Test Case Management', 'Coverage Analysis', 'Reports']
const statusOptions = ['NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED']
const getError = (error) => error.response?.data?.error?.message || 'Requirement data could not be loaded. Check your API connection and try again.'
const percent = (metric) => `${metric?.percentage ?? 0}%`
const statusStyle = (status) => ({
  VERIFIED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  IMPLEMENTED: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 ring-amber-200',
  NOT_STARTED: 'bg-slate-100 text-slate-600 ring-slate-200',
  PASSED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200',
  NOT_RUN: 'bg-slate-100 text-slate-600 ring-slate-200',
})[status] || 'bg-slate-100 text-slate-600 ring-slate-200'

function Badge({ children, value = children }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${statusStyle(value)}`}>{children}</span>
}

function Panel({ title, subtitle, action, children, className = '' }) {
  return <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-6 ${className}`}><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}</div>{action}</div>{children}</section>
}

function Metric({ label, value, note, tone = 'cyan' }) {
  const toneClass = { cyan: 'bg-cyan-50 text-cyan-800', emerald: 'bg-emerald-50 text-emerald-800', amber: 'bg-amber-50 text-amber-800', rose: 'bg-rose-50 text-rose-800', violet: 'bg-violet-50 text-violet-800' }[tone]
  return <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_14px_rgba(15,23,42,0.035)]"><p className="text-[11px] font-medium text-slate-500">{label}</p><p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{value}</p><p className={`mt-3 inline-flex rounded-full px-2 py-1 text-[10px] ${toneClass}`}>{note}</p></article>
}

function MetricProgress({ label, metric, tone }) {
  const color = { cyan: 'bg-cyan-500', emerald: 'bg-emerald-500', violet: 'bg-violet-500' }[tone]
  return <div><div className="flex items-center justify-between gap-3 text-xs"><span className="font-medium text-slate-700">{label}</span><span className="tabular-nums text-slate-500">{metric?.numerator || 0} / {metric?.denominator || 0} · {percent(metric)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${metric?.percentage || 0}%` }} /></div></div>
}

function RequirementForm({ item, busy, onCancel, onSubmit }) {
  const [values, setValues] = useState({ requirementCode: item?.requirementCode || '', title: item?.title || '', description: item?.description || '', priority: item?.priority || 'medium', implementationStatus: item?.implementationStatus || 'NOT_STARTED' })
  function update(field, value) { setValues((current) => ({ ...current, [field]: value })) }
  return <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onSubmit(values) }}>
    <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-medium text-slate-600">Requirement ID<input required maxLength={64} value={values.requirementCode} onChange={(event) => update('requirementCode', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs outline-none focus:border-cyan-500" placeholder="REQ-001" /></label><label className="text-xs font-medium text-slate-600">Priority<select value={values.priority} onChange={(event) => update('priority', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label></div>
    <label className="block text-xs font-medium text-slate-600">Title<input required maxLength={200} value={values.title} onChange={(event) => update('title', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-cyan-500" /></label>
    <label className="block text-xs font-medium text-slate-600">Description<textarea rows={3} maxLength={5000} value={values.description} onChange={(event) => update('description', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-cyan-500" /></label>
    {item?._id && <label className="block text-xs font-medium text-slate-600">Implementation status<select value={values.implementationStatus} onChange={(event) => update('implementationStatus', event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">{statusOptions.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select><span className="mt-1 block text-[10px] text-slate-400">Verification is recorded separately with evidence.</span></label>}
    <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={onCancel} className="rounded-xl px-3 py-2 text-xs text-slate-500 hover:bg-slate-100">Cancel</button><button disabled={busy} className="rounded-xl bg-[#14243a] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : item?._id ? 'Save changes' : 'Add requirement'}</button></div>
  </form>
}

function FeatureForm({ item, busy, onCancel, onSubmit }) {
  const [values, setValues] = useState({ name: item?.name || '', description: item?.description || '', module: item?.module || '' })
  return <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onSubmit(values) }}><label className="block text-xs font-medium text-slate-600">Feature name<input required maxLength={160} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label><label className="block text-xs font-medium text-slate-600">Module<input maxLength={120} value={values.module} onChange={(event) => setValues({ ...values, module: event.target.value })} placeholder="Payments" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label><label className="block text-xs font-medium text-slate-600">Description<textarea rows={2} maxLength={2000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label><div className="flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-xl px-3 py-2 text-xs text-slate-500 hover:bg-slate-100">Cancel</button><button disabled={busy} className="rounded-xl bg-[#14243a] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : item ? 'Save feature' : 'Add feature'}</button></div></form>
}

function TestCaseForm({ item, busy, onCancel, onSubmit }) {
  const [values, setValues] = useState({ testCaseCode: item?.testCaseCode || '', title: item?.title || '', description: item?.description || '', steps: (item?.steps || []).join('\n'), expectedResult: item?.expectedResult || '' })
  return <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onSubmit({ ...values, steps: values.steps.split('\n').map((step) => step.trim()).filter(Boolean) }) }}>
    {!item?._id && <label className="block text-xs font-medium text-slate-600">Test case ID<input required maxLength={64} value={values.testCaseCode} onChange={(event) => setValues({ ...values, testCaseCode: event.target.value })} placeholder="TC-001" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 font-mono text-xs" /></label>}
    <label className="block text-xs font-medium text-slate-600">Title<input required maxLength={200} value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label>
    <label className="block text-xs font-medium text-slate-600">Description<textarea rows={2} maxLength={5000} value={values.description} onChange={(event) => setValues({ ...values, description: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label>
    <label className="block text-xs font-medium text-slate-600">Steps <span className="font-normal text-slate-400">(one step per line)</span><textarea rows={4} maxLength={1000} value={values.steps} onChange={(event) => setValues({ ...values, steps: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label>
    <label className="block text-xs font-medium text-slate-600">Expected result<textarea required rows={2} maxLength={2000} value={values.expectedResult} onChange={(event) => setValues({ ...values, expectedResult: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /></label>
    <div className="flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-xl px-3 py-2 text-xs text-slate-500 hover:bg-slate-100">Cancel</button><button disabled={busy} className="rounded-xl bg-[#14243a] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : item ? 'Save test case' : 'Add test case'}</button></div>
  </form>
}

function Dialog({ title, children, onClose }) {
  return <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 p-4"><section role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="mb-5 flex items-center justify-between"><h2 className="text-base font-semibold text-slate-900">{title}</h2><button type="button" aria-label="Close dialog" onClick={onClose} className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-100">×</button></div>{children}</section></div>
}

function Overview({ analysis }) {
  const metrics = analysis?.metrics || {}
  const cards = [
    ['Total Requirements', metrics.totalRequirements || 0, 'In this project', 'cyan'],
    ['Implemented Requirements', metrics.implementedRequirements || 0, 'Implemented or verified', 'violet'],
    ['Verified Requirements', metrics.verifiedRequirements || 0, 'Evidence recorded', 'emerald'],
    ['Requirements Without Features', metrics.requirementsWithoutFeatures || 0, 'Unmapped', 'amber'],
    ['Requirements Without Test Cases', metrics.requirementsWithoutTestCases || 0, 'Missing test coverage', 'rose'],
    ['Failed Test Cases', metrics.failedTestCases || 0, 'Latest recorded result', 'rose'],
  ]
  const groups = analysis?.groups || { covered: [], partiallyCovered: [], uncovered: [] }
  return <div className="space-y-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([label, value, note, tone]) => <Metric key={label} label={label} value={value} note={note} tone={tone} />)}</div><div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]"><Panel title="Coverage metrics" subtitle="Numerator / denominator and percentage"><div className="space-y-5"><MetricProgress label="Implementation coverage" metric={metrics.implementationCoverage} tone="cyan" /><MetricProgress label="Test coverage" metric={metrics.testCoverage} tone="emerald" /><MetricProgress label="Verified coverage" metric={metrics.verifiedCoverage} tone="violet" /><MetricProgress label="Test pass rate" metric={metrics.testPassRate} tone="emerald" /></div></Panel><Panel title="Coverage distribution" subtitle="Rule-based status across requirements"><div className="space-y-4">{[['Covered', groups.covered?.length || 0, 'bg-emerald-500'], ['Partially covered', groups.partiallyCovered?.length || 0, 'bg-amber-500'], ['Uncovered', groups.uncovered?.length || 0, 'bg-rose-500']].map(([label, count, color]) => <div key={label}><div className="mb-1.5 flex justify-between text-xs"><span className="text-slate-600">{label}</span><span className="font-semibold text-slate-800">{count}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${metrics.totalRequirements ? count / metrics.totalRequirements * 100 : 0}%` }} /></div></div>)}</div><p className="mt-5 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">Coverage is based on user-recorded implementation status, mappings, latest test results, and explicit verification evidence. EnvFlow does not inspect source code.</p></Panel></div><Panel title="Requirements needing attention" subtitle="Highest priority findings from the rules engine"><FindingList requirements={[...(analysis?.findings?.failed_verification || []), ...(analysis?.findings?.unmapped || []), ...(analysis?.findings?.missing_test || [])].filter((item, index, list) => list.findIndex((other) => other.requirementId === item.requirementId) === index).slice(0, 6)} /></Panel></div>
}

function FindingList({ requirements }) {
  if (!requirements.length) return <p className="rounded-xl bg-emerald-50 px-4 py-5 text-center text-xs text-emerald-800">No outstanding coverage findings.</p>
  return <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><th className="pb-2 pr-3">Requirement</th><th className="pb-2 pr-3">Status</th><th className="pb-2">Findings</th></tr></thead><tbody className="divide-y divide-slate-100">{requirements.map((item) => <tr key={item.requirementId}><td className="py-3 pr-3"><span className="font-mono text-[10px] text-cyan-800">{item.requirementCode}</span><p className="mt-0.5 text-xs font-medium text-slate-800">{item.title}</p></td><td className="py-3 pr-3"><Badge value={item.implementationStatus}>{item.implementationStatus.replaceAll('_', ' ')}</Badge></td><td className="py-3"><div className="flex flex-wrap gap-1">{item.findings.map((finding) => <span key={finding} className="rounded-md bg-amber-50 px-2 py-1 text-[9px] text-amber-800">{finding.replaceAll('_', ' ')}</span>)}</div></td></tr>)}</tbody></table></div>
}

function RequirementsTable({ requirements, onEdit, onDelete, onVerify, search, setSearch, status, setStatus }) {
  return <Panel title="Project requirements" subtitle={`${requirements.length} shown · IDs are unique within this project`} action={<button type="button" onClick={() => onEdit(null)} className="rounded-xl bg-[#14243a] px-3 py-2 text-xs font-semibold text-white">+ Add requirement</button>}><div className="mb-4 grid gap-2 sm:grid-cols-[1fr_180px]"><input aria-label="Search requirements" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ID, title or description" className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs" /><select aria-label="Filter by implementation status" value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs"><option value="">All statuses</option>{['NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED', 'VERIFIED'].map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}</select></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><th className="pb-3 pr-3">Requirement</th><th className="pb-3 pr-3">Priority / status</th><th className="pb-3 pr-3">Features</th><th className="pb-3 pr-3">Test cases</th><th className="pb-3">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{requirements.map((item) => <tr key={item._id}><td className="py-3 pr-3"><span className="font-mono text-[10px] font-semibold text-cyan-800">{item.requirementCode}</span><p className="mt-1 max-w-xs text-xs font-medium text-slate-800">{item.title}</p><p className="mt-1 line-clamp-2 max-w-xs text-[10px] text-slate-400">{item.description || 'No description'}</p></td><td className="py-3 pr-3"><span className="block text-[10px] capitalize text-slate-500">{item.priority}</span><span className="mt-1.5 inline-flex"><Badge value={item.implementationStatus}>{item.implementationStatus.replaceAll('_', ' ')}</Badge></span></td><td className="py-3 pr-3 text-[10px] text-slate-600">{item.featureIds?.length ? item.featureIds.map((feature) => feature.name).join(', ') : <span className="text-rose-600">Unmapped</span>}</td><td className="py-3 pr-3 text-[10px] text-slate-600">{item.testCaseIds?.length ? item.testCaseIds.map((test) => <span key={test._id} className="mr-1 inline-block font-mono">{test.testCaseCode}</span>) : <span className="text-rose-600">No tests</span>}</td><td className="py-3"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => onEdit(item)} className="rounded-lg px-2 py-1.5 text-[10px] font-medium text-cyan-800 hover:bg-cyan-50">Edit</button>{item.implementationStatus === 'IMPLEMENTED' && <button type="button" onClick={() => onVerify(item)} className="rounded-lg px-2 py-1.5 text-[10px] font-medium text-emerald-700 hover:bg-emerald-50">Verify</button>}<button type="button" onClick={() => onDelete(item)} className="rounded-lg px-2 py-1.5 text-[10px] font-medium text-rose-600 hover:bg-rose-50">Delete</button></div></td></tr>)}</tbody></table>{requirements.length === 0 && <p className="py-8 text-center text-xs text-slate-400">No requirements match this filter.</p>}</div></Panel>
}

function MappingPanel({ requirements, items, type, selectedId, setSelectedId, selected, setSelected, onSave, onRunTest, onHistory, executionHistory, historyTestCase, onCreate, onDelete, onEdit, busy }) {
  const isFeature = type === 'feature'
  const label = isFeature ? 'feature' : 'test case'
  return <div className="space-y-5"><Panel title={`${isFeature ? 'Feature' : 'Test case'} mapping`} subtitle={`Associate one requirement with multiple ${label}s. A ${label} may be reused across requirements.`} action={<button type="button" onClick={onCreate} className="rounded-xl bg-[#14243a] px-3 py-2 text-xs font-semibold text-white">+ Add {label}</button>}>
    {!requirements.length ? <p className="text-xs text-slate-500">Add a requirement before creating mappings.</p> : <div className="grid gap-5 lg:grid-cols-[250px_1fr]"><label className="text-xs font-medium text-slate-600">Requirement<select aria-label={`Select requirement for ${label} mapping`} value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">{requirements.map((item) => <option key={item._id} value={item._id}>{item.requirementCode} · {item.title}</option>)}</select></label><div><div className="mb-3 flex items-center justify-between"><p className="text-xs font-medium text-slate-700">Available {label}s</p><button disabled={busy || !selectedId} type="button" onClick={() => onSave(selectedId, selected)} className="rounded-lg bg-cyan-50 px-3 py-2 text-[10px] font-semibold text-cyan-800 disabled:opacity-50">{busy ? 'Saving…' : 'Save mapping'}</button></div>{items.length ? <div className="grid gap-2 sm:grid-cols-2">{items.map((item) => <label key={item._id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:border-cyan-200"><input type="checkbox" checked={selected.includes(item._id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item._id] : current.filter((id) => id !== item._id))} className="mt-0.5 rounded border-slate-300 text-cyan-700" /><span className="min-w-0"><span className="block text-xs font-medium text-slate-800">{isFeature ? item.name : `${item.testCaseCode} · ${item.title}`}</span><span className="mt-1 block text-[10px] text-slate-400">{isFeature ? item.module || item.description || 'No module specified' : `${item.executionStatus} · ${item.expectedResult}`}</span></span></label>)}</div> : <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">No {label}s have been added to this project.</p>}</div></div>}
  </Panel>
  {isFeature && <Panel title="Application features" subtitle="Feature catalog for the selected project"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map((item) => <article key={item._id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="text-xs font-semibold text-slate-800">{item.name}</h3><p className="mt-1 text-[10px] text-cyan-700">{item.module || 'Uncategorized module'}</p></div><div className="flex gap-1"><button type="button" onClick={() => onEdit(item)} className="text-[10px] text-slate-500">Edit</button><button type="button" onClick={() => onDelete(item)} className="text-[10px] text-rose-600">Delete</button></div></div><p className="mt-3 text-[10px] leading-4 text-slate-500">{item.description || 'No description.'}</p><p className="mt-3 text-[10px] text-slate-400">Mapped to {requirements.filter((requirement) => requirement.featureIds?.some((feature) => feature._id === item._id)).length} requirement(s)</p></article>)}</div>{!items.length && <p className="text-xs text-slate-400">No application features defined yet.</p>}</Panel>}
  {!isFeature && <><Panel title="Test cases in this project" subtitle="Record results to build verification history"><div className="divide-y divide-slate-100">{items.map((item) => <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"><div><p className="font-mono text-[10px] font-semibold text-cyan-800">{item.testCaseCode}</p><p className="mt-1 text-xs font-medium text-slate-800">{item.title}</p></div><div className="flex flex-wrap items-center gap-1.5"><Badge value={item.executionStatus}>{item.executionStatus}</Badge><button type="button" onClick={() => onHistory(item)} className="rounded-lg px-2 py-1 text-[10px] text-cyan-800 hover:bg-cyan-50">History</button><button type="button" onClick={() => onEdit(item)} className="rounded-lg px-2 py-1 text-[10px] text-slate-500 hover:bg-slate-100">Edit</button><button type="button" onClick={() => onDelete(item)} className="rounded-lg px-2 py-1 text-[10px] text-rose-600 hover:bg-rose-50">Delete</button>{['PASSED', 'FAILED', 'NOT_RUN'].map((status) => <button key={status} type="button" onClick={() => onRunTest(item._id, status)} className="rounded-lg bg-slate-100 px-2 py-1.5 text-[9px] font-semibold text-slate-700 hover:bg-slate-200">Record {status.toLowerCase().replace('_', ' ')}</button>)}</div></div>)}</div>{!items.length && <p className="text-xs text-slate-400">No test cases have been added yet.</p>}</Panel>{historyTestCase && <Panel title={`Execution history · ${historyTestCase.testCaseCode}`} subtitle="User-recorded test outcome history"><div className="divide-y divide-slate-100">{executionHistory.map((execution) => <div key={execution._id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0"><div><Badge value={execution.executionStatus}>{execution.executionStatus}</Badge><p className="mt-2 text-xs text-slate-700">{execution.notes || 'No execution note.'}</p></div><time className="text-[10px] text-slate-400">{new Date(execution.executedAt).toLocaleString()}</time></div>)}</div>{executionHistory.length === 0 && <p className="text-xs text-slate-400">No execution records found for this test case.</p>}</Panel>}</>}
  </div>
}

function CoverageAnalysis({ analysis }) {
  const [filter, setFilter] = useState('all')
  const all = analysis?.requirements || []
  const rows = filter === 'all' ? all : filter === 'partial' ? analysis?.groups?.partiallyCovered || [] : filter === 'covered' ? analysis?.groups?.covered || [] : filter === 'uncovered' ? analysis?.groups?.uncovered || [] : analysis?.findings?.[filter] || []
  const options = [['all', 'All requirements'], ['covered', 'Covered'], ['partial', 'Partially covered'], ['uncovered', 'Uncovered'], ['unmapped', 'Missing features'], ['missing_test', 'Missing tests'], ['not_tested', 'Not tested'], ['verification_pending', 'Verification pending'], ['failed_verification', 'Failed verification']]
  return <Panel title="Coverage analysis" subtitle="Independent rule findings; one requirement may appear in multiple finding filters"><div className="mb-4 flex flex-wrap gap-2">{options.map(([value, label]) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-full px-3 py-1.5 text-[10px] font-semibold ${filter === value ? 'bg-[#14243a] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{label}{value !== 'all' && <span className="ml-1 opacity-70">{value === 'covered' ? analysis?.groups?.covered?.length || 0 : value === 'partial' ? analysis?.groups?.partiallyCovered?.length || 0 : value === 'uncovered' ? analysis?.groups?.uncovered?.length || 0 : analysis?.findings?.[value]?.length || 0}</span>}</button>)}</div><FindingList requirements={rows} /></Panel>
}

export default function RequirementsPage() {
  const ownerId = localStorage.getItem('envflow.ownerId') || ''
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [activeTab, setActiveTab] = useState(tabs[0])
  const [requirements, setRequirements] = useState([])
  const [features, setFeatures] = useState([])
  const [testCases, setTestCases] = useState([])
  const [executionHistory, setExecutionHistory] = useState([])
  const [historyTestCase, setHistoryTestCase] = useState(null)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editingRequirement, setEditingRequirement] = useState(null)
  const [editingFeature, setEditingFeature] = useState(null)
  const [editingTestCase, setEditingTestCase] = useState(null)
  const [selectedRequirementId, setSelectedRequirementId] = useState('')
  const [featureMappingDraft, setFeatureMappingDraft] = useState(null)
  const [testCaseMappingDraft, setTestCaseMappingDraft] = useState(null)

  const loadData = useCallback(async (id) => {
    if (!id) return
    setLoading(true); setError('')
    try {
      const [nextAnalysis, nextRequirements, nextFeatures, nextTestCases] = await Promise.all([
        fetchRequirementAnalysis(id), listRequirements(id), listFeatures(id), listTestCases(id),
      ])
      setAnalysis(nextAnalysis); setRequirements(nextRequirements); setFeatures(nextFeatures); setTestCases(nextTestCases)
      setFeatureMappingDraft(null); setTestCaseMappingDraft(null)
      setSelectedRequirementId((current) => nextRequirements.some((item) => item._id === current) ? current : nextRequirements[0]?._id || '')
    } catch (loadError) { setError(getError(loadError)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve().then(async () => {
      try {
        if (!/^[a-f\d]{24}$/i.test(ownerId)) return
        const available = await listRequirementProjects(ownerId)
        if (!active) return
        setProjects(available)
        const saved = localStorage.getItem('envflow.projectId') || ''
        const selected = available.find((project) => project._id === saved) || available[0]
        if (selected) { setProjectId(selected._id); localStorage.setItem('envflow.projectId', selected._id); await loadData(selected._id) }
      } catch (loadError) { if (active) setError(getError(loadError)) }
    })
    return () => { active = false }
  }, [ownerId, loadData])

  const selectedRequirement = useMemo(() => requirements.find((item) => item._id === selectedRequirementId), [requirements, selectedRequirementId])
  const selectedFeatureIds = featureMappingDraft?.requirementId === selectedRequirementId
    ? featureMappingDraft.ids
    : selectedRequirement?.featureIds?.map((item) => item._id) || []
  const selectedTestCaseIds = testCaseMappingDraft?.requirementId === selectedRequirementId
    ? testCaseMappingDraft.ids
    : selectedRequirement?.testCaseIds?.map((item) => item._id) || []
  const setSelectedFeatureIds = (update) => setFeatureMappingDraft((current) => ({
    requirementId: selectedRequirementId,
    ids: typeof update === 'function' ? update(current?.requirementId === selectedRequirementId ? current.ids : selectedFeatureIds) : update,
  }))
  const setSelectedTestCaseIds = (update) => setTestCaseMappingDraft((current) => ({
    requirementId: selectedRequirementId,
    ids: typeof update === 'function' ? update(current?.requirementId === selectedRequirementId ? current.ids : selectedTestCaseIds) : update,
  }))

  const visibleRequirements = useMemo(() => requirements.filter((item) => {
    const term = search.trim().toLowerCase()
    return (!statusFilter || item.implementationStatus === statusFilter) && (!term || `${item.requirementCode} ${item.title} ${item.description}`.toLowerCase().includes(term))
  }), [requirements, search, statusFilter])

  async function changeProject(id) { setProjectId(id); localStorage.setItem('envflow.projectId', id); await loadData(id) }
  async function runAction(action, successMessage) {
    setBusy(true); setError(''); setNotice('')
    try { await action(); setNotice(successMessage); await loadData(projectId); return true }
    catch (requestError) { setError(getError(requestError)); return false }
    finally { setBusy(false) }
  }
  async function saveRequirement(values) {
    if (await runAction(() => editingRequirement?._id ? updateRequirement(editingRequirement._id, values) : createRequirement(projectId, values), 'Requirement saved.')) setEditingRequirement(null)
  }
  async function removeRequirement(item) {
    if (!window.confirm(`Delete requirement ${item.requirementCode}?`)) return
    await runAction(() => deleteRequirement(item._id), 'Requirement deleted.')
  }
  async function saveFeature(values) {
    if (await runAction(() => editingFeature?._id ? updateFeature(editingFeature._id, values) : createFeature(projectId, values), 'Feature saved.')) setEditingFeature(null)
  }
  async function removeFeature(item) {
    if (!window.confirm(`Delete feature “${item.name}” and remove its mappings?`)) return
    await runAction(() => deleteFeature(item._id), 'Feature and its mappings deleted.')
  }
  async function saveTestCase(values) {
    if (await runAction(() => editingTestCase?._id ? updateTestCase(editingTestCase._id, values) : createTestCase(projectId, values), 'Test case saved.')) setEditingTestCase(null)
  }
  async function removeTestCase(item) {
    if (!window.confirm(`Delete test case ${item.testCaseCode}? Test cases with execution history are retained.`)) return
    await runAction(() => deleteTestCase(item._id), 'Test case deleted.')
  }
  async function saveMapping(kind, id, selectedIds) {
    await runAction(() => kind === 'feature' ? mapRequirementFeatures(id, selectedIds) : mapRequirementTestCases(id, selectedIds), `${kind === 'feature' ? 'Feature' : 'Test case'} mapping saved.`)
  }
  async function runTest(testCaseId, status) {
    await runAction(() => recordTestExecution(testCaseId, { executionStatus: status, notes: 'Recorded by user in Requirement Reality Checker.' }), `Test result recorded as ${status}.`)
  }
  async function loadExecutionHistory(testCase) {
    setError('')
    setHistoryTestCase(testCase)
    try { setExecutionHistory(await listTestExecutions(testCase._id)) }
    catch (historyError) { setError(getError(historyError)) }
  }
  async function verify(item) {
    const note = window.prompt('Enter a verification note (manual evidence).')
    if (!note?.trim()) return
    await runAction(() => verifyRequirement(item._id, { method: 'manual', note: note.trim() }), `${item.requirementCode} marked verified with manual evidence.`)
  }

  const tabsHeader = <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 print:hidden">{tabs.map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} aria-current={activeTab === tab ? 'page' : undefined} className={`shrink-0 rounded-lg px-3 py-2 text-[10px] font-semibold transition ${activeTab === tab ? 'bg-[#14243a] text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{tab}</button>)}</div>
  async function exportCsv() {
    try {
      const blob = await downloadRequirementReport(projectId)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'envflow-requirement-coverage.csv'
      document.body.append(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (downloadError) { setError(getError(downloadError)) }
  }

  return <AppShell>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Rule-based requirement traceability</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Requirement Reality Checker</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">Track implementation, feature mappings, and user-recorded verification evidence for each project requirement.</p></div>{projects.length > 0 && <label className="text-xs font-medium text-slate-500">Project<select aria-label="Select project" value={projectId} onChange={(event) => changeProject(event.target.value)} className="mt-1 block min-w-48 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700">{projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}</select></label>}</div>
    <div className="mb-5 rounded-xl border border-cyan-100 bg-cyan-50/70 px-4 py-3 text-[11px] leading-5 text-cyan-950">Analysis is based on information entered by project users. EnvFlow does not inspect source code or execute test suites automatically.</div>
    {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
    {!ownerId ? <Panel title="Workspace not configured"><p className="text-xs text-slate-500">Sign in and select a configured EnvFlow workspace to manage project requirements.</p></Panel> : !projectId ? <Panel title="No project available"><p className="text-xs text-slate-500">Create a project before using the Requirement Reality Checker.</p></Panel> : <>{tabsHeader}{loading && !analysis ? <div role="status" className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500">Loading project requirements…</div> : <>
      {activeTab === tabs[0] && <Overview analysis={analysis} />}
      {activeTab === tabs[1] && <RequirementsTable requirements={visibleRequirements} onEdit={(item) => setEditingRequirement(item || {})} onDelete={removeRequirement} onVerify={verify} search={search} setSearch={setSearch} status={statusFilter} setStatus={setStatusFilter} />}
      {activeTab === tabs[2] && <MappingPanel requirements={requirements} items={features} type="feature" selectedId={selectedRequirementId} setSelectedId={setSelectedRequirementId} selected={selectedFeatureIds} setSelected={setSelectedFeatureIds} onSave={(id, ids) => saveMapping('feature', id, ids)} onCreate={() => setEditingFeature({})} onEdit={setEditingFeature} onDelete={removeFeature} busy={busy} />}
      {activeTab === tabs[3] && <MappingPanel requirements={requirements} items={testCases} type="test" selectedId={selectedRequirementId} setSelectedId={setSelectedRequirementId} selected={selectedTestCaseIds} setSelected={setSelectedTestCaseIds} onSave={(id, ids) => saveMapping('test', id, ids)} onRunTest={runTest} onHistory={loadExecutionHistory} executionHistory={executionHistory} historyTestCase={historyTestCase} onCreate={() => setEditingTestCase({})} onEdit={setEditingTestCase} onDelete={removeTestCase} busy={busy} />}
      {activeTab === tabs[4] && <CoverageAnalysis analysis={analysis} />}
      {activeTab === tabs[5] && <Panel title="Coverage reports" subtitle="Project-level report, CSV export, and print-ready view" action={<div className="flex gap-2"><button type="button" onClick={exportCsv} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Export CSV</button><button type="button" onClick={() => window.print()} className="rounded-xl bg-[#14243a] px-3 py-2 text-xs font-semibold text-white">Print report</button></div>}><div className="print:block"><Overview analysis={analysis} /><div className="mt-5"><FindingList requirements={analysis?.requirements || []} /></div></div></Panel>}
    </>}</>}
    {editingRequirement !== null && <Dialog title={editingRequirement?._id ? 'Edit requirement' : 'Add requirement'} onClose={() => setEditingRequirement(null)}><RequirementForm item={editingRequirement} busy={busy} onCancel={() => setEditingRequirement(null)} onSubmit={saveRequirement} /></Dialog>}
    {editingFeature !== null && <Dialog title={editingFeature?._id ? 'Edit feature' : 'Add feature'} onClose={() => setEditingFeature(null)}><FeatureForm item={editingFeature} busy={busy} onCancel={() => setEditingFeature(null)} onSubmit={saveFeature} /></Dialog>}
    {editingTestCase !== null && <Dialog title={editingTestCase?._id ? 'Edit test case' : 'Add test case'} onClose={() => setEditingTestCase(null)}><TestCaseForm item={editingTestCase} busy={busy} onCancel={() => setEditingTestCase(null)} onSubmit={saveTestCase} /></Dialog>}
  </AppShell>
}
