import { Link } from 'react-router-dom'
import { ArrowUpRight, Fuel, Plus, ReceiptText, Wallet } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { dateKey, displayDate, money, profit, receivedMoney, startOfWeek, totalAdditional, totalBata, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'

export function DashboardSummaryPage() {
  const { expenses, excavators } = useAppData()
  const today = dateKey()
  const weekStart = startOfWeek()
  const monthStart = `${today.slice(0, 7)}-01`
  const todayRows = expenses.filter((row) => row.expense_date === today)
  const weekRows = expenses.filter((row) => row.expense_date >= weekStart && row.expense_date <= today)
  const monthRows = expenses.filter((row) => row.expense_date >= monthStart && row.expense_date <= today)
  const sumExpense = (rows) => rows.reduce((sum, row) => sum + totalExpense(row), 0)
  const sumReceived = (rows) => rows.reduce((sum, row) => sum + receivedMoney(row), 0)
  const allExpense = sumExpense(expenses)
  const allReceived = sumReceived(expenses)
  const recent = [...expenses].sort((a, b) => b.expense_date.localeCompare(a.expense_date)).slice(0, 8)

  return <>
    <PageHeading title="Good morning" description="Your fleet's operating income and expenses for today." actions={<><Link to="/reports" className="button"><ArrowUpRight size={14} />View reports</Link><Link to="/entry" className="button primary"><Plus size={15} />Add daily expense</Link></>} />
    <div className="stat-grid">
      <Stat label="Today's expenses" value={money(sumExpense(todayRows))} icon={<Wallet size={16} />} foot={`${todayRows.length} records logged`} />
      <Stat label="Today's received" value={money(sumReceived(todayRows))} icon={<ArrowUpRight size={16} />} foot="Money received today" />
      <Stat label="Today's profit" value={money(sumReceived(todayRows) - sumExpense(todayRows))} icon={<ReceiptText size={16} />} foot="Received minus expenses" />
      <Stat label="This week profit" value={money(sumReceived(weekRows) - sumExpense(weekRows))} icon={<ReceiptText size={16} />} foot={`${money(sumExpense(weekRows))} expenses`} />
      <Stat label="This month profit" value={money(sumReceived(monthRows) - sumExpense(monthRows))} icon={<ArrowUpRight size={16} />} foot={`${nowMonthLabel()} to date`} />
      <Stat label="Overall received" value={money(allReceived)} icon={<ArrowUpRight size={16} />} foot="All saved records" />
      <Stat label="Overall profit" value={money(allReceived - allExpense)} icon={<Wallet size={16} />} foot={`${money(allExpense)} overall expenses`} />
    </div>

    <h2 className="section-title">Excavator financial summary</h2>
    <div className="excavator-grid">
      {excavators.map((machine) => {
        const own = expenses.filter((row) => row.excavator_id === machine.id)
        const received = sumReceived(own)
        const expense = sumExpense(own)
        const hours = own.reduce((sum, row) => sum + Number(row.working_hours || 0), 0)
        return <section className="surface excavator-card" key={machine.id}>
          <div className="excavator-card-head"><span className="excavator-badge"><Fuel size={20} /></span><span className="status-pill">Active</span></div>
          <h2>{machine.name}</h2><span className="excavator-reg">{machine.registration_number || 'Registration not set'}</span>
          <div className="excavator-metrics">
            <Metric label="Received money" value={money(received)} />
            <Metric label="Total expenses" value={money(expense)} />
            <Metric label="Profit" value={money(received - expense)} />
            <Metric label="Operating hours" value={`${hours.toLocaleString('en-IN')} hrs`} />
            <Metric label="Bata & additional" value={money(own.reduce((sum, row) => sum + totalBata(row) + totalAdditional(row), 0))} />
          </div>
          <Link className="machine-detail-link" to="/history">View expense history <ArrowUpRight size={13} /></Link>
        </section>
      })}
    </div>

    <h2 className="section-title">Recent financial activity</h2>
    <section className="surface table-card"><div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Excavator</th><th>Received</th><th>Total expense</th><th>Profit</th><th>Location</th></tr></thead><tbody>
      {recent.map((row) => <tr key={row.id}><td>{displayDate(row.expense_date)}</td><td><strong>{row.excavator_name}</strong></td><td>{money(receivedMoney(row))}</td><td>{money(totalExpense(row))}</td><td><strong className={profit(row) >= 0 ? 'profit-positive' : 'profit-negative'}>{money(profit(row))}</strong></td><td>{row.work_location || '—'}</td></tr>)}
      {!recent.length && <tr><td colSpan="6"><div className="empty-state">No financial records yet.</div></td></tr>}
    </tbody></table></div></section>
  </>
}

function Stat({ label, value, icon, foot }) { return <section className="surface stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong className="stat-value">{value}</strong><div className="stat-foot">{foot}</div></section> }
function Metric({ label, value }) { return <div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong></div> }
function nowMonthLabel() { return new Date().toLocaleDateString('en-IN', { month: 'long' }) }
