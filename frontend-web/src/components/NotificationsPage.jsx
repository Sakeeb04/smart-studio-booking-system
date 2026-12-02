import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Settings,
  CheckCheck,
  Search,
  Filter,
  RotateCcw,
  Eye,
  CheckCircle2,
  Trash2,
  X,
  CalendarCheck2,
  FileSpreadsheet,
  CreditCard,
  UserCheck,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  Clock,
  Mail,
  MessageSquare
} from 'lucide-react';
import api from '../services/api';
import './NotificationsPage.css';

const STORAGE_KEYS = {
  readIds: 'studio_notif_read_v1',
  deletedIds: 'studio_notif_deleted_v1',
  settings: 'studio_notif_settings_v1'
};

const DEFAULT_SETTINGS = {
  // Booking Notifications
  newBooking: true,
  bookingConfirmation: true,
  bookingCancellation: true,
  upcomingEventReminders: true,
  // Quotation Notifications
  quotationSent: true,
  quotationAccepted: true,
  quotationDeclined: true,
  quotationExpiry: true,
  // Payment Notifications
  paymentReceived: true,
  outstandingPaymentReminder: true,
  paymentOverdue: true,
  // Crew Notifications
  crewAssignment: true,
  crewConflict: true,
  crewAvailabilityChanges: true,
  // Channels
  inApp: true,
  email: false,
  whatsapp: false
};

const loadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveJson = (key, val) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
};

const formatCurrencyLKR = (val) => `LKR ${Math.round(Number(val) || 0).toLocaleString('en-LK')}`;

const classifyDbNotification = (n) => {
  const txt = `${n.title || ''} ${n.message || ''} ${n.type || ''}`.toLowerCase();
  if (txt.includes('payment') || txt.includes('paid') || txt.includes('invoice') || txt.includes('balance')) {
    return 'Payments';
  }
  if (txt.includes('quote') || txt.includes('quotation')) {
    return 'Quotations';
  }
  if (txt.includes('crew') || txt.includes('photographer') || txt.includes('assign')) {
    return 'Crew';
  }
  if (txt.includes('booking') || txt.includes('shoot') || txt.includes('poruwa') || txt.includes('event') || n.type === 'confirmation') {
    return 'Bookings';
  }
  return 'System';
};

const getCategoryVisual = (category, subType = '') => {
  const low = `${category} ${subType}`.toLowerCase();
  if (low.includes('cancel') || low.includes('conflict') || low.includes('declined') || low.includes('overdue')) {
    return {
      icon: AlertTriangle,
      iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
      badge: 'bg-rose-50 text-rose-700 border-rose-200'
    };
  }
  switch (category) {
    case 'Bookings':
      return {
        icon: CalendarCheck2,
        iconBg: 'bg-[#F1EDFF] text-[#6C3BFF] border-[#DDD6FE]',
        badge: 'bg-[#F1EDFF] text-[#6C3BFF] border-[#DDD6FE]'
      };
    case 'Quotations':
      return {
        icon: FileSpreadsheet,
        iconBg: 'bg-blue-50 text-blue-600 border-blue-200',
        badge: 'bg-blue-50 text-blue-700 border-blue-200'
      };
    case 'Payments':
      return {
        icon: CreditCard,
        iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200'
      };
    case 'Crew':
      return {
        icon: UserCheck,
        iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
        badge: 'bg-amber-50 text-amber-700 border-amber-200'
      };
    default:
      return {
        icon: Sparkles,
        iconBg: 'bg-slate-100 text-slate-700 border-slate-200',
        badge: 'bg-slate-100 text-slate-700 border-slate-200'
      };
  }
};

