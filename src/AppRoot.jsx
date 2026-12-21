import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, CircleHelp, LogOut, Menu } from 'lucide-react'
import { AppProvider } from './context/AppContext.jsx'
import { supabase } from './lib/supabase.js'
import { LoginPage } from './pages/LoginPage.jsx'
import { DashboardSummaryPage } from './pages/DashboardSummaryPage.jsx'
import { ExpenseEntryPage } from './pages/ExpenseEntryPage.jsx'
import { HistoryPage } from './pages/HistoryPage.jsx'
import { ReportsPage } from './pages/ReportsPage.jsx'
import { ExcavatorsPage } from './pages/ExcavatorsPage.jsx'
import { SettingsPage } from './pages/SettingsPage.jsx'
import { Sidebar } from './components/Sidebar.jsx'
import './app.css'

function AuthGate() {
  const [user, setUser] = useState(() => !supabase && localStorage.getItem('excavator-demo-session') === 'active' ? { email: 'Demo administrator', demo: true } : null)
  const [checking, setChecking] = useState(Boolean(supabase))
  const [mobileNav, setMobileNav] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (!supabase) return undefined
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      let nextUser = data.session?.user ?? null
      if (nextUser) {
        const { data: isAdmin } = await supabase.rpc('is_admin')
        if (!isAdmin) { await supabase.auth.signOut(); nextUser = null }
      }
      if (active) { setUser(nextUser); setChecking(false) }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setUser(null)
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  const login = async (email, password) => {
    if (!supabase) {
      localStorage.setItem('excavator-demo-session', 'active')
      setUser({ email: 'Demo administrator', demo: true })
      return
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    const { data: isAdmin, error: roleError } = await supabase.rpc('is_admin')
    if (roleError || !isAdmin) {
      await supabase.auth.signOut()
      throw new Error('This account is not authorized as an administrator.')
    }
    setUser(data.user)
  }
  const logout = async () => {
    if (user?.demo) localStorage.removeItem('excavator-demo-session')
    else await supabase?.auth.signOut()
    setUser(null)
    navigate('/login')
  }

  if (checking) return <div className="screen-loader"><span className="loader" />Loading workspace</div>
  if (!user) return <Routes><Route path="/login" element={<LoginPage onLogin={login} />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>
  return <AppProvider remote={Boolean(supabase)}>
    <div className="app-shell">
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <Sidebar open={mobileNav} onNavigate={() => setMobileNav(false)} onLogout={logout} />
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={19} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageTitle(location.pathname)}</strong></div>
          <div className="top-actions"><button className="icon-button help-button" aria-label="Help"><CircleHelp size={18} /></button><span className="top-divider" /><span className="avatar">{user.demo ? 'D' : (user.email?.[0] ?? 'A').toUpperCase()}</span><span className="user-label"><b>{user.demo ? 'Demo Admin' : user.email?.split('@')[0]}</b><small>Administrator</small></span><button className="icon-button" aria-label="Log out" title="Log out" onClick={logout}><LogOut size={17} /></button><ChevronDown className="user-chevron" size={14} /></div>
        </header>
        <div className="page-content"><Routes>
          <Route path="/" element={<DashboardSummaryPage />} /><Route path="/entry" element={<ExpenseEntryPage />} /><Route path="/entry/:id" element={<ExpenseEntryPage />} />
          <Route path="/history" element={<HistoryPage />} /><Route path="/reports" element={<ReportsPage />} /><Route path="/excavators" element={<ExcavatorsPage />} /><Route path="/settings" element={<SettingsPage />} /><Route path="*" element={<Navigate to="/" replace />} />
        </Routes></div>
      </main>
    </div>
  </AppProvider>
}

function pageTitle(path) {
  if (path.startsWith('/entry')) return 'Daily expense entry'
  if (path === '/history') return 'Expense history'
  if (path === '/reports') return 'Reports & analytics'
  if (path === '/excavators') return 'Excavators'
  if (path === '/settings') return 'Settings'
  return 'Dashboard'
}

export default function AppRoot() { return <BrowserRouter><AuthGate /></BrowserRouter> }