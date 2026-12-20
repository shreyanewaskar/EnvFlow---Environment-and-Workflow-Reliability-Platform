import { Link } from 'react-router-dom'

export default function AuthLayout({ eyebrow, title, description, children, footerText, footerLink, footerHref }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#101b2d] px-4 py-10 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-36 -top-40 h-[28rem] w-[28rem] rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-48 -right-36 h-[34rem] w-[34rem] rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>
      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/10 bg-white shadow-2xl shadow-black/30 lg:grid-cols-[1fr_0.92fr]">
        <section className="hidden flex-col justify-between bg-[#14243a] p-10 text-white lg:flex xl:p-14">
          <Link to="/login" className="flex w-fit items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400 text-lg font-black text-slate-950">E</span>
            <span><span className="block text-sm font-semibold tracking-tight">EnvFlow</span><span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[.18em] text-slate-400">Reliability intelligence</span></span>
          </Link>
          <div className="max-w-sm">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 17.5V6.8a1 1 0 0 1 1.5-.86l5.5 3.2 6.5-3.8a1 1 0 0 1 1.5.86v10.7a1 1 0 0 1-.5.86l-7 4.1-7-4.1a1 1 0 0 1-.5-.86Z"/><path d="m4.5 6 7 4.1 7-4.1M11.5 10.1v12.2"/></svg></div>
            <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-300">Understand the environment</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">See the signals behind every workflow.</h2>
            <p className="mt-4 text-sm leading-6 text-slate-400">Compare configuration safely, monitor business processes, and investigate possible correlations in one workspace.</p>
          </div>
          <p className="text-[10px] text-slate-500">Built for clearer operational decisions.</p>
        </section>
        <section className="p-6 sm:p-10 lg:p-12 xl:p-14">
          <Link to="/login" className="mb-8 inline-flex items-center gap-2 lg:hidden"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400 text-sm font-black text-slate-950">E</span><span className="text-sm font-semibold text-slate-900">EnvFlow</span></Link>
          <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-cyan-700">{eyebrow}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>
          <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
          <div className="mt-7">{children}</div>
          <p className="mt-7 text-center text-xs text-slate-500">{footerText} <Link to={footerHref} className="font-semibold text-cyan-800 hover:text-cyan-950">{footerLink}</Link></p>
        </section>
      </div>
    </main>
  )
}
