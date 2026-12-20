import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import { loginAccount, saveSession } from '../services/authApi.js'

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-4 focus:ring-cyan-600/10'

export default function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      saveSession(await loginAccount({ email, password }))
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Sign in could not be completed. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout eyebrow="Welcome back" title="Sign in to EnvFlow" description="Access your projects, environments, and workflow reliability signals." footerText="New to EnvFlow?" footerLink="Create an account" footerHref="/register">
      <form onSubmit={submit} className="space-y-5">
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700">{error}</div>}
        <div><label htmlFor="login-email" className="block text-xs font-medium text-slate-700">Email address</label><input id="login-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className={inputClass} /></div>
        <div><div className="flex items-center justify-between"><label htmlFor="login-password" className="block text-xs font-medium text-slate-700">Password</label><span className="text-[10px] text-slate-400">Secure account access</span></div><div className="relative"><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className={`${inputClass} pr-16`} /><button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1 py-1 text-[10px] font-semibold text-slate-500 hover:text-slate-900" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div></div>
        <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14243a] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#203754] disabled:cursor-wait disabled:opacity-60">{loading ? 'Signing in…' : 'Sign in'}<span aria-hidden="true">→</span></button>
        <p className="text-center text-[10px] leading-5 text-slate-400">Your session is protected with a signed access token. Never share your password.</p>
      </form>
    </AuthLayout>
  )
}
