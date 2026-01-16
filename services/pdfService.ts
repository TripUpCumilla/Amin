
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppState, TourEvent, Guest, Expense, Funding } from '../types.ts';

export const generateEventGuestListPDF = (state: AppState, eventId: string) => {
  const event = state.events.find(e => e.id === eventId);
  const guests = state.guests.filter(g => g.eventId === eventId);
  if (!event) return;

  const doc = new jsPDF();
  const { name, ownerName } = state.settings;

  doc.setFontSize(20);
  doc.text('TUC', 14, 22);
  doc.setFontSize(12);
  doc.text(name, 14, 30);
  doc.text(`Owner: ${ownerName}`, 14, 36);
  doc.text(`Event: ${event.name} (${event.destination})`, 14, 42);
  doc.text(`Date Generated: ${new Date().toLocaleDateString()}`, 14, 48);

  const tableData = guests.map((g, i) => [
    i + 1,
    g.name,
    g.phone,
    g.seatCount,
    g.packagePrice,
    g.paidAmount,
    g.packagePrice - g.paidAmount
  ]);

  autoTable(doc, {
    startY: 55,
    head: [['#', 'Guest Name', 'Phone', 'Seats', 'Price', 'Paid', 'Due']],
    body: tableData,
  });

  doc.save(`${event.name}_Guest_List.pdf`);
};

export const generateOverallSummaryPDF = (state: AppState) => {
  const doc = new jsPDF();
  const { name, ownerName, currency } = state.settings;

  const totalRevenue = state.guests.reduce((sum, g) => sum + g.paidAmount, 0);
  const totalFunding = state.funding.reduce((sum, f) => sum + f.amount, 0);
  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalProfit = (totalRevenue + totalFunding) - totalExpenses;
  const totalDue = state.guests.reduce((sum, g) => sum + (g.packagePrice - g.paidAmount), 0);

  doc.setFontSize(20);
  doc.text('TUC Business Summary', 14, 22);
  doc.setFontSize(12);
  doc.text(name, 14, 30);
  doc.text(`Owner: ${ownerName}`, 14, 36);
  doc.text(`Report Date: ${new Date().toLocaleDateString()}`, 14, 42);

  autoTable(doc, {
    startY: 50,
    head: [['Metric', 'Amount']],
    body: [
      ['Total Collection (Revenue)', `${currency} ${totalRevenue.toLocaleString()}`],
      ['Total External Funding', `${currency} ${totalFunding.toLocaleString()}`],
      ['Total Expenses', `${currency} ${totalExpenses.toLocaleString()}`],
      ['Net Profit/Loss', `${currency} ${totalProfit.toLocaleString()}`],
      ['Total Outstanding Dues', `${currency} ${totalDue.toLocaleString()}`],
    ],
  });

  doc.save('TUC_Overall_Summary.pdf');
};

export const generateEventReportPDF = (state: AppState, eventId: string) => {
  const event = state.events.find(e => e.id === eventId);
  const eventGuests = state.guests.filter(g => g.eventId === eventId);
  const eventExpenses = state.expenses.filter(e => e.eventId === eventId);
  const eventFunding = state.funding.filter(f => f.eventId === eventId);
  
  if (!event) return;

  const revenue = eventGuests.reduce((sum, g) => sum + g.paidAmount, 0);
  const expenseTotal = eventExpenses.reduce((sum, e) => sum + e.amount, 0);
  const fundingTotal = eventFunding.reduce((sum, f) => sum + f.amount, 0);
  const profit = (revenue + fundingTotal) - expenseTotal;

  const doc = new jsPDF();
  const { name, ownerName, currency } = state.settings;

  doc.setFontSize(20);
  doc.text(`${event.name} Report`, 14, 22);
  doc.setFontSize(12);
  doc.text(name, 14, 30);
  doc.text(`Destination: ${event.destination}`, 14, 36);
  doc.text(`Report Date: ${new Date().toLocaleDateString()}`, 14, 42);

  autoTable(doc, {
    startY: 50,
    head: [['Category', 'Details', 'Amount']],
    body: [
      ['Revenue', 'Total Collection from Guests', `${currency} ${revenue.toLocaleString()}`],
      ['Funding', 'Allocated Event Capital', `${currency} ${fundingTotal.toLocaleString()}`],
      ['Expenses', 'Total Tour Costs', `${currency} ${expenseTotal.toLocaleString()}`],
      ['Final Result', 'Event Profit/Loss', `${currency} ${profit.toLocaleString()}`],
    ],
  });

  doc.save(`${event.name}_Financial_Report.pdf`);
};
