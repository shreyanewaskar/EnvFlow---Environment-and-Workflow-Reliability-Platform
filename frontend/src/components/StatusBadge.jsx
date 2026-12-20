const statusStyles = {
  succeeded: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
  running: 'bg-blue-50 text-blue-700 ring-blue-600/10',
  queued: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  pending: 'bg-slate-100 text-slate-600 ring-slate-500/10',
  failed: 'bg-rose-50 text-rose-700 ring-rose-600/10',
  stuck: 'bg-amber-50 text-amber-800 ring-amber-600/10',
  incomplete: 'bg-orange-50 text-orange-800 ring-orange-600/10',
  critical: 'bg-rose-50 text-rose-700 ring-rose-600/10',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/10',
  info: 'bg-blue-50 text-blue-700 ring-blue-600/10',
}

export default function StatusBadge({ status }) {
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${statusStyles[status] || 'bg-slate-100 text-slate-600 ring-slate-500/10'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{label}
    </span>
  )
}