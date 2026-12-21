export const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0)
export const number = (value, digits = 1) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(Number(value) || 0)
export const dateKey = (date = new Date()) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}
export const displayDate = (value) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB') : '—'
export const totalBata = (record) => Number(record.operator_bata || 0) + Number(record.helper_bata || 0) + Number(record.labour_charges || 0)
export const totalAdditional = (record) => (record.additional_expenses || []).reduce((sum, item) => sum + Number(item.amount || 0), 0)
export const totalDiesel = (record) => Number(record.diesel_amount ?? Number(record.diesel_quantity || 0) * Number(record.diesel_price || 0))
export const totalExpense = (record) => totalBata(record) + totalDiesel(record) + totalAdditional(record)
export const receivedMoney = (record) => Number(record.received_money || 0)
export const profit = (record) => receivedMoney(record) - totalExpense(record)
export const inRange = (value, from, to) => (!from || value >= from) && (!to || value <= to)
export const startOfWeek = (date = new Date()) => {
  const result = new Date(date)
  const day = (result.getDay() + 6) % 7
  result.setDate(result.getDate() - day)
  return dateKey(result)
}
export const dateRangeFor = (preset, anchor = new Date()) => {
  const today = new Date(anchor)
  const key = dateKey(today)
  if (preset === 'Today') return [key, key]
  if (preset === 'Yesterday') { today.setDate(today.getDate() - 1); const yesterday = dateKey(today); return [yesterday, yesterday] }
  if (preset === 'This week') return [startOfWeek(today), key]
  if (preset === 'Last week') { const end = new Date(today); end.setDate(end.getDate() - ((end.getDay() + 6) % 7) - 1); const start = new Date(end); start.setDate(start.getDate() - 6); return [dateKey(start), dateKey(end)] }
  if (preset === 'This month') return [dateKey(new Date(today.getFullYear(), today.getMonth(), 1)), key]
  if (preset === 'Last month') return [dateKey(new Date(today.getFullYear(), today.getMonth() - 1, 1)), dateKey(new Date(today.getFullYear(), today.getMonth(), 0))]
  if (preset === 'This year') return [dateKey(new Date(today.getFullYear(), 0, 1)), key]
  return ['', '']
}