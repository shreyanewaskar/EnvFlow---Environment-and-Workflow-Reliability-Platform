import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import { registerAccount, saveSession } from '../services/authApi.js'

const inputClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-4 focus:ring-cyan-600/10'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      saveSession(await registerAccount({ name, email, password }))
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || 'Account registration could not be completed. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout eyebrow="Get started" title="Create your account" description="Set up your EnvFlow workspace with a secure personal account." footerText="Already have an account?" footerLink="Sign in" footerHref="/login">
      <form onSubmit={submit} className="space-y-4">
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-5 text-rose-700">{error}</div>}
        <div><label htmlFor="register-name" className="block text-xs font-medium text-slate-700">Full name</label><input id="register-name" autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Alex Morgan" className={inputClass} /></div>
        <div><label htmlFor="register-email" className="block text-xs font-medium text-slate-700">Email address</label><input id="register-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className={inputClass} /></div>
        <div><label htmlFor="register-password" className="block text-xs font-medium text-slate-700">Password</label><input id="register-password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 10 characters" className={inputClass} /><p className="mt-1.5 text-[10px] text-slate-400">Use 10–128 characters. Avoid reusing a password from another account.</p></div>
        <div><label htmlFor="register-confirm-password" className="block text-xs font-medium text-slate-700">Confirm password</label><input id="register-confirm-password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your password" className={inputClass} /></div>
        <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14243a] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#203754] disabled:cursor-wait disabled:opacity-60">{loading ? 'Creating account…' : 'Create account'}<span aria-hidden="true">→</span></button>
        <p className="text-center text-[10px] leading-5 text-slate-400">Passwords are hashed before storage. New accounts start with member access.</p>
      </form>
    </AuthLayout>
  )
}
