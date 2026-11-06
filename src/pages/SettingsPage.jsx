import { useState } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useAppData } from '../context/AppContext.jsx'
import { PageHeading } from '../components/PageHeading.jsx'

export function SettingsPage() {
  const { remote } = useAppData()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const changePassword = async (event) => {
    event.preventDefault(); setMessage(''); setError('')
    if (password.length < 8) { setError('Use at least 8 characters for your new password.'); return }
    if (password !== confirm) { setError('The passwords do not match.'); return }
    setBusy(true)
    try { const { error: issue } = await supabase.auth.updateUser({ password }); if (issue) throw issue; setPassword(''); setConfirm(''); setMessage('Password updated successfully.') } catch (issue) { setError(issue.message || 'Could not update password.') } finally { setBusy(false) }
  }
  return <>
    <PageHeading title="Settings" description="Manage account security and application configuration." />
    <div className="settings-grid"><nav className="surface settings-nav"><button className="active"><KeyRound size={15} />Account security</button><button><ShieldCheck size={15} />Data & access</button></nav><section className="surface settings-panel"><h2>Change password</h2><p>Choose a strong password that you do not use elsewhere.</p>
      {!remote && <div className="alert success">Demo mode has no account password. Configure Supabase to enable administrator account security.</div>}
      {message && <div className="alert success" role="status">{message}</div>}{error && <div className="alert error" role="alert">{error}</div>}
      {remote && <form onSubmit={changePassword}><div className="field-grid"><div className="field"><label htmlFor="new-password">New password</label><input id="new-password" className="field-input" type="password" minLength="8" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div><div className="field"><label htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" className="field-input" type="password" minLength="8" autoComplete="new-password" required value={confirm} onChange={(event) => setConfirm(event.target.value)} /></div></div><div className="settings-submit"><button className="button primary" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button></div></form>}
      <div className="settings-rule" /><h2>Data connection</h2><p>{remote ? 'Connected to Supabase. Records are stored in the configured PostgreSQL database and protected by Row Level Security.' : 'Local demo storage. Records stay in this browser and are not shared across devices.'}</p><div className={`connection-status ${remote ? 'connected' : ''}`}><span />{remote ? 'Supabase configured' : 'Local demo mode'}</div>
    </section></div>
  </>
}