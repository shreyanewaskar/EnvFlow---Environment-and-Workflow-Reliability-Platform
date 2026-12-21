import { useCallback, useEffect, useMemo, useState } from 'react'
import AppShell, { Glyph } from '../components/AppShell.jsx'
import { createComparison, createEnvironment, listComparisons, listEnvironments, listSnapshots, listWorkspaceProjects, uploadSnapshot } from '../services/environmentApi.js'

const environmentOrder = ['Development', 'Staging', 'Production']
const errorText = (error) => error.response?.data?.error?.message || 'The request could not be completed. Check the API connection and try again.'

function EnvironmentCard({ environment, snapshots, onUpload, uploading }) {
  const latest = snapshots[0]
  const keyCount = latest?.configurationKeys?.length || 0
  const sensitiveCount = latest?.configurationKeys?.filter((item) => item.isSensitive).length || 0
  const missingSafeValues = latest?.configurationKeys?.some((item) => !item.isSensitive && item.safeValue === undefined) || false
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)]">
      <div className="flex items-start justify-between gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700"><Glyph name="sliders" /></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">{environment.name}</span></div>
      <h2 className="mt-4 text-sm font-semibold text-slate-900">{environment.name}</h2><p className="mt-1 min-h-5 text-xs text-slate-500">{environment.description || 'Environment configuration'}</p>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><div><p className="text-[11px] font-medium text-slate-700">{latest ? `${keyCount} configuration keys` : 'No snapshot uploaded'}</p><p className="mt-1 text-[10px] text-slate-400">{latest ? `${sensitiveCount} sensitive key names; values are discarded` : 'Upload an .env file to create a snapshot'}</p></div><label className={`cursor-pointer rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 ${uploading ? 'pointer-events-none opacity-50' : ''}`}>{uploading ? 'Uploading…' : 'Upload .env'}<input type="file" accept=".env,.env.*,text/plain" className="sr-only" aria-label={`Upload .env for ${environment.name}`} disabled={uploading} title="Accepted filenames include .env, .env.production, Development.env, and Production.env." onChange={(event) => { const [file] = event.target.files || []; if (file) onUpload(environment._id, file); event.target.value = '' }} /></label></div>
      {latest && <details className="mt-3 rounded-xl border border-slate-100"><summary className="cursor-pointer px-3 py-2.5 text-[10px] font-semibold text-slate-600">View configuration details ({keyCount})</summary><div className="max-h-64 overflow-auto border-t border-slate-100"><table className="w-full text-left"><thead className="sticky top-0 bg-slate-50"><tr><th className="px-3 py-2 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Key</th><th className="px-3 py-2 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Value</th></tr></thead><tbody className="divide-y divide-slate-100">{latest.configurationKeys.map((key) => <tr key={key.keyName}><th scope="row" className="break-all px-3 py-2 font-mono text-[10px] font-medium text-slate-700">{key.keyName}</th><td className={`max-w-40 break-all px-3 py-2 font-mono text-[10px] ${key.isSensitive ? 'text-amber-700' : 'text-slate-600'}`}>{key.isSensitive ? '••••••••' : key.safeValue ?? <span className="font-sans text-slate-400">Not compared</span>}</td></tr>)}</tbody></table></div><p className="px-3 py-2 text-[9px] text-slate-400">Only explicitly approved values are displayed. Sensitive values are discarded during upload.</p></details>}
      {latest && missingSafeValues && <p className="mt-2 text-[10px] leading-4 text-amber-700">This snapshot may predate safe-value comparison. Re-upload this environment’s .env file to compare approved values.</p>}
      {latest && <p className="mt-3 truncate text-[10px] text-slate-400" title={latest.uploadedFileName}>Latest: {latest.uploadedFileName} · {new Date(latest.createdAt).toLocaleDateString()}</p>}
    </article>
  )
}

