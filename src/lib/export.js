import ExcelJS from 'exceljs'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { displayDate, profit, receivedMoney, totalAdditional, totalBata, totalDiesel, totalExpense } from './expense.js'

const exportRows = (expenses) => expenses.map((row) => ({
  Date: displayDate(row.expense_date), Excavator: row.excavator_name || '', 'Operator bata': Number(row.operator_bata || 0), 'Helper bata': Number(row.helper_bata || 0), 'Labour charges': Number(row.labour_charges || 0), 'Bata & labour': totalBata(row), 'Diesel quantity (L)': Number(row.diesel_quantity || 0), 'Diesel price (₹)': Number(row.diesel_price || 0), 'Diesel cost': totalDiesel(row), 'Additional expenses': totalAdditional(row), 'Total expense': totalExpense(row), 'Received money': receivedMoney(row), Profit: profit(row), 'Work location': row.work_location || '', Remarks: row.remarks || '',
}))

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportExpenses(expenses, filename = 'expense-report', format = 'xlsx') {
  const rows = exportRows(expenses)
  const safeName = filename.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'expense-report'
  const totals = rows.reduce((acc, row) => ({ bata: acc.bata + row['Bata & labour'], diesel: acc.diesel + row['Diesel cost'], additional: acc.additional + row['Additional expenses'], total: acc.total + row['Total expense'], received: acc.received + row['Received money'], profit: acc.profit + row['Profit'], quantity: acc.quantity + row['Diesel quantity (L)'] }), { bata: 0, diesel: 0, additional: 0, total: 0, received: 0, profit: 0, quantity: 0 })
  const pdfMoney = (value) => `INR ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
  if (format === 'csv') {
    const headers = rows.length ? Object.keys(rows[0]) : ['Date', 'Excavator', 'Operator bata', 'Helper bata', 'Labour charges', 'Bata & labour', 'Diesel quantity (L)', 'Diesel price (₹/L)', 'Diesel cost', 'Additional expenses', 'Total expense', 'Work location', 'Remarks']
    const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const summary = [[''], ['SUMMARY'], ['Records', expenses.length], ['Diesel quantity (L)', totals.quantity], ['Bata & labour', totals.bata], ['Diesel cost', totals.diesel], ['Additional expenses', totals.additional], ['Total expenses', totals.total], ['Received money', totals.received], ['Profit', totals.profit]]
    const content = [headers, ...rows.map((row) => headers.map((header) => row[header])), ...summary].map((line) => line.map(escape).join(',')).join('\r\n')
    downloadBlob(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' }), `${safeName}.csv`)
    return
  }
  if (format === 'pdf') {
    const pdf = new jsPDF({ orientation: 'landscape' })
    pdf.setFontSize(15); pdf.text(filename, 14, 16)
    pdf.setFontSize(9); pdf.text(`Records: ${expenses.length}     Combined total: ${pdfMoney(totals.total)}`, 14, 23)
    pdf.text(`Bata & labour: ${pdfMoney(totals.bata)}     Diesel: ${totals.quantity} L / ${pdfMoney(totals.diesel)}     Additional: ${pdfMoney(totals.additional)}`, 14, 29)
    pdf.text(`Received money: ${pdfMoney(totals.received)}     Profit: ${pdfMoney(totals.profit)}`, 14, 35)
    autoTable(pdf, { startY: 41, head: [['Date', 'Excavator', 'Bata & labour', 'Diesel L', 'Diesel cost', 'Additional', 'Expense', 'Received', 'Profit']], body: expenses.map((row) => [displayDate(row.expense_date), row.excavator_name || '', pdfMoney(totalBata(row)), `${Number(row.diesel_quantity || 0)} L`, pdfMoney(totalDiesel(row)), pdfMoney(totalAdditional(row)), pdfMoney(totalExpense(row)), pdfMoney(receivedMoney(row)), pdfMoney(profit(row))]), styles: { fontSize: 7 }, headStyles: { fillColor: [23, 79, 117] } })
    downloadBlob(pdf.output('blob'), `${safeName}.pdf`)
    return
  }
  const headers = rows.length ? Object.keys(rows[0]) : ['Date', 'Excavator', 'Operator bata', 'Helper bata', 'Labour charges', 'Bata & labour', 'Diesel quantity (L)', 'Diesel price (₹/L)', 'Diesel cost', 'Additional expenses', 'Total expense', 'Work location', 'Remarks']
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Expenses')
  worksheet.addRow(headers)
  rows.forEach((row) => worksheet.addRow(headers.map((header) => row[header])))
  worksheet.addRow([])
  worksheet.addRow(['SUMMARY'])
  worksheet.addRows([['Records', expenses.length], ['Diesel quantity (L)', totals.quantity], ['Bata & labour', totals.bata], ['Diesel cost', totals.diesel], ['Additional expenses', totals.additional], ['Total expenses', totals.total], ['Received money', totals.received], ['Profit', totals.profit]])
  worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF174F75' } }
  worksheet.columns = headers.map((header) => ({ width: Math.min(28, Math.max(14, header.length + 2)) }))
  const buffer = await workbook.xlsx.writeBuffer()
  downloadBlob(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${safeName}.xlsx`)
}