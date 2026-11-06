import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowUpRight, Fuel, Plus, ReceiptText, Wallet } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { dateKey, displayDate, inRange, money, startOfWeek, totalAdditional, totalBata, totalDiesel, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'

const COLORS = ['#367da4', '#d2a253', '#54a289']
const compactMoney = (value) => value >= 100000 ? `₹${(value / 100000).toFixed(1)}L` : `₹${Math.round(value / 1000)}k`

export function DashboardPage() {
  const { expenses, excavators } = useAppData()
  const [range, setRange] = useState('7 days')
  const [now] = useState(() => new Date())
  const today = dateKey(now)
  const weekStart = startOfWeek(now)
  const monthStart = `${today.slice(0, 7)}-01`
  const todayRows = expenses.filter((row) => row.expense_date === today)
  const weekRows = expenses.filter((row) => row.expense_date >= weekStart && row.expense_date <= today)
  const monthRows = expenses.filter((row) => row.expense_date >= monthStart && row.expense_date <= today)
  const chartData = useMemo(() => {
    const days = range === '30 days' ? 30 : 7
    return Array.from({ length: days }, (_, index) => {
      const date = new Date(now); date.setDate(date.getDate() - (days - index - 1)); const key = dateKey(date)
      const row = { day: new Date(`${key}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }
      excavators.forEach((machine) => { row[machine.name] = expenses.filter((expense) => expense.excavator_id === machine.id && expense.expense_date === key).reduce((sum, expense) => sum + totalExpense(expense), 0) })
      row.diesel = expenses.filter((expense) => expense.expense_date === key).reduce((sum, expense) => sum + Number(expense.diesel_quantity || 0), 0)
      return row
    })
  }, [expenses, excavators, range, now])
  const rangeStart = chartData.length ? dateKey(new Date(now.getTime() - (chartData.length - 1) * 86400000)) : today
  const periodRows = expenses.filter((row) => row.expense_date >= rangeStart && row.expense_date <= today)
  const categories = [{ name: 'Diesel', amount: periodRows.reduce((sum, row) => sum + totalDiesel(row), 0) }, { name: 'Bata & labour', amount: periodRows.reduce((sum, row) => sum + totalBata(row), 0) }, { name: 'Additional', amount: periodRows.reduce((sum, row) => sum + totalAdditional(row), 0) }]
  const recent = [...expenses].sort((a, b) => b.expense_date.localeCompare(a.expense_date)).slice(0, 4)
  const allTotal = expenses.reduce((sum, row) => sum + totalExpense(row), 0)
  const activeRows = expenses.filter((row) => inRange(row.expense_date, weekStart, today))
  const weeklyCompare = excavators.map((item) => ({ name: item.name, expenses: activeRows.filter((row) => row.excavator_id === item.id).reduce((sum, row) => sum + totalExpense(row), 0) }))
  const monthlyCompare = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    const month = dateKey(monthDate).slice(0, 7)
    const item = { month: monthDate.toLocaleDateString('en-GB', { month: 'short' }) }
    excavators.forEach((machine) => { item[machine.name] = expenses.filter((row) => row.expense_date.startsWith(month) && row.excavator_id === machine.id).reduce((sum, row) => sum + totalExpense(row), 0) })
    return item
  })

  return <>
    <PageHeading title="Good morning" description="Here’s your fleet's operating overview for today." actions={<><Link to="/reports" className="button"><ArrowUpRight size={14} />View reports</Link><Link to="/entry" className="button primary"><Plus size={15} />Add daily expense</Link></>} />
    <div className="stat-grid">
      <Stat label="Today's expenses" value={money(todayRows.reduce((sum, row) => sum + totalExpense(row), 0))} icon={<Wallet size={16} />} foot={`${todayRows.length} records logged`} />
      <Stat label="This week" value={money(weekRows.reduce((sum, row) => sum + totalExpense(row), 0))} icon={<ReceiptText size={16} />} foot="Monday to today" />
      <Stat label="This month" value={money(monthRows.reduce((sum, row) => sum + totalExpense(row), 0))} icon={<ArrowUpRight size={16} />} foot={`${now.toLocaleDateString('en', { month: 'long' })} to date`} />
      <Stat label="Diesel consumed" value={`${expenses.reduce((sum, row) => sum + Number(row.diesel_quantity || 0), 0).toLocaleString('en-IN')} L`} icon={<Fuel size={16} />} foot={`${money(categories[0].amount)} total diesel cost`} />
      <Stat label="Overall expenses" value={money(allTotal)} icon={<Wallet size={16} />} foot={`${expenses.length} saved records`} />
      <Stat label="Bata & labour" value={money(expenses.reduce((sum, row) => sum + totalBata(row), 0))} icon={<ReceiptText size={16} />} foot="All recorded expenses" />
      <Stat label="Additional expenses" value={money(expenses.reduce((sum, row) => sum + totalAdditional(row), 0))} icon={<ArrowUpRight size={16} />} foot="All recorded expenses" />
    </div>
    <div className="dashboard-grid">
      <section className="surface panel"><div className="panel-heading"><div><h2>Expense trend</h2><p>Daily spend across your active fleet</p></div><select className="select-compact" value={range} onChange={(event) => setRange(event.target.value)}><option>7 days</option><option>30 days</option></select></div>
        <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 5, right: 4, left: -12, bottom: 0 }}><defs>{excavators.map((machine, i) => <linearGradient key={machine.id} id={`fill-${machine.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={COLORS[i]} stopOpacity={.19} /><stop offset="100%" stopColor={COLORS[i]} stopOpacity={0} /></linearGradient>)}</defs><CartesianGrid vertical={false} stroke="#edf0f2" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#97a1a9', fontSize: 9 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#97a1a9', fontSize: 9 }} tickFormatter={compactMoney} /><Tooltip content={<ChartTooltip />} /><Area type="monotone" dataKey={excavators[0]?.name} stroke={COLORS[0]} strokeWidth={2} fill={`url(#fill-${excavators[0]?.id})`} />{excavators.slice(1).map((machine, i) => <Area key={machine.id} type="monotone" dataKey={machine.name} stroke={COLORS[i + 1]} strokeWidth={2} fill={`url(#fill-${machine.id})`} />)}</AreaChart></ResponsiveContainer></div>
      </section>
      <section className="surface panel"><div className="panel-heading"><div><h2>Fleet comparison</h2><p>Operating costs this week</p></div><Link to="/excavators" className="text-link">View all</Link></div>
        <div className="machine-list">{excavators.map((machine, index) => { const cost = activeRows.filter((row) => row.excavator_id === machine.id).reduce((sum, row) => sum + totalExpense(row), 0); const peak = Math.max(1, ...excavators.map((item) => activeRows.filter((row) => row.excavator_id === item.id).reduce((sum, row) => sum + totalExpense(row), 0))); const hours = activeRows.filter((row) => row.excavator_id === machine.id).reduce((sum, row) => sum + Number(row.working_hours || 0), 0); return <div className="machine-row" key={machine.id}><div className="machine-icon"><TruckIcon /></div><div className="machine-meta"><strong>{machine.name}</strong><small>{hours} operating hours this week<div className="bar-track"><div className="bar-fill" style={{ width: `${cost / peak * 100}%`, background: COLORS[index] }} /></div></small></div><div className="machine-cost">{money(cost)}<small>this week</small></div></div> })}</div>
      </section>
    </div>
    <div className="bottom-grid">
      <section className="surface panel"><div className="panel-heading"><div><h2>Recent expense entries</h2><p>Latest activity across your excavators</p></div><Link to="/history" className="text-link">All records <ArrowUpRight size={13} /></Link></div>
        <div className="activity-list">{recent.length ? recent.map((row) => <div className="activity-item" key={row.id}><div className="activity-icon"><ReceiptText size={14} /></div><div><span className="activity-title">{row.excavator_name}</span><span className="activity-sub">{displayDate(row.expense_date)} · {Number(row.diesel_quantity || 0)} L diesel</span></div><span className="activity-amount">{money(totalExpense(row))}</span></div>) : <div className="empty-state">No expenses recorded yet.</div>}</div>
      </section>
      <section className="surface panel"><div className="panel-heading"><div><h2>Expense breakdown</h2><p>Selected {range.toLowerCase()}</p></div></div><div className="chart-area" style={{ height: 150 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="amount" nameKey="name" innerRadius={45} outerRadius={66} paddingAngle={3} stroke="none">{categories.map((entry, index) => <Cell key={entry.name} fill={COLORS[index]} />)}</Pie><Tooltip formatter={(value) => money(value)} /></PieChart></ResponsiveContainer></div><div className="category-legend">{categories.map((item, index) => <div className="legend-line" key={item.name}><span className="legend-label"><i className="legend-swatch" style={{ background: COLORS[index] }} />{item.name}</span><strong>{money(item.amount)}</strong></div>)}</div><div className="total-note">Overall recorded total <strong>{money(allTotal)}</strong></div></section>
    </div>
    <div className="chart-row">
      <section className="surface panel"><div className="panel-heading"><div><h2>Weekly excavator comparison</h2><p>Expense totals since Monday</p></div></div><div className="chart-area short-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={weeklyCompare} margin={{ top: 5, right: 3, left: -12, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf0f2" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#89959e', fontSize: 8 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#89959e', fontSize: 8 }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} /><Bar dataKey="expenses" name="Expenses" fill="#4a93bf" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
      <section className="surface panel"><div className="panel-heading"><div><h2>Monthly expense comparison</h2><p>Six-month machine totals</p></div></div><div className="chart-area short-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyCompare} margin={{ top: 5, right: 3, left: -12, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf0f2" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#89959e', fontSize: 8 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#89959e', fontSize: 8 }} tickFormatter={compactMoney} /><Tooltip formatter={(value) => money(value)} /><Bar dataKey={excavators[0]?.name} stackId="fleet" fill={COLORS[0]} /><Bar dataKey={excavators[1]?.name} stackId="fleet" fill={COLORS[1]} /><Bar dataKey={excavators[2]?.name} stackId="fleet" fill={COLORS[2]} /></BarChart></ResponsiveContainer></div></section>
      <section className="surface panel"><div className="panel-heading"><div><h2>Diesel consumption</h2><p>Litres per day · selected range</p></div></div><div className="chart-area short-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 5, right: 4, left: -12, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf0f2" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#89959e', fontSize: 8 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#89959e', fontSize: 8 }} /><Tooltip formatter={(value) => `${value} L`} /><Line type="monotone" dataKey="diesel" name="Diesel" stroke="#d2a253" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section>
    </div>
  </>
}

function Stat({ label, value, icon, foot }) { return <section className="surface stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong className="stat-value">{value}</strong><div className="stat-foot">{foot}</div></section> }
function ChartTooltip({ active, payload, label }) { if (!active || !payload?.length) return null; return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((item) => <span key={item.name}><i className="tooltip-dot" style={{ background: item.color }} />{item.name}: {money(item.value)}</span>)}</div> }
function TruckIcon() { return <Fuel size={16} /> }