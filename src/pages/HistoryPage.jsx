import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Eye, Pencil, Search, Trash2 } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { displayDate, money, profit, receivedMoney, totalAdditional, totalBata, totalDiesel, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'

export function HistoryPage() {
  const { expenses, deleteExpense } = useAppData()
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [category, setCategory] = useState('All categories')
  const [sort, setSort] = useState('date-desc')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const pageSize = 10
  const filtered = useMemo(() => expenses.filter((row) => {
    if (search && !row.excavator_name?.toLowerCase().includes(search.toLowerCase())) return false
    if ((from && row.expense_date < from) || (to && row.expense_date > to)) return false
    if (category === 'Received money' && row.entry_type !== 'received') return false
    if (category === 'Diesel' && !totalDiesel(row)) return false
    if (category === 'Bata' && !totalBata(row)) return false
    if (category === 'Additional' && !totalAdditional(row)) return false
    return true
  }).sort((a, b) => sort === 'date-desc' ? b.expense_date.localeCompare(a.expense_date) : sort === 'date-asc' ? a.expense_date.localeCompare(b.expense_date) : sort === 'amount-desc' ? totalExpense(b) - totalExpense(a) : totalExpense(a) - totalExpense(b)), [expenses, search, from, to, category, sort])
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize)
  const remove = async (row) => { if (window.confirm(`Delete the expense record for ${row.excavator_name} on ${displayDate(row.expense_date)}? This cannot be undone.`)) await deleteExpense(row.id) }

  return <>
    <PageHeading title="Expense history" description="Search, review, and manage recorded operating costs." actions={<button className="button primary" onClick={async () => (await import('../lib/export.js')).exportExpenses(filtered, 'Expense history')}><Download size={14} />Export</button>} />
    <div className="surface filter-card">
      <div className="field search-wrap"><label htmlFor="machine-search">Excavator</label><Search size={14} /><input id="machine-search" className="field-input" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search excavator" /></div>
      <div className="field"><label>From date</label><input className="field-input" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} /></div>
      <div className="field"><label>To date</label><input className="field-input" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} /></div>
      <div className="field"><label>Category</label><select className="field-select" value={category} onChange={(event) => { setCategory(event.target.value); setPage(1) }}><option>All categories</option><option>Received money</option><option>Diesel</option><option>Bata</option><option>Additional</option></select></div>
      <div className="field"><label>Sort by</label><select className="field-select" value={sort} onChange={(event) => setSort(event.target.value)}><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="amount-desc">Amount: high to low</option><option value="amount-asc">Amount: low to high</option></select></div>
    </div>
    <section className="surface table-card"><div className="table-wrap"><table className="data-table"><thead><tr><th>Date</th><th>Excavator</th><th>Entry</th><th>Bata & labour</th><th>Diesel qty.</th><th>Diesel cost</th><th>Additional</th><th>Total expense</th><th>Received</th><th>Profit</th><th>Actions</th></tr></thead><tbody>
      {visible.map((row) => <tr key={row.id}><td>{displayDate(row.expense_date)}</td><td><strong>{row.excavator_name}</strong></td><td>{row.entry_type === 'received' ? 'Received money' : 'Expense'}</td><td>{money(totalBata(row))}</td><td>{Number(row.diesel_quantity || 0).toLocaleString('en-IN')} L</td><td>{money(totalDiesel(row))}</td><td>{money(totalAdditional(row))}</td><td><strong>{money(totalExpense(row))}</strong></td><td>{money(receivedMoney(row))}</td><td><strong className={profit(row) >= 0 ? 'profit-positive' : 'profit-negative'}>{money(profit(row))}</strong></td><td><div className="row-actions"><button className="row-action" title="View details" aria-label="View details" onClick={() => setSelected(row)}><Eye size={14} /></button><Link className="row-action" title="Edit" aria-label="Edit" to={`/entry/${row.id}`}><Pencil size={14} /></Link><button className="row-action delete" title="Delete" aria-label="Delete" onClick={() => remove(row)}><Trash2 size={14} /></button></div></td></tr>)}
      {!visible.length && <tr><td colSpan="11"><div className="empty-state">No records match these filters.</div></td></tr>}
    </tbody></table></div><div className="table-footer"><span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length} records</span><div className="pagination"><button aria-label="Previous page" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>‹</button><button className="current">{page}</button><button aria-label="Next page" disabled={page * pageSize >= filtered.length} onClick={() => setPage((value) => value + 1)}>›</button></div></div></section>
    {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}><section className="modal" role="dialog" aria-modal="true"><div className="modal-head"><h2>Expense details</h2><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close">×</button></div><div className="modal-body"><div className="detail-grid"><Detail label="Date" value={displayDate(selected.expense_date)} /><Detail label="Excavator" value={selected.excavator_name} /><Detail label="Work location" value={selected.work_location || '—'} /><Detail label="Working hours" value={`${selected.working_hours || 0} hrs`} /><Detail label="Operator bata" value={money(selected.operator_bata)} /><Detail label="Helper bata" value={money(selected.helper_bata)} /><Detail label="Labour charges" value={money(selected.labour_charges)} /><Detail label="Diesel" value={`${selected.diesel_quantity || 0} L · ${money(totalDiesel(selected))}`} />{(selected.additional_expenses || []).map((item) => <Detail key={item.id || item.description} label={item.description} value={money(item.amount)} />)}<Detail label="Daily total" value={money(totalExpense(selected))} /><Detail label="Received money" value={money(receivedMoney(selected))} /><Detail label="Profit" value={money(profit(selected))} /></div>{selected.remarks && <p className="detail-remarks">{selected.remarks}</p>}</div><div className="modal-footer"><button className="button" onClick={() => setSelected(null)}>Close</button><Link className="button primary" to={`/entry/${selected.id}`}>Edit record</Link></div></section></div>}
  </>
}

function Detail({ label, value }) { return <div className="detail-cell"><span>{label}</span><strong>{value}</strong></div> }