function ComparisonResult({ comparison, environments }) {
  const source = environments.find((item) => item._id === comparison.sourceEnvironmentId)?.name || 'Source'
  const target = environments.find((item) => item._id === comparison.targetEnvironmentId)?.name || 'Target'
  const summary = comparison.summary || { matching: comparison.matchingKeys?.length || 0, different: comparison.mismatchedKeys?.length || 0, missing: (comparison.missingKeys?.length || 0) + (comparison.extraKeys?.length || 0), notCompared: (comparison.uncomparedKeys?.length || 0) + (comparison.uncomparedSensitiveKeys?.length || 0) }
  const statusStyles = {
    matching: 'bg-emerald-50 text-emerald-700',
    different: 'bg-violet-50 text-violet-700',
    missing: 'bg-rose-50 text-rose-700',
    'not-compared': 'bg-slate-100 text-slate-600',
  }
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex flex-wrap items-center justify-between gap-2 p-5"><div><h3 className="text-xs font-semibold text-slate-800">{source} <span className="text-slate-400">compared with</span> {target}</h3><p className="mt-1 text-[10px] text-slate-400">{new Date(comparison.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">{comparison.comparisonStatus}</span></div><div className="grid grid-cols-2 gap-2 px-5 pb-4 sm:grid-cols-4">{[['Matching', summary.matching, 'text-emerald-700'], ['Different', summary.different, 'text-violet-700'], ['Missing', summary.missing, 'text-rose-700'], ['Not compared', summary.notCompared, 'text-slate-600']].map(([label, count, color]) => <div key={label} className="rounded-xl bg-slate-50 px-3 py-2"><p className={`text-sm font-semibold ${color}`}>{count}</p><p className="mt-0.5 text-[9px] text-slate-500">{label}</p></div>)}</div><div className="overflow-x-auto border-t border-slate-100"><table className="w-full min-w-[620px] text-left"><thead className="bg-slate-50"><tr><th className="px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Configuration key</th><th className="px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400">{source}</th><th className="px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400">{target}</th><th className="px-4 py-3 text-[9px] font-semibold uppercase tracking-wide text-slate-400">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{(comparison.comparisonRows || []).map((row) => <tr key={row.keyName}><th scope="row" className="max-w-56 break-all px-4 py-3 font-mono text-[10px] font-medium text-slate-700">{row.keyName}</th><td className={`max-w-56 break-all px-4 py-3 font-mono text-[10px] ${row.isSensitive ? 'text-amber-700' : 'text-slate-600'}`}>{!row.sourcePresent ? <span className="font-sans text-slate-400">—</span> : row.isSensitive ? '••••••••' : row.sourceValue ?? <span className="font-sans text-slate-400">Unavailable</span>}</td><td className={`max-w-56 break-all px-4 py-3 font-mono text-[10px] ${row.isSensitive ? 'text-amber-700' : 'text-slate-600'}`}>{!row.targetPresent ? <span className="font-sans text-slate-400">—</span> : row.isSensitive ? '••••••••' : row.targetValue ?? <span className="font-sans text-slate-400">Unavailable</span>}</td><td className="px-4 py-3"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-semibold ${statusStyles[row.status] || statusStyles['not-compared']}`}>{row.status === 'not-compared' ? 'Not compared' : row.status}</span></td></tr>)}</tbody></table>{!comparison.comparisonRows?.length && <p className="px-5 py-6 text-xs text-slate-400">Detailed comparison data is unavailable for this history entry.</p>}</div></article>
  )
}

