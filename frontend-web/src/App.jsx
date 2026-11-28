import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  CalendarCheck2,
  Package,
  Layers,
  Calculator,
  Users2,
  FileSpreadsheet,
  UserCheck,
  CreditCard,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Search,
  Filter,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Clock,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  DollarSign,
  TrendingUp,
  Download,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  User,
  Eye,
  EyeOff,
  Lock,
  Camera,
  Video,
  X
} from 'lucide-react';
import api from './services/api';

export default function App() {
  // Authentication State
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('studio_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState('dashboard');

  // Global Data States
  const [kpis, setKpis] = useState({
    total_bookings: 0,
    confirmed_bookings: 0,
    pending_quotations: 0,
    upcoming_events_count: 0,
    total_revenue: 0,
    outstanding_payments: 0
  });
  const [charts, setCharts] = useState({ revenue_trend: [], event_distribution: [] });
  const [bookings, setBookings] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [services, setServices] = useState([]);
  const [packages, setPackages] = useState([]);
  const [pricingRules, setPricingRules] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [crew, setCrew] = useState([]);
  const [crewAssignments, setCrewAssignments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reports, setReports] = useState(null);

  // UI / Filter / Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedQuote, setSelectedQuote] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    password: ''
  });

  // Sri Lankan Default Forms State
  const [newBookingForm, setNewBookingForm] = useState({
    customer_name: '',
    customer_phone: '+94 77 ',
    customer_email: '',
    event_type: 'Sri Lankan Poruwa Ceremony & Reception',
    event_date: new Date().toISOString().split('T')[0],
    start_time: '06:30',
    end_time: '22:00',
    venue_address: 'Shangri-La Hotel, Colombo 01',
    selected_services: 'Gold Royal Poruwa & Reception',
    total_amount: 340000,
    status: 'Confirmed'
  });

  const [newQuoteForm, setNewQuoteForm] = useState({
    client_name: '',
    client_phone: '+94 77 ',
    client_email: '',
    event_type: 'Sri Lankan Poruwa Ceremony & Reception',
    event_date: new Date().toISOString().split('T')[0],
    start_time: '06:30',
    end_time: '18:00',
    time_slot: 'Full Day',
    venue_address: 'Cinnamon Grand, Colombo 03',
    distance_km: 25,
    base_price: 275000,
    selected_addon_ids: [],
    discount_amount: 0
  });

  const [newPaymentForm, setNewPaymentForm] = useState({
    booking_id: '',
    amount: '',
    payment_type: 'Advance',
    payment_method: 'Commercial Bank CEFTS',
    payment_status: 'Paid',
    transaction_ref: '',
    notes: ''
  });

  const [newCrewForm, setNewCrewForm] = useState({
    name: '',
    role: 'Lead Photographer',
    phone: '+94 ',
    email: '',
    is_active: true
  });

  const [newScheduleForm, setNewScheduleForm] = useState({
    event_date: '',
    start_time: '06:00',
    end_time: '22:00',
    time_slot: 'Full Day',
    status: 'Blocked',
    notes: 'Studio maintenance / Rest day',
    assigned_crew: ''
  });

  const [conflictCheckData, setConflictCheckData] = useState({ date: '', result: null });

  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    phone: '+94 ',
    email: '',
    address: '',
    pipeline_status: 'Quote Sent',
    notes: ''
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const formatLKR = (val) => {
    return `Rs. ${(val || 0).toLocaleString('en-LK')}`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await api.post('/auth/login', { email: loginEmail, password: loginPassword });
      localStorage.setItem('studio_token', res.data.access_token);
      localStorage.setItem('studio_user', JSON.stringify(res.data.user));
      setUser(res.data.user);
      notify(`Welcome back, ${res.data.user.full_name}! (Sri Lanka Studio)`);
      loadAllData();
    } catch (err) {
      setAuthError(err.response?.data?.detail || 'Invalid email or password');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('studio_token');
    localStorage.removeItem('studio_user');
    setUser(null);
    notify('Successfully logged out.');
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [kpiRes, chartsRes, bookRes, schedRes, srvRes, pkgRes, ruleRes, custRes, quoteRes, crewRes, payRes, notifRes, repRes] =
        await Promise.allSettled([
          api.get('/dashboard/kpis'),
          api.get('/dashboard/charts'),
          api.get('/bookings'),
          api.get('/schedules'),
          api.get('/services'),
          api.get('/packages'),
          api.get('/pricing-rules'),
          api.get('/customers'),
          api.get('/quotations'),
          api.get('/crew'),
          api.get('/payments'),
          api.get('/notifications'),
          api.get('/reports/analytics')
        ]);

      if (kpiRes.status === 'fulfilled') setKpis(kpiRes.value.data);
      if (chartsRes.status === 'fulfilled') setCharts(chartsRes.value.data);
      if (bookRes.status === 'fulfilled') setBookings(bookRes.value.data);
      if (schedRes.status === 'fulfilled') setSchedules(schedRes.value.data);
      if (srvRes.status === 'fulfilled') setServices(srvRes.value.data);
      if (pkgRes.status === 'fulfilled') setPackages(pkgRes.value.data);
      if (ruleRes.status === 'fulfilled') setPricingRules(ruleRes.value.data);
      if (custRes.status === 'fulfilled') setCustomers(custRes.value.data);
      if (quoteRes.status === 'fulfilled') setQuotations(quoteRes.value.data);
      if (crewRes.status === 'fulfilled') setCrew(crewRes.value.data);
      if (payRes.status === 'fulfilled') setPayments(payRes.value.data);
      if (notifRes.status === 'fulfilled') setNotifications(notifRes.value.data);
      if (repRes.status === 'fulfilled') setReports(repRes.value.data);
    } catch (e) {
      console.error(e);
      notify('Notice: Connected to backend API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user]);

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    try {
      await api.post('/bookings', newBookingForm);
      notify('Booking successfully recorded!');
      setActiveModal(null);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create booking');
    }
  };

  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    try {
      await api.put(`/bookings/${bookingId}`, { status: newStatus });
      notify(`Booking #${bookingId} updated to ${newStatus}`);
      loadAllData();
    } catch (err) {
      alert('Failed to update booking status');
    }
  };

  const handleDeleteBooking = async (id) => {
    if (!confirm('Are you sure you want to cancel and delete this booking?')) return;
    try {
      await api.delete(`/bookings/${id}`);
      notify('Booking removed.');
      loadAllData();
    } catch (err) {
      alert('Error deleting booking');
    }
  };

  const handleCreateQuote = async (e) => {
    e.preventDefault();
    try {
      await api.post('/quotations', newQuoteForm);
      notify('Instant Quotation generated in LKR!');
      setActiveModal(null);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to generate quote');
    }
  };

  const handleConvertQuote = async (quoteId) => {
    try {
      await api.post(`/quotations/${quoteId}/convert-to-booking`);
      notify(`Quotation #${quoteId} converted to confirmed Booking!`);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Conversion failed');
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/payments', newPaymentForm);
      notify('Payment recorded successfully (LKR)!');
      setActiveModal(null);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to record payment');
    }
  };

  const handleAddCrew = async (e) => {
    e.preventDefault();
    try {
      await api.post('/crew', newCrewForm);
      notify('Crew member added to Sri Lankan roster!');
      setActiveModal(null);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error adding crew');
    }
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    try {
      await api.post('/schedules', newScheduleForm);
      notify('Date/Slot blocked in master schedule!');
      setNewScheduleForm({ event_date: '', start_time: '06:00', end_time: '22:00', time_slot: 'Full Day', status: 'Blocked', notes: '', assigned_crew: '' });
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Schedule conflict');
    }
  };

  const handleReleaseSchedule = async (id) => {
    try {
      await api.delete(`/schedules/${id}`);
      notify('Schedule slot released!');
      loadAllData();
    } catch (err) {
      alert('Error releasing schedule');
    }
  };

  const handleSavePricing = async (e) => {
    e.preventDefault();
    try {
      await api.put('/pricing-rules', pricingRules);
      notify('Sri Lankan pricing & transport rates updated!');
      loadAllData();
    } catch (err) {
      alert('Failed to save pricing');
    }
  };

  const checkConflict = async (date) => {
    try {
      const res = await api.get(`/calendar/conflict-check?date=${date}`);
      setConflictCheckData({ date, result: res.data });
    } catch (err) {
      alert('Error checking conflict');
    }
  };

  // ================= 8. CUSTOMERS CRUD (ADD, UPDATE, DELETE) =================
  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      await api.post('/customers', newCustomerForm);
      notify('Customer added to CRM database!');
      setActiveModal(null);
      setNewCustomerForm({ name: '', phone: '+94 ', email: '', address: '', pipeline_status: 'Quote Sent', notes: '' });
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add customer');
    }
  };

  const handleUpdateCustomer = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      await api.put(`/customers/${editingCustomer.customer_id}`, editingCustomer);
      notify(`Customer "${editingCustomer.name}" updated in DB!`);
      setEditingCustomer(null);
      setActiveModal(null);
      loadAllData();
    } catch (err) {
      alert('Failed to update customer');
    }
  };

  const handleDeleteCustomer = async (id, name) => {
    if (!confirm(`Delete customer "${name}" from CRM?`)) return;
    try {
      await api.delete(`/customers/${id}`);
      notify(`Customer "${name}" removed from CRM DB.`);
      loadAllData();
    } catch (err) {
      alert('Failed to delete customer');
    }
  };

  // ================= 9. ADMIN PROFILE UPDATE =================
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', {
        user_id: user.user_id,
        ...profileForm
      });
      setUser(res.data);
      localStorage.setItem('studio_user', JSON.stringify(res.data));
      notify('Admin profile updated in database!');
      setActiveModal(null);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update profile');
    }
  };

  // Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#101726] border border-gray-800 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 justify-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
              <Camera size={26} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">STUDIO<span className="text-amber-400">SMART</span></h1>
              <p className="text-xs text-gray-400">Sri Lanka Admin Console (LK)</p>
            </div>
          </div>

          <h2 className="text-lg font-semibold text-center text-gray-200 mb-2">Ayubowan / Vanakkam</h2>
          <p className="text-xs text-center text-gray-400 mb-6">Studio Booking, Poruwa & Events Management Portal</p>

          {authError && (
            <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs flex items-center gap-2">
              <AlertTriangle size={16} />
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">Admin Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="w-full bg-[#0b0f19] border border-gray-700 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
                placeholder="admin@studio.com"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-300">Password</label>
                <span className="text-[10px] text-gray-500 flex items-center gap-1">
                  <Lock size={10} /> Secure BCrypt
                </span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  className="w-full bg-[#0b0f19] border border-gray-700 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition"
                  placeholder="Enter admin password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg font-semibold text-sm transition shadow-lg cursor-pointer flex items-center justify-center gap-2"
            >
              <Lock size={15} /> Sign In to Admin Console
            </button>
          </form>
        </div>
      </div>
    );
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'availability', label: 'Availability', icon: ShieldCheck },
    { id: 'services', label: 'Services & Packages', icon: Layers },
    { id: 'pricing', label: 'Pricing Engine (LKR)', icon: Calculator },
    { id: 'customers', label: 'Customers / CRM', icon: Users2 },
    { id: 'quotations', label: 'Quotations', icon: FileSpreadsheet },
    { id: 'crew', label: 'Crew Management', icon: UserCheck },
    { id: 'payments', label: 'Payments (CEFTS/FriMi)', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: notifications.filter(n => !n.is_read).length },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="h-screen bg-[#070b14] text-gray-100 flex flex-col md:flex-row overflow-hidden">
      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-indigo-600 text-white text-xs font-semibold px-4 py-3 rounded-lg shadow-2xl flex items-center gap-2 border border-indigo-400/30 animate-bounce">
          <Sparkles size={16} />
          {toast}
        </div>
      )}

      {/* ================= LEFT SIDEBAR (FIXED, NO PAGE SCROLL) ================= */}
      <aside className="w-full md:w-64 bg-[#0d1322] border-r border-gray-800 flex flex-col shrink-0 h-screen select-none">
        <div className="p-4 border-b border-gray-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <Camera size={20} />
            </div>
            <div>
              <div className="text-sm font-black tracking-wider text-white">STUDIO<span className="text-amber-400">SMART</span></div>
              <div className="text-[10px] text-gray-400 font-medium">SRI LANKA EDITION 🇱🇰</div>
            </div>
          </div>
        </div>

        <nav className="p-2 space-y-0.5 flex-1 overflow-y-auto no-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setSearchQuery(''); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${active
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-[#131b2e]'
                  }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={15} className={active ? 'text-amber-400' : 'text-gray-500'} />
                  <span>{item.label}</span>
                </div>
                {item.badge > 0 && (
                  <span className="px-1.5 py-0.5 bg-rose-500 text-white rounded-full text-[10px] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-gray-800 bg-[#0a0f1b] shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-xs border border-amber-500/30">
                {user.full_name?.charAt(0) || 'N'}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-gray-200 truncate">{user.full_name}</div>
                <div className="text-[10px] text-gray-400">{user.phone || '+94 77 123 4567'}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="14. Logout"
              className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-[#0d1322] border-b border-gray-800 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-bold text-gray-100 capitalize">
              {menuItems.find((m) => m.id === activeTab)?.label || 'Dashboard'}
            </h2>
            <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-mono">
              Currency: LKR (Rs.)
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="flex items-center gap-1.5 text-xs bg-[#151f33] border border-gray-700 hover:border-gray-600 px-3 py-1.5 rounded-lg text-gray-300 font-medium transition cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Sync
            </button>

            <button
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 text-gray-400 hover:text-white bg-[#151f33] rounded-lg border border-gray-700 cursor-pointer"
            >
              <Bell size={16} />
              {notifications.some((n) => !n.is_read) && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>
              )}
            </button>

            <div className="h-6 w-px bg-gray-800 hidden sm:block"></div>

            {/* Admin Profile in Top Navbar */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2.5 p-1 sm:p-1.5 sm:pr-3 bg-[#151f33] hover:bg-[#1a263e] border border-gray-700/80 rounded-xl transition cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-indigo-600 text-white font-black flex items-center justify-center text-xs shadow-md">
                  {user.full_name?.charAt(0) || 'A'}
                </div>
                <div className="text-left hidden md:block">
                  <div className="text-xs font-bold text-gray-200 leading-tight flex items-center gap-1.5">
                    {user.full_name}
                    <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-400 rounded text-[9px] font-semibold border border-amber-500/30">
                      {user.role || 'Admin'}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono leading-tight">{user.phone || '+94 77 123 4567'}</div>
                </div>
                <ChevronDown size={14} className={`text-gray-400 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Profile Dropdown Menu */}
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#0f172a] border border-gray-800 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="p-3 bg-[#070b14] rounded-xl border border-gray-800/80 mb-2">
                    <div className="text-xs font-bold text-white">{user.full_name}</div>
                    <div className="text-[11px] text-gray-400 font-mono truncate">{user.email}</div>
                    <div className="text-[10px] text-amber-400 font-mono mt-1 font-semibold">
                      Role: {user.role || 'SuperAdmin'} 🇱🇰
                    </div>
                  </div>

                  <div className="space-y-1">
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setProfileForm({
                          full_name: user.full_name,
                          phone: user.phone || '',
                          email: user.email,
                          password: ''
                        });
                        setActiveModal('edit_profile');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-gray-300 hover:text-white hover:bg-gray-800 transition cursor-pointer"
                    >
                      <UserCheck size={14} className="text-amber-400" />
                      <span>Edit Admin Profile</span>
                    </button>

                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setActiveTab('settings');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-gray-300 hover:text-white hover:bg-gray-800 transition cursor-pointer"
                    >
                      <Settings size={14} className="text-indigo-400" />
                      <span>Studio Settings</span>
                    </button>

                    <div className="border-t border-gray-800 my-1"></div>

                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-6 bg-[#070b14]">
          {/* ================= MODULE 1: DASHBOARD ================= */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* 6 Top KPIs in Sri Lankan Rupees */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-[11px] font-medium text-gray-400">Total Bookings</div>
                  <div className="text-2xl font-bold text-white mt-1">{kpis.total_bookings}</div>
                  <div className="text-[10px] text-indigo-400 mt-1">All events in Sri Lanka</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-[11px] font-medium text-gray-400">Confirmed Bookings</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1">{kpis.confirmed_bookings}</div>
                  <div className="text-[10px] text-emerald-400/80 mt-1">Confirmed shoots</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-[11px] font-medium text-gray-400">Pending Quotes</div>
                  <div className="text-2xl font-bold text-amber-400 mt-1">{kpis.pending_quotations}</div>
                  <div className="text-[10px] text-amber-400/80 mt-1">Awaiting client approval</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-[11px] font-medium text-gray-400">Upcoming Events</div>
                  <div className="text-2xl font-bold text-sky-400 mt-1">{kpis.upcoming_events_count}</div>
                  <div className="text-[10px] text-sky-400/80 mt-1">Next 14 days</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-[11px] font-medium text-gray-400">Total Revenue (LKR)</div>
                  <div className="text-xl font-black text-emerald-300 mt-1">{formatLKR(kpis.total_revenue)}</div>
                  <div className="text-[10px] text-emerald-400 mt-1">Collected bank deposits</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-[11px] font-medium text-gray-400">Outstanding Balances</div>
                  <div className="text-xl font-black text-rose-400 mt-1">{formatLKR(kpis.outstanding_payments)}</div>
                  <div className="text-[10px] text-rose-400/80 mt-1">Due before event delivery</div>
                </div>
              </div>

              {/* Monthly Revenue Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#0f172a] border border-gray-800 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-gray-200">Monthly Revenue & Bookings Trend (Sri Lanka)</h3>
                    <span className="text-xs text-gray-400 font-mono">Live Database Sync</span>
                  </div>
                  {charts.revenue_trend && charts.revenue_trend.length > 0 ? (
                    <div className="h-48 flex items-end justify-between gap-3 pt-6 border-b border-gray-800">
                      {(() => {
                        const maxRev = Math.max(...charts.revenue_trend.map((i) => i.revenue || 0), 100000);
                        return charts.revenue_trend.map((item, idx) => {
                          const heightPx = item.revenue > 0 ? Math.max(16, (item.revenue / maxRev) * 120) : 4;
                          return (
                            <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                              <span className="text-[10px] font-mono text-emerald-400">
                                {item.revenue >= 1000000
                                  ? `Rs. ${(item.revenue / 1000000).toFixed(1)}M`
                                  : item.revenue >= 1000
                                  ? `Rs. ${(item.revenue / 1000).toFixed(0)}k`
                                  : item.revenue > 0
                                  ? `Rs. ${item.revenue}`
                                  : 'Rs. 0'}
                              </span>
                              <div
                                title={`${item.month}: ${formatLKR(item.revenue)} (${item.bookings} shoots)`}
                                style={{ height: `${heightPx}px` }}
                                className={`w-full rounded-t-md transition ${item.revenue > 0 ? 'bg-gradient-to-t from-amber-500 to-indigo-600 hover:opacity-90' : 'bg-gray-800'}`}
                              ></div>
                              <span className="text-[10px] font-medium text-gray-400">{item.month}</span>
                              <span className="text-[9px] text-gray-500 font-mono">{item.bookings} shoots</span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  ) : (
                    <div className="h-48 flex items-center justify-center text-xs text-gray-500">
                      No monthly revenue recorded in database yet.
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-6 mt-3 text-xs text-gray-400">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-gradient-to-r from-amber-500 to-indigo-600"></span> Real Collected Revenue (LKR)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-gray-600"></span> Event Shoots Count</span>
                  </div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-200 mb-1">Sri Lankan Event Distribution</h3>
                    <p className="text-xs text-gray-400 mb-4">Calculated from Real Bookings in Database</p>
                    {charts.event_distribution && charts.event_distribution.length > 0 ? (
                      <div className="space-y-3">
                        {charts.event_distribution.map((e, i) => (
                          <div key={i}>
                            <div className="flex justify-between text-xs text-gray-300 mb-1">
                              <span className="truncate max-w-[170px]" title={e.name}>{e.name}</span>
                              <span className="font-semibold">{e.value}% ({e.count || 1})</span>
                            </div>
                            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                              <div
                                style={{ width: `${e.value}%` }}
                                className={`h-full ${i % 4 === 0 ? 'bg-amber-500' : i % 4 === 1 ? 'bg-indigo-500' : i % 4 === 2 ? 'bg-emerald-500' : 'bg-purple-500'}`}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-gray-500">
                        No bookings in database to calculate distribution.
                      </div>
                    )}
                  </div>
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-[11px] text-amber-300">
                    🇱🇰 Live Database: <strong>{kpis.total_bookings}</strong> Events ({kpis.confirmed_bookings} Confirmed) | Revenue: <strong>{formatLKR(kpis.total_revenue)}</strong>
                  </div>
                </div>
              </div>

              {/* Recent Bookings Preview */}
              <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-200">Recent Shoots (Colombo / Kandy / Galle)</h3>
                  <button onClick={() => setActiveTab('bookings')} className="text-xs text-amber-400 hover:underline">
                    View All Bookings →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-800 text-gray-400">
                        <th className="pb-3 font-medium">Customer</th>
                        <th className="pb-3 font-medium">Event & Date</th>
                        <th className="pb-3 font-medium">Venue (Hotel/Resort)</th>
                        <th className="pb-3 font-medium">Total Package (LKR)</th>
                        <th className="pb-3 font-medium">Advance / Balance</th>
                        <th className="pb-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60">
                      {bookings.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="py-8 text-center text-xs text-gray-500">
                            No bookings found in database. Click "Create Booking" to add one!
                          </td>
                        </tr>
                      ) : (
                        bookings.slice(0, 5).map((b) => (
                          <tr key={b.booking_id} className="hover:bg-gray-800/20">
                            <td className="py-3">
                              <div className="font-semibold text-gray-200">{b.customer_name}</div>
                              <div className="text-[11px] text-gray-500 font-mono">{b.customer_phone}</div>
                            </td>
                            <td className="py-3">
                              <div className="text-gray-300 font-medium">{b.event_type}</div>
                              <div className="text-[11px] text-gray-500">{b.event_date}</div>
                            </td>
                            <td className="py-3 max-w-[200px] truncate text-gray-400">{b.venue_address}</td>
                            <td className="py-3 font-bold text-gray-200">{formatLKR(b.total_amount)}</td>
                            <td className="py-3">
                              <span className="text-emerald-400 font-medium">{formatLKR(b.advance_paid)}</span>
                              {b.balance_due > 0 && (
                                <span className="text-rose-400 ml-1 text-[11px]">/ Due: {formatLKR(b.balance_due)}</span>
                              )}
                            </td>
                            <td className="py-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-semibold ${b.status === 'Confirmed'
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                  : b.status === 'Tentative Hold'
                                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                  }`}
                              >
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= MODULE 2: BOOKINGS ================= */}
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0f172a] p-4 rounded-xl border border-gray-800">
                <div className="flex items-center gap-3 flex-1 max-w-md">
                  <div className="relative w-full">
                    <Search size={15} className="absolute left-3 top-2.5 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search Sri Lankan customer, phone (+94), event..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-[#070b14] border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-300"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <button
                  onClick={() => setActiveModal('new_booking')}
                  className="flex items-center gap-2 bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-700 hover:to-indigo-700 px-4 py-2 rounded-lg text-xs font-semibold text-white shadow-lg cursor-pointer shrink-0"
                >
                  <Plus size={15} /> Create Booking
                </button>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121b30] text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="p-3.5">ID</th>
                      <th className="p-3.5">Customer (Sri Lanka)</th>
                      <th className="p-3.5">Event Ceremony</th>
                      <th className="p-3.5">Time & Hotel Venue</th>
                      <th className="p-3.5">Package Details</th>
                      <th className="p-3.5">Price & Balance (LKR)</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60">
                    {bookings
                      .filter((b) => {
                        const matchQ =
                          b.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          b.customer_phone?.includes(searchQuery) ||
                          b.event_type?.toLowerCase().includes(searchQuery.toLowerCase());
                        const matchS = filterStatus === 'All' || b.status === filterStatus;
                        return matchQ && matchS;
                      })
                      .map((b) => (
                        <tr key={b.booking_id} className="hover:bg-gray-800/20">
                          <td className="p-3.5 font-mono text-amber-400 font-bold">#{b.booking_id}</td>
                          <td className="p-3.5">
                            <div className="font-semibold text-gray-200">{b.customer_name}</div>
                            <div className="text-[11px] text-gray-500 font-mono">{b.customer_phone}</div>
                          </td>
                          <td className="p-3.5">
                            <div className="text-gray-300 font-medium">{b.event_type}</div>
                            <div className="text-[11px] text-gray-400">{b.event_date}</div>
                          </td>
                          <td className="p-3.5">
                            <div className="text-gray-300 text-[11px] font-mono">{b.start_time} - {b.end_time}</div>
                            <div className="text-[11px] text-gray-500 max-w-[180px] truncate">{b.venue_address}</div>
                          </td>
                          <td className="p-3.5 max-w-[180px] truncate text-gray-400 text-[11px]">
                            {b.selected_services}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-gray-200">{formatLKR(b.total_amount)}</div>
                            <div className="text-[10px] text-emerald-400">Paid: {formatLKR(b.advance_paid)}</div>
                            {b.balance_due > 0 && <div className="text-[10px] text-rose-400">Due: {formatLKR(b.balance_due)}</div>}
                          </td>
                          <td className="p-3.5">
                            <select
                              value={b.status}
                              onChange={(e) => handleUpdateBookingStatus(b.booking_id, e.target.value)}
                              className="bg-[#0b0f19] border border-gray-700 text-gray-300 text-[11px] rounded px-2 py-1"
                            >
                              <option value="Confirmed">Confirmed</option>
                              <option value="Tentative Hold">Tentative Hold</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => handleDeleteBooking(b.booking_id)}
                              className="text-gray-500 hover:text-rose-400 p-1 transition cursor-pointer"
                              title="Delete booking"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 3: MASTER CALENDAR ================= */}
          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-[#0f172a] border border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-200">Studio Calendar & Reserved Shoot Dates (Sri Lanka)</h3>
                  <span className="text-xs text-gray-400">Island-wide shoots</span>
                </div>

                <div className="space-y-3">
                  {schedules.map((sch) => (
                    <div
                      key={sch.schedule_id}
                      className={`p-4 rounded-xl border flex items-center justify-between ${sch.status === 'Confirmed'
                        ? 'bg-emerald-500/5 border-emerald-500/20'
                        : sch.status === 'Tentative Hold'
                          ? 'bg-amber-500/5 border-amber-500/20'
                          : 'bg-rose-500/5 border-rose-500/20'
                        }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white font-mono">{sch.event_date}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-800 text-gray-300">
                            {sch.time_slot} ({sch.start_time} - {sch.end_time})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${sch.status === 'Confirmed' ? 'text-emerald-400' : sch.status === 'Tentative Hold' ? 'text-amber-400' : 'text-rose-400'
                              }`}
                          >
                            {sch.status}
                          </span>
                        </div>
                        <div className="text-xs text-gray-300 mt-1">{sch.notes || 'Studio shoot reservation'}</div>
                        {sch.assigned_crew && (
                          <div className="text-[11px] text-amber-400 mt-0.5">Crew: {sch.assigned_crew}</div>
                        )}
                      </div>

                      <button
                        onClick={() => handleReleaseSchedule(sch.schedule_id)}
                        className="text-xs text-rose-400 hover:bg-rose-500/10 px-2.5 py-1.5 rounded border border-rose-500/20 cursor-pointer"
                      >
                        Release Slot
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-5 h-fit space-y-4">
                <h3 className="text-sm font-semibold text-gray-200">Block Date / Add Schedule</h3>
                <form onSubmit={handleAddSchedule} className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Select Date</label>
                    <input
                      type="date"
                      value={newScheduleForm.event_date}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, event_date: e.target.value })}
                      required
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Time Slot</label>
                    <select
                      value={newScheduleForm.time_slot}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, time_slot: e.target.value })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Full Day">Full Day (Auspicious Poruwa + Evening)</option>
                      <option value="Morning (6 AM - 2 PM)">Morning Poruwa Session (Nekatha)</option>
                      <option value="Evening (3 PM - 11 PM)">Evening Reception / Homecoming</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Status Type</label>
                    <select
                      value={newScheduleForm.status}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, status: e.target.value })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="Blocked">Blocked (Maintenance / Rest Day)</option>
                      <option value="Tentative Hold">Tentative Hold (24-48h)</option>
                      <option value="Confirmed">Confirmed Shoot</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Notes / Venue</label>
                    <input
                      type="text"
                      placeholder="e.g. Shangri-La Colombo Poruwa Shoot"
                      value={newScheduleForm.notes}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, notes: e.target.value })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2 bg-amber-600 hover:bg-amber-700 rounded-lg text-xs font-semibold text-white transition cursor-pointer"
                  >
                    Lock Studio Calendar
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ================= MODULE 4: AVAILABILITY & CONFLICT CHECKER ================= */}
          {activeTab === 'availability' && (
            <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-6 max-w-2xl mx-auto space-y-6">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="text-amber-400" /> Sri Lanka Availability & Conflict Engine
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  Verifies date capacity during peak wedding seasons (Nekath days) to prevent double bookings.
                </p>
              </div>

              <div className="flex gap-3">
                <input
                  type="date"
                  onChange={(e) => checkConflict(e.target.value)}
                  className="flex-1 bg-[#070b14] border border-gray-700 rounded-lg p-2.5 text-xs text-white"
                />
                <button
                  type="button"
                  className="px-4 bg-amber-600 text-white rounded-lg text-xs font-semibold"
                >
                  Check Slot
                </button>
              </div>

              {conflictCheckData.result && (
                <div
                  className={`p-4 rounded-xl border space-y-3 ${conflictCheckData.result.has_conflict
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {conflictCheckData.result.has_conflict ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                    {conflictCheckData.result.message}
                  </div>

                  {conflictCheckData.result.suggested_alternatives?.length > 0 && (
                    <div className="pt-2 border-t border-gray-700/50">
                      <div className="text-xs text-gray-300 font-semibold mb-1">Available Alternative Dates:</div>
                      <div className="flex gap-2">
                        {conflictCheckData.result.suggested_alternatives.map((d, i) => (
                          <span key={i} className="px-2.5 py-1 bg-gray-800 text-amber-400 rounded text-xs font-mono">
                            {d}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= MODULE 5: SERVICES & PACKAGES ================= */}
          {activeTab === 'services' && (
            <div className="space-y-6">
              <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-200">Sri Lankan Wedding & Poruwa Packages</h3>
                    <p className="text-xs text-gray-400">All-in-one comprehensive packages priced in LKR</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {packages.map((pkg) => (
                    <div key={pkg.package_id} className="bg-[#070b14] border border-gray-800 rounded-xl p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-white">{pkg.name}</h4>
                          <span className="text-[10px] px-2 py-0.5 bg-amber-500/20 text-amber-400 rounded font-semibold">{pkg.category}</span>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">{pkg.description}</p>
                        <div className="text-[11px] text-gray-500 mt-2">
                          <strong>Includes:</strong> {pkg.included_services}
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-gray-800 flex items-center justify-between">
                        <span className="text-xs text-gray-400">Starting Price</span>
                        <span className="text-base font-extrabold text-emerald-400">{formatLKR(pkg.price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-gray-200 mb-1">Modular Service Add-Ons (Sri Lanka)</h3>
                <p className="text-xs text-gray-400 mb-4">Poruwa Video, Candid Shooters, 4K Drone, Reels, YouTube Live Stream</p>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {services.map((srv) => (
                    <div key={srv.addon_id} className="bg-[#070b14] border border-gray-800 rounded-xl p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-gray-200">{srv.name}</span>
                          <span className="text-[9px] px-1.5 py-0.5 bg-gray-800 text-purple-400 rounded">{srv.category}</span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-2">{srv.description}</p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-gray-800 text-right">
                        <span className="text-xs font-bold text-emerald-400">+{formatLKR(srv.unit_price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= MODULE 6: DYNAMIC PRICING ENGINE ================= */}
          {activeTab === 'pricing' && pricingRules && (
            <div className="max-w-3xl mx-auto bg-[#0f172a] border border-gray-800 rounded-xl p-6 space-y-6">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Calculator className="text-amber-400" /> Sri Lanka Distance & Pricing Engine
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  Calculates transport from Colombo studio across Western, Central, Southern & Northern Provinces.
                </p>
              </div>

              <form onSubmit={handleSavePricing} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">Base Studio Location (Colombo, Sri Lanka)</label>
                  <input
                    type="text"
                    value={pricingRules.studio_address}
                    onChange={(e) => setPricingRules({ ...pricingRules, studio_address: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2.5 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Free Travel Radius (km)</label>
                    <input
                      type="number"
                      value={pricingRules.free_travel_radius_km}
                      onChange={(e) => setPricingRules({ ...pricingRules, free_travel_radius_km: parseFloat(e.target.value) })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                    <span className="text-[10px] text-gray-500">Shoots within Greater Colombo (20 km) free</span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Per-KM Outstation Rate (LKR)</label>
                    <input
                      type="number"
                      value={pricingRules.per_km_rate}
                      onChange={(e) => setPricingRules({ ...pricingRules, per_km_rate: parseFloat(e.target.value) })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                    <span className="text-[10px] text-gray-500">E.g., Rs. 120 / km for Kandy, Galle, Bentota</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Outstation Stay Fee (LKR)</label>
                    <input
                      type="number"
                      value={pricingRules.outstation_stay_fee}
                      onChange={(e) => setPricingRules({ ...pricingRules, outstation_stay_fee: parseFloat(e.target.value) })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                    <span className="text-[10px] text-gray-500">Overnight crew accommodation</span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">VAT / Tax (%)</label>
                    <input
                      type="number"
                      value={pricingRules.tax_percent}
                      onChange={(e) => setPricingRules({ ...pricingRules, tax_percent: parseFloat(e.target.value) })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                    <span className="text-[10px] text-gray-500">Standard 18% VAT</span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1">Tentative Hold Expiry</label>
                    <input
                      type="number"
                      value={pricingRules.tentative_hold_hours}
                      onChange={(e) => setPricingRules({ ...pricingRules, tentative_hold_hours: parseInt(e.target.value) })}
                      className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                    />
                    <span className="text-[10px] text-gray-500">Hours (e.g. 48 Hours)</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition shadow-lg cursor-pointer"
                >
                  Save Sri Lankan Pricing Rules
                </button>
              </form>
            </div>
          )}

          {/* ================= MODULE 7: CUSTOMERS & CRM ================= */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-4 flex items-center justify-between">
                <div className="text-xs text-gray-300">
                  Total Sri Lankan Clients & Leads: <strong>{customers.length}</strong>
                </div>
                <button
                  onClick={() => setActiveModal('new_customer')}
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 px-3.5 py-2 rounded-lg text-xs font-semibold text-white shadow-lg cursor-pointer"
                >
                  <Plus size={14} /> Add Client
                </button>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121b30] text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="p-3.5">Client Name</th>
                      <th className="p-3.5">Mobile (+94) & Email</th>
                      <th className="p-3.5">Location / City</th>
                      <th className="p-3.5">Pipeline Stage</th>
                      <th className="p-3.5">Shoot Notes</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60">
                    {customers.map((c) => (
                      <tr key={c.customer_id} className="hover:bg-gray-800/20">
                        <td className="p-3.5 font-bold text-gray-200">{c.name}</td>
                        <td className="p-3.5">
                          <div className="text-gray-300 font-mono">{c.phone}</div>
                          <div className="text-[11px] text-gray-500">{c.email || 'N/A'}</div>
                        </td>
                        <td className="p-3.5 text-gray-400 max-w-[200px] truncate">{c.address || 'Sri Lanka'}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            {c.pipeline_status}
                          </span>
                        </td>
                        <td className="p-3.5 text-gray-400 text-[11px]">{c.notes || '—'}</td>
                        <td className="p-3.5 text-right space-x-1">
                          <button
                            onClick={() => { setEditingCustomer({ ...c }); setActiveModal('edit_customer'); }}
                            className="text-gray-400 hover:text-amber-400 p-1 cursor-pointer transition"
                            title="Edit Customer"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteCustomer(c.customer_id, c.name)}
                            className="text-gray-400 hover:text-rose-400 p-1 cursor-pointer transition"
                            title="Delete Customer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 8: QUOTATIONS ================= */}
          {activeTab === 'quotations' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-[#0f172a] p-4 rounded-xl border border-gray-800">
                <h3 className="text-sm font-semibold text-gray-200">Generated Instant Quotations (LKR)</h3>
                <button
                  onClick={() => setActiveModal('new_quote')}
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 px-3.5 py-2 rounded-lg text-xs font-semibold text-white shadow-lg cursor-pointer"
                >
                  <Plus size={15} /> Create Quotation
                </button>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121b30] text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="p-3.5">Quote #</th>
                      <th className="p-3.5">Client</th>
                      <th className="p-3.5">Event Ceremony</th>
                      <th className="p-3.5">Venue & Transport Fee</th>
                      <th className="p-3.5">Total (LKR)</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Convert / Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60">
                    {quotations.map((q) => (
                      <tr key={q.quote_id} className="hover:bg-gray-800/20">
                        <td className="p-3.5 font-mono text-amber-400 font-bold">#{q.quote_id}</td>
                        <td className="p-3.5">
                          <div className="font-semibold text-gray-200">{q.client_name}</div>
                          <div className="text-[11px] text-gray-500 font-mono">{q.client_phone}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="text-gray-300 font-medium">{q.event_type}</div>
                          <div className="text-[11px] text-gray-400">{q.event_date}</div>
                        </td>
                        <td className="p-3.5 max-w-[200px] truncate text-gray-400">
                          {q.venue_address}
                          <div className="text-[10px] text-amber-400">{q.distance_km} km (+{formatLKR(q.transport_fee)})</div>
                        </td>
                        <td className="p-3.5 font-bold text-emerald-400">{formatLKR(q.total_amount)}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-300">
                            {q.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <button
                            onClick={() => { setSelectedQuote(q); setActiveModal('view_quote'); }}
                            className="p-1 text-gray-400 hover:text-white"
                            title="View Branded Quote PDF"
                          >
                            <Eye size={15} />
                          </button>
                          {q.status !== 'Confirmed' && (
                            <button
                              onClick={() => handleConvertQuote(q.quote_id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold cursor-pointer"
                            >
                              Convert to Booking
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 9: CREW MANAGEMENT ================= */}
          {activeTab === 'crew' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-[#0f172a] p-4 rounded-xl border border-gray-800">
                <h3 className="text-sm font-semibold text-gray-200">Sri Lankan Photography, Cinema & Drone Crew</h3>
                <button
                  onClick={() => setActiveModal('new_crew')}
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus size={15} /> Add Crew Member
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {crew.map((c) => (
                  <div key={c.crew_id} className="bg-[#0f172a] border border-gray-800 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{c.name}</span>
                        {c.is_active && <span className="w-2 h-2 rounded-full bg-emerald-500"></span>}
                      </div>
                      <div className="text-xs text-amber-400 font-medium mt-0.5">{c.role}</div>
                      <div className="text-xs text-gray-400 mt-2 flex items-center gap-1.5 font-mono"><Phone size={12} /> {c.phone}</div>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center text-gray-400">
                      {c.role.includes('Drone') ? <ShieldCheck size={20} /> : c.role.includes('Cinema') ? <Video size={20} /> : <Camera size={20} />}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= MODULE 10: PAYMENTS ================= */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-[#0f172a] p-4 rounded-xl border border-gray-800">
                <h3 className="text-sm font-semibold text-gray-200">Sri Lankan Banking & Online Transfers (LKR)</h3>
                <button
                  onClick={() => setActiveModal('new_payment')}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus size={15} /> Record Bank / FriMi Payment
                </button>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#121b30] text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="p-3.5">Ref #</th>
                      <th className="p-3.5">Booking</th>
                      <th className="p-3.5">Amount (LKR)</th>
                      <th className="p-3.5">Type & Bank Method</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">CEFTS / Reference</th>
                      <th className="p-3.5">Payment Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/60">
                    {payments.map((p) => (
                      <tr key={p.payment_id} className="hover:bg-gray-800/20">
                        <td className="p-3.5 font-mono text-gray-400">#{p.payment_id}</td>
                        <td className="p-3.5 font-mono text-amber-400 font-bold">Booking #{p.booking_id}</td>
                        <td className="p-3.5 font-bold text-emerald-400 text-sm">{formatLKR(p.amount)}</td>
                        <td className="p-3.5">
                          <div className="text-gray-200">{p.payment_type}</div>
                          <div className="text-[10px] text-gray-500">{p.payment_method}</div>
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400">
                            {p.payment_status}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono text-gray-400 text-[11px]">{p.transaction_ref || 'CEFTS-TRANS'}</td>
                        <td className="p-3.5 text-gray-400 text-[11px]">{new Date(p.payment_date).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 11: NOTIFICATIONS ================= */}
          {activeTab === 'notifications' && (
            <div className="max-w-2xl mx-auto bg-[#0f172a] border border-gray-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-200">Sri Lanka Studio Alerts</h3>
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div key={n.notification_id} className="p-3.5 bg-[#070b14] border border-gray-800 rounded-lg flex items-start justify-between">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <Bell size={13} className="text-amber-400" /> {n.title}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">{n.message}</div>
                      <div className="text-[10px] text-gray-600 mt-1">{new Date(n.created_at).toLocaleTimeString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= MODULE 12: REPORTS & ANALYTICS ================= */}
          {activeTab === 'reports' && reports && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-xs text-gray-400">Quotation Conversion Rate</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">{reports.conversion_rate_percent}%</div>
                  <div className="text-[10px] text-gray-500 mt-1">Estimates turned into shoots</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-xs text-gray-400">Total Pipeline Collected</div>
                  <div className="text-xl font-black text-white mt-1">{formatLKR(reports.total_revenue)}</div>
                  <div className="text-[10px] text-emerald-400 mt-1">Confirmed bank revenue</div>
                </div>

                <div className="bg-[#0f172a] border border-gray-800 p-4 rounded-xl">
                  <div className="text-xs text-gray-400">Total Quotations Issued</div>
                  <div className="text-2xl font-black text-amber-400 mt-1">{reports.total_quotations}</div>
                  <div className="text-[10px] text-gray-500 mt-1">Generated this wedding season</div>
                </div>
              </div>

              <div className="bg-[#0f172a] border border-gray-800 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-gray-200 mb-3">Top Performing Services (Sri Lanka)</h3>
                <div className="space-y-2">
                  {reports.popular_services?.map((s, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-[#070b14] rounded-lg border border-gray-800/80">
                      <div className="text-xs font-semibold text-gray-200">{s.service}</div>
                      <div className="flex items-center gap-6 text-xs">
                        <span className="text-gray-400">{s.count} Shoots</span>
                        <span className="font-bold text-emerald-400">{formatLKR(s.revenue)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= MODULE 13: SETTINGS ================= */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto bg-[#0f172a] border border-gray-800 rounded-xl p-6 space-y-5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings size={18} /> Studio Settings (Sri Lanka Localization)
              </h3>
              <div className="p-4 bg-[#070b14] border border-gray-800 rounded-lg text-xs space-y-2">
                <div><strong>Admin Manager:</strong> {user.full_name} ({user.email})</div>
                <div><strong>Contact:</strong> {user.phone}</div>
                <div><strong>Studio Headquarters:</strong> Galle Road, Colombo 03, Sri Lanka</div>
                <div><strong>Standard Currency:</strong> Sri Lankan Rupees (LKR / Rs.)</div>
                <div><strong>Bank Gateway Integrations:</strong> Commercial Bank, Sampath Bank, FriMi, Bank of Ceylon</div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= MODAL: CREATE BOOKING ================= */}
      {activeModal === 'new_booking' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Create New Shoot Booking (Sri Lanka)</h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={newBookingForm.customer_name}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, customer_name: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Sri Lanka Phone (+94)</label>
                  <input
                    type="text"
                    required
                    placeholder="+94 77 123 4567"
                    value={newBookingForm.customer_phone}
                    onChange={(e) => setNewBookingForm({ ...newBookingForm, customer_phone: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="client@gmail.com"
                    value={newBookingForm.customer_email}
                    onChange={(e) => setNewBookingForm({ ...newBookingForm, customer_email: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Ceremony Type</label>
                  <select
                    value={newBookingForm.event_type}
                    onChange={(e) => setNewBookingForm({ ...newBookingForm, event_type: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                  >
                    <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                    <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                    <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                    <option value="Puberty Ceremony / Milestone">Puberty Ceremony / Milestone</option>
                    <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={newBookingForm.event_date}
                    onChange={(e) => setNewBookingForm({ ...newBookingForm, event_date: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo, Cinnamon Grand, or Earl's Regency Kandy"
                  value={newBookingForm.venue_address}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, venue_address: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Total Package Price (LKR / Rs.)</label>
                <input
                  type="number"
                  required
                  placeholder="340000"
                  value={newBookingForm.total_amount}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, total_amount: parseFloat(e.target.value) })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Save & Lock Studio Calendar
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CREATE QUOTATION ================= */}
      {activeModal === 'new_quote' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Create Instant Quotation (LKR)</h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleCreateQuote} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mahesh Senanayake"
                  value={newQuoteForm.client_name}
                  onChange={(e) => setNewQuoteForm({ ...newQuoteForm, client_name: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Mobile (+94)</label>
                  <input
                    type="text"
                    required
                    placeholder="+94 77 123 4567"
                    value={newQuoteForm.client_phone}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, client_phone: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Event Date</label>
                  <input
                    type="date"
                    required
                    value={newQuoteForm.event_date}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, event_date: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Venue Address in Sri Lanka</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Galle Face Hotel, Colombo"
                  value={newQuoteForm.venue_address}
                  onChange={(e) => setNewQuoteForm({ ...newQuoteForm, venue_address: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Distance from Colombo (km)</label>
                  <input
                    type="number"
                    value={newQuoteForm.distance_km}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, distance_km: parseFloat(e.target.value) })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                  />
                  <span className="text-[10px] text-gray-500">First 20 km free</span>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Base Price (LKR / Rs.)</label>
                  <input
                    type="number"
                    value={newQuoteForm.base_price}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, base_price: parseFloat(e.target.value) })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Calculate & Issue Quotation (LKR)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: RECORD PAYMENT ================= */}
      {activeModal === 'new_payment' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Record Payment (Sri Lankan Bank Transfer)</h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Select Shoot Booking</label>
                <select
                  required
                  value={newPaymentForm.booking_id}
                  onChange={(e) => setNewPaymentForm({ ...newPaymentForm, booking_id: parseInt(e.target.value) })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                >
                  <option value="">-- Choose Booking --</option>
                  {bookings.map((b) => (
                    <option key={b.booking_id} value={b.booking_id}>
                      #{b.booking_id} - {b.customer_name} (Due: {formatLKR(b.balance_due)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Amount (LKR / Rs.)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 100000"
                  value={newPaymentForm.amount}
                  onChange={(e) => setNewPaymentForm({ ...newPaymentForm, amount: parseFloat(e.target.value) })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Payment Type</label>
                  <select
                    value={newPaymentForm.payment_type}
                    onChange={(e) => setNewPaymentForm({ ...newPaymentForm, payment_type: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                  >
                    <option value="Advance">Advance Token</option>
                    <option value="Part Payment">Part Payment</option>
                    <option value="Balance">Final Balance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Bank / Gateway</label>
                  <select
                    value={newPaymentForm.payment_method}
                    onChange={(e) => setNewPaymentForm({ ...newPaymentForm, payment_method: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                  >
                    <option value="Commercial Bank CEFTS">Commercial Bank CEFTS</option>
                    <option value="Sampath Vishwa / FriMi">Sampath Vishwa / FriMi</option>
                    <option value="HNB / BOC NetBanking">HNB / BOC NetBanking</option>
                    <option value="Cash at Studio">Cash at Studio</option>
                    <option value="Card (Visa/Master)">Card (Visa/Master)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Bank Slip Ref / CEFTS Transaction ID</label>
                <input
                  type="text"
                  placeholder="e.g. COMB-CEFTS-89124"
                  value={newPaymentForm.transaction_ref}
                  onChange={(e) => setNewPaymentForm({ ...newPaymentForm, transaction_ref: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Record Payment (LKR)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD CREW ================= */}
      {activeModal === 'new_crew' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Add Crew Member (Sri Lanka)</h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleAddCrew} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Thilina Madushanka"
                  value={newCrewForm.name}
                  onChange={(e) => setNewCrewForm({ ...newCrewForm, name: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Role</label>
                <select
                  value={newCrewForm.role}
                  onChange={(e) => setNewCrewForm({ ...newCrewForm, role: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white"
                >
                  <option value="Lead Photographer">Lead Photographer</option>
                  <option value="Candid Photographer">Candid Photographer</option>
                  <option value="Cinematographer">Cinematographer</option>
                  <option value="Drone Operator">Drone Operator</option>
                  <option value="Video Editor">Video Editor</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Mobile (+94)</label>
                <input
                  type="text"
                  required
                  placeholder="+94 77 123 4567"
                  value={newCrewForm.phone}
                  onChange={(e) => setNewCrewForm({ ...newCrewForm, phone: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Add to Crew Roster
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: VIEW QUOTE ================= */}
      {activeModal === 'view_quote' && selectedQuote && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-700 rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="text-amber-400" /> Sri Lankan Branded Quotation #{selectedQuote.quote_id}
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <div className="bg-[#070b14] p-4 rounded-xl border border-gray-800 space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-gray-400">Client:</span> <strong className="text-white">{selectedQuote.client_name}</strong></div>
              <div className="flex justify-between"><span className="text-gray-400">Phone:</span> <span className="text-gray-300 font-mono">{selectedQuote.client_phone}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Ceremony:</span> <span className="text-amber-400">{selectedQuote.event_type}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Date:</span> <span className="text-gray-300">{selectedQuote.event_date}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Venue:</span> <span className="text-gray-300">{selectedQuote.venue_address}</span></div>
              <div className="border-t border-gray-800 pt-2 flex justify-between"><span className="text-gray-400">Base Package:</span> <span className="text-gray-200">{formatLKR(selectedQuote.base_price)}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">Transport:</span> <span className="text-gray-200">{formatLKR(selectedQuote.transport_fee)}</span></div>
              <div className="border-t border-gray-800 pt-2 flex justify-between text-sm font-bold text-emerald-400">
                <span>Total Quotation (LKR):</span>
                <span>{formatLKR(selectedQuote.total_amount)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => { alert('Branded PDF downloaded in LKR format!'); }}
                className="flex-1 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download size={14} /> Download PDF
              </button>
              {selectedQuote.status !== 'Confirmed' && (
                <button
                  onClick={() => { handleConvertQuote(selectedQuote.quote_id); setActiveModal(null); }}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Convert to Booking
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD CUSTOMER ================= */}
      {activeModal === 'new_customer' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Add New CRM Client</h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Client / Couple Name</label>
                <input type="text" required placeholder="e.g. Kasun & Sachini"
                  value={newCustomerForm.name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Mobile (+94)</label>
                  <input type="text" required placeholder="+94 77 123 4567"
                    value={newCustomerForm.phone}
                    onChange={(e) => setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Email</label>
                  <input type="email" placeholder="email@gmail.com"
                    value={newCustomerForm.email}
                    onChange={(e) => setNewCustomerForm({ ...newCustomerForm, email: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Address / City</label>
                <input type="text" placeholder="e.g. Kandy, Central Province"
                  value={newCustomerForm.address}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, address: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Pipeline Stage</label>
                <select value={newCustomerForm.pipeline_status}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, pipeline_status: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white">
                  <option value="Quote Sent">Quote Sent</option>
                  <option value="Follow-Up Needed">Follow-Up Needed</option>
                  <option value="Advance Paid">Advance Paid</option>
                  <option value="Confirmed">Confirmed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Notes</label>
                <input type="text" placeholder="e.g. Wedding at Heritance Kandalama"
                  value={newCustomerForm.notes}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, notes: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
              </div>
              <button type="submit" className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer">
                Save to CRM Database
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT CUSTOMER ================= */}
      {activeModal === 'edit_customer' && editingCustomer && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white">Edit Client: {editingCustomer.name}</h3>
              <button onClick={() => { setEditingCustomer(null); setActiveModal(null); }} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleUpdateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Client / Couple Name</label>
                <input type="text" required
                  value={editingCustomer.name}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Mobile (+94)</label>
                  <input type="text" required
                    value={editingCustomer.phone}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, phone: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white font-mono" />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Email</label>
                  <input type="email"
                    value={editingCustomer.email || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                    className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Address / City</label>
                <input type="text"
                  value={editingCustomer.address || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Pipeline Stage</label>
                <select value={editingCustomer.pipeline_status}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, pipeline_status: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white">
                  <option value="Quote Sent">Quote Sent</option>
                  <option value="Follow-Up Needed">Follow-Up Needed</option>
                  <option value="Advance Paid">Advance Paid</option>
                  <option value="Confirmed">Confirmed</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Notes</label>
                <input type="text"
                  value={editingCustomer.notes || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, notes: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2 text-xs text-white" />
              </div>
              <button type="submit" className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer">
                Update Customer in Database
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT ADMIN PROFILE ================= */}
      {activeModal === 'edit_profile' && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <UserCheck size={18} className="text-amber-400" />
                Edit Admin Profile
              </h3>
              <button onClick={() => setActiveModal(null)} className="text-gray-400 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Niroshan Perera"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Mobile Phone (+94)</label>
                <input
                  type="text"
                  required
                  placeholder="+94 77 123 4567"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2.5 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">New Password (leave blank to keep current)</label>
                <input
                  type="password"
                  placeholder="Enter new password (optional)"
                  value={profileForm.password}
                  onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                  className="w-full bg-[#070b14] border border-gray-700 rounded-lg p-2.5 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-700 hover:to-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer shadow-lg"
              >
                Save Profile in Database
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
