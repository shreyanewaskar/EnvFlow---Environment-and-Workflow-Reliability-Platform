const iconStyles = {
  indigo: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
  cyan: 'bg-cyan-50 text-cyan-700 ring-cyan-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  violet: 'bg-violet-50 text-violet-600 ring-violet-100',
}

export default function MetricCard({ label, value, note, icon: Icon, tone = 'indigo' }) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_14px_rgba(15,23,42,0.035)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-[27px] font-semibold leading-none tracking-tight text-slate-900">{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${iconStyles[tone]}`}>
          <Icon className="h-[19px] w-[19px]" />
        </div>
      </div>
      <p className="mt-4 text-[11px] leading-4 text-slate-400">{note}</p>
    </article>
  )
}