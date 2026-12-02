import React, { useState, useMemo } from 'react';
import {
  Users2,
  UserPlus,
  UserCheck,
  CalendarDays,
  Plus,
  Download,
  Search,
  Filter,
  RotateCcw,
  Eye,
  Edit3,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  FileText,
  CreditCard,
  Clock,
  Tag,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  MessageSquare,
  CalendarCheck2,
  Crown,
  Lock
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import './CustomersPage.css';

const STORAGE_KEYS = {
  tags: 'studio_crm_tags_v1',
  statuses: 'studio_crm_statuses_v1',
  notesLog: 'studio_crm_notes_v1'
};

const ALL_TAGS = [
  'VIP',
  'Regular',
  'New Customer',
  'Corporate',
  'Wedding Customer',
  'Returning Customer'
];

const CUSTOMER_STATUSES = ['Active', 'Inactive', 'VIP'];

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
    // Ignore storage errors
  }
};

const normalizePhone9 = (val) => String(val || '').replace(/\D/g, '').slice(-9);

const getTagStyle = (tag) => {
  switch (tag) {
    case 'VIP':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Returning Customer':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Wedding Customer':
      return 'bg-pink-50 text-pink-700 border-pink-200';
    case 'Corporate':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'New Customer':
      return 'bg-[#F1EDFF] text-[#6C3BFF] border-[#DDD6FE]';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getStatusBadge = (status) => {
  switch (status) {
    case 'VIP':
      return {
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'Inactive':
      return {
        bg: 'bg-slate-100 text-slate-600 border-slate-200',
        dot: 'bg-slate-400'
      };
    default:
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
  }
};

const getQuoteExpiryDate = (createdAt, holdHours = 48) => {
  if (!createdAt) return '-';
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return '-';
  const days = Math.max(7, Math.round(holdHours / 24));
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export default function CustomersPage({
  customers = [],
  bookings = [],
  quotations = [],
  payments = [],
  pricingRules,
  user,
  formatLKR,
  notify,
  loadAllData
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [thirtyDaysAgoStr] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });

  // Extended CRM metadata stored cleanly without breaking PostgreSQL Customer schema
  const [tagsMap, setTagsMap] = useState(() => loadJson(STORAGE_KEYS.tags, {}));
  const [statusMap, setStatusMap] = useState(() => loadJson(STORAGE_KEYS.statuses, {}));
  const [notesLogMap, setNotesLogMap] = useState(() => loadJson(STORAGE_KEYS.notesLog, {}));

  // Search & Filter states
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [regDateFilter, setRegDateFilter] = useState('');
  const [bookingHistFilter, setBookingHistFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Sorting & Pagination
  const [sortBy, setSortBy] = useState('customer_id');
  const [sortDir, setSortDir] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modals & Drawers
  const [profileCustomerId, setProfileCustomerId] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // overview | bookings | quotations | payments | timeline
  const [formMode, setFormMode] = useState(null); // null | 'add' | 'edit'
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    notes: '',
    status: 'Active',
    tags: ['New Customer']
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [newNoteText, setNewNoteText] = useState('');

  // Enrich every DB Customer with matched bookings, quotations, payments, tags, status & stats
  const enrichedCustomers = useMemo(() => {
    return customers.map((c) => {
      const cPhone9 = normalizePhone9(c.phone);
      const cEmail = (c.email || '').trim().toLowerCase();

      const custBookings = bookings.filter((b) => {
        if (b.customer_id && b.customer_id === c.customer_id) return true;
        if (cPhone9 && normalizePhone9(b.customer_phone) === cPhone9) return true;
        if (cEmail && (b.customer_email || '').trim().toLowerCase() === cEmail) return true;
        return false;
      });

      const custQuotes = quotations.filter((q) => {
        if (q.customer_id && q.customer_id === c.customer_id) return true;
        if (cPhone9 && normalizePhone9(q.client_phone) === cPhone9) return true;
        if (cEmail && (q.client_email || '').trim().toLowerCase() === cEmail) return true;
        return false;
      });

      const bookingIds = new Set(custBookings.map((b) => b.booking_id));
      const custPayments = payments.filter((p) => bookingIds.has(p.booking_id));

      const nonCancelled = custBookings.filter((b) => b.status !== 'Cancelled');
      const totalSpending = nonCancelled.reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0);
      const totalPaid = nonCancelled.reduce((sum, b) => sum + (Number(b.advance_paid) || 0), 0);
      const outstandingBalance = Math.max(0, totalSpending - totalPaid);

      const completedCount = custBookings.filter((b) => b.status === 'Completed').length;
      const cancelledCount = custBookings.filter((b) => b.status === 'Cancelled').length;
      const upcomingBookings = nonCancelled
        .filter((b) => String(b.event_date || '').slice(0, 10) >= todayStr)
        .sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)));

      const sortedByDateDesc = custBookings
        .slice()
        .sort((a, b) => String(b.event_date || '').localeCompare(String(a.event_date || '')));
      const lastBookingDate = sortedByDateDesc[0]?.event_date
        ? String(sortedByDateDesc[0].event_date).slice(0, 10)
        : '';

      // Derive smart default tags if admin hasn't customized tags yet
      let derivedTags = tagsMap[c.customer_id];
      if (!derivedTags) {
        const auto = [];
        if (totalSpending >= 400000 || c.pipeline_status === 'VIP') auto.push('VIP');
        if (custBookings.length >= 2) auto.push('Returning Customer');
        else if (custBookings.length <= 1) auto.push('New Customer');
        if (custBookings.some((b) => (b.event_type || '').toLowerCase().includes('poruwa') || (b.event_type || '').toLowerCase().includes('wedding'))) {
          auto.push('Wedding Customer');
        }
        if (custBookings.some((b) => (b.event_type || '').toLowerCase().includes('corporate'))) {
          auto.push('Corporate');
        }
        if (auto.length === 0) auto.push('Regular');
        derivedTags = auto;
      }

      const derivedStatus =
        statusMap[c.customer_id] ||
        (derivedTags.includes('VIP') ? 'VIP' : c.pipeline_status === 'Inactive' ? 'Inactive' : 'Active');

      const regDate = c.created_at ? String(c.created_at).slice(0, 10) : '';

      return {
        ...c,
        regDate,
        custBookings,
        custQuotes,
        custPayments,
        totalBookings: custBookings.length,
        completedCount,
        cancelledCount,
        upcomingBookings,
        upcomingCount: upcomingBookings.length,
        nextUpcomingEvent: upcomingBookings[0] || null,
        lastBookingDate,
        totalSpending,
        totalPaid,
        outstandingBalance,
        tags: derivedTags,
        crmStatus: derivedStatus
      };
    });
  }, [customers, bookings, quotations, payments, tagsMap, statusMap, todayStr]);

  // Summary Cards Metrics
  const summaryStats = useMemo(() => {
    const total = enrichedCustomers.length;
    const newCust = enrichedCustomers.filter(
      (c) => (c.regDate && c.regDate >= thirtyDaysAgoStr) || c.tags.includes('New Customer')
    ).length;
    const returningCust = enrichedCustomers.filter(
      (c) => c.totalBookings >= 2 || c.tags.includes('Returning Customer')
    ).length;
    const upcomingCust = enrichedCustomers.filter((c) => c.upcomingCount > 0).length;
    return { total, newCust, returningCust, upcomingCust };
  }, [enrichedCustomers, thirtyDaysAgoStr]);

  // Filtering + Sorting
  const filteredCustomers = useMemo(() => {
    const qName = searchName.trim().toLowerCase();
    const qPhone = searchPhone.trim().replace(/\s+/g, '');
    const qEmail = searchEmail.trim().toLowerCase();

    const list = enrichedCustomers.filter((c) => {
      if (qName && !(c.name || '').toLowerCase().includes(qName)) return false;
      if (qPhone && !(c.phone || '').replace(/\s+/g, '').includes(qPhone)) return false;
      if (qEmail && !(c.email || '').toLowerCase().includes(qEmail)) return false;
      if (typeFilter !== 'All' && !c.tags.includes(typeFilter)) return false;
      if (regDateFilter && c.regDate !== regDateFilter) return false;
      if (statusFilter !== 'All' && c.crmStatus !== statusFilter) return false;
      if (bookingHistFilter === 'has_bookings' && c.totalBookings === 0) return false;
      if (bookingHistFilter === 'returning' && c.totalBookings < 2) return false;
      if (bookingHistFilter === 'no_bookings' && c.totalBookings > 0) return false;
      if (bookingHistFilter === 'upcoming' && c.upcomingCount === 0) return false;
      return true;
    });

    list.sort((a, b) => {
      let va = a[sortBy];
      let vb = b[sortBy];
      if (typeof va === 'string' || typeof vb === 'string') {
        va = String(va || '').toLowerCase();
        vb = String(vb || '').toLowerCase();
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      va = Number(va) || 0;
      vb = Number(vb) || 0;
      return sortDir === 'asc' ? va - vb : vb - va;
    });

    return list;
  }, [
    enrichedCustomers,
    searchName,
    searchPhone,
    searchEmail,
    typeFilter,
    regDateFilter,
    bookingHistFilter,
    statusFilter,
    sortBy,
    sortDir
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCustomers = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredCustomers.slice(start, start + rowsPerPage);
  }, [filteredCustomers, safePage, rowsPerPage]);

  const hasActiveFilters = Boolean(
    searchName ||
      searchPhone ||
      searchEmail ||
      typeFilter !== 'All' ||
      regDateFilter ||
      bookingHistFilter !== 'All' ||
      statusFilter !== 'All'
  );

  const clearFilters = () => {
    setSearchName('');
    setSearchPhone('');
    setSearchEmail('');
    setTypeFilter('All');
    setRegDateFilter('');
    setBookingHistFilter('All');
    setStatusFilter('All');
    setCurrentPage(1);
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const profileCustomer = useMemo(
    () =>
      profileCustomerId
        ? enrichedCustomers.find((c) => c.customer_id === profileCustomerId) || null
        : null,
    [profileCustomerId, enrichedCustomers]
  );

  // Build chronological communication timeline for selected customer profile
  const profileTimeline = useMemo(() => {
    if (!profileCustomer) return [];
    const items = [];

    if (profileCustomer.created_at) {
      items.push({
        id: `reg-${profileCustomer.customer_id}`,
        date: profileCustomer.created_at,
        type: 'Customer Registration',
        desc: `${profileCustomer.name} registered in Smart Studio CRM (${profileCustomer.pipeline_status || 'Lead'}).`,
        color: 'bg-[#6C3BFF]'
      });
    }

    profileCustomer.custQuotes.forEach((q) => {
      items.push({
        id: `q-${q.quote_id}`,
        date: q.created_at || q.event_date,
        type: 'Quotation Sent',
        desc: `Quote #Q-${q.quote_id} (${q.event_type}) — ${formatLKR(q.total_amount)} [${q.status}]`,
        color: 'bg-blue-500'
      });
    });

    profileCustomer.custBookings.forEach((b) => {
      items.push({
        id: `bc-${b.booking_id}`,
        date: b.created_at || b.event_date,
        type: 'Booking Created',
        desc: `Booking #BKG-${b.booking_id} for ${b.event_type} on ${String(b.event_date).slice(0, 10)}.`,
        color: 'bg-indigo-500'
      });
      if (b.status === 'Confirmed') {
        items.push({
          id: `bconf-${b.booking_id}`,
          date: b.created_at || b.event_date,
          type: 'Booking Confirmed',
          desc: `Confirmed #BKG-${b.booking_id} at ${b.venue_address}.`,
          color: 'bg-emerald-500'
        });
      }
      if (b.status === 'Completed') {
        items.push({
          id: `bcomp-${b.booking_id}`,
          date: b.event_date,
          type: 'Event Completed',
          desc: `Completed ${b.event_type} (#BKG-${b.booking_id}).`,
          color: 'bg-purple-600'
        });
      }
    });

    profileCustomer.custPayments.forEach((p) => {
      items.push({
        id: `pay-${p.payment_id}`,
        date: p.payment_date,
        type: 'Payment Received',
        desc: `${formatLKR(p.amount)} received (${p.payment_type} via ${p.payment_method}).`,
        color: 'bg-emerald-600'
      });
    });

    const customerNotes = notesLogMap[profileCustomer.customer_id] || [];
    customerNotes.forEach((n) => {
      items.push({
        id: `note-${n.id}`,
        date: n.date,
        type: 'Admin Note',
        desc: `${n.text} — by ${n.author}`,
        color: 'bg-amber-500'
      });
    });

    return items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  }, [profileCustomer, notesLogMap, formatLKR]);

  // ---------------- ADD / EDIT CUSTOMER HANDLERS ----------------
  const openAddModal = () => {
    setFormMode('add');
    setEditingCustomerId(null);
    setFormState({
      name: '',
      phone: '',
      email: '',
      address: '',
      city: '',
      notes: '',
      status: 'Active',
      tags: ['New Customer']
    });
    setFormError('');
  };

  const openEditModal = (c) => {
    const parts = (c.address || '').split(',').map((p) => p.trim());
    setFormMode('edit');
    setEditingCustomerId(c.customer_id);
    setFormState({
      name: c.name || '',
      phone: (c.phone || '').replace(/\D/g, '').slice(-10),
      email: c.email || '',
      address: parts[0] || '',
      city: parts.slice(1).join(', '),
      notes: c.notes || '',
      status: c.crmStatus || 'Active',
      tags: c.tags || ['Regular']
    });
    setFormError('');
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    if (saving) return;
    setFormError('');

    const cleanName = formState.name.trim();
    const cleanPhone = formState.phone.replace(/\D/g, '');
    const cleanEmail = formState.email.trim();
    const combinedAddress = [formState.address.trim(), formState.city.trim()].filter(Boolean).join(', ');

    if (!cleanName) return setFormError('Full Name is required.');
    if (cleanPhone.length < 9 || cleanPhone.length > 10) {
      return setFormError('Please enter a valid 10-digit Sri Lankan phone number.');
    }

    // Duplicate prevention
    const phone9 = cleanPhone.slice(-9);
    const dupPhone = customers.find(
      (c) =>
        normalizePhone9(c.phone) === phone9 &&
        (formMode === 'add' || c.customer_id !== editingCustomerId)
    );
    if (dupPhone) {
      return setFormError(`Duplicate customer: ${dupPhone.name} already uses phone ${dupPhone.phone}.`);
    }

    if (cleanEmail) {
      const dupEmail = customers.find(
        (c) =>
          (c.email || '').trim().toLowerCase() === cleanEmail.toLowerCase() &&
          (formMode === 'add' || c.customer_id !== editingCustomerId)
      );
      if (dupEmail) {
        return setFormError(`Duplicate email: ${dupEmail.name} already uses ${cleanEmail}.`);
      }
    }

    const pipelineVal =
      formState.status === 'VIP'
        ? 'VIP'
        : formState.status === 'Inactive'
        ? 'Inactive'
        : 'Confirmed';

    const payload = {
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail || null,
      address: combinedAddress || null,
      pipeline_status: pipelineVal,
      notes: formState.notes.trim() || null
    };

    setSaving(true);
    try {
      let savedCust;
      if (formMode === 'add') {
        const res = await api.post('/customers', payload);
        savedCust = res.data;
        notify(`Customer "${cleanName}" added to CRM!`);
      } else {
        const res = await api.put(`/customers/${editingCustomerId}`, payload);
        savedCust = res.data;
        notify(`Customer "${cleanName}" updated!`);
      }

      if (savedCust?.customer_id) {
        const nextTags = { ...tagsMap, [savedCust.customer_id]: formState.tags };
        const nextStatuses = { ...statusMap, [savedCust.customer_id]: formState.status };
        setTagsMap(nextTags);
        setStatusMap(nextStatuses);
        saveJson(STORAGE_KEYS.tags, nextTags);
        saveJson(STORAGE_KEYS.statuses, nextStatuses);
      }

      await loadAllData();
      setFormMode(null);
      setEditingCustomerId(null);
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save customer record.');
    } finally {
      setSaving(false);
    }
  };

  // Tag & Status updates inside Profile Drawer
  const handleToggleTag = (custId, tag) => {
    const current = enrichedCustomers.find((c) => c.customer_id === custId)?.tags || [];
    const exists = current.includes(tag);
    const updated = exists ? current.filter((t) => t !== tag) : [...current, tag];
    const next = { ...tagsMap, [custId]: updated };
    setTagsMap(next);
    saveJson(STORAGE_KEYS.tags, next);
    notify(`Tags updated for customer #${custId}.`);
  };

  const handleChangeCustomerStatus = async (cust, nextStatus) => {
    const nextStatuses = { ...statusMap, [cust.customer_id]: nextStatus };
    setStatusMap(nextStatuses);
    saveJson(STORAGE_KEYS.statuses, nextStatuses);

    try {
      await api.put(`/customers/${cust.customer_id}`, {
        name: cust.name,
        phone: cust.phone,
        email: cust.email || null,
        address: cust.address || null,
        pipeline_status: nextStatus === 'Active' ? 'Confirmed' : nextStatus,
        notes: cust.notes || null
      });
      await loadAllData();
      notify(`Customer status set to ${nextStatus}.`);
    } catch {
      notify(`Updated local CRM status to ${nextStatus}.`);
    }
  };

  // Internal Notes handler
  const handleAddInternalNote = async (e) => {
    e.preventDefault();
    if (!profileCustomer || !newNoteText.trim()) return;
    const text = newNoteText.trim();
    const entry = {
      id: Date.now(),
      text,
      author: user?.full_name || 'Super Admin',
      date: new Date().toISOString()
    };
    const existing = notesLogMap[profileCustomer.customer_id] || [];
    const nextMap = {
      ...notesLogMap,
      [profileCustomer.customer_id]: [entry, ...existing]
    };
    setNotesLogMap(nextMap);
    saveJson(STORAGE_KEYS.notesLog, nextMap);
    setNewNoteText('');

    try {
      await api.put(`/customers/${profileCustomer.customer_id}`, {
        name: profileCustomer.name,
        phone: profileCustomer.phone,
        email: profileCustomer.email || null,
        address: profileCustomer.address || null,
        pipeline_status: profileCustomer.pipeline_status || 'Confirmed',
        notes: text
      });
      await loadAllData();
    } catch {
      // Kept in local notes log
    }
    notify('Internal note added.');
  };

  // Safe Delete Customer (preserves historical bookings & quotations)
  const handleConfirmDelete = async () => {
    if (!deleteTarget || saving) return;
    if (deleteTarget.totalBookings > 0 || deleteTarget.custQuotes.length > 0) {
      notify(
        `Cannot delete "${deleteTarget.name}" because ${deleteTarget.totalBookings} booking(s) and ${deleteTarget.custQuotes.length} quotation(s) exist. Set status to Inactive instead.`
      );
      setDeleteTarget(null);
      return;
    }

    setSaving(true);
    try {
      await api.delete(`/customers/${deleteTarget.customer_id}`);
      if (profileCustomerId === deleteTarget.customer_id) setProfileCustomerId(null);
      await loadAllData();
      notify(`Customer "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to delete customer.');
    } finally {
      setSaving(false);
    }
  };

  // Export CSV / PDF
  const handleExportCSV = () => {
    setExportMenuOpen(false);
    const headers = [
      'Customer ID',
      'Customer Name',
      'Phone Number',
      'Email',
      'Address',
      'Total Bookings',
      'Total Spending (LKR)',
      'Last Booking Date',
      'Upcoming Event',
      'Status',
      'Tags'
    ];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredCustomers.map((c) =>
      [
        `#CUS-${c.customer_id}`,
        c.name,
        c.phone,
        c.email || '',
        c.address || '',
        c.totalBookings,
        c.totalSpending,
        c.lastBookingDate || '-',
        c.nextUpcomingEvent ? `${c.nextUpcomingEvent.event_type} (${c.nextUpcomingEvent.event_date})` : 'None',
        c.crmStatus,
        c.tags.join('; ')
      ]
        .map(esc)
        .join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartStudio_Customers_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredCustomers.length} customer(s) to CSV.`);
  };

  const handleExportPDF = () => {
    setExportMenuOpen(false);
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFillColor(108, 59, 255);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('SMART STUDIO — CUSTOMERS & CRM REPORT', 14, 13);

    autoTable(doc, {
      startY: 26,
      head: [['ID', 'Customer Name', 'Phone', 'Email', 'Bookings', 'Total Spending', 'Last Booking', 'Upcoming Event', 'Status']],
      body: filteredCustomers.map((c) => [
        `#CUS-${c.customer_id}`,
        c.name,
        c.phone,
        c.email || '-',
        String(c.totalBookings),
        formatLKR(c.totalSpending),
        c.lastBookingDate || '-',
        c.nextUpcomingEvent ? String(c.nextUpcomingEvent.event_date).slice(0, 10) : 'None',
        c.crmStatus
      ]),
      theme: 'striped',
      headStyles: { fillColor: [108, 59, 255], textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7, textColor: [23, 32, 68] }
    });
    doc.save(`SmartStudio_Customers_${todayStr}.pdf`);
    notify(`Exported ${filteredCustomers.length} customer(s) to PDF.`);
  };

  return (
    <div className="crm-page-scope space-y-5 crm-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="crm-surface-white crm-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <Users2 size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black crm-text-main tracking-tight">Customers &amp; CRM</h2>
            <p className="text-xs crm-text-muted mt-0.5">
              Manage customer profiles, communication history, bookings, quotations, and relationships.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((o) => !o)}
              className="crm-surface-lavender border px-4 py-2.5 rounded-xl text-xs font-bold crm-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download size={14} className="text-[#6C3BFF]" />
              <span>Export Customers</span>
            </button>
            {exportMenuOpen && (
              <div
                className="crm-surface-white absolute right-0 mt-2 w-44 rounded-2xl border shadow-xl z-30 py-1.5"
                onMouseLeave={() => setExportMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full text-left px-4 py-2 text-xs font-semibold crm-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer"
                >
                  <FileText size={13} /> Export CSV (.csv)
                </button>
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="w-full text-left px-4 py-2 text-xs font-semibold crm-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer"
                >
                  <Download size={13} /> Export PDF (.pdf)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Total Customers',
            value: summaryStats.total,
            sub: 'All CRM profiles in PostgreSQL',
            icon: Users2,
            bg: 'bg-[#F1EDFF] text-[#6C3BFF]',
            num: 'text-[#172044]',
            onClick: clearFilters
          },
          {
            label: 'New Customers',
            value: summaryStats.newCust,
            sub: 'Recent leads & first-time clients',
            icon: UserPlus,
            bg: 'bg-blue-50 text-blue-600',
            num: 'text-blue-600',
            onClick: () => { setTypeFilter('New Customer'); setCurrentPage(1); }
          },
          {
            label: 'Returning Customers',
            value: summaryStats.returningCust,
            sub: 'Clients with 2+ studio bookings',
            icon: UserCheck,
            bg: 'bg-emerald-50 text-emerald-600',
            num: 'text-emerald-600',
            onClick: () => { setBookingHistFilter('returning'); setCurrentPage(1); }
          },
          {
            label: 'Customers with Upcoming Events',
            value: summaryStats.upcomingCust,
            sub: 'Active shoots scheduled ahead',
            icon: CalendarDays,
            bg: 'bg-amber-50 text-amber-600',
            num: 'text-amber-600',
            onClick: () => { setBookingHistFilter('upcoming'); setCurrentPage(1); }
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="crm-surface-white crm-card-shadow rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold crm-text-muted">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.bg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black mt-2.5 ${card.num}`}>{card.value}</div>
              <div className="text-[10px] crm-text-muted mt-0.5">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* ================= 5. SEARCH & FILTERS ================= */}
      <div className="crm-surface-white crm-card-shadow rounded-3xl border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold crm-text-main">
            <Filter size={14} className="text-[#6C3BFF]" />
            <span>Search &amp; Filter Customers</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] hover:bg-[#E4DBFF] px-3 py-1 rounded-lg cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Search Customer Name"
              value={searchName}
              onChange={(e) => { setSearchName(e.target.value); setCurrentPage(1); }}
              className="crm-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>

          <div className="relative">
            <Phone size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Search Phone Number"
              value={searchPhone}
              onChange={(e) => { setSearchPhone(e.target.value); setCurrentPage(1); }}
              className="crm-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs font-mono"
            />
          </div>

          <div className="relative">
            <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Search Email"
              value={searchEmail}
              onChange={(e) => { setSearchEmail(e.target.value); setCurrentPage(1); }}
              className="crm-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }}
            className="crm-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Customer Types</option>
            {ALL_TAGS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <input
            type="date"
            title="Filter by Registration Date"
            value={regDateFilter}
            onChange={(e) => { setRegDateFilter(e.target.value); setCurrentPage(1); }}
            className="crm-input w-full border rounded-xl px-3 py-2 text-xs"
          />

          <select
            value={bookingHistFilter}
            onChange={(e) => { setBookingHistFilter(e.target.value); setCurrentPage(1); }}
            className="crm-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Booking History</option>
            <option value="has_bookings">Has Bookings</option>
            <option value="returning">Returning (2+ Bookings)</option>
            <option value="upcoming">Has Upcoming Event</option>
            <option value="no_bookings">No Bookings Yet</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="crm-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Statuses</option>
            {CUSTOMER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ================= 6. CUSTOMER LIST TABLE ================= */}
      <div className="crm-surface-white crm-card-shadow rounded-3xl border overflow-hidden">
        <div className="crm-table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1080px]">
            <thead className="crm-surface-lavender border-b border-[#EAE8FB]">
              <tr>
                {[
                  { label: 'Customer ID', key: 'customer_id' },
                  { label: 'Customer Name', key: 'name' },
                  { label: 'Phone Number', key: null },
                  { label: 'Email', key: null },
                  { label: 'Total Bookings', key: 'totalBookings' },
                  { label: 'Total Spending (LKR)', key: 'totalSpending' },
                  { label: 'Last Booking Date', key: 'lastBookingDate' },
                  { label: 'Upcoming Event', key: null },
                  { label: 'Customer Status', key: null },
                  { label: 'Actions', key: null }
                ].map((col, idx) => (
                  <th
                    key={col.label}
                    className={`py-3.5 px-3 text-[11px] font-bold uppercase tracking-wide crm-text-muted whitespace-nowrap ${
                      idx === 9 ? 'text-right pr-4' : ''
                    }`}
                  >
                    {col.key ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-[#6C3BFF] cursor-pointer"
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown size={11} />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EFFB]">
              {paginatedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center">
                    <Users2 size={28} className="mx-auto text-[#B8AAF7] mb-2" />
                    <p className="text-sm font-bold crm-text-main">No matching customers found</p>
                    <p className="text-xs crm-text-muted">
                      Adjust filters or click &quot;Add Customer&quot; to register a client.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedCustomers.map((c) => {
                  const st = getStatusBadge(c.crmStatus);
                  return (
                    <tr
                      key={c.customer_id}
                      onClick={() => {
                        setProfileCustomerId(c.customer_id);
                        setProfileTab('overview');
                      }}
                      className="hover:bg-[#F8F7FF] transition cursor-pointer"
                    >
                      <td className="py-3.5 px-3 font-mono font-bold text-[#6C3BFF] whitespace-nowrap">
                        #CUS-{c.customer_id}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#F1EDFF] text-[#6C3BFF] font-black text-xs flex items-center justify-center shrink-0">
                            {(c.name || 'C').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold crm-text-main flex items-center gap-1.5">
                              <span>{c.name}</span>
                              {c.crmStatus === 'VIP' && <Crown size={12} className="text-amber-500" />}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-0.5">
                              {c.tags.slice(0, 2).map((t) => (
                                <span
                                  key={t}
                                  className={`px-1.5 py-0.2 rounded-md border text-[9px] font-bold ${getTagStyle(t)}`}
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono crm-text-main whitespace-nowrap">{c.phone}</td>
                      <td className="py-3.5 px-3 crm-text-muted max-w-[160px] truncate">
                        {c.email || '—'}
                      </td>
                      <td className="py-3.5 px-3 font-bold crm-text-main">{c.totalBookings}</td>
                      <td className="py-3.5 px-3 font-bold text-[#172044] font-mono whitespace-nowrap">
                        {formatLKR(c.totalSpending)}
                      </td>
                      <td className="py-3.5 px-3 font-mono crm-text-muted whitespace-nowrap">
                        {c.lastBookingDate || '—'}
                      </td>
                      <td className="py-3.5 px-3 max-w-[165px]">
                        {c.nextUpcomingEvent ? (
                          <div>
                            <div className="text-[11px] font-bold text-[#6C3BFF] truncate">
                              {c.nextUpcomingEvent.event_type}
                            </div>
                            <div className="text-[10px] font-mono crm-text-muted">
                              {String(c.nextUpcomingEvent.event_date).slice(0, 10)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] crm-text-muted">None scheduled</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold ${st.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {c.crmStatus}
                        </span>
                      </td>
                      <td
                        className="py-3.5 px-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setProfileCustomerId(c.customer_id);
                              setProfileTab('overview');
                            }}
                            title="View Profile"
                            className="p-1.5 rounded-lg crm-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            title="Edit Customer"
                            className="p-1.5 rounded-lg crm-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete Customer"
                            className="p-1.5 rounded-lg crm-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Rows per page */}
        <div className="crm-surface-lavender border-t border-[#EAE8FB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 crm-text-muted">
            <span>
              Showing{' '}
              <strong className="crm-text-main">
                {filteredCustomers.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1}
              </strong>
              –
              <strong className="crm-text-main">
                {Math.min(safePage * rowsPerPage, filteredCustomers.length)}
              </strong>{' '}
              of <strong className="crm-text-main">{filteredCustomers.length}</strong> customers
            </span>
            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                className="crm-input border rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer"
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="crm-surface-white border rounded-xl px-2.5 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  pageNum === safePage
                    ? 'bg-[#6C3BFF] text-white shadow-sm'
                    : 'crm-surface-white border crm-text-muted'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="crm-surface-white border rounded-xl px-2.5 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= 7, 9, 10. CUSTOMER PROFILE DETAIL DRAWER ================= */}
      {profileCustomer && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
          onClick={() => setProfileCustomerId(null)}
        >
          <div
            className="crm-surface-white w-full max-w-3xl h-full overflow-y-auto shadow-2xl border-l border-[#EAE8FB] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="sticky top-0 crm-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white font-black text-base flex items-center justify-center">
                  {(profileCustomer.name || 'C').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black crm-text-main">{profileCustomer.name}</h3>
                    <span className="font-mono text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] px-2 py-0.5 rounded-lg">
                      #CUS-{profileCustomer.customer_id}
                    </span>
                  </div>
                  <p className="text-[11px] crm-text-muted">
                    Registered {profileCustomer.regDate || 'N/A'} · {profileCustomer.phone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={profileCustomer.crmStatus}
                  onChange={(e) => handleChangeCustomerStatus(profileCustomer, e.target.value)}
                  className="crm-input border rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                >
                  {CUSTOMER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      Status: {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => openEditModal(profileCustomer)}
                  className="px-3 py-1.5 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] text-xs font-bold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setProfileCustomerId(null)}
                  className="p-1.5 rounded-xl crm-text-muted hover:text-[#6C3BFF] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Profile Sub-Navigation */}
            <div className="px-6 pt-3 pb-2 border-b border-[#EAE8FB] crm-surface-lavender flex flex-wrap gap-1.5">
              {[
                { id: 'overview', label: 'Overview & Notes' },
                { id: 'bookings', label: `Bookings (${profileCustomer.custBookings.length})` },
                { id: 'quotations', label: `Quotations (${profileCustomer.custQuotes.length})` },
                { id: 'payments', label: `Payments (${profileCustomer.custPayments.length})` },
                { id: 'timeline', label: 'Communication Timeline' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setProfileTab(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    profileTab === t.id
                      ? 'bg-[#6C3BFF] text-white shadow-xs'
                      : 'crm-text-muted hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-5 flex-1">
              {/* Customer Statistics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  ['Total Bookings', profileCustomer.totalBookings, 'text-[#172044]'],
                  ['Completed', profileCustomer.completedCount, 'text-purple-600'],
                  ['Upcoming', profileCustomer.upcomingCount, 'text-emerald-600'],
                  ['Cancelled', profileCustomer.cancelledCount, 'text-slate-500'],
                  ['Total Spending', formatLKR(profileCustomer.totalSpending), 'text-[#6C3BFF]']
                ].map(([lbl, val, cls]) => (
                  <div key={lbl} className="crm-surface-lavender border rounded-2xl p-3">
                    <div className="text-[10px] font-bold uppercase crm-text-muted">{lbl}</div>
                    <div className={`text-sm font-black mt-1 ${cls}`}>{val}</div>
                  </div>
                ))}
              </div>

              {profileTab === 'overview' && (
                <div className="space-y-5">
                  {/* Personal Information */}
                  <div className="crm-surface-lavender border rounded-2xl p-4 space-y-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                      Personal Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <Users2 size={14} className="text-[#6C3BFF]" />
                        <span className="crm-text-muted">Name:</span>
                        <strong className="crm-text-main">{profileCustomer.name}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-[#6C3BFF]" />
                        <span className="crm-text-muted">Phone:</span>
                        <strong className="font-mono crm-text-main">{profileCustomer.phone}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail size={14} className="text-[#6C3BFF]" />
                        <span className="crm-text-muted">Email:</span>
                        <strong className="crm-text-main">{profileCustomer.email || '—'}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-[#6C3BFF]" />
                        <span className="crm-text-muted">Address:</span>
                        <strong className="crm-text-main">{profileCustomer.address || '—'}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-[#6C3BFF]" />
                        <span className="crm-text-muted">Created:</span>
                        <strong className="font-mono crm-text-main">{profileCustomer.regDate || '—'}</strong>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText size={14} className="text-[#6C3BFF]" />
                        <span className="crm-text-muted">Customer ID:</span>
                        <strong className="font-mono text-[#6C3BFF]">#CUS-{profileCustomer.customer_id}</strong>
                      </div>
                    </div>
                  </div>

                  {/* 9. Customer Tags */}
                  <div className="crm-surface-lavender border rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                        <Tag size={13} /> Customer Tags
                      </h4>
                      <span className="text-[10px] crm-text-muted">Click tag to add or remove</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ALL_TAGS.map((tag) => {
                        const active = profileCustomer.tags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleTag(profileCustomer.customer_id, tag)}
                            className={`px-3 py-1 rounded-full border text-[11px] font-bold cursor-pointer transition ${
                              active
                                ? getTagStyle(tag)
                                : 'crm-surface-white crm-text-muted border-[#E2E0F5] opacity-65 hover:opacity-100'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 10. Internal Customer Notes */}
                  <div className="crm-surface-lavender border rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                        <MessageSquare size={13} /> Internal Customer Notes
                      </h4>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                        <Lock size={10} /> Private from Customer
                      </span>
                    </div>

                    <form onSubmit={handleAddInternalNote} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Write internal admin note..."
                        value={newNoteText}
                        onChange={(e) => setNewNoteText(e.target.value)}
                        className="crm-input flex-1 border rounded-xl px-3 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Add Note
                      </button>
                    </form>

                    <div className="space-y-2">
                      {(notesLogMap[profileCustomer.customer_id] || []).map((n) => (
                        <div key={n.id} className="crm-surface-white border rounded-xl p-3 text-xs space-y-1">
                          <p className="crm-text-main font-medium">{n.text}</p>
                          <div className="text-[10px] crm-text-muted flex justify-between">
                            <span>By: {n.author}</span>
                            <span>{new Date(n.date).toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                      {profileCustomer.notes && (
                        <div className="crm-surface-white border rounded-xl p-3 text-xs">
                          <div className="text-[10px] font-bold text-[#6C3BFF] uppercase mb-0.5">
                            Saved DB Note
                          </div>
                          <p className="crm-text-main">{profileCustomer.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Booking History Tab */}
              {profileTab === 'bookings' && (
                <div className="crm-surface-lavender border rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <CalendarCheck2 size={14} /> Booking History
                  </h4>
                  {profileCustomer.custBookings.length === 0 ? (
                    <p className="text-xs crm-text-muted py-6 text-center">No bookings recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#EAE8FB] crm-text-muted text-[10px] uppercase">
                            <th className="py-2 pr-3">Booking ID</th>
                            <th className="py-2 pr-3">Event Category</th>
                            <th className="py-2 pr-3">Event Date</th>
                            <th className="py-2 pr-3">Package</th>
                            <th className="py-2 pr-3">Total Price</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAE8FB]">
                          {profileCustomer.custBookings.map((b) => (
                            <tr key={b.booking_id}>
                              <td className="py-2.5 pr-3 font-mono font-bold text-[#6C3BFF]">#BKG-{b.booking_id}</td>
                              <td className="py-2.5 pr-3 crm-text-main font-semibold">{b.event_type}</td>
                              <td className="py-2.5 pr-3 font-mono crm-text-muted">{String(b.event_date).slice(0, 10)}</td>
                              <td className="py-2.5 pr-3 crm-text-muted max-w-[160px] truncate">{b.selected_services || '-'}</td>
                              <td className="py-2.5 pr-3 font-bold crm-text-main">{formatLKR(b.total_amount)}</td>
                              <td className="py-2.5">
                                <span className="px-2 py-0.5 rounded-full bg-white border border-[#EAE8FB] text-[10px] font-bold">
                                  {b.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Quotation History Tab */}
              {profileTab === 'quotations' && (
                <div className="crm-surface-lavender border rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <FileText size={14} /> Quotation History
                  </h4>
                  {profileCustomer.custQuotes.length === 0 ? (
                    <p className="text-xs crm-text-muted py-6 text-center">No quotations recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#EAE8FB] crm-text-muted text-[10px] uppercase">
                            <th className="py-2 pr-3">Quotation ID</th>
                            <th className="py-2 pr-3">Quotation Date</th>
                            <th className="py-2 pr-3">Amount</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2">Expiry Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EAE8FB]">
                          {profileCustomer.custQuotes.map((q) => (
                            <tr key={q.quote_id}>
                              <td className="py-2.5 pr-3 font-mono font-bold text-[#6C3BFF]">#Q-{q.quote_id}</td>
                              <td className="py-2.5 pr-3 font-mono crm-text-muted">
                                {q.created_at ? String(q.created_at).slice(0, 10) : '-'}
                              </td>
                              <td className="py-2.5 pr-3 font-bold crm-text-main">{formatLKR(q.total_amount)}</td>
                              <td className="py-2.5 pr-3">
                                <span className="px-2 py-0.5 rounded-full bg-white border border-[#EAE8FB] text-[10px] font-bold">
                                  {q.status}
                                </span>
                              </td>
                              <td className="py-2.5 font-mono crm-text-muted">
                                {getQuoteExpiryDate(q.created_at, pricingRules?.tentative_hold_hours)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Payments Tab */}
              {profileTab === 'payments' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="crm-surface-lavender border rounded-2xl p-3.5">
                      <div className="text-[10px] font-bold uppercase crm-text-muted">Total Amount</div>
                      <div className="text-sm font-black crm-text-main mt-1">
                        {formatLKR(profileCustomer.totalSpending)}
                      </div>
                    </div>
                    <div className="crm-surface-lavender border rounded-2xl p-3.5">
                      <div className="text-[10px] font-bold uppercase crm-text-muted">Paid Amount</div>
                      <div className="text-sm font-black text-emerald-600 mt-1">
                        {formatLKR(profileCustomer.totalPaid)}
                      </div>
                    </div>
                    <div className="crm-surface-lavender border rounded-2xl p-3.5">
                      <div className="text-[10px] font-bold uppercase crm-text-muted">Outstanding</div>
                      <div className="text-sm font-black text-rose-600 mt-1">
                        {formatLKR(profileCustomer.outstandingBalance)}
                      </div>
                    </div>
                  </div>

                  <div className="crm-surface-lavender border rounded-2xl p-4 space-y-2.5">
                    <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                      <CreditCard size={14} /> Payment History
                    </h4>
                    {profileCustomer.custPayments.length === 0 ? (
                      <p className="text-xs crm-text-muted py-4 text-center">No payments recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {profileCustomer.custPayments.map((p) => (
                          <div key={p.payment_id} className="crm-surface-white border rounded-xl p-3 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-bold crm-text-main">{p.payment_type}</span>
                              <span className="crm-text-muted ml-2">({p.payment_method})</span>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-emerald-600">{formatLKR(p.amount)}</div>
                              <div className="text-[10px] crm-text-muted">
                                {p.payment_date ? new Date(p.payment_date).toLocaleDateString() : ''}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Communication Timeline Tab */}
              {profileTab === 'timeline' && (
                <div className="crm-surface-lavender border rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                    Communication &amp; Activity Timeline
                  </h4>
                  {profileTimeline.length === 0 ? (
                    <p className="text-xs crm-text-muted py-6 text-center">No timeline activities yet.</p>
                  ) : (
                    <div className="space-y-3 border-l-2 border-[#DDD6FE] pl-4 ml-2">
                      {profileTimeline.map((item) => (
                        <div key={item.id} className="relative crm-surface-white border rounded-xl p-3 text-xs">
                          <span className={`absolute -left-[22px] top-4 w-2.5 h-2.5 rounded-full ${item.color}`} />
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-[#6C3BFF]">{item.type}</span>
                            <span className="text-[10px] font-mono crm-text-muted">
                              {item.date ? new Date(item.date).toLocaleString() : '-'}
                            </span>
                          </div>
                          <p className="crm-text-main mt-1">{item.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= 8. ADD / EDIT CUSTOMER MODAL ================= */}
      {formMode && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFormMode(null)}
        >
          <div
            className="crm-surface-white border rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 crm-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between rounded-t-3xl">
              <div>
                <h3 className="text-base font-black crm-text-main">
                  {formMode === 'add' ? 'Add New Customer' : `Edit Customer #CUS-${editingCustomerId}`}
                </h3>
                <p className="text-[11px] crm-text-muted">
                  Saves customer details to PostgreSQL CRM database.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormMode(null)}
                className="crm-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold crm-text-main mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dilshan Perera"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="crm-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold crm-text-main mb-1">
                    Phone Number * ({formState.phone.length}/10)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="0771234567"
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState({ ...formState, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                    }
                    className="crm-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold crm-text-main mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="client@email.com"
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    className="crm-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold crm-text-main mb-1">Address</label>
                  <input
                    type="text"
                    placeholder="Street / House No"
                    value={formState.address}
                    onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                    className="crm-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold crm-text-main mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Colombo 03"
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    className="crm-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold crm-text-main mb-1">Customer Status</label>
                <select
                  value={formState.status}
                  onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                  className="crm-input w-full border rounded-xl p-2.5 text-xs font-semibold"
                >
                  {CUSTOMER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold crm-text-main mb-1.5">Customer Tags</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_TAGS.map((tag) => {
                    const active = formState.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setFormState((prev) => ({
                            ...prev,
                            tags: active ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag]
                          }))
                        }
                        className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                          active
                            ? getTagStyle(tag)
                            : 'crm-surface-lavender crm-text-muted border-[#E2E0F5]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold crm-text-main mb-1">Notes</label>
                <textarea
                  rows={2}
                  placeholder="Preferences, event notes..."
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  className="crm-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => setFormMode(null)}
                  className="crm-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold crm-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="crm-surface-white border rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle size={20} />
              <h3 className="text-sm font-black">Delete Customer?</h3>
            </div>
            <p className="text-xs crm-text-muted">
              {deleteTarget.totalBookings > 0 || deleteTarget.custQuotes.length > 0 ? (
                <>
                  <strong className="crm-text-main">{deleteTarget.name}</strong> has{' '}
                  <strong>{deleteTarget.totalBookings} booking(s)</strong> and{' '}
                  <strong>{deleteTarget.custQuotes.length} quotation(s)</strong>. To preserve historical
                  records, please set status to <strong>Inactive</strong> instead of deleting.
                </>
              ) : (
                <>
                  Remove <strong className="crm-text-main">{deleteTarget.name}</strong> from CRM?
                </>
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="crm-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold crm-text-muted cursor-pointer"
              >
                Cancel
              </button>
              {deleteTarget.totalBookings === 0 && deleteTarget.custQuotes.length === 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleConfirmDelete}
                  className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {saving ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
