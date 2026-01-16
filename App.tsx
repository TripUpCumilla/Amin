
import React, { useState, useEffect, useMemo } from 'react';
import { Layout } from './components/Layout.tsx';
import { 
  TourEvent, 
  Guest, 
  Expense, 
  Funding, 
  AgencySettings, 
  EventStatus, 
  ExpenseCategory,
  AppState 
} from './types.ts';
import { loadData, saveData } from './services/storageService.ts';
import { 
  generateEventGuestListPDF, 
  generateOverallSummaryPDF, 
  generateEventReportPDF 
} from './services/pdfService.ts';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { 
  Plus, 
  Search, 
  Download, 
  Trash2, 
  Edit3, 
  ChevronRight, 
  ArrowUpRight, 
  ArrowDownRight,
  Filter,
  CalendarDays,
  MapPin,
  X,
  Users,
  Receipt,
  BadgeDollarSign,
  FileText,
  Settings
} from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(loadData());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  
  // Modals state
  const [showEventModal, setShowEventModal] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showFundingModal, setShowFundingModal] = useState(false);

  // Edit states
  const [editingItem, setEditingItem] = useState<any>(null);

  // Sync with LocalStorage
  useEffect(() => {
    saveData(state);
  }, [state]);

  const currency = state.settings.currency;

  // Global Calculations
  const stats = useMemo(() => {
    const totalEvents = state.events.length;
    const activeTours = state.events.filter(e => e.status === EventStatus.ONGOING).length;
    const upcomingEvents = state.events.filter(e => e.status === EventStatus.UPCOMING).length;
    
    const totalCollection = state.guests.reduce((sum, g) => sum + g.paidAmount, 0);
    const totalPackageValue = state.guests.reduce((sum, g) => sum + g.packagePrice, 0);
    const totalDue = totalPackageValue - totalCollection;
    
    const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalFunding = state.funding.reduce((sum, f) => sum + f.amount, 0);
    const totalProfit = (totalCollection + totalFunding) - totalExpenses;

    return { totalEvents, activeTours, upcomingEvents, totalCollection, totalDue, totalExpenses, totalProfit, totalFunding };
  }, [state]);

  // Helper: CRUD Operations
  const addItem = (key: keyof AppState, item: any) => {
    setState(prev => ({
      ...prev,
      [key]: [...(prev[key] as any[]), { ...item, id: crypto.randomUUID() }]
    }));
  };

  const updateItem = (key: keyof AppState, id: string, updates: any) => {
    setState(prev => ({
      ...prev,
      [key]: (prev[key] as any[]).map(item => item.id === id ? { ...item, ...updates } : item)
    }));
  };

  const deleteItem = (key: keyof AppState, id: string) => {
    if (!window.confirm('Are you sure you want to delete this?')) return;
    setState(prev => ({
      ...prev,
      [key]: (prev[key] as any[]).filter(item => item.id !== id)
    }));
  };

  const updateSettings = (updates: Partial<AgencySettings>) => {
    setState(prev => ({ ...prev, settings: { ...prev.settings, ...updates } }));
  };

  // --- RENDERING VIEWS ---

  const renderDashboard = () => {
    const chartData = [
      { name: 'Revenue', amount: stats.totalCollection, color: '#3b82f6' },
      { name: 'Expenses', amount: stats.totalExpenses, color: '#ef4444' },
      { name: 'Profit', amount: stats.totalProfit, color: '#10b981' },
      { name: 'Capital', amount: stats.totalFunding, color: '#f59e0b' },
    ];

    return (
      <div className="space-y-8">
        <header>
          <h2 className="text-2xl font-bold text-gray-900">Admin Dashboard</h2>
          <p className="text-gray-500">Overview of Trip up Cumilla's performance</p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard title="Total Events" value={stats.totalEvents} subtitle={`${stats.activeTours} Active Tours`} />
          <StatCard title="Total Revenue" value={`${currency} ${stats.totalCollection.toLocaleString()}`} icon={<ArrowUpRight className="text-green-500" />} />
          <StatCard title="Total Expenses" value={`${currency} ${stats.totalExpenses.toLocaleString()}`} icon={<ArrowDownRight className="text-red-500" />} />
          <StatCard title="Total Profit" value={`${currency} ${stats.totalProfit.toLocaleString()}`} variant={stats.totalProfit >= 0 ? 'success' : 'danger'} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="text-lg font-semibold mb-6">Financial Overview</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold">Pending Dues</h3>
              <div className="bg-red-50 text-red-600 px-3 py-1 rounded-full text-xs font-bold">
                Action Required
              </div>
            </div>
            <div className="text-4xl font-bold text-red-600 mb-2">
              {currency} {stats.totalDue.toLocaleString()}
            </div>
            <p className="text-gray-500 text-sm mb-6">Total outstanding amount from all events</p>
            <button 
              onClick={() => setActiveTab('payments')}
              className="w-full py-3 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-xl transition-colors"
            >
              View Due List
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderEvents = () => {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">Event Management</h2>
          <button 
            onClick={() => { setEditingItem(null); setShowEventModal(true); }}
            className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-medium transition-all"
          >
            <Plus size={18} />
            <span>New Event</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {state.events.length === 0 && (
            <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-gray-300">
              <CalendarDays className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500">No events found. Start by creating one!</p>
            </div>
          )}
          {state.events.map(event => (
            <div key={event.id} className="bg-white rounded-2xl border shadow-sm hover:shadow-md transition-shadow overflow-hidden group">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                    event.status === EventStatus.UPCOMING ? 'bg-amber-100 text-amber-700' :
                    event.status === EventStatus.ONGOING ? 'bg-green-100 text-green-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {event.status}
                  </span>
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => { setEditingItem(event); setShowEventModal(true); }} className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors">
                      <Edit3 size={16} />
                    </button>
                    <button onClick={() => deleteItem('events', event.id)} className="p-1.5 text-gray-400 hover:text-red-600 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">{event.name}</h3>
                <div className="flex items-center text-sm text-gray-500 mb-4">
                  <MapPin size={14} className="mr-1" />
                  {event.destination}
                </div>
                <div className="space-y-3 text-sm border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Dates</span>
                    <span className="font-medium">{new Date(event.startDate).toLocaleDateString()} - {new Date(event.endDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Host</span>
                    <span className="font-medium">{event.host}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Capacity</span>
                    <span className="font-medium">{state.guests.filter(g => g.eventId === event.id).reduce((sum, g) => sum + g.seatCount, 0)} / {event.totalSeats} seats</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => { setSelectedEventId(event.id); setActiveTab('eventDetails'); }}
                className="w-full py-3 bg-blue-50 text-blue-700 font-semibold text-sm hover:bg-blue-100 transition-colors flex items-center justify-center space-x-2"
              >
                <span>Manage Event</span>
                <ChevronRight size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderEventDetails = () => {
    const event = state.events.find(e => e.id === selectedEventId);
    if (!event) return <div className="text-center py-20">Event not found</div>;

    const eventGuests = state.guests.filter(g => g.eventId === event.id);
    const eventExpenses = state.expenses.filter(e => e.eventId === event.id);
    const eventFunding = state.funding.filter(f => f.eventId === event.id);

    const totalCollection = eventGuests.reduce((sum, g) => sum + g.paidAmount, 0);
    const totalDue = eventGuests.reduce((sum, g) => sum + (g.packagePrice - g.paidAmount), 0);
    const totalExpense = eventExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalFund = eventFunding.reduce((sum, f) => sum + f.amount, 0);
    const netProfit = (totalCollection + totalFund) - totalExpense;

    return (
      <div className="space-y-8">
        <div className="flex items-center space-x-4 mb-6">
          <button 
            onClick={() => setActiveTab('events')}
            className="p-2 hover:bg-gray-100 rounded-full text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
          <div>
            <h2 className="text-2xl font-bold">{event.name}</h2>
            <p className="text-gray-500">{event.destination} | {new Date(event.startDate).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Collection" value={`${currency} ${totalCollection.toLocaleString()}`} size="sm" />
          <StatCard title="Expenses" value={`${currency} ${totalExpense.toLocaleString()}`} size="sm" />
          <StatCard title="Due Amount" value={`${currency} ${totalDue.toLocaleString()}`} size="sm" variant="warning" />
          <StatCard title="Net Profit" value={`${currency} ${netProfit.toLocaleString()}`} size="sm" variant={netProfit >= 0 ? 'success' : 'danger'} />
        </div>

        <div className="space-y-10">
          {/* Guests Section */}
          <section className="bg-white rounded-2xl border overflow-hidden">
            <div className="p-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h3 className="text-lg font-bold flex items-center">
                <Users className="mr-2 text-blue-600" size={20} />
                Guests / Participants
              </h3>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => generateEventGuestListPDF(state, event.id)}
                  className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 flex items-center space-x-1"
                >
                  <Download size={18} />
                  <span className="text-sm font-medium">PDF</span>
                </button>
                <button 
                  onClick={() => { setEditingItem(null); setShowGuestModal(true); }}
                  className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold flex items-center"
                >
                  <Plus size={16} className="mr-1" />
                  Add Guest
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-semibold border-b">
                  <tr>
                    <th className="px-6 py-4">Guest Name</th>
                    <th className="px-6 py-4">Seats</th>
                    <th className="px-6 py-4">Package</th>
                    <th className="px-6 py-4">Paid</th>
                    <th className="px-6 py-4">Due</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {eventGuests.map(guest => (
                    <tr key={guest.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{guest.name}</div>
                        <div className="text-xs text-gray-500">{guest.phone}</div>
                      </td>
                      <td className="px-6 py-4">{guest.seatCount}</td>
                      <td className="px-6 py-4">{currency} {guest.packagePrice.toLocaleString()}</td>
                      <td className="px-6 py-4 text-green-600 font-medium">{currency} {guest.paidAmount.toLocaleString()}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          guest.packagePrice - guest.paidAmount === 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {currency} {(guest.packagePrice - guest.paidAmount).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button onClick={() => { setEditingItem(guest); setShowGuestModal(true); }} className="p-1 hover:text-blue-600"><Edit3 size={16} /></button>
                          <button onClick={() => deleteItem('guests', guest.id)} className="p-1 hover:text-red-600"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {eventGuests.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-10 text-center text-gray-400">No guests registered yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Expenses Section */}
            <section className="bg-white rounded-2xl border overflow-hidden">
              <div className="p-6 border-b flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center">
                  <Receipt className="mr-2 text-red-600" size={20} />
                  Tour Expenses
                </h3>
                <button 
                  onClick={() => { setEditingItem(null); setShowExpenseModal(true); }}
                  className="text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center hover:bg-red-50"
                >
                  <Plus size={16} className="mr-1" />
                  Expense
                </button>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 border-b text-gray-400">
                    <tr>
                      <th className="px-6 py-3">Title</th>
                      <th className="px-6 py-3">Amount</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {eventExpenses.map(expense => (
                      <tr key={expense.id}>
                        <td className="px-6 py-3">
                          <div className="font-medium">{expense.title}</div>
                          <div className="text-xs text-gray-500">{expense.category}</div>
                        </td>
                        <td className="px-6 py-3 font-bold text-red-600">{currency} {expense.amount.toLocaleString()}</td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => deleteItem('expenses', expense.id)} className="text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>
                        </td>
                      </tr>
                    ))}
                    {eventExpenses.length === 0 && (
                      <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-400 italic">No expenses added.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Funding Section */}
            <section className="bg-white rounded-2xl border overflow-hidden">
              <div className="p-6 border-b flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center">
                  <BadgeDollarSign className="mr-2 text-amber-600" size={20} />
                  Event Funding / Capital
                </h3>
                <button 
                  onClick={() => { setEditingItem(null); setShowFundingModal(true); }}
                  className="text-amber-600 border border-amber-200 px-3 py-1.5 rounded-lg text-sm font-bold flex items-center hover:bg-amber-50"
                >
                  <Plus size={16} className="mr-1" />
                  Capital
                </button>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 border-b text-gray-400">
                    <tr>
                      <th className="px-6 py-3">Source</th>
                      <th className="px-6 py-3">Amount</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {eventFunding.map(fund => (
                      <tr key={fund.id}>
                        <td className="px-6 py-3 font-medium">{fund.source}</td>
                        <td className="px-6 py-3 font-bold text-amber-600">{currency} {fund.amount.toLocaleString()}</td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => deleteItem('funding', fund.id)} className="text-gray-300 hover:text-red-600"><Trash2 size={14} /></button>
                        </td>
                      </tr>
                    ))}
                    {eventFunding.length === 0 && (
                      <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-400 italic">No funding records.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  };

  const renderGuests = () => (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Overall Guest Database</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Search guests by name or phone..." 
            className="pl-10 pr-4 py-2 border rounded-xl w-full sm:w-80 focus:ring-2 focus:ring-blue-100 outline-none"
          />
        </div>
      </header>

      <div className="bg-white rounded-2xl border overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b text-xs font-bold text-gray-500 uppercase">
            <tr>
              <th className="px-6 py-4">Guest Info</th>
              <th className="px-6 py-4">Last Event</th>
              <th className="px-6 py-4">Seats</th>
              <th className="px-6 py-4">Total Paid</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {state.guests.map(guest => (
              <tr key={guest.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="font-bold text-gray-900">{guest.name}</div>
                  <div className="text-xs text-gray-500">{guest.phone}</div>
                </td>
                <td className="px-6 py-4 text-gray-600">
                  {state.events.find(e => e.id === guest.eventId)?.name || 'N/A'}
                </td>
                <td className="px-6 py-4">{guest.seatCount}</td>
                <td className="px-6 py-4 font-semibold text-blue-600">{currency} {guest.paidAmount.toLocaleString()}</td>
                <td className="px-6 py-4 text-right">
                  <button onClick={() => { setSelectedEventId(guest.eventId); setActiveTab('eventDetails'); }} className="text-blue-600 hover:underline">View Event</button>
                </td>
              </tr>
            ))}
            {state.guests.length === 0 && (
              <tr><td colSpan={5} className="px-6 py-20 text-center text-gray-400">No guests found in database.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderPayments = () => (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Payments & Receivables</h2>
          <p className="text-gray-500">Track collections and outstanding dues</p>
        </div>
        <div className="bg-red-50 border border-red-100 p-4 rounded-xl">
          <span className="text-xs font-bold text-red-500 uppercase tracking-wide block mb-1">Total Dues</span>
          <span className="text-2xl font-black text-red-600">{currency} {stats.totalDue.toLocaleString()}</span>
        </div>
      </header>

      <div className="bg-white rounded-2xl border overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b text-xs font-bold text-gray-500 uppercase">
            <tr>
              <th className="px-6 py-4">Guest</th>
              <th className="px-6 py-4">Event</th>
              <th className="px-6 py-4">Package</th>
              <th className="px-6 py-4">Amount Paid</th>
              <th className="px-6 py-4">Due Status</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {state.guests.filter(g => g.packagePrice > g.paidAmount).map(guest => (
              <tr key={guest.id} className="hover:bg-red-50/30">
                <td className="px-6 py-4">
                  <div className="font-bold text-gray-900">{guest.name}</div>
                  <div className="text-xs text-gray-500">{guest.phone}</div>
                </td>
                <td className="px-6 py-4">{state.events.find(e => e.id === guest.eventId)?.name}</td>
                <td className="px-6 py-4 font-medium">{currency} {guest.packagePrice.toLocaleString()}</td>
                <td className="px-6 py-4 text-green-600 font-bold">{currency} {guest.paidAmount.toLocaleString()}</td>
                <td className="px-6 py-4">
                  <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-black">
                    DUE: {currency} {(guest.packagePrice - guest.paidAmount).toLocaleString()}
                  </span>
                </td>
              </tr>
            ))}
            {state.guests.filter(g => g.packagePrice > g.paidAmount).length === 0 && (
              <tr><td colSpan={5} className="px-6 py-20 text-center text-gray-400">Great job! No pending dues.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderReports = () => (
    <div className="space-y-8">
      <header>
        <h2 className="text-2xl font-bold">Financial Reports</h2>
        <p className="text-gray-500">Export business and event data to PDF</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border flex flex-col items-center text-center space-y-4">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
            <FileText size={32} />
          </div>
          <div>
            <h3 className="text-lg font-bold">Overall Business Summary</h3>
            <p className="text-sm text-gray-500">Includes all events revenue, expenses, and total profit.</p>
          </div>
          <button 
            onClick={() => generateOverallSummaryPDF(state)}
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
          >
            <Download size={20} />
            <span>Generate Overall PDF</span>
          </button>
        </div>

        <div className="bg-white p-6 rounded-2xl border">
          <h3 className="text-lg font-bold mb-4">Event Specific Reports</h3>
          <p className="text-sm text-gray-500 mb-6">Select an event to generate its financial and guest report.</p>
          <div className="space-y-3">
            {state.events.map(event => (
              <div key={event.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                <span className="font-medium text-gray-700">{event.name}</span>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => generateEventReportPDF(state, event.id)}
                    title="Financial Report"
                    className="p-2 text-blue-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-blue-100"
                  >
                    <BadgeDollarSign size={18} />
                  </button>
                  <button 
                    onClick={() => generateEventGuestListPDF(state, event.id)}
                    title="Guest List"
                    className="p-2 text-blue-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-blue-100"
                  >
                    <Users size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-8 max-w-2xl">
      <header>
        <h2 className="text-2xl font-bold">Agency Settings</h2>
        <p className="text-gray-500">Manage your business profile information</p>
      </header>

      <div className="bg-white p-8 rounded-2xl border shadow-sm space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700">Agency Name</label>
          <input 
            type="text" 
            value={state.settings.name}
            onChange={(e) => updateSettings({ name: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-100 outline-none"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700">Owner Name</label>
          <input 
            type="text" 
            value={state.settings.ownerName}
            onChange={(e) => updateSettings({ ownerName: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-100 outline-none"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700">Contact Info</label>
          <input 
            type="text" 
            value={state.settings.contact}
            onChange={(e) => updateSettings({ contact: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-100 outline-none"
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-700">Currency Symbol</label>
          <input 
            type="text" 
            value={state.settings.currency}
            onChange={(e) => updateSettings({ currency: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-blue-100 outline-none"
          />
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-100 p-6 rounded-2xl">
        <h4 className="text-amber-800 font-bold mb-2 flex items-center">
          <Settings className="mr-2" size={18} />
          Data Management
        </h4>
        <p className="text-amber-700 text-sm mb-4">All data is stored locally in your browser. Clearing your browser cache will erase all app records. Make sure to generate regular PDF reports.</p>
        <button 
          onClick={() => {
            if (window.confirm('WARNING: This will delete ALL data. Export your reports first! Proceed?')) {
              localStorage.removeItem('tuc_management_data');
              window.location.reload();
            }
          }}
          className="text-amber-800 font-bold underline hover:text-amber-900"
        >
          Reset Application Data
        </button>
      </div>
    </div>
  );

  return (
    <Layout 
      activeTab={activeTab === 'eventDetails' ? 'events' : activeTab} 
      setActiveTab={setActiveTab} 
      agencyName={state.settings.name}
    >
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'events' && renderEvents()}
      {activeTab === 'eventDetails' && renderEventDetails()}
      {activeTab === 'guests' && renderGuests()}
      {activeTab === 'payments' && renderPayments()}
      {activeTab === 'expenses' && (
         <div className="space-y-6">
            <h2 className="text-2xl font-bold">Business Expenses</h2>
            <div className="bg-white rounded-2xl border overflow-hidden">
               <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b text-xs font-bold text-gray-500 uppercase">
                     <tr>
                        <th className="px-6 py-4">Title</th>
                        <th className="px-6 py-4">Event</th>
                        <th className="px-6 py-4">Amount</th>
                        <th className="px-6 py-4">Date</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y text-sm">
                     {state.expenses.map(e => (
                        <tr key={e.id}>
                           <td className="px-6 py-4">
                              <div className="font-bold">{e.title}</div>
                              <div className="text-xs text-gray-500">{e.category}</div>
                           </td>
                           <td className="px-6 py-4">{state.events.find(ev => ev.id === e.eventId)?.name || 'General'}</td>
                           <td className="px-6 py-4 text-red-600 font-bold">{currency} {e.amount.toLocaleString()}</td>
                           <td className="px-6 py-4 text-gray-500">{new Date(e.date).toLocaleDateString()}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>
      )}
      {activeTab === 'reports' && renderReports()}
      {activeTab === 'settings' && renderSettings()}

      {/* MODALS */}
      {showEventModal && (
        <Modal 
          title={editingItem ? "Edit Event" : "Create New Event"} 
          onClose={() => setShowEventModal(false)}
          onSave={(data) => {
            editingItem ? updateItem('events', editingItem.id, data) : addItem('events', data);
            setShowEventModal(false);
          }}
          initialData={editingItem || { status: EventStatus.UPCOMING, totalSeats: 40, startDate: new Date().toISOString().split('T')[0], endDate: new Date().toISOString().split('T')[0] }}
          fields={[
            { name: 'name', label: 'Event Name', type: 'text', required: true },
            { name: 'destination', label: 'Destination', type: 'text', required: true },
            { name: 'host', label: 'Host/Manager Name', type: 'text', required: true },
            { name: 'totalSeats', label: 'Total Seats', type: 'number', required: true },
            { name: 'startDate', label: 'Start Date', type: 'date', required: true },
            { name: 'endDate', label: 'End Date', type: 'date', required: true },
            { name: 'status', label: 'Status', type: 'select', options: Object.values(EventStatus), required: true },
          ]}
        />
      )}

      {showGuestModal && (
        <Modal 
          title={editingItem ? "Edit Guest" : "Add Guest to Event"} 
          onClose={() => setShowGuestModal(false)}
          onSave={(data) => {
            editingItem ? updateItem('guests', editingItem.id, data) : addItem('guests', { ...data, eventId: selectedEventId });
            setShowGuestModal(false);
          }}
          initialData={editingItem || { seatCount: 1, packagePrice: 0, paidAmount: 0 }}
          fields={[
            { name: 'name', label: 'Guest Name', type: 'text', required: true },
            { name: 'phone', label: 'Phone Number', type: 'text', required: true },
            { name: 'address', label: 'Address', type: 'text' },
            { name: 'seatCount', label: 'Seat Count', type: 'number', required: true },
            { name: 'packagePrice', label: 'Package Price', type: 'number', required: true },
            { name: 'paidAmount', label: 'Paid Amount', type: 'number', required: true },
          ]}
        />
      )}

      {showExpenseModal && (
        <Modal 
          title="Add Expense" 
          onClose={() => setShowExpenseModal(false)}
          onSave={(data) => {
            addItem('expenses', { ...data, eventId: selectedEventId, date: new Date().toISOString().split('T')[0] });
            setShowExpenseModal(false);
          }}
          fields={[
            { name: 'title', label: 'Expense Title', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: Object.values(ExpenseCategory), required: true },
            { name: 'amount', label: 'Amount', type: 'number', required: true },
          ]}
        />
      )}

      {showFundingModal && (
        <Modal 
          title="Add Funding / Capital" 
          onClose={() => setShowFundingModal(false)}
          onSave={(data) => {
            addItem('funding', { ...data, eventId: selectedEventId, date: new Date().toISOString().split('T')[0] });
            setShowFundingModal(false);
          }}
          fields={[
            { name: 'source', label: 'Source of Capital', type: 'text', required: true },
            { name: 'amount', label: 'Amount', type: 'number', required: true },
          ]}
        />
      )}
    </Layout>
  );
};

// HELPER COMPONENTS

const StatCard = ({ title, value, icon, subtitle, variant = 'default', size = 'md' }: any) => {
  const variants: any = {
    default: 'bg-white',
    success: 'bg-green-50 text-green-700',
    danger: 'bg-red-50 text-red-700',
    warning: 'bg-amber-50 text-amber-700',
  };

  return (
    <div className={`${variants[variant]} p-6 rounded-2xl border shadow-sm flex flex-col justify-between`}>
      <div className="flex justify-between items-start mb-2">
        <span className={`text-xs font-bold uppercase tracking-wider ${variant === 'default' ? 'text-gray-500' : ''}`}>{title}</span>
        {icon}
      </div>
      <div className={`${size === 'sm' ? 'text-xl' : 'text-3xl'} font-black`}>{value}</div>
      {subtitle && <div className="text-xs mt-2 text-gray-500 font-medium">{subtitle}</div>}
    </div>
  );
};

const Modal = ({ title, onClose, onSave, fields, initialData = {} }: any) => {
  const [formData, setFormData] = useState(initialData);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black bg-opacity-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b flex justify-between items-center">
          <h3 className="text-xl font-bold">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X size={20} /></button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto">
          {fields.map((field: any) => (
            <div key={field.name} className="space-y-1">
              <label className="text-sm font-bold text-gray-700">{field.label}</label>
              {field.type === 'select' ? (
                <select 
                  value={formData[field.name] || ''} 
                  onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                  className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">Select...</option>
                  {field.options.map((opt: any) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ) : (
                <input 
                  type={field.type} 
                  value={formData[field.name] || ''} 
                  onChange={(e) => setFormData({ ...formData, [field.name]: field.type === 'number' ? Number(e.target.value) : e.target.value })}
                  className="w-full p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-blue-100"
                  required={field.required}
                />
              )}
            </div>
          ))}
        </div>
        <div className="p-6 bg-gray-50 border-t flex justify-end space-x-3">
          <button onClick={onClose} className="px-6 py-2.5 font-bold text-gray-600 hover:text-gray-900 transition-colors">Cancel</button>
          <button 
            onClick={() => onSave(formData)}
            className="px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-all"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;
