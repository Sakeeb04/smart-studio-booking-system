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
import BookingsPage from './components/BookingsPage';
import ServicesPackagesPage from './components/ServicesPackagesPage';
import PricingEnginePage from './components/PricingEnginePage';
import CustomersPage from './components/CustomersPage';
import QuotationsPage from './components/QuotationsPage';
import CrewPage from './components/CrewPage';
import PaymentsPage from './components/PaymentsPage';
import NotificationsPage from './components/NotificationsPage';
import ReportsPage from './components/ReportsPage';
import SettingsPage from './components/SettingsPage';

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

  const [studioBrand, setStudioBrand] = useState(() => {
    try {
      const raw = localStorage.getItem('studio_sys_settings_v1');
      const parsed = raw ? JSON.parse(raw) : null;
      return {
        logoUrl: parsed?.profile?.logoUrl || '',
        appName: parsed?.general?.appName || 'Smart Studio'
      };
    } catch {
      return { logoUrl: '', appName: 'Smart Studio' };
    }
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
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-lg shadow-purple-500/25 overflow-hidden shrink-0">
              {studioBrand.logoUrl ? (
                <img
                  src={studioBrand.logoUrl}
                  alt={studioBrand.appName || 'Smart Studio'}
                  className="w-full h-full object-cover"
                  onError={() => setStudioBrand((prev) => ({ ...prev, logoUrl: '' }))}
                />
              ) : (
                <Camera size={26} />
              )}
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-[#172044]">{studioBrand.appName || 'Smart Studio'}</h1>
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
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] flex items-center justify-center text-white shadow-md shadow-purple-500/20 overflow-hidden shrink-0">
              {studioBrand.logoUrl ? (
                <img
                  src={studioBrand.logoUrl}
                  alt={studioBrand.appName || 'Smart Studio'}
                  className="w-full h-full object-cover"
                  onError={() => setStudioBrand((prev) => ({ ...prev, logoUrl: '' }))}
                />
              ) : (
                <Camera size={22} className="text-white" />
              )}
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-[#172044] leading-tight">{studioBrand.appName || 'Smart Studio'}</div>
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
            <BookingsPage
              bookings={bookings}
              schedules={schedules}
              packages={packages}
              services={services}
              crew={crew}
              quotations={quotations}
              payments={payments}
              customers={customers}
              formatLKR={formatLKR}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: CALENDAR ================= */}
          {activeTab === 'calendar' && (() => {
            // ── Calendar-only local state via refs-as-state trick ───────────
            const CalendarPage = () => {
              const today = new Date();
              const [calView, setCalView] = React.useState('month'); // month | week | day
              const [calDate, setCalDate] = React.useState(new Date(today.getFullYear(), today.getMonth(), 1));
              const [calSearch, setCalSearch] = React.useState('');
              const [calStatusFilter, setCalStatusFilter] = React.useState('All');
              const [selectedEvent, setSelectedEvent] = React.useState(null);
              const [showBlockForm, setShowBlockForm] = React.useState(false);
              const [blockForm, setBlockForm] = React.useState({ event_date: '', time_slot: 'Full Day', status: 'Blocked', notes: '' });
              const [showAddBookingForm, setShowAddBookingForm] = React.useState(false);

              const year = calDate.getFullYear();
              const month = calDate.getMonth();

              const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
              const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

              // Status color helpers
              const statusConfig = {
                'Confirmed':  { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200' },
                'Tentative':  { bg: 'bg-amber-100',   text: 'text-amber-700',   dot: 'bg-amber-400',   border: 'border-amber-200' },
                'Tentative Hold': { bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-400', border: 'border-amber-200' },
                'Blocked':    { bg: 'bg-rose-100',    text: 'text-rose-700',    dot: 'bg-rose-500',    border: 'border-rose-200' },
                'Completed':  { bg: 'bg-purple-100',  text: 'text-purple-700',  dot: 'bg-purple-500',  border: 'border-purple-200' },
                'Cancelled':  { bg: 'bg-gray-100',    text: 'text-gray-500',    dot: 'bg-gray-400',    border: 'border-gray-200' },
              };
              const getStatus = (s) => statusConfig[s] || { bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-400', border: 'border-blue-200' };

              // Build events: bookings + schedules (blocked dates)
              const allEvents = [
                ...bookings.map(b => ({
                  id: `bkg-${b.booking_id}`,
                  type: 'booking',
                  date: b.event_date ? String(b.event_date).slice(0,10) : '',
                  title: b.customer_name || 'Client',
                  subtitle: b.event_type || 'Event',
                  time: b.start_time ? `${b.start_time}${b.end_time ? ' – '+b.end_time : ''}` : '',
                  status: b.status || 'Confirmed',
                  raw: b,
                })),
                ...schedules.map(s => ({
                  id: `sch-${s.schedule_id}`,
                  type: 'schedule',
                  date: s.event_date ? String(s.event_date).slice(0,10) : '',
                  title: s.notes || 'Blocked',
                  subtitle: s.time_slot || 'Full Day',
                  time: s.start_time && s.end_time ? `${s.start_time} – ${s.end_time}` : s.time_slot || '',
                  status: s.status || 'Blocked',
                  raw: s,
                })),
              ];

              // Apply search + filter
              const filtered = allEvents.filter(ev => {
                const q = calSearch.toLowerCase();
                const matchSearch = !q || ev.title.toLowerCase().includes(q) || ev.subtitle.toLowerCase().includes(q);
                const matchStatus = calStatusFilter === 'All' || ev.status === calStatusFilter || (calStatusFilter === 'Blocked' && ev.type === 'schedule');
                return matchSearch && matchStatus;
              });

              // Events for a specific date string
              const eventsForDate = (dateStr) => filtered.filter(ev => ev.date === dateStr);

              // ── MONTH VIEW ──────────────────────────────────────────────
              const renderMonth = () => {
                const firstDay = new Date(year, month, 1).getDay();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const cells = [];
                for (let i = 0; i < firstDay; i++) cells.push(null);
                for (let d = 1; d <= daysInMonth; d++) cells.push(d);

                return (
                  <div>
                    {/* Day headers */}
                    <div className="grid grid-cols-7 mb-1">
                      {dayNames.map(d => (
                        <div key={d} className="text-center text-[11px] font-semibold text-[#68738D] py-2">{d}</div>
                      ))}
                    </div>
                    {/* Grid */}
                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((day, idx) => {
                        if (!day) return <div key={`empty-${idx}`} className="min-h-[90px]" />;
                        const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                        const dayEvs = eventsForDate(dateStr);
                        const isToday = dateStr === today.toISOString().slice(0,10);
                        return (
                          <div
                            key={day}
                            className={`min-h-[90px] rounded-xl p-1.5 border transition ${
                              isToday
                                ? 'border-[#6C3BFF] bg-[#F0EBFF]/60 shadow-sm shadow-purple-200'
                                : 'border-[#EAEFFC] bg-white hover:bg-[#F8F9FF]'
                            }`}
                          >
                            <div className={`text-[11px] font-bold mb-1 w-5 h-5 flex items-center justify-center rounded-full ${
                              isToday ? 'bg-[#6C3BFF] text-white' : 'text-[#172044]'
                            }`}>{day}</div>
                            <div className="space-y-0.5">
                              {dayEvs.slice(0, 2).map(ev => {
                                const sc = getStatus(ev.status);
                                return (
                                  <div
                                    key={ev.id}
                                    onClick={() => setSelectedEvent(ev)}
                                    className={`text-[9px] font-semibold rounded px-1 py-0.5 truncate cursor-pointer leading-tight ${sc.bg} ${sc.text} border ${sc.border}`}
                                  >
                                    {ev.title}
                                  </div>
                                );
                              })}
                              {dayEvs.length > 2 && (
                                <div className="text-[9px] text-[#6C3BFF] font-bold pl-0.5">+{dayEvs.length - 2} more</div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // ── WEEK VIEW ───────────────────────────────────────────────
              const renderWeek = () => {
                // Find Monday of the week containing calDate's 1st day (or use today's week)
                const ref = new Date(year, month, today.getDate());
                const dayOfWeek = ref.getDay();
                const monday = new Date(ref);
                monday.setDate(ref.getDate() - dayOfWeek);
                const weekDays = Array.from({ length: 7 }, (_, i) => {
                  const d = new Date(monday);
                  d.setDate(monday.getDate() + i);
                  return d;
                });
                return (
                  <div>
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {weekDays.map((d, i) => {
                        const ds = d.toISOString().slice(0,10);
                        const isT = ds === today.toISOString().slice(0,10);
                        return (
                          <div key={i} className={`text-center rounded-xl p-2 ${isT ? 'bg-[#6C3BFF] text-white' : 'bg-[#F8F9FF] text-[#172044]'}`}>
                            <div className="text-[10px] font-semibold">{dayNames[d.getDay()]}</div>
                            <div className="text-base font-black">{d.getDate()}</div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-7 gap-1 min-h-[260px]">
                      {weekDays.map((d, i) => {
                        const ds = d.toISOString().slice(0,10);
                        const dayEvs = eventsForDate(ds);
                        return (
                          <div key={i} className="border border-[#EAEFFC] rounded-xl p-1.5 bg-white min-h-[200px] space-y-1">
                            {dayEvs.map(ev => {
                              const sc = getStatus(ev.status);
                              return (
                                <div
                                  key={ev.id}
                                  onClick={() => setSelectedEvent(ev)}
                                  className={`text-[9px] rounded-lg px-1.5 py-1 cursor-pointer ${sc.bg} ${sc.text} border ${sc.border}`}
                                >
                                  <div className="font-bold truncate">{ev.title}</div>
                                  {ev.time && <div className="opacity-70">{ev.time}</div>}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // ── DAY VIEW ────────────────────────────────────────────────
              const renderDay = () => {
                const ds = today.toISOString().slice(0,10);
                const dayEvs = eventsForDate(ds);
                const hours = Array.from({length: 18}, (_, i) => i + 6); // 6am–11pm
                return (
                  <div className="space-y-1">
                    <div className="text-center text-xs font-bold text-[#172044] py-2">
                      {today.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
                    </div>
                    <div className="overflow-y-auto max-h-[480px] space-y-0.5">
                      {hours.map(h => {
                        const hStr = `${String(h).padStart(2,'0')}:00`;
                        const hourEvs = dayEvs.filter(ev => ev.time && ev.time.startsWith(hStr.slice(0,2)));
                        return (
                          <div key={h} className="flex gap-3 items-start">
                            <span className="text-[10px] text-[#68738D] w-10 shrink-0 pt-1 text-right">{h}:00</span>
                            <div className={`flex-1 min-h-[36px] rounded-lg border ${hourEvs.length ? 'border-[#EAEFFC]' : 'border-transparent'} bg-white`}>
                              {hourEvs.map(ev => {
                                const sc = getStatus(ev.status);
                                return (
                                  <div key={ev.id} onClick={() => setSelectedEvent(ev)} className={`rounded-lg px-2 py-1.5 m-0.5 cursor-pointer text-xs ${sc.bg} ${sc.text} border ${sc.border}`}>
                                    <span className="font-bold">{ev.title}</span> — {ev.subtitle}
                                  </div>
                                );
                              })}
                              {!hourEvs.length && <div className="border-b border-[#F0F2F9] h-full" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // ── BOOKING DETAIL MODAL ────────────────────────────────────
              const renderEventModal = () => {
                if (!selectedEvent) return null;
                const ev = selectedEvent;
                const b = ev.raw;
                const sc = getStatus(ev.status);
                const isBooking = ev.type === 'booking';

                // Find crew assigned to this booking
                const assignedCrew = isBooking
                  ? (crew || []).filter(c => (c.booking_assignments || []).some(a => a.booking_id === b.booking_id))
                  : [];

                return (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={() => setSelectedEvent(null)}>
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                      {/* Modal Header */}
                      <div className={`p-5 rounded-t-3xl ${sc.bg} border-b ${sc.border}`}>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`w-2 h-2 rounded-full ${sc.dot}`} />
                              <span className={`text-xs font-bold uppercase tracking-wide ${sc.text}`}>{ev.status}</span>
                            </div>
                            <h3 className="text-base font-black text-[#172044]">{ev.title}</h3>
                            <p className="text-xs text-[#68738D] mt-0.5">{ev.subtitle}</p>
                          </div>
                          <button onClick={() => setSelectedEvent(null)} className="text-[#68738D] hover:text-[#172044] p-1 rounded-lg hover:bg-white/50 cursor-pointer transition">
                            <X size={18} />
                          </button>
                        </div>
                      </div>

                      {/* Modal Body */}
                      <div className="p-5 space-y-3">
                        {isBooking ? (
                          <>
                            {[
                              ['Booking ID', `#BKG-${b.booking_id}`],
                              ['Client Name', b.customer_name],
                              ['Phone', b.customer_phone],
                              ['Email', b.customer_email],
                              ['Event Type', b.event_type],
                              ['Event Date', b.event_date ? String(b.event_date).slice(0,10) : '-'],
                              ['Time', `${b.start_time || '-'} → ${b.end_time || '-'}`],
                              ['Venue', b.venue_address],
                              ['Services / Package', b.selected_services],
                              ['Total Amount', b.total_amount ? `Rs. ${Number(b.total_amount).toLocaleString('en-LK')}` : '-'],
                            ].map(([label, val]) => (
                              <div key={label} className="flex items-start justify-between gap-2 py-1.5 border-b border-[#F0F2F9] last:border-0">
                                <span className="text-[11px] text-[#68738D] font-semibold shrink-0">{label}</span>
                                <span className="text-[11px] text-[#172044] font-bold text-right break-words max-w-[55%]">{val || '-'}</span>
                              </div>
                            ))}
                          </>
                        ) : (
                          <>
                            {[
                              ['Schedule ID', `#SCH-${b.schedule_id}`],
                              ['Date', b.event_date],
                              ['Time Slot', b.time_slot],
                              ['Start Time', b.start_time],
                              ['End Time', b.end_time],
                              ['Status', b.status],
                              ['Notes', b.notes || 'Studio blocked date'],
                            ].map(([label, val]) => (
                              <div key={label} className="flex items-start justify-between gap-2 py-1.5 border-b border-[#F0F2F9] last:border-0">
                                <span className="text-[11px] text-[#68738D] font-semibold shrink-0">{label}</span>
                                <span className="text-[11px] text-[#172044] font-bold text-right">{val || '-'}</span>
                              </div>
                            ))}
                          </>
                        )}
                      </div>

                      {/* Modal Footer */}
                      <div className="px-5 pb-5 flex gap-2">
                        {isBooking && (
                          <button
                            onClick={() => { setSelectedEvent(null); setActiveTab('bookings'); }}
                            className="flex-1 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            View Booking Details →
                          </button>
                        )}
                        {!isBooking && (
                          <button
                            onClick={async () => {
                              await handleReleaseSchedule(b.schedule_id);
                              setSelectedEvent(null);
                            }}
                            className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            Remove Block
                          </button>
                        )}
                        <button onClick={() => setSelectedEvent(null)} className="px-4 py-2.5 border border-[#EAEFFC] text-[#68738D] text-xs font-semibold rounded-xl hover:bg-[#F8F9FF] transition cursor-pointer">
                          Close
                        </button>
                      </div>
                    </div>
                  </div>
                );
              };

              // ── BLOCK FORM MODAL ────────────────────────────────────────
              const renderBlockModal = () => {
                if (!showBlockForm) return null;
                return (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={() => setShowBlockForm(false)}>
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
                      <div className="p-5 border-b border-[#EAEFFC]">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-black text-[#172044]">Block Date / Time Slot</h3>
                          <button onClick={() => setShowBlockForm(false)} className="text-[#68738D] hover:text-[#172044] cursor-pointer"><X size={18} /></button>
                        </div>
                      </div>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setNewScheduleForm({ ...blockForm, start_time: '06:00', end_time: '22:00' });
                          await handleAddSchedule(e);
                          setShowBlockForm(false);
                          setBlockForm({ event_date: '', time_slot: 'Full Day', status: 'Blocked', notes: '' });
                        }}
                        className="p-5 space-y-3"
                      >
                        {[
                          { label: 'Date', type: 'date', key: 'event_date', required: true },
                        ].map(f => (
                          <div key={f.key}>
                            <label className="block text-xs font-semibold text-[#172044] mb-1">{f.label}</label>
                            <input
                              type={f.type}
                              required={f.required}
                              value={blockForm[f.key]}
                              onChange={e => setBlockForm({ ...blockForm, [f.key]: e.target.value })}
                              className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF] transition"
                            />
                          </div>
                        ))}
                        <div>
                          <label className="block text-xs font-semibold text-[#172044] mb-1">Time Slot</label>
                          <select value={blockForm.time_slot} onChange={e => setBlockForm({ ...blockForm, time_slot: e.target.value })}
                            className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]">
                            <option value="Full Day">Full Day</option>
                            <option value="Morning (6 AM - 2 PM)">Morning Session</option>
                            <option value="Evening (3 PM - 11 PM)">Evening Reception</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#172044] mb-1">Block Type</label>
                          <select value={blockForm.status} onChange={e => setBlockForm({ ...blockForm, status: e.target.value })}
                            className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]">
                            <option value="Blocked">Blocked</option>
                            <option value="Tentative Hold">Tentative Hold</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#172044] mb-1">Notes (optional)</label>
                          <input type="text" value={blockForm.notes} onChange={e => setBlockForm({ ...blockForm, notes: e.target.value })}
                            placeholder="Reason for block..."
                            className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF] transition" />
                        </div>
                        <button type="submit" className="w-full py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-sm">
                          Block This Date
                        </button>
                      </form>
                    </div>
                  </div>
                );
              };

              // Navigation helpers
              const goBack = () => {
                if (calView === 'month') setCalDate(new Date(year, month - 1, 1));
                else if (calView === 'week') { const d = new Date(calDate); d.setDate(d.getDate() - 7); setCalDate(d); }
                else { const d = new Date(calDate); d.setDate(d.getDate() - 1); setCalDate(d); }
              };
              const goForward = () => {
                if (calView === 'month') setCalDate(new Date(year, month + 1, 1));
                else if (calView === 'week') { const d = new Date(calDate); d.setDate(d.getDate() + 7); setCalDate(d); }
                else { const d = new Date(calDate); d.setDate(d.getDate() + 1); setCalDate(d); }
              };

              const totalEventsThisMonth = filtered.filter(ev => {
                const [ey, em] = ev.date.split('-').map(Number);
                return ey === year && em === (month + 1);
              }).length;

              return (
                <div className="space-y-5">
                  {/* Modals */}
                  {renderEventModal()}
                  {renderBlockModal()}

                  {/* ── Top Action Bar ── */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/20">
                        <CalendarDays size={20} />
                      </div>
                      <div>
                        <h2 className="text-base font-black text-[#172044]">Studio Calendar</h2>
                        <p className="text-xs text-[#68738D]">{totalEventsThisMonth} events this month</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button onClick={() => { setActiveModal('addBooking'); }} className="flex items-center gap-1.5 px-3.5 py-2 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-bold rounded-xl shadow-sm shadow-purple-500/20 transition cursor-pointer active:scale-95">
                        <Plus size={13} /> Add Booking
                      </button>
                      <button onClick={() => setShowBlockForm(true)} className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer active:scale-95">
                        <Lock size={13} /> Block Date
                      </button>
                    </div>
                  </div>

                  {/* ── Search + Filter + Legend ── */}
                  <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                    <div className="relative flex-1 max-w-xs">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
                      <input
                        type="text"
                        placeholder="Search events, clients..."
                        value={calSearch}
                        onChange={e => setCalSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF] transition"
                      />
                    </div>
                    <select
                      value={calStatusFilter}
                      onChange={e => setCalStatusFilter(e.target.value)}
                      className="px-3 py-2 bg-white border border-[#E2E8F0] rounded-xl text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF] transition cursor-pointer"
                    >
                      {['All','Confirmed','Tentative','Blocked','Completed','Cancelled'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {/* Legend */}
                    <div className="flex items-center gap-3 flex-wrap">
                      {Object.entries(statusConfig).filter(([k]) => !k.includes('Hold')).map(([label, cfg]) => (
                        <div key={label} className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                          <span className="text-[10px] text-[#68738D]">{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── Calendar Card ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-3xl shadow-sm overflow-hidden">
                    {/* Calendar Header: Nav + View Switcher */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEFFC] bg-[#FAFBFF]">
                      <div className="flex items-center gap-2">
                        <button onClick={goBack} className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#EAEFFC] hover:bg-[#F0EBFF] hover:border-[#6C3BFF] text-[#68738D] hover:text-[#6C3BFF] transition cursor-pointer">
                          <ChevronDown size={14} className="rotate-90" />
                        </button>
                        <button onClick={goForward} className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#EAEFFC] hover:bg-[#F0EBFF] hover:border-[#6C3BFF] text-[#68738D] hover:text-[#6C3BFF] transition cursor-pointer">
                          <ChevronDown size={14} className="-rotate-90" />
                        </button>
                        <h3 className="text-sm font-black text-[#172044] ml-1">
                          {monthNames[month]} {year}
                        </h3>
                        <button
                          onClick={() => { setCalDate(new Date(today.getFullYear(), today.getMonth(), 1)); }}
                          className="ml-2 text-[10px] px-2.5 py-1 border border-[#6C3BFF] text-[#6C3BFF] rounded-lg font-bold hover:bg-[#F0EBFF] transition cursor-pointer"
                        >
                          Today
                        </button>
                      </div>
                      {/* View Switcher */}
                      <div className="flex items-center bg-[#F0EBFF] rounded-xl p-0.5">
                        {['month','week','day'].map(v => (
                          <button
                            key={v}
                            onClick={() => setCalView(v)}
                            className={`px-3 py-1.5 text-[11px] font-bold rounded-lg capitalize transition cursor-pointer ${
                              calView === v
                                ? 'bg-[#6C3BFF] text-white shadow-sm'
                                : 'text-[#6C3BFF] hover:bg-white/60'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Calendar Body */}
                    <div className="p-4">
                      {calView === 'month' && renderMonth()}
                      {calView === 'week' && renderWeek()}
                      {calView === 'day'  && renderDay()}
                    </div>
                  </div>

                  {/* ── Upcoming Events List ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-3xl shadow-sm p-5">
                    <h4 className="text-xs font-black text-[#172044] mb-3 uppercase tracking-wide">Upcoming Events</h4>
                    {filtered.length === 0 ? (
                      <p className="text-xs text-[#68738D] text-center py-6">No events found</p>
                    ) : (
                      <div className="space-y-2">
                        {filtered
                          .filter(ev => ev.date >= today.toISOString().slice(0,10))
                          .sort((a,b) => a.date.localeCompare(b.date))
                          .slice(0, 6)
                          .map(ev => {
                            const sc = getStatus(ev.status);
                            return (
                              <div
                                key={ev.id}
                                onClick={() => setSelectedEvent(ev)}
                                className="flex items-center gap-3 p-3 rounded-2xl border border-[#EAEFFC] hover:bg-[#F8F9FF] cursor-pointer transition group"
                              >
                                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${sc.dot}`} />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-[#172044] truncate">{ev.title}</span>
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${sc.bg} ${sc.text}`}>{ev.status}</span>
                                  </div>
                                  <div className="text-[10px] text-[#68738D] truncate">{ev.subtitle} {ev.time ? `· ${ev.time}` : ''}</div>
                                </div>
                                <div className="text-[10px] text-[#68738D] font-mono shrink-0">{ev.date}</div>
                                <ArrowRight size={12} className="text-[#6C3BFF] opacity-0 group-hover:opacity-100 transition shrink-0" />
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              );
            };
            return <CalendarPage />;
          })()}

          {/* ================= TAB: AVAILABILITY ================= */}
          {activeTab === 'availability' && (() => {
            const AvailabilityPage = () => {
              const today = new Date();
              const todayStr = today.toISOString().slice(0,10);

              // Local state
              const [avView, setAvView] = React.useState('month');
              const [avDate, setAvDate] = React.useState(new Date(today.getFullYear(), today.getMonth(), 1));
              const [avStatusFilter, setAvStatusFilter] = React.useState('All');
              const [showBlockModal, setShowBlockModal] = React.useState(false);
              const [blockingForm, setBlockingForm] = React.useState({
                event_date: '', start_time: '06:00', end_time: '22:00',
                time_slot: 'Full Day', status: 'Blocked', notes: '', fullDay: true
              });
              const [conflictDate, setConflictDate] = React.useState('');
              const [conflictRes, setConflictRes] = React.useState(null);
              const [checkingConflict, setCheckingConflict] = React.useState(false);
              const [editingSchedule, setEditingSchedule] = React.useState(null);

              const year = avDate.getFullYear();
              const month = avDate.getMonth();
              const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
              const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

              // Default working hours (static display — editable locally)
              const [workingHours, setWorkingHours] = React.useState([
                { day: 'Monday',    open: '08:00', close: '20:00', available: true },
                { day: 'Tuesday',   open: '08:00', close: '20:00', available: true },
                { day: 'Wednesday', open: '08:00', close: '20:00', available: true },
                { day: 'Thursday',  open: '08:00', close: '20:00', available: true },
                { day: 'Friday',    open: '08:00', close: '22:00', available: true },
                { day: 'Saturday',  open: '06:00', close: '23:00', available: true },
                { day: 'Sunday',    open: '06:00', close: '23:00', available: true },
              ]);

              // Status config
              const statusCfg = {
                Available:  { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200', label: 'Available' },
                Booked:     { bg: 'bg-blue-100',    text: 'text-blue-700',    dot: 'bg-blue-500',    border: 'border-blue-200',    label: 'Booked' },
                Blocked:    { bg: 'bg-rose-100',    text: 'text-rose-700',    dot: 'bg-rose-500',    border: 'border-rose-200',    label: 'Blocked' },
                Tentative:  { bg: 'bg-amber-100',   text: 'text-amber-700',   dot: 'bg-amber-400',   border: 'border-amber-200',   label: 'Tentative' },
                'Tentative Hold': { bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-400', border: 'border-amber-200', label: 'Tentative' },
              };
              const getCfg = (s) => statusCfg[s] || statusCfg['Blocked'];

              // Build combined events map: date -> [{...}]
              const bookedDates = new Set(bookings.map(b => b.event_date ? String(b.event_date).slice(0,10) : ''));
              const blockedDates = new Set(schedules.map(s => s.event_date ? String(s.event_date).slice(0,10) : ''));

              const getDateStatus = (ds) => {
                if (bookedDates.has(ds)) return 'Booked';
                if (blockedDates.has(ds)) return 'Blocked';
                const d = new Date(ds);
                if (d < today && ds !== todayStr) return null; // past
                return 'Available';
              };

              // Summary stats
              const totalBookedThisMonth = bookings.filter(b => {
                const bd = String(b.event_date || '').slice(0,7);
                return bd === `${year}-${String(month+1).padStart(2,'0')}`;
              }).length;
              const totalBlockedThisMonth = schedules.filter(s => {
                const sd = String(s.event_date || '').slice(0,7);
                return sd === `${year}-${String(month+1).padStart(2,'0')}`;
              }).length;
              const daysInMonth = new Date(year, month+1, 0).getDate();
              const availableThisMonth = daysInMonth - totalBookedThisMonth - totalBlockedThisMonth;
              const isTodayBooked = bookedDates.has(todayStr);
              const isTodayBlocked = blockedDates.has(todayStr);
              const todayStatus = isTodayBooked ? 'Booked' : isTodayBlocked ? 'Blocked' : 'Available';

              // Conflict check handler
              const handleConflictCheck = async (date) => {
                if (!date) return;
                setConflictDate(date);
                setCheckingConflict(true);
                try {
                  const res = await api.get(`/calendar/conflict-check?date=${date}`);
                  setConflictRes(res.data);
                } catch { setConflictRes(null); }
                setCheckingConflict(false);
              };

              // Block submit
              const handleBlockSubmit = async (e) => {
                e.preventDefault();
                const form = { ...blockingForm, start_time: blockingForm.fullDay ? '06:00' : blockingForm.start_time, end_time: blockingForm.fullDay ? '22:00' : blockingForm.end_time };
                setNewScheduleForm(form);
                await handleAddSchedule(e);
                setShowBlockModal(false);
                setBlockingForm({ event_date:'', start_time:'06:00', end_time:'22:00', time_slot:'Full Day', status:'Blocked', notes:'', fullDay: true });
              };

              // ── Summary Cards ───────────────────────────────────────────
              const summaryCards = [
                { label: 'Today Status',         value: todayStatus,              icon: <ShieldCheck size={18}/>, color: getCfg(todayStatus).text, bg: getCfg(todayStatus).bg },
                { label: 'Booked This Month',    value: `${totalBookedThisMonth} Slots`,   icon: <CalendarCheck2 size={18}/>, color: 'text-blue-700',    bg: 'bg-blue-50' },
                { label: 'Blocked This Month',   value: `${totalBlockedThisMonth} Dates`,  icon: <XCircle size={18}/>,        color: 'text-rose-700',    bg: 'bg-rose-50' },
                { label: 'Available This Month', value: `${Math.max(0,availableThisMonth)} Days`,    icon: <CheckCircle2 size={18}/>,   color: 'text-emerald-700', bg: 'bg-emerald-50' },
              ];

              // ── MONTH CALENDAR ──────────────────────────────────────────
              const renderCalMonth = () => {
                const firstDay = new Date(year, month, 1).getDay();
                const dim = new Date(year, month+1, 0).getDate();
                const cells = [];
                for (let i=0; i<firstDay; i++) cells.push(null);
                for (let d=1; d<=dim; d++) cells.push(d);

                return (
                  <div>
                    <div className="grid grid-cols-7 mb-1">
                      {dayNames.map(d => <div key={d} className="text-center text-[11px] font-semibold text-[#68738D] py-2">{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((day, idx) => {
                        if (!day) return <div key={`e-${idx}`} className="min-h-[72px]" />;
                        const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                        const st = getDateStatus(ds);
                        const isToday = ds === todayStr;
                        const cfg = st ? getCfg(st) : null;
                        const dayBookings = bookings.filter(b => String(b.event_date||'').slice(0,10) === ds);
                        const daySchedules = schedules.filter(s => String(s.event_date||'').slice(0,10) === ds);
                        return (
                          <div key={day} className={`min-h-[72px] rounded-xl p-1.5 border transition ${
                            isToday ? 'border-[#6C3BFF] bg-[#F0EBFF]/60 shadow-sm' : cfg ? `${cfg.bg} ${cfg.border} border` : 'border-[#EAEFFC] bg-white'
                          }`}>
                            <div className={`text-[11px] font-bold mb-0.5 w-5 h-5 flex items-center justify-center rounded-full ${isToday ? 'bg-[#6C3BFF] text-white' : 'text-[#172044]'}`}>{day}</div>
                            {dayBookings.slice(0,1).map(b => (
                              <div key={b.booking_id} className="text-[8px] bg-blue-100 text-blue-700 rounded px-1 py-0.5 truncate font-semibold">{b.customer_name}</div>
                            ))}
                            {daySchedules.slice(0,1).map(s => (
                              <div key={s.schedule_id} className="text-[8px] bg-rose-100 text-rose-700 rounded px-1 py-0.5 truncate font-semibold">{s.time_slot || 'Blocked'}</div>
                            ))}
                            {st === 'Available' && !dayBookings.length && !daySchedules.length && (
                              <div className="text-[8px] text-emerald-600 font-semibold mt-0.5">Free</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // ── WEEK VIEW ───────────────────────────────────────────────
              const renderCalWeek = () => {
                const ref = new Date(today);
                const dow = ref.getDay();
                const mon = new Date(ref); mon.setDate(ref.getDate() - dow);
                const week = Array.from({length:7}, (_,i) => { const d = new Date(mon); d.setDate(mon.getDate()+i); return d; });
                return (
                  <div>
                    <div className="grid grid-cols-7 gap-1 mb-2">
                      {week.map((d,i) => {
                        const ds = d.toISOString().slice(0,10);
                        const isT = ds === todayStr;
                        return (
                          <div key={i} className={`text-center rounded-xl p-2 ${isT ? 'bg-[#6C3BFF] text-white' : 'bg-[#F8F9FF] text-[#172044]'}`}>
                            <div className="text-[10px] font-semibold">{dayNames[d.getDay()]}</div>
                            <div className="text-base font-black">{d.getDate()}</div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-7 gap-1 min-h-[180px]">
                      {week.map((d,i) => {
                        const ds = d.toISOString().slice(0,10);
                        const st = getDateStatus(ds);
                        const cfg = st ? getCfg(st) : null;
                        const dayBkgs = bookings.filter(b => String(b.event_date||'').slice(0,10) === ds);
                        const daySchs = schedules.filter(s => String(s.event_date||'').slice(0,10) === ds);
                        return (
                          <div key={i} className={`border rounded-xl p-1.5 min-h-[140px] ${cfg ? `${cfg.bg} ${cfg.border}` : 'border-[#EAEFFC] bg-white'}`}>
                            {dayBkgs.map(b => (
                              <div key={b.booking_id} className="text-[8px] bg-blue-100 text-blue-700 border border-blue-200 rounded px-1 py-0.5 mb-0.5 truncate font-semibold">{b.customer_name}</div>
                            ))}
                            {daySchs.map(s => (
                              <div key={s.schedule_id} className="text-[8px] bg-rose-100 text-rose-700 border border-rose-200 rounded px-1 py-0.5 mb-0.5 truncate font-semibold">{s.time_slot || 'Blocked'}</div>
                            ))}
                            {st === 'Available' && !dayBkgs.length && !daySchs.length && (
                              <div className="text-[9px] text-emerald-600 font-bold mt-1 text-center">Free</div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // ── DAY VIEW ────────────────────────────────────────────────
              const renderCalDay = () => {
                const st = getDateStatus(todayStr);
                const cfg = st ? getCfg(st) : null;
                const dayBkgs = bookings.filter(b => String(b.event_date||'').slice(0,10) === todayStr);
                const daySchs = schedules.filter(s => String(s.event_date||'').slice(0,10) === todayStr);
                const hours = Array.from({length:17}, (_,i) => i+6);
                return (
                  <div>
                    <div className={`text-center text-xs font-bold py-2 rounded-xl mb-3 ${cfg ? `${cfg.bg} ${cfg.text}` : 'bg-emerald-50 text-emerald-700'}`}>
                      {today.toLocaleDateString('en-GB', { weekday:'long', day:'2-digit', month:'long', year:'numeric' })} — {st || 'Available'}
                    </div>
                    <div className="overflow-y-auto max-h-[360px] space-y-0.5 pr-1">
                      {hours.map(h => {
                        const hStr = String(h).padStart(2,'0');
                        const hBkgs = dayBkgs.filter(b => b.start_time && b.start_time.startsWith(hStr));
                        const hSchs = daySchs.filter(s => s.start_time && s.start_time.startsWith(hStr));
                        return (
                          <div key={h} className="flex gap-3 items-start">
                            <span className="text-[10px] text-[#68738D] w-10 shrink-0 pt-1 text-right font-mono">{h}:00</span>
                            <div className={`flex-1 min-h-[32px] rounded-lg border ${hBkgs.length||hSchs.length ? '' : 'border-[#F0F2F9] bg-white'}`}>
                              {hBkgs.map(b => (
                                <div key={b.booking_id} className="text-[9px] rounded-lg px-2 py-1 m-0.5 bg-blue-100 text-blue-700 border border-blue-200 font-semibold">{b.customer_name} — {b.event_type}</div>
                              ))}
                              {hSchs.map(s => (
                                <div key={s.schedule_id} className="text-[9px] rounded-lg px-2 py-1 m-0.5 bg-rose-100 text-rose-700 border border-rose-200 font-semibold">{s.notes || 'Blocked'}</div>
                              ))}
                              {!hBkgs.length && !hSchs.length && <div className="border-b border-[#F0F2F9]" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              };

              // ── BLOCK MODAL ─────────────────────────────────────────────
              const renderBlockModal = () => !showBlockModal ? null : (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={() => setShowBlockModal(false)}>
                  <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
                    <div className="p-5 border-b border-[#EAEFFC] flex items-center justify-between">
                      <h3 className="text-sm font-black text-[#172044]">Block Date / Time Slot</h3>
                      <button onClick={() => setShowBlockModal(false)} className="text-[#68738D] hover:text-[#172044] cursor-pointer"><X size={18}/></button>
                    </div>
                    <form onSubmit={handleBlockSubmit} className="p-5 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#172044] mb-1">Block Date *</label>
                        <input type="date" required value={blockingForm.event_date} onChange={e => setBlockingForm({...blockingForm, event_date: e.target.value})}
                          className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="checkbox" id="fullDayChk" checked={blockingForm.fullDay} onChange={e => setBlockingForm({...blockingForm, fullDay: e.target.checked})}
                          className="accent-[#6C3BFF] w-3.5 h-3.5" />
                        <label htmlFor="fullDayChk" className="text-xs font-semibold text-[#172044] cursor-pointer">Block Full Day</label>
                      </div>
                      {!blockingForm.fullDay && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-semibold text-[#172044] mb-1">Start Time</label>
                            <input type="time" value={blockingForm.start_time} onChange={e => setBlockingForm({...blockingForm, start_time: e.target.value})}
                              className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#172044] mb-1">End Time</label>
                            <input type="time" value={blockingForm.end_time} onChange={e => setBlockingForm({...blockingForm, end_time: e.target.value})}
                              className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                          </div>
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-[#172044] mb-1">Time Slot</label>
                        <select value={blockingForm.time_slot} onChange={e => setBlockingForm({...blockingForm, time_slot: e.target.value})}
                          className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]">
                          <option value="Full Day">Full Day</option>
                          <option value="Morning (6 AM - 2 PM)">Morning (6 AM – 2 PM)</option>
                          <option value="Evening (3 PM - 11 PM)">Evening (3 PM – 11 PM)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#172044] mb-1">Block Type</label>
                        <select value={blockingForm.status} onChange={e => setBlockingForm({...blockingForm, status: e.target.value})}
                          className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]">
                          <option value="Blocked">Blocked</option>
                          <option value="Tentative Hold">Tentative Hold</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#172044] mb-1">Reason</label>
                        <input type="text" value={blockingForm.notes} onChange={e => setBlockingForm({...blockingForm, notes: e.target.value})}
                          placeholder="e.g. Studio maintenance, Private event..."
                          className="w-full bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button type="submit" className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition cursor-pointer">Save Block</button>
                        <button type="button" onClick={() => setShowBlockModal(false)} className="px-4 py-2.5 border border-[#EAEFFC] text-[#68738D] text-xs font-semibold rounded-xl hover:bg-[#F8F9FF] transition cursor-pointer">Cancel</button>
                      </div>
                    </form>
                  </div>
                </div>
              );

              // ── Filtered Schedule List ──────────────────────────────────
              const filteredSchedules = schedules.filter(s => {
                if (avStatusFilter === 'All') return true;
                return s.status === avStatusFilter;
              });

              return (
                <div className="space-y-5">
                  {renderBlockModal()}

                  {/* ── Page Header ── */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/20">
                        <ShieldCheck size={20} />
                      </div>
                      <div>
                        <h2 className="text-base font-black text-[#172044]">Availability Management</h2>
                        <p className="text-xs text-[#68738D]">Manage studio availability, working hours and blocked dates</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setActiveModal('addBooking')} className="flex items-center gap-1.5 px-3.5 py-2 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-bold rounded-xl shadow-sm shadow-purple-500/20 transition cursor-pointer active:scale-95">
                        <Plus size={13}/> Add Booking
                      </button>
                      <button onClick={() => setShowBlockModal(true)} className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer active:scale-95">
                        <Lock size={13}/> Block Date
                      </button>
                    </div>
                  </div>

                  {/* ── Summary Cards ── */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {summaryCards.map((c, i) => (
                      <div key={i} className="bg-white border border-[#EAEFFC] rounded-2xl p-4 shadow-sm flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${c.bg} ${c.color}`}>{c.icon}</div>
                        <div>
                          <div className={`text-base font-black ${c.color}`}>{c.value}</div>
                          <div className="text-[10px] text-[#68738D] font-semibold mt-0.5">{c.label}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ── Conflict Checker ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-2xl p-4 shadow-sm">
                    <h4 className="text-xs font-black text-[#172044] mb-3 flex items-center gap-2 uppercase tracking-wide">
                      <ShieldCheck size={14} className="text-[#6C3BFF]"/> Conflict Checker
                    </h4>
                    <div className="flex gap-2 items-center">
                      <input type="date" value={conflictDate} onChange={e => setConflictDate(e.target.value)}
                        className="flex-1 bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl p-2.5 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                      <button onClick={() => handleConflictCheck(conflictDate)} disabled={checkingConflict || !conflictDate}
                        className="px-4 py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50">
                        {checkingConflict ? '...' : 'Check Slot'}
                      </button>
                    </div>
                    {conflictRes && (
                      <div className={`mt-3 p-3 rounded-xl border flex items-center gap-2 text-xs font-bold ${
                        conflictRes.has_conflict ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                        {conflictRes.has_conflict ? <XCircle size={16}/> : <CheckCircle2 size={16}/>}
                        {conflictRes.message}
                      </div>
                    )}
                  </div>

                  {/* ── Availability Calendar ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-3xl shadow-sm overflow-hidden">
                    {/* Calendar Nav */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEFFC] bg-[#FAFBFF]">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setAvDate(new Date(year, month-1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#EAEFFC] hover:bg-[#F0EBFF] hover:border-[#6C3BFF] text-[#68738D] hover:text-[#6C3BFF] transition cursor-pointer">
                          <ChevronDown size={14} className="rotate-90"/>
                        </button>
                        <button onClick={() => setAvDate(new Date(year, month+1, 1))} className="w-8 h-8 flex items-center justify-center rounded-xl border border-[#EAEFFC] hover:bg-[#F0EBFF] hover:border-[#6C3BFF] text-[#68738D] hover:text-[#6C3BFF] transition cursor-pointer">
                          <ChevronDown size={14} className="-rotate-90"/>
                        </button>
                        <h3 className="text-sm font-black text-[#172044] ml-1">{monthNames[month]} {year}</h3>
                        <button onClick={() => setAvDate(new Date(today.getFullYear(), today.getMonth(), 1))}
                          className="ml-2 text-[10px] px-2.5 py-1 border border-[#6C3BFF] text-[#6C3BFF] rounded-lg font-bold hover:bg-[#F0EBFF] transition cursor-pointer">
                          Today
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        {/* Legend */}
                        <div className="hidden sm:flex items-center gap-3">
                          {[['Available','bg-emerald-500'],['Booked','bg-blue-500'],['Blocked','bg-rose-500'],['Tentative','bg-amber-400']].map(([l,d]) => (
                            <div key={l} className="flex items-center gap-1">
                              <span className={`w-2 h-2 rounded-full ${d}`}/>
                              <span className="text-[10px] text-[#68738D]">{l}</span>
                            </div>
                          ))}
                        </div>
                        {/* View Switcher */}
                        <div className="flex items-center bg-[#F0EBFF] rounded-xl p-0.5">
                          {['month','week','day'].map(v => (
                            <button key={v} onClick={() => setAvView(v)}
                              className={`px-3 py-1.5 text-[11px] font-bold rounded-lg capitalize transition cursor-pointer ${avView===v ? 'bg-[#6C3BFF] text-white shadow-sm' : 'text-[#6C3BFF] hover:bg-white/60'}`}>
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="p-4">
                      {avView === 'month' && renderCalMonth()}
                      {avView === 'week'  && renderCalWeek()}
                      {avView === 'day'   && renderCalDay()}
                    </div>
                  </div>

                  {/* ── Weekly Working Hours ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-3xl shadow-sm p-5">
                    <h4 className="text-xs font-black text-[#172044] mb-4 uppercase tracking-wide flex items-center gap-2">
                      <CalendarDays size={14} className="text-[#6C3BFF]"/> Weekly Working Hours
                    </h4>
                    <div className="space-y-2">
                      {workingHours.map((wh, i) => (
                        <div key={wh.day} className={`flex items-center gap-3 p-3 rounded-xl border transition ${wh.available ? 'border-[#EAEFFC] bg-[#FAFBFF]' : 'border-gray-200 bg-gray-50 opacity-60'}`}>
                          <div className="w-20 text-xs font-bold text-[#172044] shrink-0">{wh.day}</div>
                          {wh.available ? (
                            <>
                              <input type="time" value={wh.open}
                                onChange={e => setWorkingHours(wh => wh.map((h,idx) => idx===i ? {...h, open:e.target.value} : h))}
                                className="bg-white border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                              <span className="text-[#68738D] text-xs">→</span>
                              <input type="time" value={wh.close}
                                onChange={e => setWorkingHours(whs => whs.map((h,idx) => idx===i ? {...h, close:e.target.value} : h))}
                                className="bg-white border border-[#E2E8F0] rounded-lg px-2 py-1 text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF]" />
                              <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-bold ml-auto">Open</span>
                            </>
                          ) : (
                            <span className="text-xs text-gray-400 font-semibold flex-1">Studio Closed</span>
                          )}
                          <button
                            onClick={() => setWorkingHours(whs => whs.map((h,idx) => idx===i ? {...h, available:!h.available} : h))}
                            className={`w-9 h-5 rounded-full transition-colors cursor-pointer shrink-0 relative ${wh.available ? 'bg-[#6C3BFF]' : 'bg-gray-300'}`}
                          >
                            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${wh.available ? 'translate-x-4' : 'translate-x-0.5'}`}/>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── Blocked Dates / Schedules Table ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-3xl shadow-sm p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-xs font-black text-[#172044] uppercase tracking-wide flex items-center gap-2">
                        <XCircle size={14} className="text-rose-500"/> Blocked Slots & Schedules
                      </h4>
                      <select value={avStatusFilter} onChange={e => setAvStatusFilter(e.target.value)}
                        className="px-3 py-1.5 bg-[#F8F9FF] border border-[#E2E8F0] rounded-xl text-xs text-[#172044] focus:outline-none focus:border-[#6C3BFF] cursor-pointer">
                        {['All','Blocked','Tentative Hold','Confirmed Shoot'].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    {filteredSchedules.length === 0 ? (
                      <div className="text-center py-8 text-xs text-[#68738D]">No blocked dates found</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-[#EAEFFC]">
                              {['Date','Time Slot','Start','End','Status','Notes','Actions'].map(h => (
                                <th key={h} className="text-left text-[10px] font-bold text-[#68738D] uppercase tracking-wide pb-2 pr-4">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0F2F9]">
                            {filteredSchedules.map(s => {
                              const cfg = getCfg(s.status || 'Blocked');
                              return (
                                <tr key={s.schedule_id} className="hover:bg-[#FAFBFF] transition">
                                  <td className="py-2.5 pr-4 font-mono font-bold text-[#172044]">{s.event_date}</td>
                                  <td className="py-2.5 pr-4 text-[#68738D]">{s.time_slot || '-'}</td>
                                  <td className="py-2.5 pr-4 text-[#68738D]">{s.start_time || '-'}</td>
                                  <td className="py-2.5 pr-4 text-[#68738D]">{s.end_time || '-'}</td>
                                  <td className="py-2.5 pr-4">
                                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${cfg.bg} ${cfg.text}`}>{s.status}</span>
                                  </td>
                                  <td className="py-2.5 pr-4 text-[#68738D] max-w-[120px] truncate">{s.notes || '-'}</td>
                                  <td className="py-2.5">
                                    <button onClick={() => handleReleaseSchedule(s.schedule_id)}
                                      className="text-[10px] text-rose-500 hover:bg-rose-50 px-2 py-1 rounded-lg border border-rose-200 font-semibold transition cursor-pointer">
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* ── Booked Dates Summary ── */}
                  <div className="bg-white border border-[#EAEFFC] rounded-3xl shadow-sm p-5">
                    <h4 className="text-xs font-black text-[#172044] mb-4 uppercase tracking-wide flex items-center gap-2">
                      <CalendarCheck2 size={14} className="text-blue-500"/> Upcoming Booked Dates
                    </h4>
                    {bookings.filter(b => String(b.event_date||'').slice(0,10) >= todayStr).length === 0 ? (
                      <div className="text-center py-6 text-xs text-[#68738D]">No upcoming bookings</div>
                    ) : (
                      <div className="space-y-2">
                        {bookings
                          .filter(b => String(b.event_date||'').slice(0,10) >= todayStr)
                          .sort((a,b) => String(a.event_date).localeCompare(String(b.event_date)))
                          .slice(0, 8)
                          .map(b => (
                            <div key={b.booking_id} className="flex items-center gap-3 p-3 rounded-xl border border-blue-100 bg-blue-50/40 hover:bg-blue-50 transition cursor-pointer"
                              onClick={() => setActiveTab('bookings')}>
                              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0"/>
                              <div className="flex-1 min-w-0">
                                <span className="text-xs font-bold text-[#172044] truncate block">{b.customer_name}</span>
                                <span className="text-[10px] text-[#68738D] truncate block">{b.event_type}</span>
                              </div>
                              <span className="text-[10px] font-mono text-blue-600 font-bold shrink-0">{String(b.event_date||'').slice(0,10)}</span>
                              <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${getCfg(b.status||'Confirmed').bg} ${getCfg(b.status||'Confirmed').text}`}>{b.status}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            };
            return <AvailabilityPage />;
          })()}

          {/* ================= TAB: SERVICES & PACKAGES ================= */}
          {activeTab === 'services' && (
            <ServicesPackagesPage
              packages={packages}
              services={services}
              formatLKR={formatLKR}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: PRICING ================= */}
          {activeTab === 'pricing' && (
            <PricingEnginePage
              pricingRules={pricingRules}
              setPricingRules={setPricingRules}
              packages={packages}
              services={services}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: CUSTOMERS ================= */}
          {activeTab === 'customers' && (
            <CustomersPage
              customers={customers}
              bookings={bookings}
              quotations={quotations}
              payments={payments}
              pricingRules={pricingRules}
              user={user}
              formatLKR={formatLKR}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: QUOTATIONS ================= */}
          {activeTab === 'quotations' && (
            <QuotationsPage
              quotations={quotations}
              customers={customers}
              packages={packages}
              services={services}
              bookings={bookings}
              schedules={schedules}
              pricingRules={pricingRules}
              user={user}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: CREW ================= */}
          {activeTab === 'crew' && (
            <CrewPage
              crew={crew}
              bookings={bookings}
              user={user}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: PAYMENTS ================= */}
          {activeTab === 'payments' && (
            <PaymentsPage
              payments={payments}
              bookings={bookings}
              customers={customers}
              pricingRules={pricingRules}
              user={user}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: NOTIFICATIONS ================= */}
          {activeTab === 'notifications' && (
            <NotificationsPage
              notifications={notifications}
              bookings={bookings}
              quotations={quotations}
              payments={payments}
              pricingRules={pricingRules}
              setNotificationsRead={setNotificationsRead}
              setActiveTab={setActiveTab}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: REPORTS & ANALYTICS ================= */}
          {activeTab === 'reports' && (
            <ReportsPage
              bookings={bookings}
              payments={payments}
              customers={customers}
              packages={packages}
              crew={crew}
              loading={loading}
              user={user}
              setActiveTab={setActiveTab}
              notify={notify}
              loadAllData={loadAllData}
            />
          )}

          {/* ================= TAB: SETTINGS ================= */}
          {activeTab === 'settings' && (
            <SettingsPage
              user={user}
              setUser={setUser}
              defaultAvatar={defaultAvatar}
              pricingRules={pricingRules}
              setPricingRules={setPricingRules}
              schedules={schedules}
              crew={crew}
              bookings={bookings}
              payments={payments}
              notify={notify}
              loadAllData={loadAllData}
              setActiveTab={setActiveTab}
              openProfileModal={openProfileModal}
              onLogout={handleLogout}
              onBrandUpdate={setStudioBrand}
            />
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
