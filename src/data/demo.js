import { dateKey } from '../lib/expense.js'

export const demoExcavators = [
  { id: 'exc-1', name: 'Excavator 1', registration_number: '', status: 'active' },
  { id: 'exc-2', name: 'Excavator 2', registration_number: '', status: 'active' },
  { id: 'exc-3', name: 'Excavator 3', registration_number: '', status: 'active' },
]

export function demoExpenses() {
  const today = new Date()
  const rows = []
  for (let day = 12; day >= 0; day -= 1) {
    for (let machine = 0; machine < 3; machine += 1) {
      if ((day + machine) % 5 === 1) continue
      const date = new Date(today)
      date.setDate(date.getDate() - day)
      const quantity = 65 + ((day * 13 + machine * 21) % 65)
      rows.push({
        id: `demo-${day}-${machine}`, excavator_id: demoExcavators[machine].id, excavator_name: demoExcavators[machine].name,
        expense_date: dateKey(date), operator_bata: 900 + machine * 100, helper_bata: machine === 1 ? 0 : 500,
        labour_charges: day % 3 === 0 ? 350 : 0, diesel_quantity: quantity, diesel_price: 96,
        entry_type: 'expense', diesel_amount: quantity * 96, received_money: 0, working_hours: 7,
        work_location: ['River Road', 'North Quarry', 'Depot Extension'][machine], remarks: '',
        additional_expenses: [{ id: `item-${day}-${machine}`, description: day % 2 ? 'Grease & consumables' : 'Site transport', amount: day % 2 ? 850 : 1200, remarks: '' }],
      })
    }
  }
  for (let day = 12; day >= 0; day -= 2) {
    for (let machine = 0; machine < 3; machine += 1) {
      if ((day + machine) % 4 === 0) continue
      const date = new Date(today)
      date.setDate(date.getDate() - day)
      rows.push({
        id: `demo-received-${day}-${machine}`, entry_type: 'received', excavator_id: demoExcavators[machine].id,
        excavator_name: demoExcavators[machine].name, expense_date: dateKey(date), received_money: 14500 + machine * 2200 + ((12 - day) * 180),
        operator_bata: 0, helper_bata: 0, labour_charges: 0, diesel_quantity: 0, diesel_price: 0,
        diesel_amount: 0, working_hours: 0, work_location: ['River Road', 'North Quarry', 'Depot Extension'][machine], remarks: 'Payment received', additional_expenses: [],
      })
    }
  }
  return rows
}