export default function NotificationsPage({
  notifications = [],
  bookings = [],
  quotations = [],
  payments = [],
  pricingRules,
  setNotificationsRead,
  setActiveTab,
  notify,
  loadAllData
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [readIds, setReadIds] = useState(() => loadJson(STORAGE_KEYS.readIds, []));
  const [deletedIds, setDeletedIds] = useState(() => loadJson(STORAGE_KEYS.deletedIds, []));
  const [settings, setSettings] = useState(() => loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS));
  const [crewAssignments, setCrewAssignments] = useState([]);

  // Filters & Category Tabs
  const [activeCategory, setActiveCategory] = useState('All'); // All | Unread | Bookings | Quotations | Payments | Crew | System
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [readFilter, setReadFilter] = useState('All'); // All | Unread | Read
  const [dateFilter, setDateFilter] = useState('');

  // Modals / Drawers
  const [detailItemId, setDetailItemId] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/crew/assignments')
      .then((res) => {
        if (active) setCrewAssignments(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [bookings.length]);

  // Build unified, deduplicated notification feed from real PostgreSQL records
  const allNotifications = useMemo(() => {
    const items = [];
    const seenKeys = new Set();

    const pushUnique = (obj) => {
      if (deletedIds.includes(obj.id) || seenKeys.has(obj.dedupeKey)) return;
      seenKeys.add(obj.dedupeKey);
      items.push(obj);
    };

    // 1. Real DB notifications from GET /api/notifications
    notifications.forEach((n) => {
      const category = classifyDbNotification(n);
      const id = `db-${n.notification_id}`;
      const isRead = Boolean(n.is_read) || readIds.includes(id);
      const matchedBooking = bookings.find(
        (b) =>
          (n.message || '').toLowerCase().includes((b.customer_name || '').toLowerCase()) ||
          (n.message || '').includes(`#${b.booking_id}`)
      );

      pushUnique({
        id,
        dedupeKey: `db-${n.notification_id}`,
        dbId: n.notification_id,
        category,
        subType: n.type || 'System Alert',
        title: n.title,
        message: n.message,
        createdAt: n.created_at || todayStr,
        dateStr: n.created_at ? String(n.created_at).slice(0, 10) : todayStr,
        isRead,
        bookingId: matchedBooking?.booking_id || null,
        customerName: matchedBooking?.customer_name || null,
        quoteId: null,
        paymentId: null
      });
    });

    // 2. Booking events & Upcoming Shoot reminders (from DB bookings)
    bookings.forEach((b) => {
      const evDate = String(b.event_date || '').slice(0, 10);
      if (b.status === 'Cancelled' && settings.bookingCancellation) {
        const id = `bkg-cancel-${b.booking_id}`;
        pushUnique({
          id,
          dedupeKey: `bkg-cancel-${b.booking_id}`,
          category: 'Bookings',
          subType: 'Booking Cancelled',
          title: `Booking #BKG-${b.booking_id} Cancelled`,
          message: `${b.customer_name}'s ${b.event_type} on ${evDate} was marked as Cancelled.`,
          createdAt: b.created_at || evDate,
          dateStr: b.created_at ? String(b.created_at).slice(0, 10) : evDate,
          isRead: readIds.includes(id),
          bookingId: b.booking_id,
          customerName: b.customer_name
        });
      } else if (b.status === 'Confirmed' && settings.bookingConfirmation) {
        const id = `bkg-conf-${b.booking_id}`;
        pushUnique({
          id,
          dedupeKey: `bkg-conf-${b.booking_id}`,
          category: 'Bookings',
          subType: 'Booking Confirmed',
          title: `Booking Confirmed — ${b.customer_name}`,
          message: `#BKG-${b.booking_id} (${b.event_type}) at ${b.venue_address} is confirmed for ${evDate}.`,
          createdAt: b.created_at || evDate,
          dateStr: b.created_at ? String(b.created_at).slice(0, 10) : evDate,
          isRead: readIds.includes(id),
          bookingId: b.booking_id,
          customerName: b.customer_name
        });
      }

      if (evDate >= todayStr && b.status !== 'Cancelled' && settings.upcomingEventReminders) {
        const id = `bkg-rem-${b.booking_id}`;
        pushUnique({
          id,
          dedupeKey: `bkg-rem-${b.booking_id}`,
          category: 'Bookings',
          subType: 'Upcoming Event Reminder',
          title: `Upcoming Shoot: ${b.event_type}`,
          message: `Scheduled for ${evDate} (${b.start_time}–${b.end_time}) at ${b.venue_address} for ${b.customer_name}.`,
          createdAt: `${evDate}T08:00:00`,
          dateStr: evDate,
          isRead: readIds.includes(id),
          bookingId: b.booking_id,
          customerName: b.customer_name
        });
      }

      const bal = Number(b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.advance_paid || 0)));
      if (bal > 0 && b.status !== 'Cancelled' && settings.outstandingPaymentReminder) {
        const id = `pay-bal-${b.booking_id}`;
        pushUnique({
          id,
          dedupeKey: `pay-bal-${b.booking_id}`,
          category: 'Payments',
          subType: evDate < todayStr ? 'Payment Overdue' : 'Outstanding Balance Reminder',
          title: evDate < todayStr ? `Overdue Balance — ${b.customer_name}` : `Outstanding Balance Reminder`,
          message: `Booking #BKG-${b.booking_id} (${b.customer_name}) has ${formatCurrencyLKR(bal)} remaining balance.`,
          createdAt: b.created_at || evDate,
          dateStr: b.created_at ? String(b.created_at).slice(0, 10) : evDate,
          isRead: readIds.includes(id),
          bookingId: b.booking_id,
          customerName: b.customer_name
        });
      }
    });

    // 3. Quotation events (from DB quotations)
    quotations.forEach((q) => {
      const qDate = q.created_at ? String(q.created_at).slice(0, 10) : todayStr;
      if (q.status === 'Confirmed' && settings.quotationAccepted) {
        const id = `qt-acc-${q.quote_id}`;
        pushUnique({
          id,
          dedupeKey: `qt-acc-${q.quote_id}`,
          category: 'Quotations',
          subType: 'Quotation Accepted',
          title: `Quotation #Q-${q.quote_id} Accepted`,
          message: `${q.client_name} accepted quotation for ${q.event_type} (${formatCurrencyLKR(q.total_amount)}).`,
          createdAt: q.created_at || qDate,
          dateStr: qDate,
          isRead: readIds.includes(id),
          customerName: q.client_name,
          quoteId: q.quote_id
        });
      } else if (settings.quotationSent) {
        const id = `qt-sent-${q.quote_id}`;
        pushUnique({
          id,
          dedupeKey: `qt-sent-${q.quote_id}`,
          category: 'Quotations',
          subType: 'Quotation Sent',
          title: `Quotation #Q-${q.quote_id} Issued`,
          message: `Sent to ${q.client_name} (${q.client_phone}) — ${q.event_type} for ${formatCurrencyLKR(q.total_amount)}.`,
          createdAt: q.created_at || qDate,
          dateStr: qDate,
          isRead: readIds.includes(id),
          customerName: q.client_name,
          quoteId: q.quote_id
        });
      }
    });

    // 4. Payment received events (from DB payments)
    if (settings.paymentReceived) {
      payments.forEach((p) => {
        const b = bookings.find((bk) => bk.booking_id === p.booking_id);
        const id = `pay-rec-${p.payment_id}`;
        const pDate = p.payment_date ? String(p.payment_date).slice(0, 10) : todayStr;
        const isPartial = b && Number(b.balance_due) > 0;
        pushUnique({
          id,
          dedupeKey: `pay-rec-${p.payment_id}`,
          category: 'Payments',
          subType: isPartial ? 'Partial Payment Received' : 'Payment Completed',
          title: isPartial ? `Partial Payment Received (#PAY-${p.payment_id})` : `Payment Received (#PAY-${p.payment_id})`,
          message: `${formatCurrencyLKR(p.amount)} received via ${p.payment_method} for Booking #BKG-${p.booking_id}${
            b ? ` (${b.customer_name})` : ''
          }.`,
          createdAt: p.payment_date || pDate,
          dateStr: pDate,
          isRead: readIds.includes(id),
          bookingId: p.booking_id,
          customerName: b?.customer_name || null,
          paymentId: p.payment_id
        });
      });
    }

    // 5. Crew Assignments (from DB crew_assignments)
    if (settings.crewAssignment) {
      crewAssignments.forEach((a) => {
        const b = bookings.find((bk) => bk.booking_id === a.booking_id);
        const id = `crw-asg-${a.assignment_id}`;
        pushUnique({
          id,
          dedupeKey: `crw-asg-${a.assignment_id}`,
          category: 'Crew',
          subType: 'Crew Assigned',
          title: `Crew Assigned: ${a.crew_name || 'Staff'}`,
          message: `Assigned as ${a.assigned_role} to #BKG-${a.booking_id}${
            b ? ` (${b.customer_name})` : ''
          } on ${a.assignment_date}.`,
          createdAt: `${a.assignment_date}T09:00:00`,
          dateStr: String(a.assignment_date || todayStr).slice(0, 10),
          isRead: readIds.includes(id),
          bookingId: a.booking_id,
          customerName: b?.customer_name || null
        });
      });
    }

    // 6. System Configuration baseline item if pricingRules exists
    if (pricingRules) {
      const id = 'sys-pricing-active';
      pushUnique({
        id,
        dedupeKey: 'sys-pricing-active',
        category: 'System',
        subType: 'Configuration Active',
        title: 'Studio Pricing & Tax Engine Synchronized',
        message: `Active rate: ${formatCurrencyLKR(pricingRules.per_km_rate)}/km beyond ${pricingRules.free_travel_radius_km} km, VAT ${pricingRules.tax_percent}%.`,
        createdAt: `${todayStr}T07:00:00`,
        dateStr: todayStr,
        isRead: readIds.includes(id)
      });
    }

    return items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [
    notifications,
    bookings,
    quotations,
    payments,
    crewAssignments,
    pricingRules,
    readIds,
    deletedIds,
    settings,
    todayStr
  ]);

  // Summary Counts
  const counts = useMemo(() => {
    const total = allNotifications.length;
    const unread = allNotifications.filter((n) => !n.isRead).length;
    const bookingsCount = allNotifications.filter((n) => n.category === 'Bookings').length;
    const quotationsCount = allNotifications.filter((n) => n.category === 'Quotations').length;
    const paymentsCount = allNotifications.filter((n) => n.category === 'Payments').length;
    const crewCount = allNotifications.filter((n) => n.category === 'Crew').length;
    const systemCount = allNotifications.filter((n) => n.category === 'System').length;
    return {
      total,
      unread,
      Bookings: bookingsCount,
      Quotations: quotationsCount,
      Payments: paymentsCount,
      Crew: crewCount,
      System: systemCount
    };
  }, [allNotifications]);

  const uniqueSubTypes = useMemo(() => {
    const set = new Set(allNotifications.map((n) => n.subType).filter(Boolean));
    return Array.from(set);
  }, [allNotifications]);

  // Apply Category Tab + Search + Filters
  const filteredNotifications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allNotifications.filter((n) => {
      if (activeCategory === 'Unread' && n.isRead) return false;
      if (activeCategory !== 'All' && activeCategory !== 'Unread' && n.category !== activeCategory) {
        return false;
      }
      if (q) {
        const hay = `${n.title} ${n.message} ${n.customerName || ''} #BKG-${n.bookingId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (typeFilter !== 'All' && n.subType !== typeFilter) return false;
      if (readFilter === 'Unread' && n.isRead) return false;
      if (readFilter === 'Read' && !n.isRead) return false;
      if (dateFilter && n.dateStr !== dateFilter) return false;
      return true;
    });
  }, [allNotifications, activeCategory, searchTerm, typeFilter, readFilter, dateFilter]);

  const hasFilters = Boolean(searchTerm || typeFilter !== 'All' || readFilter !== 'All' || dateFilter);

  const clearFilters = () => {
    setSearchTerm('');
    setTypeFilter('All');
    setReadFilter('All');
    setDateFilter('');
  };

  // Actions
  const handleMarkAsRead = async (item) => {
    if (!readIds.includes(item.id)) {
      const next = [...readIds, item.id];
      setReadIds(next);
      saveJson(STORAGE_KEYS.readIds, next);
    }
    if (item.dbId) {
      try {
        await api.patch(`/notifications/${item.dbId}/read`);
        await loadAllData();
      } catch {
        // Already updated locally
      }
    }
    notify(`Marked "${item.title}" as read.`);
  };

  const handleMarkAllRead = async () => {
    const allIds = allNotifications.map((n) => n.id);
    setReadIds(allIds);
    saveJson(STORAGE_KEYS.readIds, allIds);
    if (setNotificationsRead) setNotificationsRead(true);

    const unreadDb = allNotifications.filter((n) => n.dbId && !n.isRead);
    if (unreadDb.length > 0) {
      try {
        await Promise.allSettled(unreadDb.map((n) => api.patch(`/notifications/${n.dbId}/read`)));
        await loadAllData();
      } catch {
        // Local read state updated
      }
    }
    notify('All notifications marked as read.');
  };

  const handleDeleteNotification = (item) => {
    const next = [...deletedIds, item.id];
    setDeletedIds(next);
    saveJson(STORAGE_KEYS.deletedIds, next);
    if (detailItemId === item.id) setDetailItemId(null);
    notify(
      item.dbId
        ? 'Notification dismissed (backend has no DELETE /api/notifications endpoint).'
        : 'Notification deleted.'
    );
  };

  const toggleSetting = (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    saveJson(STORAGE_KEYS.settings, next);
  };

  const detailItem = useMemo(
    () => (detailItemId ? allNotifications.find((n) => n.id === detailItemId) || null : null),
    [detailItemId, allNotifications]
  );

  return (
    <div className="ntf-page-scope space-y-5 ntf-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="ntf-surface-white ntf-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <Bell size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black ntf-text-main tracking-tight">Notifications</h2>
            <p className="text-xs ntf-text-muted mt-0.5">
              Monitor booking updates, payment alerts, customer activity, and system notifications.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="ntf-surface-lavender border px-4 py-2.5 rounded-xl text-xs font-bold ntf-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 cursor-pointer"
          >
            <Settings size={14} className="text-[#6C3BFF]" />
            <span>Notification Settings</span>
          </button>

          <button
            type="button"
            onClick={handleMarkAllRead}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <CheckCheck size={15} />
            <span>Mark All as Read</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Notifications', val: counts.total, sub: 'All studio activity alerts', icon: Bell, bg: 'bg-[#F1EDFF] text-[#6C3BFF]', cls: 'text-[#172044]', cat: 'All' },
          { label: 'Unread Notifications', val: counts.unread, sub: 'Requires admin review', icon: Clock, bg: 'bg-orange-50 text-orange-600', cls: 'text-orange-600', cat: 'Unread' },
          { label: 'Booking Alerts', val: counts.Bookings, sub: 'Confirmations & shoot reminders', icon: CalendarCheck2, bg: 'bg-blue-50 text-blue-600', cls: 'text-blue-600', cat: 'Bookings' },
          { label: 'Payment Alerts', val: counts.Payments, sub: 'Receipts & due balances', icon: CreditCard, bg: 'bg-emerald-50 text-emerald-600', cls: 'text-emerald-600', cat: 'Payments' }
        ].map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => setActiveCategory(c.cat)}
              className="ntf-surface-white ntf-card-shadow rounded-2xl border p-4 text-left hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold ntf-text-muted">{c.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${c.bg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black mt-2.5 ${c.cls}`}>{c.val}</div>
              <div className="text-[10px] ntf-text-muted mt-0.5">{c.sub}</div>
            </button>
          );
        })}
      </div>

      {/* ================= 5 & 10. CATEGORY TABS + SEARCH & FILTERS ================= */}
      <div className="ntf-surface-white ntf-card-shadow rounded-3xl border p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'All', label: 'All', count: counts.total },
              { id: 'Unread', label: 'Unread', count: counts.unread },
              { id: 'Bookings', label: 'Bookings', count: counts.Bookings },
              { id: 'Quotations', label: 'Quotations', count: counts.Quotations },
              { id: 'Payments', label: 'Payments', count: counts.Payments },
              { id: 'Crew', label: 'Crew', count: counts.Crew },
              { id: 'System', label: 'System', count: counts.System }
            ].map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                    active ? 'bg-[#6C3BFF] text-white shadow-xs' : 'ntf-surface-lavender ntf-text-muted hover:text-[#6C3BFF]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${active ? 'bg-white/20 text-white' : 'bg-white text-[#6C3BFF]'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] px-3 py-1.5 rounded-xl cursor-pointer">
              <RotateCcw size={12} /> Clear Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Search Notification..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="ntf-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>
          <div className="relative">
            <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="ntf-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs font-medium cursor-pointer"
            >
              <option value="All">All Notification Types</option>
              {uniqueSubTypes.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <select
            value={readFilter}
            onChange={(e) => setReadFilter(e.target.value)}
            className="ntf-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Read / Unread</option>
            <option value="Unread">Unread Only</option>
            <option value="Read">Read Only</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="ntf-input w-full border rounded-xl px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* ================= 6. NOTIFICATION LIST ================= */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="ntf-surface-white ntf-card-shadow rounded-3xl border py-14 text-center space-y-2">
            <Bell size={30} className="mx-auto text-[#C4B5FD]" />
            <p className="text-sm font-bold ntf-text-main">No notifications found</p>
            <p className="text-xs ntf-text-muted">You&apos;re all caught up or no alerts match the selected filter.</p>
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const vis = getCategoryVisual(item.category, item.subType);
            const Icon = vis.icon;
            return (
              <div
                key={item.id}
                onClick={() => {
                  setDetailItemId(item.id);
                  if (!item.isRead) handleMarkAsRead(item);
                }}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition cursor-pointer ${
                  item.isRead
                    ? 'ntf-surface-white hover:border-[#DDD6FE]'
                    : 'ntf-surface-lavender border-[#C4B5FD] shadow-sm'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${vis.iconBg}`}>
                    <Icon size={18} />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && <span className="w-2 h-2 rounded-full bg-[#6C3BFF] shrink-0" />}
                      <h4 className={`text-xs sm:text-sm ntf-text-main ${item.isRead ? 'font-bold' : 'font-black'}`}>
                        {item.title}
                      </h4>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${vis.badge}`}>
                        {item.subType}
                      </span>
                      <span className={`text-[10px] font-bold ${item.isRead ? 'text-slate-400' : 'text-[#6C3BFF]'}`}>
                        {item.isRead ? 'Read' : 'Unread'}
                      </span>
                    </div>

                    <p className="text-xs ntf-text-muted leading-relaxed">{item.message}</p>

                    <div className="flex flex-wrap items-center gap-3 text-[10px] ntf-text-muted pt-0.5">
                      <span className="font-mono">{item.createdAt ? new Date(item.createdAt).toLocaleString() : item.dateStr}</span>
                      {item.bookingId && (
                        <span className="font-mono font-bold text-[#6C3BFF]">Booking #BKG-{item.bookingId}</span>
                      )}
                      {item.customerName && (
                        <span>Client: <strong className="ntf-text-main">{item.customerName}</strong></span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setDetailItemId(item.id)}
                    title="View Details"
                    className="px-2.5 py-1.5 rounded-xl bg-[#F1EDFF] hover:bg-[#E4DBFF] text-[#6C3BFF] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Eye size={13} /> Details
                  </button>
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(item)}
                      title="Mark as Read"
                      className="p-2 rounded-xl ntf-surface-white border hover:text-emerald-600 hover:border-emerald-300 cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteNotification(item)}
                    title="Delete Notification"
                    className="p-2 rounded-xl ntf-surface-white border hover:text-rose-600 hover:border-rose-300 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ================= 8. NOTIFICATION DETAIL VIEW MODAL ================= */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDetailItemId(null)}>
          <div className="ntf-surface-white border rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-[#EAE8FB] pb-3">
              <div>
                <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold mb-1.5 ${getCategoryVisual(detailItem.category, detailItem.subType).badge}`}>
                  {detailItem.category} · {detailItem.subType}
                </span>
                <h3 className="text-base font-black ntf-text-main">{detailItem.title}</h3>
              </div>
              <button type="button" onClick={() => setDetailItemId(null)} className="ntf-text-muted cursor-pointer"><X size={18} /></button>
            </div>

            <p className="text-xs ntf-text-main leading-relaxed ntf-surface-lavender border rounded-2xl p-4">
              {detailItem.message}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="ntf-surface-lavender border rounded-xl p-3">
                <div className="text-[10px] ntf-text-muted uppercase font-bold">Date &amp; Time</div>
                <div className="font-mono font-semibold mt-0.5">{new Date(detailItem.createdAt).toLocaleString()}</div>
              </div>
              <div className="ntf-surface-lavender border rounded-xl p-3">
                <div className="text-[10px] ntf-text-muted uppercase font-bold">Related Customer</div>
                <div className="font-bold mt-0.5">{detailItem.customerName || 'Studio Admin'}</div>
              </div>
              {detailItem.bookingId && (
                <div className="ntf-surface-lavender border rounded-xl p-3">
                  <div className="text-[10px] ntf-text-muted uppercase font-bold">Related Booking</div>
                  <div className="font-mono font-black text-[#6C3BFF] mt-0.5">#BKG-{detailItem.bookingId}</div>
                </div>
              )}
              {(detailItem.quoteId || detailItem.paymentId) && (
                <div className="ntf-surface-lavender border rounded-xl p-3">
                  <div className="text-[10px] ntf-text-muted uppercase font-bold">
                    {detailItem.quoteId ? 'Related Quotation' : 'Related Payment'}
                  </div>
                  <div className="font-mono font-black text-[#6C3BFF] mt-0.5">
                    {detailItem.quoteId ? `#Q-${detailItem.quoteId}` : `#PAY-${detailItem.paymentId}`}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#EAE8FB]">
              {detailItem.category === 'Bookings' && (
                <button type="button" onClick={() => { setDetailItemId(null); setActiveTab('bookings'); }} className="bg-[#6C3BFF] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  View Booking <ArrowRight size={13} />
                </button>
              )}
              {detailItem.category === 'Quotations' && (
                <button type="button" onClick={() => { setDetailItemId(null); setActiveTab('quotations'); }} className="bg-[#6C3BFF] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  View Quotation <ArrowRight size={13} />
                </button>
              )}
              {detailItem.category === 'Payments' && (
                <button type="button" onClick={() => { setDetailItemId(null); setActiveTab('payments'); }} className="bg-[#6C3BFF] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  View Payment <ArrowRight size={13} />
                </button>
              )}
              {detailItem.category === 'Crew' && (
                <button type="button" onClick={() => { setDetailItemId(null); setActiveTab('crew'); }} className="bg-[#6C3BFF] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  View Crew Assignment <ArrowRight size={13} />
                </button>
              )}
              <button type="button" onClick={() => setDetailItemId(null)} className="ntf-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold ntf-text-muted cursor-pointer">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 9. NOTIFICATION SETTINGS MODAL ================= */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSettingsOpen(false)}>
          <div className="ntf-surface-white border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 ntf-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <div>
                <h3 className="text-base font-black ntf-text-main">Notification Settings</h3>
                <p className="text-[11px] ntf-text-muted">Enable or disable individual alert categories and delivery channels</p>
              </div>
              <button type="button" onClick={() => setSettingsOpen(false)} className="ntf-text-muted cursor-pointer"><X size={18} /></button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {[
                {
                  title: 'Booking Notifications',
                  items: [
                    ['newBooking', 'New Booking'],
                    ['bookingConfirmation', 'Booking Confirmation'],
                    ['bookingCancellation', 'Booking Cancellation'],
                    ['upcomingEventReminders', 'Upcoming Event Reminders']
                  ]
                },
                {
                  title: 'Quotation Notifications',
                  items: [
                    ['quotationSent', 'Quotation Sent'],
                    ['quotationAccepted', 'Quotation Accepted'],
                    ['quotationDeclined', 'Quotation Declined'],
                    ['quotationExpiry', 'Quotation Expiry']
                  ]
                },
                {
                  title: 'Payment Notifications',
                  items: [
                    ['paymentReceived', 'Payment Received'],
                    ['outstandingPaymentReminder', 'Outstanding Payment Reminder'],
                    ['paymentOverdue', 'Payment Overdue']
                  ]
                },
                {
                  title: 'Crew Notifications',
                  items: [
                    ['crewAssignment', 'Crew Assignment'],
                    ['crewConflict', 'Crew Conflict'],
                    ['crewAvailabilityChanges', 'Crew Availability Changes']
                  ]
                }
              ].map((group) => (
                <div key={group.title} className="ntf-surface-lavender border rounded-2xl p-4 space-y-2.5">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">{group.title}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {group.items.map(([key, label]) => (
                      <div key={key} className="ntf-surface-white border rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                        <span className="font-semibold ntf-text-main">{label}</span>
                        <button
                          type="button"
                          onClick={() => toggleSetting(key)}
                          className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${settings[key] ? 'bg-[#6C3BFF]' : 'bg-slate-300'}`}
                        >
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings[key] ? 'translate-x-4' : 'translate-x-0.5'}`} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Notification Channels */}
              <div className="ntf-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Notification Channels</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { key: 'inApp', label: 'In-App Notifications', icon: Bell, live: true },
                    { key: 'email', label: 'Email Alerts', icon: Mail, live: false },
                    { key: 'whatsapp', label: 'WhatsApp Alerts', icon: MessageSquare, live: false }
                  ].map((ch) => {
                    const Icon = ch.icon;
                    return (
                      <div key={ch.key} className="ntf-surface-white border rounded-xl p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon size={14} className="text-[#6C3BFF]" />
                          <div>
                            <div className="font-bold ntf-text-main">{ch.label}</div>
                            <div className="text-[9px] ntf-text-muted">
                              {ch.live ? 'Active (PostgreSQL + UI)' : 'No backend SMTP/WA API'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSetting(ch.key)}
                          className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${settings[ch.key] ? 'bg-[#6C3BFF]' : 'bg-slate-300'}`}
                        >
                          <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings[ch.key] ? 'translate-x-4' : 'translate-x-0.5'}`} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    notify('Notification preferences saved.');
                  }}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
