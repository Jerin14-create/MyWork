import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { dateRangeFor, displayDate, inRange, money, profit, receivedMoney, totalAdditional, totalBata, totalDiesel, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'

const tabs = ['Daily', 'Weekly', 'Monthly', 'Yearly']

export function ReportsPage() {
  const { expenses, excavators } = useAppData()
  const [tab, setTab] = useState('Daily')
  const [preset, setPreset] = useState('Today')
  const initial = dateRangeFor('Today')
  const [from, setFrom] = useState(initial[0])
  const [to, setTo] = useState(initial[1])
  const [machine, setMachine] = useState('all')
  const setPresetRange = (value) => { setPreset(value); const range = dateRangeFor(value); setFrom(range[0]); setTo(range[1]) }
  const rows = useMemo(() => expenses.filter((row) => inRange(row.expense_date, from, to) && (machine === 'all' || row.excavator_id === machine)), [expenses, from, to, machine])
  const total = rows.reduce((sum, row) => sum + totalExpense(row), 0)
  const diesel = rows.reduce((sum, row) => sum + Number(row.diesel_quantity || 0), 0)
  const received = rows.reduce((sum, row) => sum + receivedMoney(row), 0)
  const profitTotal = rows.reduce((sum, row) => sum + profit(row), 0)
  const groups = useMemo(() => {
    if (tab === 'Daily') return excavators.map((item) => ({ name: item.name, rows: rows.filter((row) => row.excavator_id === item.id) })).filter((group) => group.rows.length)
    if (tab === 'Yearly') {
      const byMonth = new Map()
      rows.forEach((row) => { const key = row.expense_date.slice(0, 7); byMonth.set(key, [...(byMonth.get(key) || []), row]) })
      return [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({ name: new Date(`${key}-01T00:00:00`).toLocaleDateString('en', { month: 'long', year: 'numeric' }), rows: value }))
    }
    if (tab === 'Monthly') return excavators.map((item) => ({ name: item.name, rows: rows.filter((row) => row.excavator_id === item.id) })).filter((group) => group.rows.length)
    const grouped = new Map()
    rows.forEach((row) => { const key = row.expense_date; grouped.set(key, [...(grouped.get(key) || []), row]) })
    return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({ name: displayDate(key), rows: value }))
  }, [tab, rows, excavators])
  const headline = tab === 'Daily' ? 'Daily report' : `${tab} report`
  const machineTotals = excavators.map((item) => ({ machine: item, rows: rows.filter((row) => row.excavator_id === item.id) }))

  return <>
    <PageHeading title="Reports & analytics" description="Review operating costs by period, excavator, and expense category." actions={<div className="export-menu"><button className="button" onClick={async () => (await import('../lib/export.js')).exportExpenses(rows, `${tab} report ${from} - ${to}`)}><Download size={14} />Export report</button><button className="button export-format" title="Export as Excel" onClick={async () => (await import('../lib/export.js')).exportExpenses(rows, `${tab} report`, 'xlsx')}>XLSX</button><button className="button export-format" title="Export as PDF" onClick={async () => (await import('../lib/export.js')).exportExpenses(rows, `${tab} report`, 'pdf')}>PDF</button></div>} />
    <div className="report-tabs">{tabs.map((item) => <button key={item} className={`report-tab ${item === tab ? 'active' : ''}`} onClick={() => { setTab(item); setPreset(item === 'Daily' ? 'Today' : item === 'Weekly' ? 'This week' : item === 'Monthly' ? 'This month' : 'This year'); const range = dateRangeFor(item === 'Daily' ? 'Today' : item === 'Weekly' ? 'This week' : item === 'Monthly' ? 'This month' : 'This year'); setFrom(range[0]); setTo(range[1]) }}>{item}</button>)}</div>
    <div className="surface filter-card"><div className="field"><label>Date range</label><select className="field-select" value={preset} onChange={(event) => setPresetRange(event.target.value)}>{['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month', 'This year', 'Custom range'].map((value) => <option key={value}>{value}</option>)}</select></div><div className="field"><label>From</label><input className="field-input" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPreset('Custom range') }} /></div><div className="field"><label>To</label><input className="field-input" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPreset('Custom range') }} /></div><div className="field"><label>Excavator</label><select className="field-select" value={machine} onChange={(event) => setMachine(event.target.value)}><option value="all">All excavators</option>{excavators.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div></div>
    <div className="report-summary"><Summary label="Total expenses" value={money(total)} /><Summary label="Received money" value={money(received)} /><Summary label="Balance" value={money(profitTotal)} tone={profitTotal >= 0 ? 'positive' : 'negative'} /><Summary label="Diesel consumed" value={`${diesel.toLocaleString('en-IN')} L`} /><Summary label="Records in report" value={String(rows.length)} /></div>
    {tab === 'Weekly' && <Comparison title="Weekly excavator comparison" note="Recorded totals by machine for the selected week" items={machineTotals} diesel={false} />}
    {tab === 'Yearly' && <Comparison title="Yearly excavator totals" note="Full-period comparison for the selected date range" items={machineTotals} diesel />}
    <section className="surface panel report-table-panel"><div className="panel-heading"><div><h2>{headline}</h2><p>{from ? displayDate(from) : 'All dates'}{to && to !== from ? ` – ${displayDate(to)}` : ''} · Actual recorded income and expenses</p></div><button className="button small" onClick={async () => (await import('../lib/export.js')).exportExpenses(rows, `${tab} report`, 'csv')}><Download size={13} />CSV</button></div><div className="table-wrap"><table className="data-table"><thead><tr><th>{tab === 'Yearly' ? 'Month' : tab === 'Weekly' ? 'Date' : 'Excavator'}</th><th>Records</th><th>Bata & labour</th><th>Diesel qty.</th><th>Diesel cost</th><th>Additional</th><th>Total expense</th><th>Received</th><th>Balance</th></tr></thead><tbody>
      {groups.map((group) => { const groupExpense = group.rows.reduce((sum, row) => sum + totalExpense(row), 0); const groupReceived = group.rows.reduce((sum, row) => sum + receivedMoney(row), 0); return <tr key={group.name}><td><strong>{group.name}</strong></td><td>{group.rows.length}</td><td>{money(group.rows.reduce((sum, row) => sum + totalBata(row), 0))}</td><td>{group.rows.reduce((sum, row) => sum + Number(row.diesel_quantity || 0), 0).toLocaleString('en-IN')} L</td><td>{money(group.rows.reduce((sum, row) => sum + totalDiesel(row), 0))}</td><td>{money(group.rows.reduce((sum, row) => sum + totalAdditional(row), 0))}</td><td><strong>{money(groupExpense)}</strong></td><td>{money(groupReceived)}</td><td><strong className={groupReceived - groupExpense >= 0 ? 'profit-positive' : 'profit-negative'}>{money(groupReceived - groupExpense)}</strong></td></tr> })}
      {!groups.length && <tr><td colSpan="9"><div className="empty-state">No records found for this date range.</div></td></tr>}
    </tbody><tfoot><tr><td><strong>Combined total</strong></td><td>{rows.length}</td><td>{money(rows.reduce((sum, row) => sum + totalBata(row), 0))}</td><td>{diesel.toLocaleString('en-IN')} L</td><td>{money(rows.reduce((sum, row) => sum + totalDiesel(row), 0))}</td><td>{money(rows.reduce((sum, row) => sum + totalAdditional(row), 0))}</td><td><strong>{money(total)}</strong></td><td><strong>{money(received)}</strong></td><td><strong className={profitTotal >= 0 ? 'profit-positive' : 'profit-negative'}>{money(profitTotal)}</strong></td></tr></tfoot></table></div></section>
    <div className="report-footnote">Report totals are calculated from saved expense records in the selected date range. No records are generated for days without activity.</div>
  </>
}

function Summary({ label, value, tone }) { return <section className="surface stat-card"><div className="stat-top">{label}</div><strong className={`stat-value ${tone === 'positive' ? 'profit-positive' : tone === 'negative' ? 'profit-negative' : ''}`}>{value}</strong></section> }
function Comparison({ title, note, items, diesel }) { return <section className="surface panel report-compare"><div className="panel-heading"><div><h2>{title}</h2><p>{note}</p></div></div><div className="compare-grid">{items.map(({ machine, rows: machineRows }) => <div className="compare-cell" key={machine.id}><span>{machine.name}</span><strong>{money(machineRows.reduce((sum, row) => sum + totalExpense(row), 0))}</strong><small>{diesel ? `${machineRows.reduce((sum, row) => sum + Number(row.diesel_quantity || 0), 0).toLocaleString('en-IN')} L diesel` : `${machineRows.length} expense records`}</small></div>)}</div></section> }