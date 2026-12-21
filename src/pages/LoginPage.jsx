import { useState } from 'react'
import { ArrowRight, Truck } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import lockscreenImage from '../assets/lockscreen.jpg'

export function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event?.preventDefault(); setError(''); setBusy(true)
    try { await onLogin(email, password) } catch (issue) { setError(issue.message || 'Sign in failed. Check your credentials.') } finally { setBusy(false) }
  }
  return <div className="login-page">
    <section className="login-visual" style={{ backgroundImage: `linear-gradient(135deg, rgba(22,56,78,.86), rgba(22,56,78,.58)), url(${lockscreenImage})` }}><div className="login-brand"><span className="brand-mark"><Truck size={20} /></span><strong>P&amp;S Earth Movers</strong></div><div className="login-message"><span className="eyebrow">Fleet operations, made clear</span><h1>Know what every working hour costs.</h1><p>Keep your excavator expenses organized, accountable, and ready for the next decision.</p></div><div className="login-foot">Expense management for your fleet</div></section>
    <section className="login-form-wrap"><form className="login-form" onSubmit={submit}><h2>Admin sign in</h2><p>Use your administrator account to continue.</p>
      {error && <div className="alert error" role="alert">{error}</div>}
      {supabase && <><div className="field"><label htmlFor="email">Email address</label><input id="email" className="field-input" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@company.com" /></div><div className="field"><label htmlFor="password">Password</label><input id="password" className="field-input" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" /></div><button className="button primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight size={15} /></button><div className="login-divider">SECURE ADMIN ACCESS</div><div className="login-note">Access is managed through your Supabase Auth administrator account.</div></>}
      {!supabase && <><div className="alert success">Demo mode is active. Data stays in this browser.</div><button className="button primary" type="button" disabled={busy} onClick={submit}>{busy ? 'Opening workspace…' : 'Open demo workspace'}<ArrowRight size={15} /></button><div className="login-divider">LOCAL PREVIEW</div><div className="login-note">Configure Supabase environment variables to enable secure administrator authentication and shared database storage.</div></>}
    </form></section>
  </div>
}