import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, Plus, Save, Trash2 } from 'lucide-react'
import { useAppData } from '../context/AppContext.jsx'
import { dateKey, money, totalAdditional, totalBata, totalExpense } from '../lib/expense.js'
import { PageHeading } from '../components/PageHeading.jsx'

const blankItem = () => ({ description: '', amount: '', remarks: '' })
const blankForm = (entryType = 'expense') => ({ entry_type: entryType, expense_date: dateKey(), excavator_id: '', excavator_ids: [], other_name: '', received_source: '', operator_bata: '', helper_bata: '', labour_charges: '', diesel_quantity: '', diesel_price: '', received_money: '', working_hours: '', work_location: '', remarks: '', additional_expenses: [blankItem()] })

export function ExpenseEntryPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { expenses, excavators, saveExpense } = useAppData()
  const existing = expenses.find((row) => row.id === id)
  const [entryType, setEntryType] = useState('expense')
  const [drafts, setDrafts] = useState({ expense: blankForm('expense'), received: blankForm('received') })
  const form = drafts[entryType]
  const setForm = (updater) => setDrafts((current) => ({
    ...current,
    [entryType]: typeof updater === 'function' ? updater(current[entryType]) : { ...current[entryType], ...updater },
  }))
  const [saving, setSaving] = useState(false)
  const [receivedMenuOpen, setReceivedMenuOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (existing) {
      const type = existing.entry_type || 'expense'
      setEntryType(type)
      setDrafts((current) => ({
        ...current,
        [type]: { ...blankForm(type), ...existing, excavator_ids: existing.excavator_ids || (existing.excavator_id ? [existing.excavator_id] : []), other_name_selected: Boolean(existing.received_source), other_name: existing.received_source || '', additional_expenses: existing.additional_expenses?.length ? existing.additional_expenses.map((item) => ({ ...item })) : [blankItem()] },
      }))
    } else if (!id && excavators.length) {
      setDrafts((current) => ({
        expense: { ...current.expense, excavator_id: current.expense.excavator_id || excavators[0].id },
        received: { ...current.received, excavator_ids: current.received.excavator_ids?.length ? current.received.excavator_ids : excavators.map((item) => item.id) },
      }))
    }
  }, [existing, id, excavators])

  const dieselCost = Number(form.diesel_quantity || 0) > 0
    ? Number(form.diesel_quantity || 0) * Number(form.diesel_price || 0)
    : Number(form.diesel_price || 0)
  const hours = Number(form.working_hours || 0)
  const preview = useMemo(() => ({
    operator_bata: form.operator_bata, helper_bata: form.helper_bata, labour_charges: form.labour_charges,
    diesel_quantity: form.diesel_quantity, diesel_price: form.diesel_price, diesel_amount: dieselCost,
    additional_expenses: form.additional_expenses,
  }), [form, dieselCost])
  const total = totalExpense(preview)
  const reconciliation = useMemo(() => {
    const selectedIds = entryType === 'expense' ? (form.excavator_id ? [form.excavator_id] : []) : (form.excavator_ids || [])
    const savedRows = expenses.filter((row) => row.expense_date === form.expense_date && (selectedIds.length ? selectedIds.includes(row.excavator_id) : true))
    const savedExpenses = savedRows.filter((row) => row.entry_type !== 'received').reduce((sum, row) => sum + totalExpense(row), 0)
    const savedReceived = savedRows.filter((row) => row.entry_type === 'received').reduce((sum, row) => sum + Number(row.received_money || 0), 0)
    const unsavedExpense = entryType === 'expense' ? total : 0
    const unsavedReceived = entryType === 'received' ? Number(form.received_money || 0) : 0
    const received = savedReceived + unsavedReceived
    const expense = savedExpenses + unsavedExpense
    return { received, expense, balance: received - expense }
  }, [entryType, form, expenses, total])
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const setItem = (index, key, value) => setForm((current) => ({ ...current, additional_expenses: current.additional_expenses.map((item, row) => row === index ? { ...item, [key]: value } : item) }))

  const submit = async (event) => {
    event.preventDefault(); setError('')
    const received = Number(form.received_money || 0)
    if (form.entry_type === 'received') {
      if (received <= 0) { setError('Enter a received-money amount greater than zero.'); return }
      const receivedTargets = form.excavator_ids || []
      if (!receivedTargets.length) { setError('Select at least one excavator or Other.'); return }
      if (receivedTargets.includes('other') && !form.other_name?.trim()) { setError('Enter the name or source for Other.'); return }
    } else if (total <= 0) {
      setError('Enter at least one expense amount greater than zero.'); return
    }
    if (form.entry_type === 'expense') {
      const duplicate = expenses.find((row) => row.entry_type !== 'received' && row.expense_date === form.expense_date && row.excavator_id === form.excavator_id && row.id !== id)
      if (duplicate && !window.confirm('An expense record already exists for this excavator and date. Save this as an additional entry for the same day?')) return
    }
    setSaving(true)
    try {
      if (form.entry_type === 'received') {
        const targets = (form.excavator_ids || []).filter((target) => target)
        for (const target of targets) {
          await saveExpense({
            ...form,
            id: id && target === targets[0] ? id : undefined,
            excavator_id: target === 'other' ? null : target,
            received_source: target === 'other' ? form.other_name.trim() : '',
            operator_bata: 0,
            helper_bata: 0,
            labour_charges: 0,
            diesel_quantity: 0,
            diesel_price: 0,
            diesel_amount: 0,
            working_hours: hours,
            additional_expenses: [],
          })
        }
      } else {
        await saveExpense({ ...form, id: id || undefined, received_money: 0, working_hours: hours, diesel_amount: dieselCost, additional_expenses: form.additional_expenses.filter((item) => item.description.trim() && Number(item.amount) > 0) })
      }
      navigate('/history')
    } catch (issue) { setError(issue.message || 'Could not save this expense record.') } finally { setSaving(false) }
  }

  return <>
    <PageHeading title={id ? 'Edit financial entry' : 'Daily financial entry'} description="Record expenses or received money for a work day." />
    <form onSubmit={submit}>
      {error && <div className="alert error" role="alert">{error}</div>}
      <section className="surface form-panel">
        <div className="entry-type-tabs" role="tablist" aria-label="Financial entry type">
          <button type="button" role="tab" aria-selected={entryType === 'expense'} className={entryType === 'expense' ? 'active' : ''} onClick={() => setEntryType('expense')}>Expense entry</button>
          <button type="button" role="tab" aria-selected={entryType === 'received'} className={entryType === 'received' ? 'active' : ''} onClick={() => setEntryType('received')}>Received money</button>
        </div>
        <div className={`reconciliation-bar ${reconciliation.balance >= 0 ? 'positive' : 'negative'}`} role="status">
          <span>Same-date balance</span>
          <strong>{money(reconciliation.balance)}</strong>
          <small>Received {money(reconciliation.received)} minus expenses {money(reconciliation.expense)}</small>
        </div>
        <div className="form-section"><div className="form-section-head"><div><h2>Operating information</h2><p>Date, machine, and work details</p></div></div><div className="field-grid three">
          <Field label={form.entry_type === 'received' ? 'Received date' : 'Expense date'}><input className="field-input" type="date" required value={form.expense_date} onChange={(event) => set('expense_date', event.target.value)} /></Field>
          {entryType === 'expense' ? <Field label="Excavator"><select className="field-select" required value={form.excavator_id} onChange={(event) => set('excavator_id', event.target.value)}>{excavators.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field> : <Field label="Received for"><div className="received-multiselect"><button type="button" className="received-select-button" aria-haspopup="listbox" aria-expanded={receivedMenuOpen} onClick={() => setReceivedMenuOpen((open) => !open)}><span>{(form.excavator_ids || []).length ? (form.excavator_ids || []).map((id) => id === 'other' ? 'Other' : excavators.find((item) => item.id === id)?.name).filter(Boolean).join(', ') : 'Select excavator or Other'}</span><ChevronDown size={15} /></button>{receivedMenuOpen && <div className="received-menu" role="listbox" aria-multiselectable="true">{excavators.map((item) => <label key={item.id} className="received-menu-option"><input type="checkbox" checked={(form.excavator_ids || []).includes(item.id)} onChange={(event) => set((current) => ({ ...current, excavator_ids: event.target.checked ? [...(current.excavator_ids || []), item.id] : (current.excavator_ids || []).filter((id) => id !== item.id) }))} /><span>{item.name}</span></label>)}<label className="received-menu-option"><input type="checkbox" checked={(form.excavator_ids || []).includes('other')} onChange={(event) => set((current) => ({ ...current, excavator_ids: event.target.checked ? [...(current.excavator_ids || []), 'other'] : (current.excavator_ids || []).filter((id) => id !== 'other'), other_name: event.target.checked ? current.other_name : '' }))} /><span>Other</span></label></div>}</div>{(form.excavator_ids || []).includes('other') && <input className="field-input other-name-input" value={form.other_name || ''} onChange={(event) => set('other_name', event.target.value)} placeholder="Enter source or person name" />}</Field>}
          <Field label="Work location" optional><input className="field-input" value={form.work_location || ''} onChange={(event) => set('work_location', event.target.value)} placeholder="e.g. North Quarry" /></Field>
          {entryType === 'received' ? <Field label="Received money (₹)"><input className="field-input" type="number" min="0" step="1" required value={form.received_money} onChange={(event) => set('received_money', event.target.value)} placeholder="0" /></Field> : <Field label="Working hours" optional><input className="field-input" min="0" step="0.1" type="number" value={form.working_hours ?? ''} onChange={(event) => set('working_hours', event.target.value)} placeholder="0.0" /></Field>}
          {entryType === 'received' && <Field label="Working hours" optional><input className="field-input" min="0" step="0.1" type="number" value={form.working_hours ?? ''} onChange={(event) => set('working_hours', event.target.value)} placeholder="0.0" /></Field>}
        </div></div>
        {form.entry_type === 'expense' && <><div className="form-section"><div className="form-section-head"><div><h2>Bata & labour</h2><p>Operator and site labour allowance</p></div></div><div className="field-grid three">
          <Field label="Operator bata"><input className="field-input" type="number" min="0" step="1" value={form.operator_bata} onChange={(event) => set('operator_bata', event.target.value)} placeholder="0" /></Field>
          <Field label="Helper bata" optional><input className="field-input" type="number" min="0" step="1" value={form.helper_bata} onChange={(event) => set('helper_bata', event.target.value)} placeholder="0" /></Field>
          <Field label="Additional labour charges" optional><input className="field-input" type="number" min="0" step="1" value={form.labour_charges} onChange={(event) => set('labour_charges', event.target.value)} placeholder="0" /></Field>
        </div><div className="cost-inline">Bata & labour total: <strong>{money(totalBata(preview))}</strong></div></div>
        <div className="form-section"><div className="form-section-head"><div><h2>Diesel expenses</h2><p>Fuel quantity and diesel price</p></div></div><div className="field-grid three">
          <Field label="Diesel quantity (litres)" optional><input className="field-input" type="number" min="0" step="0.1" value={form.diesel_quantity} onChange={(event) => set('diesel_quantity', event.target.value)} placeholder="0.0" /></Field>
          <Field label="Diesel price (₹)"><input className="field-input" type="number" min="0" step="0.01" value={form.diesel_price} onChange={(event) => set('diesel_price', event.target.value)} placeholder="0.00" /></Field>
        </div><div className="cost-inline">Diesel cost: <strong>{money(dieselCost)}</strong> <span>{Number(form.diesel_quantity || 0) > 0 ? `(${Number(form.diesel_quantity).toLocaleString('en-IN')} L × ${money(form.diesel_price)})` : '(Diesel price entered as total cost)'}</span></div></div>
        <div className="form-section"><div className="form-section-head"><div><h2>Additional expenses</h2><p>Repairs, parts, transport, supplies, or other costs</p></div><button type="button" className="button small" onClick={() => setForm((current) => ({ ...current, additional_expenses: [...current.additional_expenses, blankItem()] }))}><Plus size={13} />Add item</button></div>
          {form.additional_expenses.map((item, index) => <div className="extra-row" key={index}><Field label={index === 0 ? 'Description' : `Item ${index + 1}`}><input className="field-input" value={item.description} onChange={(event) => setItem(index, 'description', event.target.value)} placeholder="e.g. Hydraulic oil" /></Field><Field label="Amount (₹)"><input className="field-input" type="number" min="0" step="1" value={item.amount} onChange={(event) => setItem(index, 'amount', event.target.value)} placeholder="0" /></Field><Field label="Remarks" optional><input className="field-input" value={item.remarks} onChange={(event) => setItem(index, 'remarks', event.target.value)} placeholder="Optional note" /></Field><button className="remove-row" type="button" title="Remove item" aria-label="Remove additional expense" onClick={() => setForm((current) => ({ ...current, additional_expenses: current.additional_expenses.length === 1 ? [blankItem()] : current.additional_expenses.filter((_, row) => row !== index) }))}><Trash2 size={15} /></button></div>)}
          <div className="cost-inline">Additional expenses total: <strong>{money(totalAdditional(preview))}</strong></div>
        </div></>}
        <div className="form-section"><div className="form-section-head"><div><h2>Notes</h2><p>Anything else to keep with this record</p></div></div><Field label="Remarks" optional><textarea className="field-textarea" value={form.remarks || ''} onChange={(event) => set('remarks', event.target.value)} placeholder="Add context for this work day…" /></Field></div>
      </section>
      {form.entry_type === 'expense' ? <div className="total-strip"><span>Total daily expense</span><strong>{money(total)}</strong></div> : <div className="total-strip profit-strip"><span>Received money entry</span><strong>{money(Number(form.received_money || 0))}</strong></div>}
      <div className="form-actions"><button className="button" type="button" onClick={() => navigate(-1)}>Cancel</button><button className="button primary" type="submit" disabled={saving}><Save size={14} />{saving ? 'Saving…' : id ? 'Update record' : form.entry_type === 'received' ? 'Save received money' : 'Save expense entry'}</button></div>
    </form>
  </>
}

function Field({ label, optional, children }) { return <div className="field"><label>{label}{optional && <span className="optional"> · optional</span>}</label>{children}</div> }