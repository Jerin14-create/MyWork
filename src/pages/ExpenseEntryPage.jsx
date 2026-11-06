import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Save, Trash2 } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { dateKey, money, totalAdditional, totalBata, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'

const blankItem = () => ({ description: '', amount: '', remarks: '' })
const blankForm = () => ({ expense_date: dateKey(), excavator_id: '', operator_bata: '', helper_bata: '', labour_charges: '', diesel_quantity: '', diesel_price: '', diesel_supplier: '', starting_hour: '', ending_hour: '', work_location: '', remarks: '', additional_expenses: [blankItem()] })

export function ExpenseEntryPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { expenses, excavators, saveExpense } = useAppData()
  const existing = expenses.find((row) => row.id === id)
  const [form, setForm] = useState(blankForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (existing) setForm({ ...blankForm(), ...existing, additional_expenses: existing.additional_expenses?.length ? existing.additional_expenses.map((item) => ({ ...item })) : [blankItem()] })
    else if (!id && excavators.length) setForm((current) => ({ ...current, excavator_id: current.excavator_id || excavators[0].id }))
  }, [existing, id, excavators])

  const dieselCost = Number(form.diesel_quantity || 0) * Number(form.diesel_price || 0)
  const hours = form.starting_hour !== '' && form.ending_hour !== '' ? Math.max(0, Number(form.ending_hour) - Number(form.starting_hour)) : 0
  const preview = useMemo(() => ({
    operator_bata: form.operator_bata, helper_bata: form.helper_bata, labour_charges: form.labour_charges,
    diesel_quantity: form.diesel_quantity, diesel_price: form.diesel_price, diesel_amount: dieselCost,
    additional_expenses: form.additional_expenses,
  }), [form, dieselCost])
  const total = totalExpense(preview)
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const setItem = (index, key, value) => setForm((current) => ({ ...current, additional_expenses: current.additional_expenses.map((item, row) => row === index ? { ...item, [key]: value } : item) }))

  const submit = async (event) => {
    event.preventDefault(); setError('')
    if (total <= 0) { setError('Enter at least one expense amount greater than zero before saving.'); return }
    if (Number(form.ending_hour) < Number(form.starting_hour) && form.ending_hour !== '' && form.starting_hour !== '') { setError('Ending hour meter must be greater than or equal to the starting reading.'); return }
    const duplicate = expenses.find((row) => row.expense_date === form.expense_date && row.excavator_id === form.excavator_id && row.id !== id)
    if (duplicate && !window.confirm('An expense record already exists for this excavator and date. Save this as an additional entry for the same day?')) return
    setSaving(true)
    try {
      await saveExpense({ ...form, id: id || undefined, working_hours: hours, diesel_amount: dieselCost, additional_expenses: form.additional_expenses.filter((item) => item.description.trim() && Number(item.amount) > 0) })
      navigate('/history')
    } catch (issue) { setError(issue.message || 'Could not save this expense record.') } finally { setSaving(false) }
  }

  return <>
    <PageHeading title={id ? 'Edit daily expenses' : 'Daily expense entry'} description="Capture operating costs and machine hours for a work day." />
    <form onSubmit={submit}>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="surface form-panel">
        <div className="form-section"><div className="form-section-head"><div><h2>Operating information</h2><p>Date, machine, and work details</p></div></div><div className="field-grid three">
          <Field label="Expense date"><input className="field-input" type="date" required value={form.expense_date} onChange={(event) => set('expense_date', event.target.value)} /></Field>
          <Field label="Excavator"><select className="field-select" required value={form.excavator_id} onChange={(event) => set('excavator_id', event.target.value)}>{excavators.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          <Field label="Work location" optional><input className="field-input" value={form.work_location || ''} onChange={(event) => set('work_location', event.target.value)} placeholder="e.g. North Quarry" /></Field>
          <Field label="Starting hour meter" optional><input className="field-input" min="0" step="0.1" type="number" value={form.starting_hour ?? ''} onChange={(event) => set('starting_hour', event.target.value)} placeholder="0.0" /></Field>
          <Field label="Ending hour meter" optional><input className="field-input" min="0" step="0.1" type="number" value={form.ending_hour ?? ''} onChange={(event) => set('ending_hour', event.target.value)} placeholder="0.0" /></Field>
          <div className="computed-field"><span>Working hours</span><strong>{hours.toFixed(1)} hrs</strong></div>
        </div></div>
        <div className="form-section"><div className="form-section-head"><div><h2>Bata & labour</h2><p>Operator and site labour allowance</p></div></div><div className="field-grid three">
          <Field label="Operator bata"><input className="field-input" type="number" min="0" step="1" value={form.operator_bata} onChange={(event) => set('operator_bata', event.target.value)} placeholder="0" /></Field>
          <Field label="Helper bata" optional><input className="field-input" type="number" min="0" step="1" value={form.helper_bata} onChange={(event) => set('helper_bata', event.target.value)} placeholder="0" /></Field>
          <Field label="Additional labour charges" optional><input className="field-input" type="number" min="0" step="1" value={form.labour_charges} onChange={(event) => set('labour_charges', event.target.value)} placeholder="0" /></Field>
        </div><div className="cost-inline">Bata & labour total: <strong>{money(totalBata(preview))}</strong></div></div>
        <div className="form-section"><div className="form-section-head"><div><h2>Diesel expenses</h2><p>Fuel quantity and purchase rate</p></div></div><div className="field-grid three">
          <Field label="Diesel quantity (litres)"><input className="field-input" type="number" min="0" step="0.1" value={form.diesel_quantity} onChange={(event) => set('diesel_quantity', event.target.value)} placeholder="0.0" /></Field>
          <Field label="Price per litre (₹)"><input className="field-input" type="number" min="0" step="0.01" value={form.diesel_price} onChange={(event) => set('diesel_price', event.target.value)} placeholder="0.00" /></Field>
          <Field label="Diesel supplier" optional><input className="field-input" value={form.diesel_supplier || ''} onChange={(event) => set('diesel_supplier', event.target.value)} placeholder="Supplier name" /></Field>
        </div><div className="cost-inline">Diesel cost: <strong>{money(dieselCost)}</strong> <span>({Number(form.diesel_quantity || 0).toLocaleString('en-IN')} L × {money(form.diesel_price)}/L)</span></div></div>
        <div className="form-section"><div className="form-section-head"><div><h2>Additional expenses</h2><p>Repairs, parts, transport, supplies, or other costs</p></div><button type="button" className="button small" onClick={() => setForm((current) => ({ ...current, additional_expenses: [...current.additional_expenses, blankItem()] }))}><Plus size={13} />Add item</button></div>
          {form.additional_expenses.map((item, index) => <div className="extra-row" key={index}><Field label={index === 0 ? 'Description' : `Item ${index + 1}`}><input className="field-input" value={item.description} onChange={(event) => setItem(index, 'description', event.target.value)} placeholder="e.g. Hydraulic oil" /></Field><Field label="Amount (₹)"><input className="field-input" type="number" min="0" step="1" value={item.amount} onChange={(event) => setItem(index, 'amount', event.target.value)} placeholder="0" /></Field><Field label="Remarks" optional><input className="field-input" value={item.remarks} onChange={(event) => setItem(index, 'remarks', event.target.value)} placeholder="Optional note" /></Field><button className="remove-row" type="button" title="Remove item" aria-label="Remove additional expense" onClick={() => setForm((current) => ({ ...current, additional_expenses: current.additional_expenses.length === 1 ? [blankItem()] : current.additional_expenses.filter((_, row) => row !== index) }))}><Trash2 size={15} /></button></div>)}
          <div className="cost-inline">Additional expenses total: <strong>{money(totalAdditional(preview))}</strong></div>
        </div>
        <div className="form-section"><div className="form-section-head"><div><h2>Notes</h2><p>Anything else to keep with this record</p></div></div><Field label="Remarks" optional><textarea className="field-textarea" value={form.remarks || ''} onChange={(event) => set('remarks', event.target.value)} placeholder="Add context for this work day…" /></Field></div>
      </section>
      <div className="total-strip"><span>Total daily expense</span><strong>{money(total)}</strong></div>
      <div className="form-actions"><button className="button" type="button" onClick={() => navigate(-1)}>Cancel</button><button className="button primary" type="submit" disabled={saving}><Save size={14} />{saving ? 'Saving…' : id ? 'Update record' : 'Save daily expenses'}</button></div>
    </form>
  </>
}

function Field({ label, optional, children }) { return <div className="field"><label>{label}{optional && <span className="optional"> · optional</span>}</label>{children}</div> }