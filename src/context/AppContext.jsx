import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { demoExcavators, demoExpenses } from '../data/demo.js'
import { supabase } from '../lib/supabase.js'

const AppDataContext = createContext(null)

export function AppProvider({ children, remote }) {
  const [excavators, setExcavators] = useState([])
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const refresh = useCallback(async () => {
    if (remote) {
      const [machineResult, expenseResult] = await Promise.all([
        supabase.from('excavators').select('*').order('created_at'),
        supabase.from('daily_expenses').select('*, additional_expenses(*), excavators(name)').order('expense_date', { ascending: false }),
      ])
      if (machineResult.error || expenseResult.error) throw machineResult.error || expenseResult.error
      setExcavators(machineResult.data || [])
      setExpenses((expenseResult.data || []).map((row) => ({ ...row, excavator_name: row.excavators?.name || row.received_source || 'Other' })))
    } else {
      const savedMachines = JSON.parse(localStorage.getItem('excavators-demo-data') || 'null')
      const savedExpenses = JSON.parse(localStorage.getItem('expenses-demo-data') || 'null')
      let normalizedExpenses = savedExpenses
      if (savedExpenses) {
        normalizedExpenses = savedExpenses.flatMap((row) => {
          if (row.entry_type) return [row]
          const received = Number(row.received_money || 0)
          if (!received) return [{ ...row, entry_type: 'expense', received_money: 0 }]
          const expenseRow = { ...row, entry_type: 'expense', received_money: 0, additional_expenses: row.additional_expenses || [] }
          const receivedRow = {
            id: `received-migrated-${row.id}`, entry_type: 'received', excavator_id: row.excavator_id,
            excavator_name: row.excavator_name, expense_date: row.expense_date, received_money: received,
            operator_bata: 0, helper_bata: 0, labour_charges: 0, diesel_quantity: 0, diesel_price: 0,
            diesel_amount: 0, received_source: row.received_source || '', working_hours: 0, work_location: row.work_location || '', remarks: 'Received money', additional_expenses: [],
          }
          return [expenseRow, receivedRow]
        })
        localStorage.setItem('expenses-demo-data', JSON.stringify(normalizedExpenses))
      }
      setExcavators(savedMachines || demoExcavators)
      setExpenses(normalizedExpenses || demoExpenses())
      if (!savedMachines) localStorage.setItem('excavators-demo-data', JSON.stringify(demoExcavators))
      if (!savedExpenses) localStorage.setItem('expenses-demo-data', JSON.stringify(demoExpenses()))
    }
  }, [remote])

  useEffect(() => {
    refresh().catch((issue) => setError(issue.message || 'Could not load records.')).finally(() => setLoading(false))
  }, [refresh])

  const notify = useCallback((message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }, [])

  const saveExpense = useCallback(async (value) => {
    const machine = excavators.find((item) => item.id === value.excavator_id)
    if (remote) {
      const { error: saveError } = await supabase.rpc('save_daily_expense', { p_expense: value })
      if (saveError) throw saveError
      await refresh()
    } else {
      const normalized = { ...value, id: value.id || `demo-${Date.now()}`, excavator_name: machine?.name || value.received_source || 'Other' }
      const next = value.id ? expenses.map((item) => item.id === value.id ? normalized : item) : [normalized, ...expenses]
      setExpenses(next)
      localStorage.setItem('expenses-demo-data', JSON.stringify(next))
    }
    notify(value.id ? 'Expense record updated' : 'Daily expenses saved')
  }, [excavators, expenses, notify, refresh, remote])

  const deleteExpense = useCallback(async (id) => {
    if (remote) {
      const { error: deleteError } = await supabase.from('daily_expenses').delete().eq('id', id)
      if (deleteError) throw deleteError
    }
    const next = expenses.filter((item) => item.id !== id)
    setExpenses(next)
    if (!remote) localStorage.setItem('expenses-demo-data', JSON.stringify(next))
    notify('Expense record deleted')
  }, [expenses, notify, remote])

  const renameExcavator = useCallback(async (id, name) => {
    if (remote) {
      const { error: updateError } = await supabase.from('excavators').update({ name }).eq('id', id)
      if (updateError) throw updateError
      await refresh()
    } else {
      const nextMachines = excavators.map((item) => item.id === id ? { ...item, name } : item)
      const nextExpenses = expenses.map((item) => item.excavator_id === id ? { ...item, excavator_name: name } : item)
      setExcavators(nextMachines)
      setExpenses(nextExpenses)
      localStorage.setItem('excavators-demo-data', JSON.stringify(nextMachines))
      localStorage.setItem('expenses-demo-data', JSON.stringify(nextExpenses))
    }
    notify('Excavator name updated')
  }, [excavators, expenses, notify, refresh, remote])

  const value = useMemo(() => ({ excavators, expenses, loading, error, remote, notify, saveExpense, deleteExpense, renameExcavator }), [excavators, expenses, loading, error, remote, notify, saveExpense, deleteExpense, renameExcavator])
  return <AppDataContext.Provider value={value}>{error && <div className="global-error" role="alert">Database connection: {error}</div>}{children}{toast && <div className="toast" role="status">{toast}</div>}</AppDataContext.Provider>
}

export function useAppData() {
  const value = useContext(AppDataContext)
  if (!value) throw new Error('useAppData must be used inside AppProvider')
  return value
}