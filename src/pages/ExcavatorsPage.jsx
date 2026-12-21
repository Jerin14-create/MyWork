import { useState } from 'react'
import { Pencil, Save, Truck, X } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { dateKey, money, startOfWeek, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'
import excavator1 from '../assets/excavator1.JPG'
import excavator2 from '../assets/excavator2.JPG'
import excavator3 from '../assets/excavator3.JPG'

export function ExcavatorsPage() {
  const { excavators, expenses, renameExcavator } = useAppData()
  const [editing, setEditing] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const today = dateKey(); const week = startOfWeek(); const month = `${today.slice(0, 7)}-01`
  const save = async (machine) => {
    if (!name.trim()) { setError('Excavator name cannot be empty.'); return }
    try { await renameExcavator(machine.id, name.trim()); setEditing(''); setError('') } catch (issue) { setError(issue.message) }
  }
  const images = [excavator1, excavator2, excavator3]
  return <>
    <PageHeading title="Excavators" description="Manage fleet names and review machine-level operating performance." />
    {error && <div className="alert error">{error}</div>}
    <div className="excavator-grid">{excavators.map((machine, index) => {
      const own = expenses.filter((row) => row.excavator_id === machine.id)
      const sumIn = (from) => own.filter((row) => row.expense_date >= from && row.expense_date <= today).reduce((sum, row) => sum + totalExpense(row), 0)
      const diesel = own.reduce((sum, row) => sum + Number(row.diesel_quantity || 0), 0)
      const hours = own.reduce((sum, row) => sum + Number(row.working_hours || 0), 0)
      return <section className="surface excavator-card" key={machine.id}><div className="excavator-image-wrap"><img className="excavator-image" src={images[index] || excavator1} alt={machine.name} /></div><div className="excavator-card-head"><span className="excavator-badge"><Truck size={20} /></span><span className="status-pill">Active</span></div>
        {editing === machine.id ? <div className="edit-machine"><input className="field-input" aria-label="Excavator name" value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') save(machine) }} autoFocus /><button className="row-action" aria-label="Save name" onClick={() => save(machine)}><Save size={15} /></button><button className="row-action" aria-label="Cancel" onClick={() => setEditing('')}><X size={15} /></button></div> : <div className="machine-title"><div><h2>{machine.name}</h2><span className="excavator-reg">{machine.registration_number || 'Registration not set'}</span></div><button className="row-action" title="Edit name" aria-label="Edit name" onClick={() => { setName(machine.name); setEditing(machine.id) }}><Pencil size={14} /></button></div>}
        <div className="excavator-metrics"><Metric label="Today" value={money(sumIn(today))} /><Metric label="This week" value={money(sumIn(week))} /><Metric label="This month" value={money(sumIn(month))} /><Metric label="Diesel consumed" value={`${diesel.toLocaleString('en-IN')} L`} /><Metric label="Operating hours" value={`${hours.toLocaleString('en-IN')} hrs`} /><Metric label="Expense records" value={String(own.length)} /></div>
      </section>
    })}</div>
  </>
}

function Metric({ label, value }) { return <div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong></div> }