export default function EnvironmentAnalyzerPage() {
  const ownerId = localStorage.getItem('envflow.ownerId') || ''
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState(() => localStorage.getItem('envflow.projectId') || '')
  const [environments, setEnvironments] = useState([])
  const [snapshots, setSnapshots] = useState({})
  const [comparisons, setComparisons] = useState([])
  const [sourceId, setSourceId] = useState('')
  const [targetId, setTargetId] = useState('')
  const [newEnvironment, setNewEnvironment] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploadingId, setUploadingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const canCompare = useMemo(() => sourceId && targetId && sourceId !== targetId, [sourceId, targetId])

  const loadProjectData = useCallback(async (nextProjectId) => {
    if (!nextProjectId) return
    setLoading(true)
    setError('')
    try {
      const [envs, reports] = await Promise.all([listEnvironments(nextProjectId), listComparisons(nextProjectId)])
      setEnvironments(envs)
      setComparisons(reports)
      const snapshotEntries = await Promise.all(envs.map(async (environment) => [environment._id, await listSnapshots(environment._id)]))
      setSnapshots(Object.fromEntries(snapshotEntries))
      setSourceId((current) => envs.some((item) => item._id === current) ? current : envs[0]?._id || '')
      setTargetId((current) => envs.some((item) => item._id === current && item._id !== (envs[0]?._id)) ? current : envs[1]?._id || '')
    } catch (loadError) { setError(errorText(loadError)) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (!/^[a-f\d]{24}$/i.test(ownerId)) return
    Promise.resolve().then(async () => {
      try {
        const available = await listWorkspaceProjects(ownerId)
        setProjects(available)
        const savedProjectId = localStorage.getItem('envflow.projectId') || ''
        const preferred = available.some((item) => item._id === savedProjectId) ? savedProjectId : available[0]?._id || ''
        setProjectId(preferred)
        if (preferred) { localStorage.setItem('envflow.projectId', preferred); await loadProjectData(preferred) }
      } catch (loadError) { setError(errorText(loadError)) }
    })
  }, [ownerId, loadProjectData])

  async function chooseProject(nextId) {
    setProjectId(nextId)
    localStorage.setItem('envflow.projectId', nextId)
    setEnvironments([]); setSnapshots({}); setComparisons([])
    await loadProjectData(nextId)
  }

  async function addEnvironment() {
    if (!newEnvironment || !projectId) return
    setError(''); setNotice('')
    try {
      await createEnvironment(projectId, { name: newEnvironment })
      setNewEnvironment('')
      setNotice(`${newEnvironment} environment added.`)
      await loadProjectData(projectId)
    } catch (createError) { setError(errorText(createError)) }
  }

  async function handleUpload(environmentId, file) {
    setUploadingId(environmentId); setError(''); setNotice('')
    try {
      const result = await uploadSnapshot(environmentId, file)
      const safeCount = result.configurationKeys.filter((item) => item.safeValue !== undefined).length
      setNotice(`Snapshot created: ${result.configurationKeys.length} keys recorded, including ${safeCount} approved safe values. Sensitive values were discarded.`)
      await loadProjectData(projectId)
    } catch (uploadError) { setError(errorText(uploadError)) }
    finally { setUploadingId('') }
  }

  async function compare() {
    setError(''); setNotice('')
    try {
      await createComparison(projectId, sourceId, targetId)
      setNotice('Configuration comparison completed. Approved safe values are shown; sensitive values remain hidden.')
      await loadProjectData(projectId)
    } catch (compareError) { setError(errorText(compareError)) }
  }

  const availableEnvironmentNames = environmentOrder.filter((name) => !environments.some((environment) => environment.name === name))

  return (
    <AppShell>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-700">Configuration intelligence</p><h1 className="text-[28px] font-semibold tracking-tight text-slate-900">Environment analyzer</h1><p className="mt-2 text-sm text-slate-500">Compare approved configuration values across environments; secrets are always discarded.</p></div>{projects.length > 0 && <select aria-label="Select project" value={projectId} onChange={(event) => chooseProject(event.target.value)} className="max-w-[260px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700">{projects.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select>}</div>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{notice}</div>}
      {!ownerId ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><h2 className="text-sm font-semibold">Workspace owner ID required</h2><p className="mt-2 text-xs text-slate-500">Configure a workspace from the dashboard to analyze environments.</p></section>
        : projects.length === 0 && !loading ? <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><h2 className="text-sm font-semibold">No projects available</h2><p className="mt-2 text-xs text-slate-500">Create a project before configuring environments.</p></section>
          : <>
            <section className="mb-7"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-900">Environments</h2><p className="mt-1 text-xs text-slate-400">Safe values are retained only for an explicit allowlist; secret values are discarded.</p></div>{availableEnvironmentNames.length > 0 && <div className="flex gap-2"><select aria-label="New environment type" value={newEnvironment} onChange={(event) => setNewEnvironment(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"><option value="">Add environment…</option>{availableEnvironmentNames.map((name) => <option key={name}>{name}</option>)}</select><button disabled={!newEnvironment || loading} onClick={addEnvironment} className="rounded-xl bg-[#14243a] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Add</button></div>}</div>
              {loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl bg-white" />)}</div> : environments.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center text-xs text-slate-400">Add an environment to begin analyzing its configuration.</div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{environments.map((environment) => <EnvironmentCard key={environment._id} environment={environment} snapshots={snapshots[environment._id] || []} onUpload={handleUpload} uploading={uploadingId === environment._id} />)}</div>}
            </section>
            <section className="mb-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6"><div className="mb-4"><h2 className="text-sm font-semibold text-slate-900">Compare environments</h2><p className="mt-1 text-xs text-slate-400">Uses the latest snapshot available for each selected environment.</p></div><div className="flex flex-col gap-3 sm:flex-row sm:items-end"><div className="flex-1"><label htmlFor="source-env" className="mb-1.5 block text-[11px] font-medium text-slate-600">Source environment</label><select id="source-env" value={sourceId} onChange={(event) => setSourceId(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="">Select source</option>{environments.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></div><div className="flex-1"><label htmlFor="target-env" className="mb-1.5 block text-[11px] font-medium text-slate-600">Target environment</label><select id="target-env" value={targetId} onChange={(event) => setTargetId(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700"><option value="">Select target</option>{environments.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}</select></div><button disabled={!canCompare || loading} onClick={compare} className="rounded-xl bg-cyan-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50">Compare configs</button></div>{environments.length > 0 && environments.some((item) => !(snapshots[item._id]?.length)) && <p className="mt-3 text-[10px] text-amber-700">Both environments need an uploaded snapshot before comparison.</p>}</section>
            <section><div className="mb-4"><h2 className="text-sm font-semibold text-slate-900">Comparison history</h2><p className="mt-1 text-xs text-slate-400">Safe allowlisted values appear side by side. Sensitive fields show bullets and are excluded from matching/different counts.</p></div>{comparisons.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center text-xs text-slate-400">No comparisons yet. Upload snapshots for two environments to compare them.</div> : <div className="space-y-3">{comparisons.map((item) => <ComparisonResult key={item._id} comparison={item} environments={environments} />)}</div>}</section>
          </>}
    </AppShell>
  )
}