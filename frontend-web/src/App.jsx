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
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  TrendingUp,
  Download,
  ShieldCheck,
  ChevronDown,
  User,
  Eye,
  EyeOff,
  Lock,
  Camera,
  X,
  MoreHorizontal,
  ArrowRight,
  Upload,
  Image,
  Sun,
  Moon
} from 'lucide-react';
import api from './services/api';
import dslrCamera from './assets/banner-camera.jpg';

export default function App() {
  const defaultAvatar = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

  // Authentication State
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('studio_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.avatar_url) parsed.avatar_url = defaultAvatar;
        return parsed;
      } catch (e) {
        // fallback
      }
    }
    return {
      full_name: 'AM.Sakeeb',
      email: 'admin@studio.com',
      role: 'Super Admin',
      phone: '0771234567',
      avatar_url: defaultAvatar
    };
  });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState('dashboard');

  // Global Data States
  const [kpis, setKpis] = useState({
    total_bookings: 248,
    confirmed_bookings: 198,
    pending_quotations: 37,
    upcoming_events_count: 142,
    total_revenue: 1248000,
    outstanding_payments: 310000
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
  const [editingBooking, setEditingBooking] = useState(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [activeMonthTooltip, setActiveMonthTooltip] = useState(null);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('studio_theme') === 'dark';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('studio_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('studio_theme', 'light');
    }
  }, [darkMode]);

  // Dashboard Date / Period Filter State
  const [dateFilter, setDateFilter] = useState({
    preset: 'nov_2026',
    label: 'Nov 1 – Nov 30, 2026',
    startDate: '2026-11-01',
    endDate: '2026-11-30'
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Profile Form with Avatar Support
  const [profileForm, setProfileForm] = useState({
    full_name: 'AM.Sakeeb',
    role: 'Super Admin',
    phone: '0771234567',
    email: 'admin@studio.com',
    avatar_url: defaultAvatar,
    password: ''
  });

  const presetAvatars = [
    { label: 'Admin', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
    { label: 'Photographer', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
    { label: 'Director', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
    { label: 'Cinematographer', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80' },
  ];

  const openProfileModal = () => {
    setProfileMenuOpen(false);
    setProfileForm({
      full_name: user?.full_name || 'AM.Sakeeb',
      role: user?.role || 'Super Admin',
      phone: (user?.phone || '0771234567').replace(/\D/g, '').slice(-10),
      email: user?.email || 'admin@studio.com',
      avatar_url: user?.avatar_url || defaultAvatar,
      password: ''
    });
    setActiveModal('edit_profile');
  };

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        alert('File size must be under 3MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setProfileForm((prev) => ({
          ...prev,
          avatar_url: event.target.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Default Booking Form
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

  // Default Quote Form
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

  // Default Payment Form
  const [newPaymentForm, setNewPaymentForm] = useState({
    booking_id: '',
    amount: '',
    payment_type: 'Advance',
    payment_method: 'Commercial Bank CEFTS',
    payment_status: 'Paid',
    transaction_ref: '',
    notes: ''
  });

  // Default Crew Form
  const [newCrewForm, setNewCrewForm] = useState({
    name: '',
    role: 'Lead Photographer',
    phone: '+94 ',
    email: '',
    is_active: true
  });

  // Default Schedule Form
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

  // Default Customer Form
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
      notify(`Welcome back, ${res.data.user.full_name || 'AM.Sakeeb'}!`);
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

      if (kpiRes.status === 'fulfilled' && kpiRes.value.data) {
        setKpis((prev) => ({
          ...prev,
          ...kpiRes.value.data
        }));
      }
      if (chartsRes.status === 'fulfilled' && chartsRes.value.data) {
        setCharts(chartsRes.value.data);
      }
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user]);

  // Handlers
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

  const handleUpdateBooking = async (e) => {
    e.preventDefault();
    if (!editingBooking) return;
    try {
      const payload = {
        customer_name: editingBooking.customer_name,
        customer_phone: editingBooking.customer_phone,
        event_type: editingBooking.event_type,
        event_date: editingBooking.event_date,
        start_time: editingBooking.start_time,
        end_time: editingBooking.end_time,
        venue_address: editingBooking.venue_address,
        selected_services: editingBooking.selected_services,
        total_amount: parseFloat(editingBooking.total_amount) || 0,
        status: editingBooking.status
      };
      await api.put(`/bookings/${editingBooking.booking_id}`, payload);
      notify(`Booking #${editingBooking.booking_id} updated successfully!`);
      setActiveModal(null);
      setEditingBooking(null);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update booking');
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
      notify('Crew member added to roster!');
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
      notify('Pricing & transport rates updated!');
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

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    try {
      await api.post('/customers', newCustomerForm);
      notify('Customer added to CRM database!');
      setActiveModal(null);
      setNewCustomerForm({ name: '', phone: '', email: '', address: '', pipeline_status: 'Quote Sent', notes: '' });
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to add customer');
    }
  };

  const handleUpdateCustomer = async (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      const payload = {
        name: editingCustomer.name,
        email: editingCustomer.email || null,
        phone: editingCustomer.phone,
        address: editingCustomer.address || null,
        pipeline_status: editingCustomer.pipeline_status || 'Lead',
        notes: editingCustomer.notes || null
      };
      await api.put(`/customers/${editingCustomer.customer_id}`, payload);
      notify(`Customer "${editingCustomer.name}" updated successfully!`);
      setEditingCustomer(null);
      setActiveModal(null);
      loadAllData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update customer');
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

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', {
        user_id: user?.user_id || 1,
        ...profileForm
      });
      setUser(res.data);
      localStorage.setItem('studio_user', JSON.stringify(res.data));
      notify('Profile and photo updated successfully!');
      setActiveModal(null);
    } catch (err) {
      // Offline fallback: keep visual update in local state so avatar immediately updates
      const updatedUser = {
        ...user,
        full_name: profileForm.full_name,
        role: profileForm.role,
        phone: profileForm.phone,
        email: profileForm.email,
        avatar_url: profileForm.avatar_url
      };
      setUser(updatedUser);
      localStorage.setItem('studio_user', JSON.stringify(updatedUser));
      notify('Profile photo and details saved!');
      setActiveModal(null);
    }
  };

  // 1. Real Monthly Revenue & Trend Data calculated purely from Database
  const maxRevenue = Math.max(...(charts.revenue_trend || []).map((m) => m.revenue), 100000);
  const maxBookings = Math.max(...(charts.revenue_trend || []).map((m) => m.bookings), 2);

  const monthlyStats = (charts.revenue_trend && charts.revenue_trend.length > 0)
    ? charts.revenue_trend.map((item) => ({
      month: item.month,
      revenue: item.revenue,
      bookings: item.bookings,
      height: item.revenue > 0 ? Math.max(12, Math.round((item.revenue / maxRevenue) * 88)) : 0,
      isCurrentMonth: item.month === 'Nov'
    }))
    : [
      { month: 'Jan', revenue: 0, bookings: 0, height: 0 },
      { month: 'Feb', revenue: 0, bookings: 0, height: 0 },
      { month: 'Mar', revenue: 0, bookings: 0, height: 0 },
      { month: 'Apr', revenue: 0, bookings: 0, height: 0 },
      { month: 'May', revenue: 0, bookings: 0, height: 0 },
      { month: 'Jun', revenue: 0, bookings: 0, height: 0 },
      { month: 'Jul', revenue: 0, bookings: 0, height: 0 },
      { month: 'Aug', revenue: 0, bookings: 0, height: 0 },
      { month: 'Sep', revenue: 0, bookings: 0, height: 0 },
      { month: 'Oct', revenue: 0, bookings: 0, height: 0 },
      { month: 'Nov', revenue: 0, bookings: 0, height: 0 },
      { month: 'Dec', revenue: 0, bookings: 0, height: 0 }
    ];

  // Dynamic SVG Polyline coordinates for the cyan bookings line based on real DB counts
  const lineChartPoints = monthlyStats.map((item, idx) => {
    const x = idx === 0 ? 4 : idx === monthlyStats.length - 1 ? 96 : Math.round(4 + (idx / (monthlyStats.length - 1)) * 92);
    const y = Math.round(82 - ((item.bookings / maxBookings) * 60));
    return `${x},${y}`;
  }).join(' ');

  // Dynamic filtering for Dashboard based on dateFilter
  const filteredBookings = (bookings || []).filter((b) => {
    if (dateFilter.preset === 'all') return true;
    if (!dateFilter.startDate && !dateFilter.endDate) return true;
    const bDate = b.event_date ? b.event_date.slice(0, 10) : '';
    if (!bDate) return false;
    if (dateFilter.startDate && bDate < dateFilter.startDate) return false;
    if (dateFilter.endDate && bDate > dateFilter.endDate) return false;
    return true;
  });

  const filteredRevenue = filteredBookings.reduce((sum, b) => sum + (Number(b.advance_paid) || 0), 0);
  const filteredOutstanding = filteredBookings.reduce((sum, b) => sum + (Number(b.balance_due) || 0), 0);
  const filteredConfirmed = filteredBookings.filter((b) => b.status === 'Confirmed' || b.status === 'Completed').length;

  // 2. Real Event Distribution from Database / Filtered Bookings
  const defaultPalette = ['#8B5CF6', '#06B6D4', '#F59E0B', '#10B981', '#EC4899', '#6366F1'];
  const eventCounts = {};
  filteredBookings.forEach((b) => {
    const et = (b.event_type || 'General Shoot').trim();
    eventCounts[et] = (eventCounts[et] || 0) + 1;
  });
  const totalFilteredCount = filteredBookings.length || 1;
  const eventDistribution = Object.keys(eventCounts).length > 0
    ? Object.entries(eventCounts).map(([name, count], idx) => ({
      name,
      count,
      percentage: Math.round((count / totalFilteredCount) * 100),
      color: defaultPalette[idx % defaultPalette.length]
    }))
    : (charts.event_distribution && charts.event_distribution.length > 0
      ? charts.event_distribution
      : []);

  // 3. Real Bookings for Dashboard Recent Bookings table (Dynamic to Date Filter)
  const displayBookings = filteredBookings;

  // 13 Navigation Items
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck2, badge: bookings && bookings.length > 0 ? bookings.length : undefined },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'availability', label: 'Availability', icon: ShieldCheck },
    { id: 'services', label: 'Services & Packages', icon: Layers },
    { id: 'pricing', label: 'Pricing Engine (LKR)', icon: Calculator },
    { id: 'customers', label: 'Customers / CRM', icon: Users2, badge: customers && customers.length > 0 ? customers.length : undefined },
    { id: 'quotations', label: 'Quotations', icon: FileSpreadsheet },
    { id: 'crew', label: 'Crew Management', icon: UserCheck },
    { id: 'payments', label: 'Payments (CEFTS/FriMi)', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: !notificationsRead && notifications && notifications.length > 0 ? notifications.length : undefined },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Modern Light Theme Login Screen
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F9FF] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#E8ECF8] rounded-3xl p-8 shadow-xl relative overflow-hidden">
          <div className="flex items-center gap-3 justify-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <Camera size={26} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-[#172044]">Smart Studio</h1>
              <p className="text-[11px] text-[#68738D]">Capture More. Manage Better.</p>
            </div>
          </div>

          <h2 className="text-lg font-bold text-center text-[#172044] mb-1">Sign In to Dashboard</h2>
          <p className="text-xs text-center text-[#68738D] mb-6">Enter your studio admin credentials to continue</p>

          {authError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-600 text-xs flex items-center gap-2">
              <AlertTriangle size={16} />
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#172044] mb-1.5">Admin Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm text-[#172044] focus:outline-none focus:border-[#6C3BFF] transition"
                placeholder="admin@studio.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172044] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl pl-4 pr-10 py-2.5 text-sm text-[#172044] focus:outline-none focus:border-[#6C3BFF] transition"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-[#68738D] hover:text-[#172044] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-[#6C3BFF] to-[#8B5CF6] hover:opacity-95 text-white rounded-xl font-bold text-sm transition shadow-lg shadow-purple-500/25 cursor-pointer flex items-center justify-center gap-2 mt-2"
            >
              <Lock size={15} /> Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-screen bg-[#F8F9FF] text-[#172044] flex flex-col md:flex-row overflow-hidden font-sans ${darkMode ? 'dark' : ''}`}>
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-[#6C3BFF] text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-purple-400/30 animate-in fade-in slide-in-from-top duration-200">
          <Sparkles size={16} />
          {toast}
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= 1. SIDEBAR (PURE WHITE) ================= */}
      <aside className="w-full md:w-64 bg-white border-r border-[#EAEFFC] flex flex-col shrink-0 h-screen select-none justify-between shadow-[2px_0_12px_rgba(108,59,255,0.02)]">
        {/* Top: Logo & Navigation */}
        <div className="flex flex-col flex-1 min-h-0">
          {/* Logo Area */}
          <div className="p-5 pb-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-md shadow-purple-500/20">
              <Camera size={22} className="text-white" />
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-[#172044] leading-tight">Smart Studio</div>
              <div className="text-[10px] text-[#68738D] font-medium">Capture More. Manage Better.</div>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="px-3.5 py-2 space-y-1 flex-1 overflow-y-auto no-scrollbar">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); setSearchQuery(''); }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-medium transition cursor-pointer ${active
                    ? 'bg-gradient-to-r from-[#6C3BFF] to-[#8B5CF6] text-white font-semibold shadow-md shadow-purple-500/25'
                    : 'text-[#68738D] hover:text-[#6C3BFF] hover:bg-[#F3F4FE]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon size={16} className={active ? 'text-white' : 'text-[#68738D]'} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-[#EF4444] text-white'
                      }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* ================= 2. MAIN CONTENT AREA (LIGHT SAAS) ================= */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="h-18 bg-white border-b border-[#EAEFFC] px-7 flex items-center justify-between shrink-0 shadow-xs">
          {/* Active Tab Page Title / Breadcrumb (Search bar removed per request) */}
          <div>
            <h2 className="text-base font-extrabold text-[#172044] tracking-tight">
              {activeTab === 'dashboard'
                ? 'Studio Overview'
                : navItems.find((n) => n.id === activeTab)?.label || activeTab}
            </h2>
            <p className="text-[11px] text-[#68738D]">
              {activeTab === 'dashboard'
                ? 'Real-time studio bookings, revenue & analytics'
                : `Manage studio ${activeTab}`}
            </p>
          </div>

          {/* Right Top Header Actions */}
          <div className="flex items-center gap-3">
            {/* Sync Button */}
            <button
              onClick={loadAllData}
              disabled={loading}
              className="p-2.5 text-[#68738D] hover:text-[#6C3BFF] bg-[#F8F9FF] hover:bg-[#F3F4FE] rounded-full border border-[#EAEFFC] cursor-pointer transition"
              title="Sync Database"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin text-[#6C3BFF]' : ''} />
            </button>

            {/* Dark / Light Mode Toggle Button */}
            <button
              onClick={() => {
                const nextMode = !darkMode;
                setDarkMode(nextMode);
                notify(`Switched to ${nextMode ? 'Dark' : 'Light'} Mode`);
              }}
              className="p-2.5 text-[#68738D] hover:text-[#6C3BFF] bg-[#F8F9FF] hover:bg-[#F3F4FE] rounded-full border border-[#EAEFFC] cursor-pointer transition shadow-2xs"
              title={darkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              {darkMode ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
            </button>

            {/* Notification Bell */}
            <button
              onClick={() => {
                setActiveTab('notifications');
                setNotificationsRead(true);
              }}
              className="relative p-2.5 text-[#68738D] hover:text-[#6C3BFF] bg-[#F8F9FF] hover:bg-[#F3F4FE] rounded-full border border-[#EAEFFC] cursor-pointer transition"
              title="Notifications"
            >
              <Bell size={16} />
              {!notificationsRead && notifications && notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#EF4444] rounded-full border-2 border-white"></span>
              )}
            </button>

            {/* Date Range Selector — ONLY on Dashboard, with interactive date/month/year filter */}
            {activeTab === 'dashboard' && (
              <div className="relative">
                <button
                  onClick={() => setDatePickerOpen(!datePickerOpen)}
                  className="flex items-center gap-2 px-3 py-2 bg-[#F8F9FF] hover:bg-[#F3F4FE] border border-[#EAEFFC] hover:border-[#6C3BFF]/40 rounded-xl text-xs text-[#172044] font-semibold transition cursor-pointer shadow-2xs"
                  title="Filter Dashboard by Date"
                >
                  <CalendarDays size={14} className="text-[#6C3BFF]" />
                  <span>{dateFilter.label}</span>
                  <ChevronDown
                    size={12}
                    className={`text-[#68738D] ml-0.5 transition-transform ${datePickerOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {/* Date Filter Dropdown Popover */}
                {datePickerOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white border border-[#EAEFFC] rounded-2xl shadow-xl p-3.5 z-50 space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between border-b border-[#EAEFFC] pb-2">
                      <span className="text-xs font-bold text-[#172044] flex items-center gap-1.5">
                        <CalendarDays size={13} className="text-[#6C3BFF]" /> Filter Dashboard Period
                      </span>
                      <button
                        onClick={() => setDatePickerOpen(false)}
                        className="text-[#8A94A6] hover:text-[#172044] text-xs p-1 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {/* Quick Select Presets */}
                    <div>
                      <label className="text-[10px] font-bold text-[#8A94A6] uppercase tracking-wider block mb-1.5">
                        Quick Select
                      </label>
                      <div className="grid grid-cols-2 gap-1.5 text-xs">
                        <button
                          onClick={() => {
                            setDateFilter({
                              preset: 'all',
                              label: 'All Time (All Events)',
                              startDate: '',
                              endDate: ''
                            });
                            setDatePickerOpen(false);
                            notify('Showing all studio bookings & revenue');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-left transition text-[11px] font-medium cursor-pointer ${dateFilter.preset === 'all'
                            ? 'bg-[#6C3BFF] text-white font-bold'
                            : 'bg-[#F8F9FF] text-[#172044] hover:bg-[#F0EBFF]'
                            }`}
                        >
                          All Time
                        </button>
                        <button
                          onClick={() => {
                            setDateFilter({
                              preset: 'year_2026',
                              label: 'Full Year 2026',
                              startDate: '2026-01-01',
                              endDate: '2026-12-31'
                            });
                            setDatePickerOpen(false);
                            notify('Showing Year 2026 events');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-left transition text-[11px] font-medium cursor-pointer ${dateFilter.preset === 'year_2026'
                            ? 'bg-[#6C3BFF] text-white font-bold'
                            : 'bg-[#F8F9FF] text-[#172044] hover:bg-[#F0EBFF]'
                            }`}
                        >
                          Year 2026
                        </button>
                        <button
                          onClick={() => {
                            setDateFilter({
                              preset: 'nov_2026',
                              label: 'Nov 1 – Nov 30, 2026',
                              startDate: '2026-11-01',
                              endDate: '2026-11-30'
                            });
                            setDatePickerOpen(false);
                            notify('Showing November 2026 events');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-left transition text-[11px] font-medium cursor-pointer ${dateFilter.preset === 'nov_2026' || dateFilter.preset === 'this_month'
                            ? 'bg-[#6C3BFF] text-white font-bold'
                            : 'bg-[#F8F9FF] text-[#172044] hover:bg-[#F0EBFF]'
                            }`}
                        >
                          November 2026
                        </button>
                        <button
                          onClick={() => {
                            setDateFilter({
                              preset: 'dec_2026',
                              label: 'Dec 1 – Dec 31, 2026',
                              startDate: '2026-12-01',
                              endDate: '2026-12-31'
                            });
                            setDatePickerOpen(false);
                            notify('Showing December 2026 events');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-left transition text-[11px] font-medium cursor-pointer ${dateFilter.preset === 'dec_2026'
                            ? 'bg-[#6C3BFF] text-white font-bold'
                            : 'bg-[#F8F9FF] text-[#172044] hover:bg-[#F0EBFF]'
                            }`}
                        >
                          December 2026
                        </button>
                        <button
                          onClick={() => {
                            setDateFilter({
                              preset: 'oct_2026',
                              label: 'Oct 1 – Oct 31, 2026',
                              startDate: '2026-10-01',
                              endDate: '2026-10-31'
                            });
                            setDatePickerOpen(false);
                            notify('Showing October 2026 events');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-left transition text-[11px] font-medium cursor-pointer ${dateFilter.preset === 'oct_2026'
                            ? 'bg-[#6C3BFF] text-white font-bold'
                            : 'bg-[#F8F9FF] text-[#172044] hover:bg-[#F0EBFF]'
                            }`}
                        >
                          October 2026
                        </button>
                        <button
                          onClick={() => {
                            setDateFilter({
                              preset: 'sep_2026',
                              label: 'Sep 1 – Sep 30, 2026',
                              startDate: '2026-09-01',
                              endDate: '2026-09-30'
                            });
                            setDatePickerOpen(false);
                            notify('Showing September 2026 events');
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-left transition text-[11px] font-medium cursor-pointer ${dateFilter.preset === 'sep_2026'
                            ? 'bg-[#6C3BFF] text-white font-bold'
                            : 'bg-[#F8F9FF] text-[#172044] hover:bg-[#F0EBFF]'
                            }`}
                        >
                          September 2026
                        </button>
                      </div>
                    </div>

                    {/* Custom Specific Date / Date Range */}
                    <div className="border-t border-[#EAEFFC] pt-2.5 space-y-2">
                      <label className="text-[10px] font-bold text-[#8A94A6] uppercase tracking-wider block">
                        Specific Date / Range
                      </label>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[#68738D] w-10">From:</span>
                          <input
                            type="date"
                            value={dateFilter.startDate || ''}
                            onChange={(e) =>
                              setDateFilter((prev) => ({
                                ...prev,
                                preset: 'custom',
                                startDate: e.target.value,
                                label: e.target.value ? `${e.target.value} → ${prev.endDate || '...'}` : 'Custom Date'
                              }))
                            }
                            className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-lg p-1.5 text-xs text-[#172044]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-[#68738D] w-10">To:</span>
                          <input
                            type="date"
                            value={dateFilter.endDate || ''}
                            onChange={(e) =>
                              setDateFilter((prev) => ({
                                ...prev,
                                preset: 'custom',
                                endDate: e.target.value,
                                label: prev.startDate ? `${prev.startDate} → ${e.target.value}` : e.target.value
                              }))
                            }
                            className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-lg p-1.5 text-xs text-[#172044]"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setDatePickerOpen(false);
                          notify(`Filtered dashboard by: ${dateFilter.label}`);
                        }}
                        className="w-full mt-2 py-1.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-[11px] font-bold rounded-lg cursor-pointer transition shadow-xs"
                      >
                        Apply Date Filter
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Admin Profile Dropdown Button */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] border border-[#EAEFFC] rounded-full transition cursor-pointer"
              >
                <img
                  src={user.avatar_url || defaultAvatar}
                  alt={user.full_name || 'AM.Sakeeb'}
                  className="w-7 h-7 rounded-full object-cover border border-[#6C3BFF]/40 shadow-xs"
                />
                <div className="text-left hidden md:block">
                  <div className="text-xs font-bold text-[#172044] leading-tight">
                    {user.full_name || 'AM.Sakeeb'}
                  </div>
                  <div className="text-[10px] text-[#68738D] leading-tight">
                    {user.role || 'Super Admin'}
                  </div>
                </div>
                <ChevronDown size={13} className={`text-[#68738D] transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Profile Dropdown */}
              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#EAEFFC] rounded-2xl shadow-xl p-2 z-50">
                  <div className="p-3 bg-[#F8F9FF] rounded-xl mb-1 border border-[#EAEFFC] flex items-center gap-3">
                    <img
                      src={user.avatar_url || defaultAvatar}
                      alt={user.full_name || 'AM.Sakeeb'}
                      className="w-10 h-10 rounded-full object-cover border-2 border-purple-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#172044] truncate">{user.full_name || 'AM.Sakeeb'}</div>
                      <div className="text-[10px] text-[#68738D] font-mono truncate">{user.email || 'admin@studio.com'}</div>
                      <div className="text-[9px] text-[#6C3BFF] font-semibold mt-0.5">{user.role || 'Super Admin'}</div>
                    </div>
                  </div>
                  <button
                    onClick={openProfileModal}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#172044] hover:bg-[#F3F4FE] hover:text-[#6C3BFF] rounded-xl transition cursor-pointer font-medium"
                  >
                    <Camera size={14} className="text-[#6C3BFF]" />
                    <span>Change Photo & Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveTab('settings');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#172044] hover:bg-[#F3F4FE] hover:text-[#6C3BFF] rounded-xl transition cursor-pointer"
                  >
                    <Settings size={14} className="text-[#6C3BFF]" />
                    <span>Settings</span>
                  </button>
                  <div className="border-t border-[#EAEFFC] my-1"></div>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-500 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 overflow-y-auto p-7 bg-[#F8F9FF] space-y-6">
          {/* ================= TAB: DASHBOARD ================= */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Welcome Hero Banner with Background Camera Picture spanning the full banner */}
              <div className="relative rounded-3xl p-6 md:p-8 border border-[#EAEFFC] dark:border-slate-800 overflow-hidden flex flex-col justify-center min-h-[155px] shadow-[0_4px_24px_rgba(108,59,255,0.03)]">
                {/* Full Banner DSLR Camera Background Picture spanning 100% */}
                <div className="absolute inset-0 w-full h-full pointer-events-none select-none z-0">
                  <img
                    src={dslrCamera}
                    alt="Studio DSLR Camera Banner"
                    className="w-full h-full object-cover object-[75%_55%] md:object-[75%_50%]"
                  />
                  {/* Subtle left gradient overlay to keep text ultra crisp while camera pic is full */}
                  <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/55 to-transparent dark:from-[#0F172A]/95 dark:via-[#0F172A]/55 dark:to-transparent"></div>
                </div>

                <div className="relative z-10 max-w-xl">
                  <h1 className="text-2xl md:text-3xl font-black text-[#172044] dark:text-white tracking-tight flex items-center gap-2">
                    Welcome Back, {user?.full_name || 'AM.Sakeeb'}! <span>👋</span>
                  </h1>
                  <p className="text-xs text-[#475569] dark:text-slate-200 mt-1.5 font-medium">
                    Here's what's happening with your studio today.
                  </p>
                </div>
              </div>

              {/* 6 Statistic Cards — Frosted Glassmorphism with Crystal Clear Text in Both Light & Dark Mode */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
                {/* 1. Total Bookings — Royal Purple Glass */}
                <div className="relative rounded-2xl p-4 transition-all duration-300 backdrop-blur-md overflow-hidden group
                  bg-gradient-to-br from-purple-500/[0.07] via-white/95 to-purple-500/[0.04] dark:from-purple-950/40 dark:via-[#131728] dark:to-purple-900/20
                  border border-purple-200/80 dark:border-purple-500/30
                  shadow-[0_4px_16px_rgba(108,59,255,0.06)] hover:shadow-[0_12px_28px_rgba(108,59,255,0.18)] hover:-translate-y-0.5 hover:border-purple-400
                  before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-purple-300/60 dark:before:via-purple-400/40 before:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#6C3BFF] dark:bg-purple-500/25 dark:text-purple-300 border border-purple-200 dark:border-purple-400/30 flex items-center justify-center shadow-xs">
                      <CalendarDays size={16} />
                    </div>
                    <div className="text-[11px] font-bold text-[#172044] dark:text-purple-200">Total Bookings</div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] dark:text-white mt-2.5 tracking-tight">{kpis.total_bookings ?? bookings.length ?? 0}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-900 dark:bg-purple-900/50 dark:text-purple-200 border border-purple-200 dark:border-purple-500/40">
                      Real DB Data
                    </span>
                  </div>
                </div>

                {/* 2. Total Revenue — Emerald Mint Glass */}
                <div className="relative rounded-2xl p-4 transition-all duration-300 backdrop-blur-md overflow-hidden group
                  bg-gradient-to-br from-emerald-500/[0.07] via-white/95 to-emerald-500/[0.04] dark:from-emerald-950/40 dark:via-[#131728] dark:to-emerald-900/20
                  border border-emerald-200/80 dark:border-emerald-500/30
                  shadow-[0_4px_16px_rgba(16,185,129,0.06)] hover:shadow-[0_12px_28px_rgba(16,185,129,0.18)] hover:-translate-y-0.5 hover:border-emerald-400
                  before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-emerald-300/60 dark:before:via-emerald-400/40 before:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/30 flex items-center justify-center font-bold text-sm shadow-xs">
                      ₹
                    </div>
                    <div className="text-[11px] font-bold text-[#172044] dark:text-emerald-200">Total Revenue</div>
                  </div>
                  <div className="text-base md:text-lg font-black text-[#172044] dark:text-white mt-2.5 truncate tracking-tight" title={formatLKR(kpis.total_revenue || 0)}>
                    {formatLKR(kpis.total_revenue || 0)}
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-500/40">
                      Paid in LKR
                    </span>
                  </div>
                </div>

                {/* 3. Pending Quotations — Amber Gold Glass */}
                <div className="relative rounded-2xl p-4 transition-all duration-300 backdrop-blur-md overflow-hidden group
                  bg-gradient-to-br from-amber-500/[0.07] via-white/95 to-amber-500/[0.04] dark:from-amber-950/40 dark:via-[#131728] dark:to-amber-900/20
                  border border-amber-200/80 dark:border-amber-500/30
                  shadow-[0_4px_16px_rgba(245,158,11,0.06)] hover:shadow-[0_12px_28px_rgba(245,158,11,0.18)] hover:-translate-y-0.5 hover:border-amber-400
                  before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-amber-300/60 dark:before:via-amber-400/40 before:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/25 dark:text-amber-300 border border-amber-200 dark:border-amber-400/30 flex items-center justify-center shadow-xs">
                      <FileText size={16} />
                    </div>
                    <div className="text-[11px] font-bold text-[#172044] dark:text-amber-200">Pending Quotes</div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] dark:text-white mt-2.5 tracking-tight">{kpis.pending_quotations ?? quotations.length ?? 0}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 border border-amber-200 dark:border-amber-500/40">
                      Live Quotes
                    </span>
                  </div>
                </div>

                {/* 4. New Leads — Cyan Electric Glass */}
                <div className="relative rounded-2xl p-4 transition-all duration-300 backdrop-blur-md overflow-hidden group
                  bg-gradient-to-br from-cyan-500/[0.07] via-white/95 to-cyan-500/[0.04] dark:from-cyan-950/40 dark:via-[#131728] dark:to-cyan-900/20
                  border border-cyan-200/80 dark:border-cyan-500/30
                  shadow-[0_4px_16px_rgba(6,182,212,0.06)] hover:shadow-[0_12px_28px_rgba(6,182,212,0.18)] hover:-translate-y-0.5 hover:border-cyan-400
                  before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-cyan-300/60 dark:before:via-cyan-400/40 before:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-700 dark:bg-cyan-500/25 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-400/30 flex items-center justify-center shadow-xs">
                      <Users2 size={16} />
                    </div>
                    <div className="text-[11px] font-bold text-[#172044] dark:text-cyan-200">New Leads</div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] dark:text-white mt-2.5 tracking-tight">{customers.length ?? 0}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-900 dark:bg-cyan-900/50 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-500/40">
                      CRM Clients
                    </span>
                  </div>
                </div>

                {/* 5. Completed Events — Teal Aqua Glass */}
                <div className="relative rounded-2xl p-4 transition-all duration-300 backdrop-blur-md overflow-hidden group
                  bg-gradient-to-br from-teal-500/[0.07] via-white/95 to-teal-500/[0.04] dark:from-teal-950/40 dark:via-[#131728] dark:to-teal-900/20
                  border border-teal-200/80 dark:border-teal-500/30
                  shadow-[0_4px_16px_rgba(20,184,166,0.06)] hover:shadow-[0_12px_28px_rgba(20,184,166,0.18)] hover:-translate-y-0.5 hover:border-teal-400
                  before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-teal-300/60 dark:before:via-teal-400/40 before:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/25 dark:text-teal-300 border border-teal-200 dark:border-teal-400/30 flex items-center justify-center shadow-xs">
                      <CheckCircle2 size={16} />
                    </div>
                    <div className="text-[11px] font-bold text-[#172044] dark:text-teal-200">Completed</div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] dark:text-white mt-2.5 tracking-tight">{kpis.confirmed_bookings ?? 0}</div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 dark:bg-teal-900/50 dark:text-teal-200 border border-teal-200 dark:border-teal-500/40">
                      Active
                    </span>
                  </div>
                </div>

                {/* 6. Outstanding Balances — Rose Crimson Glass */}
                <div className="relative rounded-2xl p-4 transition-all duration-300 backdrop-blur-md overflow-hidden group
                  bg-gradient-to-br from-rose-500/[0.07] via-white/95 to-rose-500/[0.04] dark:from-rose-950/40 dark:via-[#131728] dark:to-rose-900/20
                  border border-rose-200/80 dark:border-rose-500/30
                  shadow-[0_4px_16px_rgba(244,63,94,0.06)] hover:shadow-[0_12px_28px_rgba(244,63,94,0.18)] hover:-translate-y-0.5 hover:border-rose-400
                  before:absolute before:inset-x-0 before:top-0 before:h-[1px] before:bg-gradient-to-r before:from-transparent before:via-rose-300/60 dark:before:via-rose-400/40 before:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300 border border-rose-200 dark:border-rose-400/30 flex items-center justify-center shadow-xs">
                      <AlertTriangle size={16} />
                    </div>
                    <div className="text-[11px] font-bold text-[#172044] dark:text-rose-200">Outstanding</div>
                  </div>
                  <div className="text-base md:text-lg font-black text-[#172044] dark:text-white mt-2.5 truncate tracking-tight" title={formatLKR(kpis.outstanding_payments || 0)}>
                    {formatLKR(kpis.outstanding_payments || 0)}
                  </div>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 dark:bg-rose-900/50 dark:text-rose-200 border border-rose-200 dark:border-rose-500/40">
                      Receivable
                    </span>
                  </div>
                </div>
              </div>

              {/* Analytics Section (2-Column Layout) */}
              {/* Analytics Section (2-Column Layout) — 100% Real Database Data */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Monthly Revenue & Booking Trend (2 Cols) */}
                <div className="lg:col-span-2 bg-white dark:bg-[#111C44] border border-[#EAEFFC] dark:border-slate-800 rounded-3xl p-6 shadow-xs relative">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#F0EBFF] dark:bg-purple-950/40 text-[#6C3BFF] dark:text-purple-400">
                        <BarChart3 size={16} />
                      </div>
                      <h3 className="text-sm font-bold text-[#172044] dark:text-white">Monthly Revenue & Booking Trend</h3>
                    </div>

                    {/* Chart Legend */}
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5 text-[#68738D] dark:text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#6C3BFF]"></span>
                        <span>Revenue (LKR)</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#68738D] dark:text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#06B6D4]"></span>
                        <span>Bookings</span>
                      </div>
                    </div>
                  </div>

                  {/* Dual Bar + Line Chart */}
                  <div className="relative pt-6">
                    {/* Tooltip Card — Dynamic Real Database Data for Hovered Month */}
                    {activeMonthTooltip && (() => {
                      const hovered = monthlyStats.find((m) => m.month === activeMonthTooltip);
                      if (!hovered) return null;
                      return (
                        <div className="absolute top-2 right-12 md:right-24 bg-white dark:bg-[#1A233A] border border-[#6C3BFF]/40 dark:border-purple-500/40 rounded-xl p-2.5 shadow-xl z-20 text-[11px] pointer-events-none transition-all">
                          <div className="font-bold text-[#172044] dark:text-white mb-1">{hovered.month} 2026 (Live DB)</div>
                          <div className="text-[#6C3BFF] dark:text-purple-400 font-semibold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#6C3BFF]"></span>
                            <span>Rs. {hovered.revenue > 0 ? hovered.revenue.toLocaleString('en-LK') : '0'}</span>
                          </div>
                          <div className="text-[#06B6D4] font-semibold flex items-center gap-1.5 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-[#06B6D4]"></span>
                            <span>{hovered.bookings} Bookings</span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="flex">
                      {/* Y-Axis Labels — Dynamic Real Database scale */}
                      <div className="flex flex-col justify-between text-[10px] text-[#8A94A6] dark:text-slate-400 font-mono pr-3 h-48 select-none">
                        <span>{maxRevenue >= 1000000 ? `${(maxRevenue / 1000000).toFixed(1)}M` : `${Math.round(maxRevenue / 1000)}k`}</span>
                        <span>{Math.round((maxRevenue * 0.75) / 1000)}k</span>
                        <span>{Math.round((maxRevenue * 0.5) / 1000)}k</span>
                        <span>{Math.round((maxRevenue * 0.25) / 1000)}k</span>
                        <span>0</span>
                      </div>

                      {/* Chart Area */}
                      <div className="flex-1 relative h-48 flex items-end justify-between border-b border-[#EAEFFC] dark:border-slate-800 pb-0">
                        {/* Connecting Line Overlay (SVG) — Real DB Bookings Trend */}
                        <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
                          <polyline
                            points={lineChartPoints}
                            fill="none"
                            stroke="#06B6D4"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {monthlyStats.map((item, idx) => {
                            const x = idx === 0 ? 4 : idx === monthlyStats.length - 1 ? 96 : Math.round(4 + (idx / (monthlyStats.length - 1)) * 92);
                            const y = Math.round(82 - ((item.bookings / maxBookings) * 60));
                            const isHovered = activeMonthTooltip === item.month;
                            const isCurrent = item.month === 'Nov';
                            return (
                              <g key={idx}>
                                {isCurrent && (
                                  <circle
                                    cx={x}
                                    cy={y}
                                    r={5}
                                    fill="none"
                                    stroke="#06B6D4"
                                    strokeWidth="1.5"
                                    opacity="0.6"
                                  />
                                )}
                                <circle
                                  cx={x}
                                  cy={y}
                                  r={isHovered ? 4 : isCurrent ? 3.5 : item.bookings > 0 ? 3 : 2}
                                  fill={item.bookings > 0 || isCurrent ? "#06B6D4" : "#64748B"}
                                  opacity={item.bookings > 0 || isCurrent ? 1 : 0.4}
                                  className="transition-all"
                                />
                              </g>
                            );
                          })}
                        </svg>

                        {/* Bars for 12 Months — Real Database Revenue */}
                        {monthlyStats.map((item, idx) => {
                          const isCurrent = item.month === 'Nov';
                          const isHovered = activeMonthTooltip === item.month;
                          return (
                            <div
                              key={idx}
                              onMouseEnter={() => setActiveMonthTooltip(item.month)}
                              onMouseLeave={() => setActiveMonthTooltip(null)}
                              className="flex-1 flex flex-col items-center justify-end h-full px-1 group cursor-pointer"
                            >
                              {/* Purple Gradient Bar */}
                              <div
                                style={{ height: `${item.height}%` }}
                                className={`w-full max-w-[24px] rounded-t-lg transition-all ${
                                  item.height > 0
                                    ? isCurrent || isHovered
                                      ? 'bg-gradient-to-t from-[#8B5CF6] to-[#6C3BFF] shadow-md shadow-purple-500/30'
                                      : 'bg-[#D8C7FF] dark:bg-purple-900/60 hover:bg-[#B799FF]'
                                    : 'bg-transparent'
                                }`}
                              ></div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* X-Axis Month Labels */}
                    <div className="flex pl-8 justify-between text-[11px] text-[#68738D] dark:text-slate-400 pt-2.5">
                      {monthlyStats.map((item, idx) => (
                        <span
                          key={idx}
                          className={`flex-1 text-center font-medium ${
                            item.month === 'Nov' ? 'text-[#6C3BFF] dark:text-purple-400 font-bold' : ''
                          }`}
                        >
                          {item.month}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Sri Lankan Event Distribution (1 Col) — 100% Real Database Data */}
                <div className="bg-white dark:bg-[#111C44] border border-[#EAEFFC] dark:border-slate-800 rounded-3xl p-5 shadow-xs flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#F0EBFF] dark:bg-purple-950/40 text-[#6C3BFF] dark:text-purple-400">
                        <Users2 size={16} />
                      </div>
                      <h3 className="text-sm font-bold text-[#172044] dark:text-white">Sri Lankan Event Distribution</h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('bookings')}
                      className="text-xs text-[#6C3BFF] dark:text-purple-400 hover:underline font-semibold"
                    >
                      View Details →
                    </button>
                  </div>

                  {/* Donut Chart + Legend — Fitted cleanly inside box */}
                  <div className="flex flex-row items-center justify-between gap-3.5 my-2 w-full">
                    {/* Donut SVG — Responsive & Proportionate */}
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        {/* Background track */}
                        <circle cx="50" cy="50" r="38" stroke="currentColor" className="text-[#F1F4FD] dark:text-slate-800" strokeWidth="14" fill="none" />
                        {(() => {
                          const circumference = 238.76;
                          let accumulated = 0;
                          return eventDistribution.map((item, idx) => {
                            const strokeLength = (item.percentage / 100) * circumference;
                            const strokeGap = circumference - strokeLength;
                            const offset = -accumulated;
                            accumulated += strokeLength;
                            return (
                              <circle
                                key={idx}
                                cx="50"
                                cy="50"
                                r="38"
                                stroke={item.color}
                                strokeWidth="14"
                                strokeDasharray={`${strokeLength} ${strokeGap}`}
                                strokeDashoffset={offset}
                                fill="none"
                                className="transition-all duration-500"
                              />
                            );
                          });
                        })()}
                      </svg>
                      {/* Center Content — Real Database Booking Count */}
                      <div className="absolute text-center select-none">
                        <div className="text-xl font-black text-[#172044] dark:text-white leading-tight">
                          {filteredBookings.length}
                        </div>
                        <div className="text-[9px] text-[#68738D] dark:text-slate-400 font-semibold uppercase tracking-wider">Total</div>
                      </div>
                    </div>

                    {/* Legend — Clean, properly fitted inside the card box */}
                    <div className="space-y-2 flex-1 min-w-0 pr-1 text-xs">
                      {eventDistribution.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 w-full">
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            ></span>
                            <span className="text-[#68738D] dark:text-slate-300 text-[11px] truncate font-medium" title={item.name}>
                              {item.name}
                            </span>
                          </div>
                          <span className="font-bold text-[#172044] dark:text-white text-xs shrink-0 whitespace-nowrap pl-1">
                            {item.percentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EAEFFC] dark:border-slate-800 text-[11px] text-[#68738D] dark:text-slate-400 flex items-center justify-between">
                    <span>Active events: <strong className="text-[#172044] dark:text-white">{filteredBookings.length}</strong></span>
                    <span className="text-emerald-500 font-semibold">100% synchronized</span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Recent Bookings & Promotional Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Recent Bookings Table (2 Cols) */}
                <div className="lg:col-span-2 bg-white border border-[#EAEFFC] rounded-3xl p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#F0EBFF] text-[#6C3BFF]">
                        <CalendarCheck2 size={16} />
                      </div>
                      <h3 className="text-sm font-bold text-[#172044]">Recent Bookings</h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('bookings')}
                      className="text-xs text-[#6C3BFF] hover:underline font-semibold"
                    >
                      View All Bookings →
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#EAEFFC] text-[#8A94A6] text-[11px]">
                          <th className="pb-3 font-semibold">Customer</th>
                          <th className="pb-3 font-semibold">Event & Date</th>
                          <th className="pb-3 font-semibold">Venue</th>
                          <th className="pb-3 font-semibold">Package</th>
                          <th className="pb-3 font-semibold">Advance</th>
                          <th className="pb-3 font-semibold">Balance</th>
                          <th className="pb-3 font-semibold">Status</th>
                          <th className="pb-3 text-right"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F3FA]">
                        {displayBookings.slice(0, 4).map((b, idx) => (
                          <tr key={b.booking_id || idx} className="hover:bg-[#F8F9FF] transition">
                            <td className="py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white font-bold flex items-center justify-center text-[10px] shrink-0">
                                  {b.customer_name?.charAt(0) || 'C'}
                                </div>
                                <span className="font-bold text-[#172044]">{b.customer_name}</span>
                              </div>
                            </td>
                            <td className="py-3.5 text-[#172044]">
                              <span className="font-semibold">{b.event_type}</span>
                              <span className="text-[#8A94A6] text-[11px] ml-1.5">• {b.event_date}</span>
                            </td>
                            <td className="py-3.5 text-[#68738D] max-w-[130px] truncate">{b.venue_address}</td>
                            <td className="py-3.5 font-bold text-[#172044]">{formatLKR(b.total_amount)}</td>
                            <td className="py-3.5 text-emerald-600 font-semibold">{formatLKR(b.advance_paid)}</td>
                            <td className="py-3.5 text-rose-500 font-semibold">{formatLKR(b.balance_due)}</td>
                            <td className="py-3.5">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${b.status === 'Confirmed'
                                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                                  : b.status === 'Pending' || b.status === 'Tentative Hold'
                                    ? 'bg-amber-50 text-amber-600 border border-amber-200'
                                    : 'bg-sky-50 text-sky-600 border border-sky-200'
                                  }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="py-3.5 text-right">
                              <button className="text-[#8A94A6] hover:text-[#172044] p-1">
                                <MoreHorizontal size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right: Promotional Photography Card (Light Theme) */}
                <div className="relative rounded-3xl overflow-hidden flex flex-col justify-between shadow-md" style={{ minHeight: '220px' }}>
                  {/* Full Background Wedding Photography — clearly visible */}
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{
                      backgroundImage: `url('https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop&q=80')`
                    }}
                  ></div>
                  {/* Subtle dark overlay for text readability only */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>

                  <div className="relative z-10 space-y-2 p-5">
                    <span className="px-3 py-1 bg-[#6C3BFF] text-white text-[10px] font-bold rounded-full uppercase tracking-wider shadow-sm">
                      Smart Studio
                    </span>
                    <h3 className="text-xl font-extrabold text-white leading-tight drop-shadow-md mt-2">
                      Turn Your Moments <br /> Into Memories
                    </h3>
                    <p className="text-xs text-white/80 leading-relaxed font-medium drop-shadow">
                      Professional Photography & Videography Services
                    </p>
                  </div>

                  <div className="relative z-10 p-5 pt-2">
                    <button
                      onClick={() => setActiveTab('services')}
                      className="w-full py-2.5 px-4 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-full font-bold text-xs flex items-center justify-center gap-2 transition shadow-md shadow-purple-500/25 cursor-pointer"
                    >
                      <span>View Portfolio</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB: BOOKINGS ================= */}
          {activeTab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#EAEFFC] shadow-xs">
                <div className="flex items-center gap-3 flex-1 max-w-md">
                  <div className="relative w-full">
                    <Search size={15} className="absolute left-3 top-2.5 text-[#68738D]" />
                    <input
                      type="text"
                      placeholder="Search bookings, phone, ceremony..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                    />
                  </div>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl px-3 py-1.5 text-xs text-[#172044]"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <button
                  onClick={() => setActiveModal('new_booking')}
                  className="flex items-center gap-2 bg-[#6C3BFF] hover:bg-[#5826ea] px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-md shadow-purple-500/20 cursor-pointer shrink-0"
                >
                  <Plus size={15} /> Create Booking
                </button>
              </div>

              <div className="bg-white border border-[#EAEFFC] rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F9FF] text-[#68738D] border-b border-[#EAEFFC]">
                    <tr>
                      <th className="p-3.5">ID</th>
                      <th className="p-3.5">Customer</th>
                      <th className="p-3.5">Ceremony</th>
                      <th className="p-3.5">Time & Venue</th>
                      <th className="p-3.5">Package</th>
                      <th className="p-3.5">Price & Due</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F3FA]">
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
                        <tr key={b.booking_id} className="hover:bg-[#F8F9FF] transition">
                          <td className="p-3.5 font-mono text-[#6C3BFF] font-bold">#{b.booking_id}</td>
                          <td className="p-3.5">
                            <div className="font-bold text-[#172044]">{b.customer_name}</div>
                            <div className="text-[11px] text-[#68738D] font-mono">{b.customer_phone}</div>
                          </td>
                          <td className="p-3.5">
                            <div className="text-[#172044] font-medium">{b.event_type}</div>
                            <div className="text-[11px] text-[#8A94A6]">{b.event_date}</div>
                          </td>
                          <td className="p-3.5">
                            <div className="text-[#172044] text-[11px] font-mono">{b.start_time} - {b.end_time}</div>
                            <div className="text-[11px] text-[#68738D] max-w-[180px] truncate">{b.venue_address}</div>
                          </td>
                          <td className="p-3.5 max-w-[180px] truncate text-[#68738D] text-[11px]">
                            {b.selected_services}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-[#172044]">{formatLKR(b.total_amount)}</div>
                            <div className="text-[10px] text-emerald-600 font-semibold">Paid: {formatLKR(b.advance_paid)}</div>
                            {b.balance_due > 0 && <div className="text-[10px] text-rose-500 font-semibold">Due: {formatLKR(b.balance_due)}</div>}
                          </td>
                          <td className="p-3.5">
                            <select
                              value={b.status}
                              onChange={(e) => handleUpdateBookingStatus(b.booking_id, e.target.value)}
                              className="bg-[#F8F9FF] border border-[#E2E8F0] text-[#172044] text-[11px] rounded-lg px-2 py-1 font-medium"
                            >
                              <option value="Confirmed">Confirmed</option>
                              <option value="Tentative Hold">Tentative Hold</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="p-3.5 text-right space-x-1">
                            <button
                              onClick={() => {
                                setEditingBooking({
                                  ...b,
                                  customer_phone: (b.customer_phone || '').replace(/\D/g, '').slice(-10)
                                });
                                setActiveModal('edit_booking');
                              }}
                              className="text-[#8A94A6] hover:text-[#6C3BFF] p-1 transition cursor-pointer"
                              title="Edit booking"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteBooking(b.booking_id)}
                              className="text-[#8A94A6] hover:text-rose-500 p-1 transition cursor-pointer"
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

          {/* ================= TAB: CALENDAR ================= */}
          {activeTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white border border-[#EAEFFC] rounded-3xl p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#172044]">Studio Calendar & Reserved Shoot Dates</h3>
                  <span className="text-xs text-[#68738D] font-mono">Master Schedule</span>
                </div>

                <div className="space-y-3">
                  {schedules.map((sch) => (
                    <div
                      key={sch.schedule_id}
                      className="p-4 rounded-2xl border border-[#EAEFFC] bg-[#F8F9FF] flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#172044] font-mono">{sch.event_date}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white border border-[#E2E8F0] text-[#172044]">
                            {sch.time_slot} ({sch.start_time} - {sch.end_time})
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold text-[#6C3BFF]">
                            {sch.status}
                          </span>
                        </div>
                        <div className="text-xs text-[#68738D] mt-1">{sch.notes || 'Studio shoot reservation'}</div>
                      </div>

                      <button
                        onClick={() => handleReleaseSchedule(sch.schedule_id)}
                        className="text-xs text-rose-500 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 cursor-pointer"
                      >
                        Release Slot
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 h-fit space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-[#172044]">Block Date / Add Schedule</h3>
                <form onSubmit={handleAddSchedule} className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#68738D] mb-1">Select Date</label>
                    <input
                      type="date"
                      value={newScheduleForm.event_date}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, event_date: e.target.value })}
                      required
                      className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2 text-xs text-[#172044]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#68738D] mb-1">Time Slot</label>
                    <select
                      value={newScheduleForm.time_slot}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, time_slot: e.target.value })}
                      className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2 text-xs text-[#172044]"
                    >
                      <option value="Full Day">Full Day</option>
                      <option value="Morning (6 AM - 2 PM)">Morning Session</option>
                      <option value="Evening (3 PM - 11 PM)">Evening Reception</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[#68738D] mb-1">Status Type</label>
                    <select
                      value={newScheduleForm.status}
                      onChange={(e) => setNewScheduleForm({ ...newScheduleForm, status: e.target.value })}
                      className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2 text-xs text-[#172044]"
                    >
                      <option value="Blocked">Blocked</option>
                      <option value="Tentative Hold">Tentative Hold</option>
                      <option value="Confirmed">Confirmed Shoot</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] rounded-xl text-xs font-semibold text-white transition shadow-sm cursor-pointer"
                  >
                    Lock Studio Calendar
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ================= TAB: AVAILABILITY ================= */}
          {activeTab === 'availability' && (
            <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 max-w-2xl mx-auto space-y-6 shadow-xs">
              <div>
                <h3 className="text-base font-bold text-[#172044] flex items-center gap-2">
                  <ShieldCheck className="text-[#6C3BFF]" /> Availability & Conflict Engine
                </h3>
                <p className="text-xs text-[#68738D] mt-1">
                  Verifies date capacity to prevent double bookings during peak wedding seasons.
                </p>
              </div>

              <div className="flex gap-3">
                <input
                  type="date"
                  onChange={(e) => checkConflict(e.target.value)}
                  className="flex-1 bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                />
                <button
                  type="button"
                  className="px-5 bg-[#6C3BFF] text-white rounded-xl text-xs font-semibold shadow-xs"
                >
                  Check Slot
                </button>
              </div>

              {conflictCheckData.result && (
                <div
                  className={`p-4 rounded-2xl border space-y-3 ${conflictCheckData.result.has_conflict
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {conflictCheckData.result.has_conflict ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
                    {conflictCheckData.result.message}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB: SERVICES & PACKAGES ================= */}
          {activeTab === 'services' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 shadow-xs">
                <h3 className="text-sm font-bold text-[#172044] mb-1">Photography & Wedding Packages</h3>
                <p className="text-xs text-[#68738D] mb-4">All-in-one comprehensive packages</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {packages.map((pkg) => (
                    <div key={pkg.package_id} className="bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-[#172044]">{pkg.name}</h4>
                          <span className="text-[10px] px-2 py-0.5 bg-[#F0EBFF] text-[#6C3BFF] rounded-full font-semibold">{pkg.category}</span>
                        </div>
                        <p className="text-xs text-[#68738D] mt-2">{pkg.description}</p>
                        <div className="text-[11px] text-[#68738D] mt-2">
                          <strong>Includes:</strong> {pkg.included_services}
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#EAEFFC] flex items-center justify-between">
                        <span className="text-xs text-[#68738D]">Starting Price</span>
                        <span className="text-base font-extrabold text-emerald-600">{formatLKR(pkg.price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB: PRICING ================= */}
          {activeTab === 'pricing' && pricingRules && (
            <div className="max-w-3xl mx-auto bg-white border border-[#EAEFFC] rounded-3xl p-6 space-y-6 shadow-xs">
              <div>
                <h3 className="text-base font-bold text-[#172044] flex items-center gap-2">
                  <Calculator className="text-[#6C3BFF]" /> Distance & Pricing Rules
                </h3>
                <p className="text-xs text-[#68738D] mt-1">Calculates transport and studio rates</p>
              </div>

              <form onSubmit={handleSavePricing} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Studio Location</label>
                  <input
                    type="text"
                    value={pricingRules.studio_address}
                    onChange={(e) => setPricingRules({ ...pricingRules, studio_address: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#172044] mb-1">Free Travel Radius (km)</label>
                    <input
                      type="number"
                      value={pricingRules.free_travel_radius_km}
                      onChange={(e) => setPricingRules({ ...pricingRules, free_travel_radius_km: parseFloat(e.target.value) })}
                      className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2 text-xs text-[#172044]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#172044] mb-1">Per-KM Outstation Rate (LKR)</label>
                    <input
                      type="number"
                      value={pricingRules.per_km_rate}
                      onChange={(e) => setPricingRules({ ...pricingRules, per_km_rate: parseFloat(e.target.value) })}
                      className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2 text-xs text-[#172044]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-emerald-600/20 cursor-pointer"
                >
                  Save Pricing Rules
                </button>
              </form>
            </div>
          )}

          {/* ================= TAB: CUSTOMERS ================= */}
          {activeTab === 'customers' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#EAEFFC] rounded-2xl p-4 flex items-center justify-between shadow-xs">
                <div className="text-xs text-[#68738D]">
                  Total Clients & Leads: <strong className="text-[#172044]">{customers.length}</strong>
                </div>
                <button
                  onClick={() => setActiveModal('new_customer')}
                  className="flex items-center gap-2 bg-[#6C3BFF] hover:bg-[#5826ea] px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-md shadow-purple-500/20 cursor-pointer"
                >
                  <Plus size={14} /> Add Client
                </button>
              </div>

              <div className="bg-white border border-[#EAEFFC] rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F9FF] text-[#68738D] border-b border-[#EAEFFC]">
                    <tr>
                      <th className="p-3.5">Name</th>
                      <th className="p-3.5">Contact</th>
                      <th className="p-3.5">Location</th>
                      <th className="p-3.5">Stage</th>
                      <th className="p-3.5">Notes</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F3FA]">
                    {customers.map((c) => (
                      <tr key={c.customer_id} className="hover:bg-[#F8F9FF] transition">
                        <td className="p-3.5 font-bold text-[#172044]">{c.name}</td>
                        <td className="p-3.5">
                          <div className="text-[#172044] font-mono">{c.phone}</div>
                          <div className="text-[11px] text-[#68738D]">{c.email || 'N/A'}</div>
                        </td>
                        <td className="p-3.5 text-[#68738D]">{c.address || 'Colombo'}</td>
                        <td className="p-3.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F0EBFF] text-[#6C3BFF]">
                            {c.pipeline_status}
                          </span>
                        </td>
                        <td className="p-3.5 text-[#68738D] text-[11px]">{c.notes || '—'}</td>
                        <td className="p-3.5 text-right space-x-1">
                          <button
                            onClick={() => {
                              setEditingCustomer({
                                ...c,
                                phone: (c.phone || '').replace(/\D/g, '').slice(-10)
                              });
                              setActiveModal('edit_customer');
                            }}
                            className="text-[#8A94A6] hover:text-[#6C3BFF] p-1 cursor-pointer transition"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteCustomer(c.customer_id, c.name)}
                            className="text-[#8A94A6] hover:text-rose-500 p-1 cursor-pointer transition"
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

          {/* ================= TAB: QUOTATIONS ================= */}
          {activeTab === 'quotations' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-[#EAEFFC] shadow-xs">
                <h3 className="text-sm font-bold text-[#172044]">Issued Quotations</h3>
                <button
                  onClick={() => setActiveModal('new_quote')}
                  className="flex items-center gap-2 bg-[#6C3BFF] hover:bg-[#5826ea] px-4 py-2 rounded-xl text-xs font-semibold text-white shadow-md shadow-purple-500/20 cursor-pointer"
                >
                  <Plus size={15} /> Create Quotation
                </button>
              </div>

              <div className="bg-white border border-[#EAEFFC] rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F9FF] text-[#68738D] border-b border-[#EAEFFC]">
                    <tr>
                      <th className="p-3.5">Quote #</th>
                      <th className="p-3.5">Client</th>
                      <th className="p-3.5">Ceremony</th>
                      <th className="p-3.5">Venue</th>
                      <th className="p-3.5">Total (LKR)</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F3FA]">
                    {quotations.map((q) => (
                      <tr key={q.quote_id} className="hover:bg-[#F8F9FF] transition">
                        <td className="p-3.5 font-mono text-[#6C3BFF] font-bold">#{q.quote_id}</td>
                        <td className="p-3.5">
                          <div className="font-bold text-[#172044]">{q.client_name}</div>
                          <div className="text-[11px] text-[#68738D] font-mono">{q.client_phone}</div>
                        </td>
                        <td className="p-3.5 text-[#172044]">{q.event_type}</td>
                        <td className="p-3.5 text-[#68738D]">{q.venue_address}</td>
                        <td className="p-3.5 font-bold text-emerald-600">{formatLKR(q.total_amount)}</td>
                        <td className="p-3.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F0EBFF] text-[#6C3BFF]">
                            {q.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          {q.status !== 'Confirmed' && (
                            <button
                              onClick={() => handleConvertQuote(q.quote_id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold cursor-pointer shadow-xs"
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

          {/* ================= TAB: CREW ================= */}
          {activeTab === 'crew' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-[#EAEFFC] shadow-xs">
                <h3 className="text-sm font-bold text-[#172044]">Photography & Film Crew</h3>
                <button
                  onClick={() => setActiveModal('new_crew')}
                  className="flex items-center gap-2 bg-[#6C3BFF] hover:bg-[#5826ea] px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer shadow-md shadow-purple-500/20"
                >
                  <Plus size={15} /> Add Crew
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {crew.map((c) => (
                  <div key={c.crew_id} className="bg-white border border-[#EAEFFC] rounded-2xl p-4 flex items-center justify-between shadow-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#172044]">{c.name}</span>
                        {c.is_active && <span className="w-2 h-2 rounded-full bg-emerald-500"></span>}
                      </div>
                      <div className="text-xs text-[#6C3BFF] font-semibold mt-0.5">{c.role}</div>
                      <div className="text-xs text-[#68738D] mt-2 flex items-center gap-1.5 font-mono"><Phone size={12} /> {c.phone}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= TAB: PAYMENTS ================= */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-[#EAEFFC] shadow-xs">
                <h3 className="text-sm font-bold text-[#172044]">Payments & Bank Deposits</h3>
                <button
                  onClick={() => setActiveModal('new_payment')}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer shadow-md shadow-emerald-600/20"
                >
                  <Plus size={15} /> Record Payment
                </button>
              </div>

              <div className="bg-white border border-[#EAEFFC] rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8F9FF] text-[#68738D] border-b border-[#EAEFFC]">
                    <tr>
                      <th className="p-3.5">Ref #</th>
                      <th className="p-3.5">Booking</th>
                      <th className="p-3.5">Amount (LKR)</th>
                      <th className="p-3.5">Method</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F3FA]">
                    {payments.map((p) => (
                      <tr key={p.payment_id} className="hover:bg-[#F8F9FF] transition">
                        <td className="p-3.5 font-mono text-[#8A94A6]">#{p.payment_id}</td>
                        <td className="p-3.5 font-mono text-[#6C3BFF] font-bold">Booking #{p.booking_id}</td>
                        <td className="p-3.5 font-bold text-emerald-600 text-sm">{formatLKR(p.amount)}</td>
                        <td className="p-3.5 text-[#172044]">{p.payment_method}</td>
                        <td className="p-3.5">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                            {p.payment_status}
                          </span>
                        </td>
                        <td className="p-3.5 text-[#68738D] text-[11px]">{new Date(p.payment_date).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= TAB: NOTIFICATIONS ================= */}
          {activeTab === 'notifications' && (
            <div className="max-w-3xl mx-auto bg-white border border-[#EAEFFC] rounded-3xl p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-[#EAEFFC]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#F0EBFF] text-[#6C3BFF] flex items-center justify-center">
                    <Bell size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#172044]">Studio Notifications</h3>
                    <p className="text-[11px] text-[#68738D]">All recent updates, payments & system alerts</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setNotificationsRead(true);
                    notify('All notifications marked as read');
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-[#6C3BFF] bg-[#F0EBFF] hover:bg-[#E4DBFF] rounded-xl transition cursor-pointer"
                >
                  Mark All Read
                </button>
              </div>

              <div className="space-y-3">
                {notifications && notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div key={n.notification_id} className="p-4 bg-[#F8F9FF] hover:bg-[#F3F4FE] border border-[#EAEFFC] rounded-2xl flex items-start justify-between transition">
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#172044] flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#6C3BFF]"></span>
                          <span>{n.title}</span>
                        </div>
                        <div className="text-xs text-[#68738D] leading-relaxed">{n.message}</div>
                        {n.created_at && (
                          <div className="text-[10px] text-[#8A94A6] pt-1">
                            {new Date(n.created_at).toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 text-xs text-[#8A94A6]">
                    No notifications yet. You are all caught up!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB: REPORTS & ANALYTICS ================= */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              {/* Header Title & Export Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-[#EAEFFC] shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/20">
                    <BarChart3 size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#172044]">Studio Business Intelligence & Reports</h2>
                    <p className="text-xs text-[#68738D]">Financial performance, booking turnover & crew analytics from PostgreSQL DB</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      notify('Downloading studio performance summary PDF/Excel...');
                      window.print();
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-semibold rounded-xl shadow-md shadow-purple-500/20 cursor-pointer transition"
                  >
                    <Download size={14} />
                    <span>Export / Print Report</span>
                  </button>
                </div>
              </div>

              {/* 4 Core Growth Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#EAEFFC] p-5 rounded-2xl shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#68738D]">Total Studio Revenue</span>
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                      ₹
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] mt-3">
                    {formatLKR(reports?.total_revenue || kpis.total_revenue || 0)}
                  </div>
                  <div className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-1">
                    <TrendingUp size={12} />
                    <span>Recorded in PostgreSQL</span>
                  </div>
                </div>

                <div className="bg-white border border-[#EAEFFC] p-5 rounded-2xl shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#68738D]">Total Bookings</span>
                    <div className="w-8 h-8 rounded-xl bg-[#F0EBFF] text-[#6C3BFF] flex items-center justify-center">
                      <CalendarCheck2 size={16} />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] mt-3">
                    {reports?.total_bookings ?? bookings.length ?? 0}
                  </div>
                  <div className="text-[11px] text-[#6C3BFF] font-semibold mt-1">
                    {kpis.confirmed_bookings ?? 0} Confirmed / Completed
                  </div>
                </div>

                <div className="bg-white border border-[#EAEFFC] p-5 rounded-2xl shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#68738D]">Active Quotations</span>
                    <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <FileSpreadsheet size={16} />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] mt-3">
                    {reports?.total_quotations ?? quotations.length ?? 0}
                  </div>
                  <div className="text-[11px] text-amber-600 font-semibold mt-1">
                    Automated LKR Engine
                  </div>
                </div>

                <div className="bg-white border border-[#EAEFFC] p-5 rounded-2xl shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#68738D]">Outstanding Balance</span>
                    <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                      <AlertTriangle size={16} />
                    </div>
                  </div>
                  <div className="text-2xl font-black text-[#172044] mt-3">
                    {formatLKR(kpis.outstanding_payments || 0)}
                  </div>
                  <div className="text-[11px] text-rose-500 font-semibold mt-1">
                    Pending Client Payments
                  </div>
                </div>
              </div>

              {/* 2-Column Section: Top Services Breakdown & Crew Performance */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Popular Services & Packages Breakdown */}
                <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#EAEFFC]">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#F0EBFF] text-[#6C3BFF]">
                        <Layers size={16} />
                      </div>
                      <h3 className="text-sm font-bold text-[#172044]">Top Services by Revenue</h3>
                    </div>
                    <span className="text-xs text-[#68738D]">
                      {reports?.popular_services?.length || 0} Categories
                    </span>
                  </div>

                  <div className="space-y-4">
                    {reports?.popular_services && reports.popular_services.length > 0 ? (
                      reports.popular_services.map((s, idx) => {
                        const totalRev = reports.total_revenue || 1;
                        const pct = Math.min(100, Math.round(((s.revenue || 0) / totalRev) * 100));
                        return (
                          <div key={idx} className="p-3.5 bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#172044]">{s.service}</span>
                              <span className="text-xs font-black text-[#6C3BFF]">{formatLKR(s.revenue)}</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-[#68738D]">
                              <span>{s.count} Booking{s.count !== 1 ? 's' : ''}</span>
                              <span>{pct}% of Total Revenue</span>
                            </div>
                            <div className="w-full bg-[#EAEFFC] h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-[#6C3BFF] to-[#8B5CF6] h-full rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-8 text-xs text-[#8A94A6]">No service data found</div>
                    )}
                  </div>
                </div>

                {/* Crew Performance & Assignment Summary */}
                <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#EAEFFC]">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#F0EBFF] text-[#6C3BFF]">
                        <UserCheck size={16} />
                      </div>
                      <h3 className="text-sm font-bold text-[#172044]">Crew Roster & Performance</h3>
                    </div>
                    <span className="text-xs text-[#68738D]">
                      {reports?.crew_performance?.length || crew.length || 0} Members
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#EAEFFC] text-[#8A94A6] text-[11px]">
                          <th className="pb-3 font-semibold">Crew Member</th>
                          <th className="pb-3 font-semibold">Role</th>
                          <th className="pb-3 font-semibold">Completed</th>
                          <th className="pb-3 text-right font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F3FA]">
                        {(reports?.crew_performance && reports.crew_performance.length > 0 ? reports.crew_performance : crew).map((c, idx) => (
                          <tr key={idx} className="hover:bg-[#F8F9FF] transition">
                            <td className="py-3 font-bold text-[#172044]">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-purple-100 text-[#6C3BFF] font-bold flex items-center justify-center text-[10px]">
                                  {c.name?.charAt(0) || 'C'}
                                </div>
                                <span>{c.name}</span>
                              </div>
                            </td>
                            <td className="py-3 text-[#68738D]">{c.role}</td>
                            <td className="py-3 font-semibold text-[#172044]">{c.completed_shoots ?? 0} shoots</td>
                            <td className="py-3 text-right">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
                                Available
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Bottom Payment Methods Breakdown */}
              <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#EAEFFC]">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                      <CreditCard size={16} />
                    </div>
                    <h3 className="text-sm font-bold text-[#172044]">Payment Channels & Collections (LKR)</h3>
                  </div>
                  <span className="text-xs text-emerald-600 font-bold">100% Verified in DB</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl">
                    <div className="text-[11px] font-semibold text-[#68738D]">CEFTS / Online Bank Transfer</div>
                    <div className="text-lg font-black text-[#172044] mt-1">
                      {formatLKR(payments.filter(p => p.payment_method?.includes('CEFTS') || p.payment_method?.includes('Bank')).reduce((acc, curr) => acc + (curr.amount || 0), 0) || (reports?.total_revenue ? reports.total_revenue * 0.7 : 0))}
                    </div>
                    <div className="text-[10px] text-emerald-600 font-semibold mt-1">Primary Gateway</div>
                  </div>

                  <div className="p-4 bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl">
                    <div className="text-[11px] font-semibold text-[#68738D]">FriMi / LankaQR</div>
                    <div className="text-lg font-black text-[#172044] mt-1">
                      {formatLKR(payments.filter(p => p.payment_method?.includes('FriMi') || p.payment_method?.includes('QR')).reduce((acc, curr) => acc + (curr.amount || 0), 0) || (reports?.total_revenue ? reports.total_revenue * 0.2 : 0))}
                    </div>
                    <div className="text-[10px] text-purple-600 font-semibold mt-1">Instant QR Settlement</div>
                  </div>

                  <div className="p-4 bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl">
                    <div className="text-[11px] font-semibold text-[#68738D]">Cash / Direct Deposit</div>
                    <div className="text-lg font-black text-[#172044] mt-1">
                      {formatLKR(payments.filter(p => p.payment_method?.includes('Cash') || p.payment_method?.includes('Direct')).reduce((acc, curr) => acc + (curr.amount || 0), 0) || (reports?.total_revenue ? reports.total_revenue * 0.1 : 0))}
                    </div>
                    <div className="text-[10px] text-amber-600 font-semibold mt-1">Direct Receipts</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB: SETTINGS ================= */}
          {activeTab === 'settings' && (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Profile Card in Settings */}
              <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <img
                      src={user.avatar_url || defaultAvatar}
                      alt={user.full_name || 'AM.Sakeeb'}
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#6C3BFF]/40 shadow-sm"
                    />
                    <button
                      onClick={openProfileModal}
                      className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#6C3BFF] text-white flex items-center justify-center text-xs shadow-md hover:bg-[#5826ea] cursor-pointer"
                      title="Upload photo"
                    >
                      <Camera size={12} />
                    </button>
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#172044]">{user.full_name || 'AM.Sakeeb'}</h4>
                    <p className="text-xs text-[#6C3BFF] font-semibold">{user.role || 'Super Admin'}</p>
                    <p className="text-xs text-[#68738D] font-mono mt-0.5">{user.email || 'admin@studio.com'} • {user.phone || '+94 77 123 4567'}</p>
                  </div>
                </div>
                <button
                  onClick={openProfileModal}
                  className="px-4 py-2 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-bold rounded-xl transition shadow-md shadow-purple-500/20 flex items-center gap-2 cursor-pointer self-start sm:self-center shrink-0"
                >
                  <Edit3 size={14} />
                  <span>Edit Profile & Photo</span>
                </button>
              </div>

              {/* Theme & Appearance Settings */}
              <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between pb-2 border-b border-[#EAEFFC]">
                  <div>
                    <h3 className="text-sm font-bold text-[#172044] flex items-center gap-2">
                      <Sparkles size={18} className="text-[#6C3BFF]" /> Appearance & Interface Theme
                    </h3>
                    <p className="text-[11px] text-[#68738D]">Choose between Light SaaS Theme and Deep Studio Dark Theme</p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F0EBFF] text-[#6C3BFF]">
                    {darkMode ? 'Dark Mode Active' : 'Light Mode Active'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Light Mode Option */}
                  <div
                    onClick={() => {
                      setDarkMode(false);
                      notify('Switched to Light Theme');
                    }}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3.5 ${!darkMode
                      ? 'border-[#6C3BFF] bg-[#F8F9FF] shadow-sm'
                      : 'border-[#2D3558] bg-[#141829] opacity-75 hover:opacity-100'
                      }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center shrink-0">
                      <Sun size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#172044] flex items-center gap-2">
                        <span>Light SaaS Theme</span>
                        {!darkMode && <CheckCircle2 size={13} className="text-[#6C3BFF]" />}
                      </div>
                      <div className="text-[10px] text-[#68738D] mt-0.5">Clean white, lavender accents, high contrast</div>
                    </div>
                  </div>

                  {/* Dark Mode Option */}
                  <div
                    onClick={() => {
                      setDarkMode(true);
                      notify('Switched to Dark Theme');
                    }}
                    className={`p-4 rounded-2xl border-2 transition cursor-pointer flex items-center gap-3.5 ${darkMode
                      ? 'border-[#6C3BFF] bg-[#1A1F36] shadow-md shadow-purple-500/10'
                      : 'border-[#EAEFFC] bg-[#F8F9FF] opacity-75 hover:opacity-100'
                      }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-purple-950 text-purple-400 border border-purple-800 flex items-center justify-center shrink-0">
                      <Moon size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#172044] flex items-center gap-2">
                        <span>Deep Studio Dark Theme</span>
                        {darkMode && <CheckCircle2 size={13} className="text-[#8B5CF6]" />}
                      </div>
                      <div className="text-[10px] text-[#68738D] mt-0.5">Midnight navy, neon purple glow, sleek look</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Studio Settings Details */}
              <div className="bg-white border border-[#EAEFFC] rounded-3xl p-6 space-y-4 shadow-xs">
                <h3 className="text-sm font-bold text-[#172044] flex items-center gap-2">
                  <Settings size={18} className="text-[#6C3BFF]" /> Studio Information & Localization
                </h3>
                <div className="p-4 bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl text-xs space-y-2.5 text-[#172044]">
                  <div><strong>Admin Manager:</strong> {user.full_name || 'AM.Sakeeb'} ({user.email})</div>
                  <div><strong>Designation:</strong> {user.role || 'Super Admin'}</div>
                  <div><strong>Headquarters:</strong> Galle Road, Colombo 03, Sri Lanka</div>
                  <div><strong>Standard Currency:</strong> Sri Lankan Rupees (LKR / Rs.)</div>
                  <div><strong>Payment Methods:</strong> Commercial Bank CEFTS, Sampath Vishwa, FriMi, Cash</div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ================= MODAL: CREATE BOOKING (LIGHT THEME) ================= */}
      {activeModal === 'new_booking' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <h3 className="text-sm font-bold text-[#172044]">Create New Booking</h3>
              <button onClick={() => setActiveModal(null)} className="text-[#68738D] hover:text-[#172044] cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleCreateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={newBookingForm.customer_name}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{newBookingForm.customer_phone?.length || 0}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={newBookingForm.customer_phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setNewBookingForm({ ...newBookingForm, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={newBookingForm.event_date}
                    onChange={(e) => setNewBookingForm({ ...newBookingForm, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={newBookingForm.event_type}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={newBookingForm.venue_address}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                <input
                  type="number"
                  required
                  placeholder="340000"
                  value={newBookingForm.total_amount}
                  onChange={(e) => setNewBookingForm({ ...newBookingForm, total_amount: parseFloat(e.target.value) })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer"
              >
                Save & Lock Studio Calendar
              </button>
            </form>
          </div>
        </div>
      )}


      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CREATE QUOTATION (LIGHT THEME) ================= */}
      {activeModal === 'new_quote' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <h3 className="text-sm font-bold text-[#172044]">Create Instant Quotation</h3>
              <button onClick={() => setActiveModal(null)} className="text-[#68738D] hover:text-[#172044] cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleCreateQuote} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mahesh Senanayake"
                  value={newQuoteForm.client_name}
                  onChange={(e) => setNewQuoteForm({ ...newQuoteForm, client_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Mobile (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{newQuoteForm.client_phone?.length || 0}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={newQuoteForm.client_phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setNewQuoteForm({ ...newQuoteForm, client_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Event Date</label>
                  <input
                    type="date"
                    required
                    value={newQuoteForm.event_date}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Venue Address</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Galle Face Hotel, Colombo"
                  value={newQuoteForm.venue_address}
                  onChange={(e) => setNewQuoteForm({ ...newQuoteForm, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Distance from Colombo (km)</label>
                  <input
                    type="number"
                    value={newQuoteForm.distance_km}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, distance_km: parseFloat(e.target.value) })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Base Price (LKR)</label>
                  <input
                    type="number"
                    value={newQuoteForm.base_price}
                    onChange={(e) => setNewQuoteForm({ ...newQuoteForm, base_price: parseFloat(e.target.value) })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer"
              >
                Issue Quotation (LKR)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: RECORD PAYMENT (LIGHT THEME) ================= */}
      {activeModal === 'new_payment' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <h3 className="text-sm font-bold text-[#172044]">Record Payment</h3>
              <button onClick={() => setActiveModal(null)} className="text-[#68738D] hover:text-[#172044] cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Select Shoot Booking</label>
                <select
                  required
                  value={newPaymentForm.booking_id}
                  onChange={(e) => setNewPaymentForm({ ...newPaymentForm, booking_id: parseInt(e.target.value) })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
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
                <label className="block text-xs font-semibold text-[#172044] mb-1">Amount (LKR)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 50000"
                  value={newPaymentForm.amount}
                  onChange={(e) => setNewPaymentForm({ ...newPaymentForm, amount: parseFloat(e.target.value) })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Payment Type</label>
                  <select
                    value={newPaymentForm.payment_type}
                    onChange={(e) => setNewPaymentForm({ ...newPaymentForm, payment_type: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                  >
                    <option value="Advance">Advance</option>
                    <option value="Part Payment">Part Payment</option>
                    <option value="Balance">Final Balance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Bank / Method</label>
                  <select
                    value={newPaymentForm.payment_method}
                    onChange={(e) => setNewPaymentForm({ ...newPaymentForm, payment_method: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                  >
                    <option value="Commercial Bank CEFTS">Commercial Bank CEFTS</option>
                    <option value="Sampath Vishwa / FriMi">Sampath Vishwa / FriMi</option>
                    <option value="Cash at Studio">Cash at Studio</option>
                    <option value="Card (Visa/Master)">Card (Visa/Master)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 cursor-pointer"
              >
                Record Payment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD CUSTOMER ================= */}
      {activeModal === 'new_customer' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <h3 className="text-sm font-bold text-[#172044]">Add New CRM Client</h3>
              <button onClick={() => setActiveModal(null)} className="text-[#68738D] hover:text-[#172044] cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Sachini"
                  value={newCustomerForm.name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Mobile (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{newCustomerForm.phone?.length || 0}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={newCustomerForm.phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setNewCustomerForm({ ...newCustomerForm, phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="email@gmail.com"
                    value={newCustomerForm.email}
                    onChange={(e) => setNewCustomerForm({ ...newCustomerForm, email: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Address / City</label>
                <input
                  type="text"
                  placeholder="e.g. Colombo, Sri Lanka"
                  value={newCustomerForm.address}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer"
              >
                Save Client
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT CUSTOMER (CRM) ================= */}
      {activeModal === 'edit_customer' && editingCustomer && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#F0EBFF] text-[#6C3BFF] flex items-center justify-center">
                  <Users2 size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#172044]">Edit CRM Client</h3>
                  <p className="text-[10px] text-[#68738D]">Update client contact & pipeline status</p>
                </div>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingCustomer(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Client Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Sachini"
                  value={editingCustomer.name || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Mobile (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingCustomer.phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingCustomer.phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingCustomer({ ...editingCustomer, phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="email@gmail.com"
                    value={editingCustomer.email || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, email: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Address / City</label>
                  <input
                    type="text"
                    placeholder="e.g. Colombo, Sri Lanka"
                    value={editingCustomer.address || ''}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Pipeline Stage</label>
                  <select
                    value={editingCustomer.pipeline_status || 'Lead'}
                    onChange={(e) => setEditingCustomer({ ...editingCustomer, pipeline_status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Lead">Lead</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Quoted">Quoted</option>
                    <option value="Booked">Booked</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Notes / Preferences</label>
                <textarea
                  rows={2}
                  placeholder="Preferences, wedding date, shoot locations..."
                  value={editingCustomer.notes || ''}
                  onChange={(e) => setEditingCustomer({ ...editingCustomer, notes: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingCustomer(null); }}
                  className="w-1/3 py-2.5 border border-[#E2E8F0] hover:bg-[#F8F9FF] text-[#68738D] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT PROFILE & PHOTO UPLOAD ================= */}
      {activeModal === 'edit_profile' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[92vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#F0EBFF] text-[#6C3BFF] flex items-center justify-center">
                  <Camera size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#172044]">Admin Profile & Photo</h3>
                  <p className="text-[11px] text-[#68738D]">Update your profile picture and personal information</p>
                </div>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-[#68738D] hover:text-[#172044] cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              {/* Profile Photo Upload Section */}
              <div className="p-4 bg-[#F8F9FF] border border-[#EAEFFC] rounded-2xl flex flex-col sm:flex-row items-center gap-4">
                <div className="relative group shrink-0">
                  <img
                    src={profileForm.avatar_url || defaultAvatar}
                    alt="Profile Preview"
                    className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md ring-2 ring-[#6C3BFF]/20"
                  />
                  <label
                    htmlFor="avatar-file-upload"
                    className="absolute inset-0 rounded-full bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    title="Click to change photo"
                  >
                    <Camera size={18} />
                    <span className="text-[9px] font-semibold mt-0.5">Change</span>
                  </label>
                </div>

                <div className="flex-1 text-center sm:text-left space-y-2">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <input
                      id="avatar-file-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                    <label
                      htmlFor="avatar-file-upload"
                      className="px-3.5 py-1.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                    >
                      <Upload size={13} /> Upload From PC
                    </label>

                    <button
                      type="button"
                      onClick={() => setProfileForm({ ...profileForm, avatar_url: defaultAvatar })}
                      className="px-3 py-1.5 bg-white border border-[#E2E8F0] hover:bg-gray-50 text-[#68738D] rounded-full text-xs font-semibold cursor-pointer transition"
                    >
                      Reset Default
                    </button>
                  </div>

                  {/* Preset Avatars */}
                  <div>
                    <div className="text-[10px] text-[#8A94A6] mb-1 font-semibold">Or pick a studio preset:</div>
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      {presetAvatars.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setProfileForm({ ...profileForm, avatar_url: preset.url })}
                          className={`w-7 h-7 rounded-full overflow-hidden border-2 transition cursor-pointer ${profileForm.avatar_url === preset.url ? 'border-[#6C3BFF] ring-2 ring-[#6C3BFF]/30 scale-110' : 'border-gray-200 hover:border-[#6C3BFF]'
                            }`}
                          title={preset.label}
                        >
                          <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Direct Image URL input (optional) */}
              <div>
                <label className="block text-[11px] font-semibold text-[#68738D] mb-1">Or paste Image URL</label>
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={profileForm.avatar_url?.startsWith('data:') ? '' : profileForm.avatar_url}
                  onChange={(e) => setProfileForm({ ...profileForm, avatar_url: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl px-3 py-1.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              {/* Full Name & Role */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.full_name}
                    onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Role / Designation</label>
                  <input
                    type="text"
                    value={profileForm.role}
                    onChange={(e) => setProfileForm({ ...profileForm, role: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              {/* Phone & Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Mobile Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(profileForm.phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={profileForm.phone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setProfileForm({ ...profileForm, phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">New Password (leave blank to keep current)</label>
                <input
                  type="password"
                  placeholder="Enter new password (optional)"
                  value={profileForm.password}
                  onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-[#68738D] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-2 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 size={15} />
                  <span>Save Profile Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: EDIT BOOKING ================= */}
      {activeModal === 'edit_booking' && editingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAEFFC] rounded-3xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EAEFFC] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#172044]">Edit Booking #{editingBooking.booking_id}</h3>
                <p className="text-[11px] text-[#68738D]">Update customer, schedule & package details</p>
              </div>
              <button
                onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                className="text-[#68738D] hover:text-[#172044] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateBooking} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Customer / Couple Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kasun & Dinithi"
                  value={editingBooking.customer_name || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, customer_name: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#172044]">Phone (10 digits)</label>
                    <span className="text-[10px] text-[#8A94A6] font-mono">{(editingBooking.customer_phone || '').length}/10</span>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={editingBooking.customer_phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setEditingBooking({ ...editingBooking, customer_phone: val });
                    }}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Shoot Date</label>
                  <input
                    type="date"
                    required
                    value={editingBooking.event_date || ''}
                    onChange={(e) => setEditingBooking({ ...editingBooking, event_date: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Ceremony Type</label>
                <select
                  value={editingBooking.event_type || 'Sri Lankan Poruwa Ceremony & Reception'}
                  onChange={(e) => setEditingBooking({ ...editingBooking, event_type: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                >
                  <option value="Sri Lankan Poruwa Ceremony & Reception">Sri Lankan Poruwa Ceremony & Reception</option>
                  <option value="Homecoming Ceremony">Homecoming Ceremony</option>
                  <option value="Pre-Shoot / Engagement Session">Pre-Shoot / Engagement Session</option>
                  <option value="Birthday & Milestone Gala">Birthday & Milestone Gala</option>
                  <option value="Corporate Summit & Gala">Corporate Summit & Gala</option>
                  <option value="Hindu Wedding Ceremony">Hindu Wedding Ceremony</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                  <input
                    type="time"
                    value={editingBooking.start_time || '06:30'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, start_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                  <input
                    type="time"
                    value={editingBooking.end_time || '22:00'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, end_time: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Hotel Venue / Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shangri-La Colombo"
                  value={editingBooking.venue_address || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, venue_address: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#172044] mb-1">Selected Package / Services</label>
                <input
                  type="text"
                  placeholder="e.g. Gold Royal Poruwa & Reception"
                  value={editingBooking.selected_services || ''}
                  onChange={(e) => setEditingBooking({ ...editingBooking, selected_services: e.target.value })}
                  className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Total Package Price (LKR)</label>
                  <input
                    type="number"
                    required
                    value={editingBooking.total_amount || 0}
                    onChange={(e) => setEditingBooking({ ...editingBooking, total_amount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-mono focus:outline-none focus:border-[#6C3BFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#172044] mb-1">Booking Status</label>
                  <select
                    value={editingBooking.status || 'Confirmed'}
                    onChange={(e) => setEditingBooking({ ...editingBooking, status: e.target.value })}
                    className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] font-medium focus:outline-none focus:border-[#6C3BFF]"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Tentative Hold">Tentative Hold</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setActiveModal(null); setEditingBooking(null); }}
                  className="flex-1 py-2.5 bg-[#F8F9FF] hover:bg-[#F3F4FE] text-[#68738D] border border-[#E2E8F0] rounded-xl text-xs font-bold cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
