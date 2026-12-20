import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'

function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-20">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">
        Environment &amp; workflow reliability
      </p>
      <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
        EnvFlow
      </h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
        Understand the Environment. Track the Workflow. Find the Failure.
      </p>
      <p className="mt-10 text-sm text-slate-500">
        Project initialization is complete. Feature development will be added in later phases.
      </p>
    </main>
  )
}

function NotFoundPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-20">
      <h1 className="text-3xl font-bold text-slate-950">Page not found</h1>
      <Link className="mt-4 inline-block text-cyan-700 underline" to="/">
        Return to EnvFlow
      </Link>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
