import { NavLink } from 'react-router-dom'
import { BarChart3, ClipboardList, LayoutDashboard, LogOut, Settings, Truck, Wallet, X } from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/entry', label: 'Daily expense entry', icon: Wallet },
  { to: '/history', label: 'Expense history', icon: ClipboardList },
  { to: '/excavators', label: 'Excavators', icon: Truck },
  { to: '/reports', label: 'Reports & analytics', icon: BarChart3 },
]

export function Sidebar({ open, onNavigate, onLogout }) {
  return <aside className={`sidebar ${open ? 'open' : ''}`}>
    <div className="brand"><div className="brand-mark"><Truck size={20} /></div><div><span className="brand-name">P&amp;S Earth Movers</span><span className="brand-caption">Fleet expense management</span></div><button className="sidebar-close icon-button" aria-label="Close navigation" onClick={onNavigate}><X size={18} /></button></div>
    <div className="nav-section-label">OPERATIONS</div>
    <nav className="nav-list">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><span className="nav-icon"><Icon size={17} /></span>{label}</NavLink>)}</nav>
    <div className="nav-spacer" />
    <div className="sidebar-divider" />
    <NavLink to="/settings" onClick={onNavigate} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><span className="nav-icon"><Settings size={17} /></span>Settings</NavLink>
    <button className="nav-link sidebar-logout" onClick={onLogout}><span className="nav-icon"><LogOut size={17} /></span>Log out</button>
    <div className="sidebar-divider" />
    <div className="workspace-chip"><span className="machine-dot"><Truck size={15} /></span><span><strong>Fleet workspace</strong><small>3 active excavators</small></span></div>
    <div className="sidebar-footer">P&amp;S Earth Movers · Private workspace</div>
  </aside>
}