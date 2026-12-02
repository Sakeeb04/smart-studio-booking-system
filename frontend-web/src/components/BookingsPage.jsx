import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarCheck2,
  Plus,
  Download,
  Search,
  Filter,
  X,
  Eye,
  Edit3,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Phone,
  Mail,
  MapPin,
  Package,
  Users2,
  CreditCard,
  FileText,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import './BookingsPage.css';

const EVENT_CATEGORIES = [
  'Sri Lankan Poruwa Ceremony & Reception',
  'Homecoming Ceremony',
  'Pre-Shoot / Engagement Session',
  'Birthday & Milestone Gala',
  'Corporate Summit & Gala',
  'Hindu Wedding Ceremony',
  'Christian Wedding Ceremony',
  'Commercial & Product Shoot'
];

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Tentative Hold', 'Completed', 'Cancelled'];

/** Map booking status to exact requested SaaS light-theme color badge styles. */
const getStatusBadge = (status) => {
  const s = (status || 'Confirmed').trim();
  switch (s) {
    case 'Pending':
      return {
        label: 'Pending',
        bg: 'bg-orange-50 border-orange-200 text-orange-700',
        dot: 'bg-orange-500'
      };
    case 'Confirmed':
      return {
        label: 'Confirmed',
        bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
        dot: 'bg-emerald-500'
      };
    case 'Tentative':
    case 'Tentative Hold':
      return {
        label: s === 'Tentative' ? 'Tentative' : 'Tentative Hold',
        bg: 'bg-blue-50 border-blue-200 text-blue-700',
        dot: 'bg-blue-500'
      };
    case 'Completed':
      return {
        label: 'Completed',
        bg: 'bg-purple-50 border-purple-200 text-[#6C3BFF]',
        dot: 'bg-[#6C3BFF]'
      };
    case 'Cancelled':
      return {
        label: 'Cancelled',
        bg: 'bg-slate-100 border-slate-200 text-slate-600',
        dot: 'bg-slate-400'
      };
    default:
      return {
        label: s,
        bg: 'bg-slate-100 border-slate-200 text-slate-700',
        dot: 'bg-slate-500'
      };
  }
};

/** Check whether two HH:MM time intervals overlap. */
const timesOverlap = (s1, e1, s2, e2) => {
  if (!s1 || !e1 || !s2 || !e2) return true;
  return s1 < e2 && s2 < e1;
};

const emptyBookingForm = () => ({
  customer_name: '',
  customer_phone: '',
  customer_email: '',
  event_type: EVENT_CATEGORIES[0],
  event_date: new Date().toISOString().split('T')[0],
  start_time: '06:30',
  end_time: '22:00',
  venue: '',
  location: '',
  selected_package: '',
  selected_addon_ids: [],
  special_requirements: '',
  total_amount: 0,
  advance_payment: 0,
  status: 'Confirmed',
  assigned_crew_id: '',
  admin_notes: ''
});

export default function BookingsPage({
  bookings = [],
  schedules = [],
  packages = [],
  services = [],
  crew = [],
  quotations = [],
  payments = [],
  customers = [],
  formatLKR,
  notify,
  loadAllData
}) {
  // Search & Filter states
  const [searchId, setSearchId] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Crew assignments fetched from existing endpoint
  const [crewAssignments, setCrewAssignments] = useState([]);

  // Modals & selected record states
  const [formMode, setFormMode] = useState(null); // null | 'add' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(emptyBookingForm());
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [detailBookingId, setDetailBookingId] = useState(null);
  const detailBooking = useMemo(
    () => (detailBookingId ? bookings.find((b) => b.booking_id === detailBookingId) || null : null),
    [detailBookingId, bookings]
  );
  const [statusEditBooking, setStatusEditBooking] = useState(null);
  const [statusDraft, setStatusDraft] = useState('Confirmed');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Conflict check state for Add/Edit modal
  const [conflictInfo, setConflictInfo] = useState({
    loading: false,
    apiResult: null,
    localBookingConflicts: [],
    localScheduleConflicts: [],
    duplicateWarning: ''
  });

  // Quick crew assign / payment inside Details view
  const [detailCrewId, setDetailCrewId] = useState('');
  const [detailCrewRole, setDetailCrewRole] = useState('');
  const [detailPaymentAmt, setDetailPaymentAmt] = useState('');
  const [detailActionBusy, setDetailActionBusy] = useState(false);

  const fetchCrewAssignments = async () => {
    try {
      const res = await api.get('/crew/assignments');
      setCrewAssignments(Array.isArray(res.data) ? res.data : []);
    } catch {
      // Keep existing list if offline
    }
  };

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

  // Unique event categories present in DB + standard list
  const categoryOptions = useMemo(() => {
    const set = new Set(EVENT_CATEGORIES);
    bookings.forEach((b) => {
      if (b.event_type) set.add(b.event_type);
    });
    return Array.from(set);
  }, [bookings]);

  // Summary counts from real DB records
  const summaryStats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === 'Pending').length;
    const confirmed = bookings.filter((b) => b.status === 'Confirmed').length;
    const completed = bookings.filter((b) => b.status === 'Completed').length;
    const cancelled = bookings.filter((b) => b.status === 'Cancelled').length;
    return { total, pending, confirmed, completed, cancelled };
  }, [bookings]);

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (searchId.trim()) {
        const cleanId = searchId.trim().toLowerCase().replace('#', '').replace('bkg-', '');
        const bIdStr = String(b.booking_id);
        const fullTag = `bkg-${b.booking_id}`;
        if (!bIdStr.includes(cleanId) && !fullTag.includes(searchId.trim().toLowerCase())) {
          return false;
        }
      }
      if (searchName.trim()) {
        if (!(b.customer_name || '').toLowerCase().includes(searchName.trim().toLowerCase())) {
          return false;
        }
      }
      if (searchPhone.trim()) {
        const cleanPhoneSearch = searchPhone.trim().replace(/\s+/g, '');
        const cleanPhoneVal = (b.customer_phone || '').replace(/\s+/g, '');
        if (!cleanPhoneVal.includes(cleanPhoneSearch)) {
          return false;
        }
      }
      if (statusFilter !== 'All') {
        if (statusFilter === 'Tentative') {
          if (b.status !== 'Tentative' && b.status !== 'Tentative Hold') return false;
        } else if (b.status !== statusFilter) {
          return false;
        }
      }
      if (categoryFilter !== 'All' && b.event_type !== categoryFilter) {
        return false;
      }
      const evDate = String(b.event_date || '').slice(0, 10);
      if (dateFrom && evDate < dateFrom) return false;
      if (dateTo && evDate > dateTo) return false;
      return true;
    });
  }, [bookings, searchId, searchName, searchPhone, statusFilter, categoryFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBookings = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredBookings.slice(start, start + rowsPerPage);
  }, [filteredBookings, safePage, rowsPerPage]);

  const hasActiveFilters = Boolean(
    searchId || searchName || searchPhone || statusFilter !== 'All' || categoryFilter !== 'All' || dateFrom || dateTo
  );

  const clearFilters = () => {
    setSearchId('');
    setSearchName('');
    setSearchPhone('');
    setStatusFilter('All');
    setCategoryFilter('All');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  // Run Calendar & Availability conflict check whenever modal date/time/phone changes
  useEffect(() => {
    if (!formMode || !formState.event_date) return;
    let active = true;

    const runChecks = async () => {
      const targetDate = formState.event_date;
      const localBookingConflicts = bookings.filter((b) => {
        if (formMode === 'edit' && b.booking_id === editingId) return false;
        if (b.status === 'Cancelled') return false;
        if (String(b.event_date || '').slice(0, 10) !== targetDate) return false;
        return timesOverlap(formState.start_time, formState.end_time, b.start_time, b.end_time);
      });

      const localScheduleConflicts = schedules.filter((s) => {
        if (String(s.event_date || '').slice(0, 10) !== targetDate) return false;
        if (!['Blocked', 'Confirmed', 'Tentative Hold'].includes(s.status)) return false;
        if (s.time_slot === 'Full Day') return true;
        return timesOverlap(formState.start_time, formState.end_time, s.start_time, s.end_time);
      });

      const cleanPhone = (formState.customer_phone || '').replace(/\D/g, '');
      const duplicateMatch = cleanPhone.length >= 9
        ? bookings.find((b) => {
            if (formMode === 'edit' && b.booking_id === editingId) return false;
            if (b.status === 'Cancelled') return false;
            const bPhone = (b.customer_phone || '').replace(/\D/g, '');
            return (
              bPhone === cleanPhone &&
              String(b.event_date || '').slice(0, 10) === targetDate
            );
          })
        : null;

      const duplicateWarning = duplicateMatch
        ? `Duplicate alert: ${duplicateMatch.customer_name} already has Booking #${duplicateMatch.booking_id} on ${targetDate}.`
        : '';

      setConflictInfo((prev) => ({
        ...prev,
        loading: true,
        localBookingConflicts,
        localScheduleConflicts,
        duplicateWarning
      }));

      try {
        const res = await api.get(`/calendar/conflict-check?date=${targetDate}`);
        if (active) {
          setConflictInfo({
            loading: false,
            apiResult: res.data,
            localBookingConflicts,
            localScheduleConflicts,
            duplicateWarning
          });
        }
      } catch {
        if (active) {
          setConflictInfo({
            loading: false,
            apiResult: null,
            localBookingConflicts,
            localScheduleConflicts,
            duplicateWarning
          });
        }
      }
    };

    runChecks();
    return () => {
      active = false;
    };
  }, [formMode, editingId, formState.event_date, formState.start_time, formState.end_time, formState.customer_phone, bookings, schedules]);

  // Open Add New Booking modal
  const openAddModal = () => {
    setFormMode('add');
    setEditingId(null);
    setFormState(emptyBookingForm());
    setFormError('');
  };

  // Open Edit Booking modal
  const openEditModal = (b) => {
    const addrParts = (b.venue_address || '').split(',').map((p) => p.trim());
    const venue = addrParts[0] || '';
    const location = addrParts.slice(1).join(', ');
    setFormMode('edit');
    setEditingId(b.booking_id);
    setFormState({
      customer_name: b.customer_name || '',
      customer_phone: (b.customer_phone || '').replace(/\D/g, '').slice(-10),
      customer_email: b.customer_email || '',
      event_type: b.event_type || EVENT_CATEGORIES[0],
      event_date: String(b.event_date || '').slice(0, 10),
      start_time: b.start_time || '06:30',
      end_time: b.end_time || '22:00',
      venue,
      location,
      selected_package: b.selected_services || '',
      selected_addon_ids: [],
      special_requirements: '',
      total_amount: Number(b.total_amount) || 0,
      advance_payment: Number(b.advance_paid) || 0,
      status: b.status || 'Confirmed',
      assigned_crew_id: '',
      admin_notes: ''
    });
    setFormError('');
  };

  // Recalculate total when package or add-ons are picked in Add mode
  const handlePackageSelect = (pkgName) => {
    const pkg = packages.find((p) => p.name === pkgName);
    const addonTotal = formState.selected_addon_ids.reduce((acc, id) => {
      const srv = services.find((s) => s.addon_id === id);
      return acc + (srv ? Number(srv.unit_price) || 0 : 0);
    }, 0);
    setFormState((prev) => ({
      ...prev,
      selected_package: pkgName,
      total_amount: pkg ? Number(pkg.price) + addonTotal : prev.total_amount
    }));
  };

  const handleToggleAddon = (addonId) => {
    const exists = formState.selected_addon_ids.includes(addonId);
    const nextIds = exists
      ? formState.selected_addon_ids.filter((id) => id !== addonId)
      : [...formState.selected_addon_ids, addonId];

    const pkg = packages.find((p) => p.name === formState.selected_package);
    const pkgPrice = pkg ? Number(pkg.price) || 0 : 0;
    const addonTotal = nextIds.reduce((acc, id) => {
      const srv = services.find((s) => s.addon_id === id);
      return acc + (srv ? Number(srv.unit_price) || 0 : 0);
    }, 0);

    setFormState((prev) => ({
      ...prev,
      selected_addon_ids: nextIds,
      total_amount: pkg ? pkgPrice + addonTotal : prev.total_amount
    }));
  };

  const calculatedBalance = Math.max(
    0,
    (parseFloat(formState.total_amount) || 0) - (parseFloat(formState.advance_payment) || 0)
  );

  // Submit Add or Edit Booking
  const handleSaveBooking = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    const name = formState.customer_name.trim();
    const phone = formState.customer_phone.replace(/\D/g, '');
    const venueCombined = [formState.venue.trim(), formState.location.trim()].filter(Boolean).join(', ');
    const totalAmt = parseFloat(formState.total_amount) || 0;
    const advAmt = parseFloat(formState.advance_payment) || 0;

    if (!name) return setFormError('Customer Name is required.');
    if (phone.length < 9 || phone.length > 10) {
      return setFormError('Please enter a valid 10-digit Sri Lankan phone number (e.g. 0771234567).');
    }
    if (!formState.event_date) return setFormError('Event Date is required.');
    if (formState.start_time && formState.end_time && formState.start_time >= formState.end_time) {
      return setFormError('End Time must be later than Start Time.');
    }
    if (!venueCombined) return setFormError('Event Venue is required.');
    if (totalAmt < 0) return setFormError('Total Amount cannot be negative.');
    if (advAmt < 0 || advAmt > totalAmt) {
      return setFormError('Advance Payment must be between 0 and Total Amount.');
    }

    // Prevent duplicate / conflicting confirmed bookings
    if (conflictInfo.duplicateWarning) {
      return setFormError(conflictInfo.duplicateWarning + ' Update the existing booking instead of creating a duplicate.');
    }

    const hasBlockedSchedule = conflictInfo.localScheduleConflicts.some((s) => s.status === 'Blocked');
    if (hasBlockedSchedule) {
      return setFormError(`Date ${formState.event_date} is Blocked in the Studio Calendar. Release the block first or pick another date.`);
    }

    if (
      formState.status === 'Confirmed' &&
      (conflictInfo.localBookingConflicts.length > 0 || conflictInfo.apiResult?.has_conflict)
    ) {
      const suggested = conflictInfo.apiResult?.suggested_alternatives?.length
        ? ` Suggested available dates: ${conflictInfo.apiResult.suggested_alternatives.join(', ')}.`
        : '';
      return setFormError(
        `Calendar conflict detected on ${formState.event_date} (${formState.start_time}–${formState.end_time}). Cannot confirm overlapping shoot.${suggested}`
      );
    }

    // Compose selected_services string from package + selected add-ons + special requirements
    const addonNames = formState.selected_addon_ids
      .map((id) => services.find((s) => s.addon_id === id)?.name)
      .filter(Boolean);
    const serviceParts = [
      formState.selected_package?.trim(),
      addonNames.length ? `Add-ons: ${addonNames.join(', ')}` : '',
      formState.special_requirements?.trim() ? `Req: ${formState.special_requirements.trim()}` : ''
    ].filter(Boolean);
    const composedServices = serviceParts.join(' | ') || 'Standard Studio Package';

    setSubmitting(true);
    try {
      if (formMode === 'add') {
        const payload = {
          customer_name: name,
          customer_phone: phone,
          customer_email: formState.customer_email.trim() || null,
          event_type: formState.event_type,
          event_date: formState.event_date,
          start_time: formState.start_time,
          end_time: formState.end_time,
          venue_address: venueCombined,
          selected_services: composedServices,
          total_amount: totalAmt,
          status: formState.status
        };

        const createRes = await api.post('/bookings', payload);
        const createdBooking = createRes.data;

        const warnings = [];
        // Record Advance Payment in payments table if > 0
        if (advAmt > 0 && createdBooking?.booking_id) {
          try {
            await api.post('/payments', {
              booking_id: createdBooking.booking_id,
              amount: advAmt,
              payment_type: 'Advance',
              payment_method: 'Commercial Bank / CEFTS',
              payment_status: 'Paid',
              notes: 'Recorded during booking creation'
            });
          } catch {
            warnings.push('Advance payment could not be recorded automatically.');
          }
        }

        // Assign Crew if selected
        if (formState.assigned_crew_id && createdBooking?.booking_id) {
          try {
            const crewObj = crew.find((c) => String(c.crew_id) === String(formState.assigned_crew_id));
            await api.post('/crew/assign', {
              booking_id: createdBooking.booking_id,
              crew_id: parseInt(formState.assigned_crew_id, 10),
              assigned_role: crewObj?.role || 'Photographer',
              assignment_date: formState.event_date,
              start_time: formState.start_time,
              end_time: formState.end_time
            });
          } catch (crewErr) {
            warnings.push(crewErr.response?.data?.detail || 'Crew assignment skipped due to conflict.');
          }
        }

        await loadAllData();
        await fetchCrewAssignments();
        setFormMode(null);
        if (warnings.length) {
          notify(`Booking #${createdBooking.booking_id} created with notice: ${warnings.join(' ')}`);
        } else {
          notify(`Booking #${createdBooking.booking_id} for ${name} created successfully!`);
        }
      } else if (formMode === 'edit' && editingId) {
        const updatePayload = {
          customer_name: name,
          customer_phone: phone,
          event_type: formState.event_type,
          event_date: formState.event_date,
          start_time: formState.start_time,
          end_time: formState.end_time,
          venue_address: venueCombined,
          selected_services: composedServices,
          total_amount: totalAmt,
          status: formState.status
        };
        await api.put(`/bookings/${editingId}`, updatePayload);

        if (formState.assigned_crew_id) {
          try {
            const crewObj = crew.find((c) => String(c.crew_id) === String(formState.assigned_crew_id));
            await api.post('/crew/assign', {
              booking_id: editingId,
              crew_id: parseInt(formState.assigned_crew_id, 10),
              assigned_role: crewObj?.role || 'Photographer',
              assignment_date: formState.event_date,
              start_time: formState.start_time,
              end_time: formState.end_time
            });
          } catch (crewErr) {
            notify(crewErr.response?.data?.detail || 'Booking saved, but crew conflict occurred.');
          }
        }

        await loadAllData();
        await fetchCrewAssignments();
        setFormMode(null);
        setEditingId(null);
        notify(`Booking #${editingId} updated successfully!`);
      }
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save booking. Please check your connection and inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  // Update Status handler (with availability conflict check when confirming)
  const handleStatusUpdate = async (booking, nextStatus) => {
    try {
      if (nextStatus === 'Confirmed' && booking.status !== 'Confirmed') {
        const targetDate = String(booking.event_date || '').slice(0, 10);
        const overlapping = bookings.filter(
          (other) =>
            other.booking_id !== booking.booking_id &&
            other.status === 'Confirmed' &&
            String(other.event_date || '').slice(0, 10) === targetDate &&
            timesOverlap(booking.start_time, booking.end_time, other.start_time, other.end_time)
        );
        const blocked = schedules.some(
          (s) =>
            String(s.event_date || '').slice(0, 10) === targetDate &&
            s.status === 'Blocked' &&
            (s.time_slot === 'Full Day' || timesOverlap(booking.start_time, booking.end_time, s.start_time, s.end_time))
        );
        if (blocked) {
          notify(`Cannot confirm #${booking.booking_id}: ${targetDate} is Blocked in Calendar.`);
          return;
        }
        if (overlapping.length > 0) {
          notify(`Conflict warning: ${overlapping[0].customer_name} already confirmed on ${targetDate}.`);
          return;
        }
      }

      await api.put(`/bookings/${booking.booking_id}`, { status: nextStatus });
      await loadAllData();
      setStatusEditBooking(null);
      notify(`Booking #${booking.booking_id} status updated to ${nextStatus}.`);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to update booking status.');
    }
  };

  // Cancel booking (sets status to Cancelled instead of deleting DB history)
  const handleConfirmCancelBooking = async () => {
    if (!cancelTarget) return;
    try {
      await api.put(`/bookings/${cancelTarget.booking_id}`, { status: 'Cancelled' });
      await loadAllData();
      notify(`Booking #${cancelTarget.booking_id} marked as Cancelled.`);
      setCancelTarget(null);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to cancel booking.');
    }
  };

  // Assign crew inside Details View
  const handleAssignCrewInDetail = async () => {
    if (!detailBooking || !detailCrewId) return;
    setDetailActionBusy(true);
    try {
      const member = crew.find((c) => String(c.crew_id) === String(detailCrewId));
      await api.post('/crew/assign', {
        booking_id: detailBooking.booking_id,
        crew_id: parseInt(detailCrewId, 10),
        assigned_role: detailCrewRole.trim() || member?.role || 'Photographer',
        assignment_date: String(detailBooking.event_date || '').slice(0, 10),
        start_time: detailBooking.start_time || '09:00',
        end_time: detailBooking.end_time || '21:00'
      });
      await fetchCrewAssignments();
      setDetailCrewId('');
      setDetailCrewRole('');
      notify(`Crew member assigned to Booking #${detailBooking.booking_id}.`);
    } catch (err) {
      notify(err.response?.data?.detail || 'Crew assignment conflict detected.');
    } finally {
      setDetailActionBusy(false);
    }
  };

  // Record payment inside Details View
  const handleRecordPaymentInDetail = async () => {
    if (!detailBooking) return;
    const amt = parseFloat(detailPaymentAmt);
    if (!amt || amt <= 0) {
      notify('Enter a valid payment amount greater than 0.');
      return;
    }
    setDetailActionBusy(true);
    try {
      await api.post('/payments', {
        booking_id: detailBooking.booking_id,
        amount: amt,
        payment_type: amt >= (detailBooking.balance_due || 0) ? 'Final Balance' : 'Installment',
        payment_method: 'Commercial Bank / CEFTS',
        payment_status: 'Paid',
        notes: 'Recorded from Booking Details'
      });
      setDetailPaymentAmt('');
      await loadAllData();
      notify(`Payment of ${formatLKR(amt)} recorded for Booking #${detailBooking.booking_id}.`);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to record payment.');
    } finally {
      setDetailActionBusy(false);
    }
  };

  // Export filtered bookings to CSV or PDF
  const handleExportCSV = () => {
    setExportMenuOpen(false);
    const headers = [
      'Booking ID',
      'Customer Name',
      'Contact Number',
      'Email',
      'Event Category',
      'Event Date',
      'Start Time',
      'End Time',
      'Venue',
      'Selected Package',
      'Total Amount (LKR)',
      'Advance Paid (LKR)',
      'Balance (LKR)',
      'Status'
    ];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredBookings.map((b) =>
      [
        `#BKG-${b.booking_id}`,
        b.customer_name,
        b.customer_phone,
        b.customer_email || '',
        b.event_type,
        b.event_date,
        b.start_time,
        b.end_time,
        b.venue_address,
        b.selected_services || '',
        b.total_amount || 0,
        b.advance_paid || 0,
        b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.advance_paid || 0)),
        b.status
      ]
        .map(escapeCell)
        .join(',')
    );
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SmartStudio_Bookings_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredBookings.length} booking(s) to CSV.`);
  };

  const handleExportPDF = () => {
    setExportMenuOpen(false);
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFillColor(108, 59, 255);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('SMART STUDIO — BOOKING MANAGEMENT EXPORT', 14, 13);

    autoTable(doc, {
      startY: 26,
      head: [['ID', 'Customer', 'Phone', 'Event Category', 'Date', 'Time', 'Venue', 'Package', 'Total (LKR)', 'Paid', 'Balance', 'Status']],
      body: filteredBookings.map((b) => [
        `#${b.booking_id}`,
        b.customer_name || '-',
        b.customer_phone || '-',
        b.event_type || '-',
        String(b.event_date || '').slice(0, 10),
        `${b.start_time || ''}-${b.end_time || ''}`,
        b.venue_address || '-',
        b.selected_services || '-',
        Number(b.total_amount || 0).toLocaleString('en-LK'),
        Number(b.advance_paid || 0).toLocaleString('en-LK'),
        Number(b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.advance_paid || 0))).toLocaleString('en-LK'),
        b.status || '-'
      ]),
      theme: 'striped',
      headStyles: { fillColor: [108, 59, 255], textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7, textColor: [23, 32, 68] }
    });
    doc.save(`SmartStudio_Bookings_${new Date().toISOString().slice(0, 10)}.pdf`);
    notify(`Exported ${filteredBookings.length} booking(s) to PDF.`);
  };

  // Detail modal computed associations
  const detailCrewList = useMemo(() => {
    if (!detailBooking) return [];
    return crewAssignments.filter((a) => a.booking_id === detailBooking.booking_id);
  }, [detailBooking, crewAssignments]);

  const detailPaymentsList = useMemo(() => {
    if (!detailBooking) return [];
    return payments.filter((p) => p.booking_id === detailBooking.booking_id);
  }, [detailBooking, payments]);

  const detailQuotation = useMemo(() => {
    if (!detailBooking?.quote_id) return null;
    return quotations.find((q) => q.quote_id === detailBooking.quote_id) || null;
  }, [detailBooking, quotations]);

  const detailCustomer = useMemo(() => {
    if (!detailBooking) return null;
    return (
      customers.find((c) => c.customer_id === detailBooking.customer_id) ||
      customers.find((c) => c.phone === detailBooking.customer_phone) ||
      null
    );
  }, [detailBooking, customers]);

  return (
    <div className="bookings-page-scope space-y-5 bp-animate-in">
      {/* ================= A. PAGE HEADER ================= */}
      <div className="bp-surface-white bp-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <CalendarCheck2 size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black bp-text-main tracking-tight">Booking Management</h2>
            <p className="text-xs bp-text-muted mt-0.5">
              Manage customer bookings, track event details, and monitor booking status.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((o) => !o)}
              className="bp-surface-lavender flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold bp-text-main hover:border-[#6C3BFF] transition cursor-pointer"
            >
              <Download size={14} className="text-[#6C3BFF]" />
              <span>Export</span>
            </button>
            {exportMenuOpen && (
              <div
                className="bp-surface-white absolute right-0 mt-2 w-44 rounded-2xl border shadow-xl z-30 py-1.5"
                onMouseLeave={() => setExportMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full text-left px-4 py-2 text-xs font-semibold bp-text-main hover:bg-[#F5F2FF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer"
                >
                  <FileText size={13} /> Export CSV (.csv)
                </button>
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="w-full text-left px-4 py-2 text-xs font-semibold bp-text-main hover:bg-[#F5F2FF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer"
                >
                  <Download size={13} /> Export PDF (.pdf)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-2 bg-[#6C3BFF] hover:bg-[#5826ea] px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-md shadow-purple-500/25 transition cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Add New Booking</span>
          </button>
        </div>
      </div>

      {/* ================= B. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          {
            key: 'All',
            label: 'Total Bookings',
            value: summaryStats.total,
            icon: CalendarCheck2,
            iconBg: 'bg-[#F1EDFF] text-[#6C3BFF]',
            numColor: 'text-[#172044]',
            ring: 'ring-[#6C3BFF]'
          },
          {
            key: 'Pending',
            label: 'Pending Bookings',
            value: summaryStats.pending,
            icon: Clock,
            iconBg: 'bg-orange-50 text-orange-600',
            numColor: 'text-orange-600',
            ring: 'ring-orange-400'
          },
          {
            key: 'Confirmed',
            label: 'Confirmed Bookings',
            value: summaryStats.confirmed,
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50 text-emerald-600',
            numColor: 'text-emerald-600',
            ring: 'ring-emerald-400'
          },
          {
            key: 'Completed',
            label: 'Completed Bookings',
            value: summaryStats.completed,
            icon: Sparkles,
            iconBg: 'bg-purple-50 text-[#6C3BFF]',
            numColor: 'text-[#6C3BFF]',
            ring: 'ring-[#6C3BFF]'
          },
          {
            key: 'Cancelled',
            label: 'Cancelled Bookings',
            value: summaryStats.cancelled,
            icon: XCircle,
            iconBg: 'bg-slate-100 text-slate-600',
            numColor: 'text-slate-600',
            ring: 'ring-slate-400'
          }
        ].map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => { setStatusFilter(card.key); setCurrentPage(1); }}
              className={`bp-surface-white bp-card-shadow rounded-2xl border p-4 text-left transition cursor-pointer hover:-translate-y-0.5 ${
                isSelected ? `ring-2 ${card.ring}` : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold bp-text-muted">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black mt-2.5 ${card.numColor}`}>{card.value}</div>
              <div className="text-[10px] bp-text-muted mt-0.5">
                {card.key === 'All' ? 'All studio records' : `Click to filter ${card.key.toLowerCase()}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* ================= C. SEARCH AND FILTERS ================= */}
      <div className="bp-surface-white bp-card-shadow rounded-3xl border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold bp-text-main">
            <Filter size={14} className="text-[#6C3BFF]" />
            <span>Search & Filter Bookings</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] hover:bg-[#E5DCFF] px-3 py-1 rounded-lg transition cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          {/* Search by Booking ID */}
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Booking ID (e.g. #1)"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="bp-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>

          {/* Search by Customer Name */}
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Customer Name"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              className="bp-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>

          {/* Search by Phone Number */}
          <div className="relative">
            <Phone size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Phone Number"
              value={searchPhone}
              onChange={(e) => setSearchPhone(e.target.value)}
              className="bp-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs font-mono"
            />
          </div>

          {/* Filter by Booking Status */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bp-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Tentative">Tentative</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {/* Filter by Event Category */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bp-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Filter Date From */}
          <input
            type="date"
            title="From Event Date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="bp-input w-full border rounded-xl px-3 py-2 text-xs"
          />

          {/* Filter Date To */}
          <input
            type="date"
            title="To Event Date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="bp-input w-full border rounded-xl px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* ================= D. BOOKING TABLE ================= */}
      <div className="bp-surface-white bp-card-shadow rounded-3xl border overflow-hidden">
        <div className="bp-table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1160px]">
            <thead className="bp-surface-lavender border-b border-[#EAE8FB]">
              <tr>
                {[
                  'Booking ID',
                  'Customer Name',
                  'Contact Number',
                  'Event Category',
                  'Event Date',
                  'Event Time',
                  'Venue',
                  'Selected Package',
                  'Total Amount (LKR)',
                  'Advance Payment',
                  'Balance',
                  'Booking Status',
                  'Actions'
                ].map((col, idx) => (
                  <th
                    key={col}
                    className={`py-3.5 px-3 text-[11px] font-bold uppercase tracking-wide bp-text-muted whitespace-nowrap ${
                      idx === 12 ? 'text-right pr-4' : ''
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EFFB]">
              {paginatedBookings.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <CalendarCheck2 size={28} className="text-[#B8AAF7]" />
                      <p className="text-sm font-bold bp-text-main">No matching bookings found</p>
                      <p className="text-xs bp-text-muted">
                        Try clearing filters or click "Add New Booking" to create one.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedBookings.map((b) => {
                  const badge = getStatusBadge(b.status);
                  const balance =
                    b.balance_due !== undefined && b.balance_due !== null
                      ? Number(b.balance_due)
                      : Math.max(0, (Number(b.total_amount) || 0) - (Number(b.advance_paid) || 0));

                  return (
                    <tr
                      key={b.booking_id}
                      onClick={() => setDetailBookingId(b.booking_id)}
                      className="hover:bg-[#F8F7FF] transition cursor-pointer group"
                    >
                      <td className="py-3.5 px-3 font-mono font-bold text-[#6C3BFF] whitespace-nowrap">
                        #BKG-{b.booking_id}
                      </td>
                      <td className="py-3.5 px-3 font-bold bp-text-main whitespace-nowrap">
                        {b.customer_name}
                      </td>
                      <td className="py-3.5 px-3 font-mono bp-text-muted whitespace-nowrap">
                        {b.customer_phone}
                      </td>
                      <td className="py-3.5 px-3 bp-text-main max-w-[165px]">
                        <div className="truncate font-medium" title={b.event_type}>
                          {b.event_type}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono bp-text-main whitespace-nowrap">
                        {String(b.event_date || '').slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-3 font-mono bp-text-muted whitespace-nowrap">
                        {b.start_time || '-'} – {b.end_time || '-'}
                      </td>
                      <td className="py-3.5 px-3 bp-text-muted max-w-[150px]">
                        <div className="truncate" title={b.venue_address}>
                          {b.venue_address || '-'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 bp-text-muted max-w-[165px]">
                        <div className="truncate" title={b.selected_services}>
                          {b.selected_services || 'Standard Package'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-bold bp-text-main whitespace-nowrap">
                        {formatLKR(b.total_amount || 0)}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-emerald-600 whitespace-nowrap">
                        {formatLKR(b.advance_paid || 0)}
                      </td>
                      <td className="py-3.5 px-3 font-semibold whitespace-nowrap">
                        <span className={balance > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                          {formatLKR(balance)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            setStatusEditBooking(b);
                            setStatusDraft(b.status || 'Confirmed');
                          }}
                          title="Click to update status"
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer hover:opacity-85 transition ${badge.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          <span>{badge.label}</span>
                        </button>
                      </td>
                      <td
                        className="py-3.5 px-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailBookingId(b.booking_id)}
                            title="View Details"
                            className="p-1.5 rounded-lg text-[#68738D] hover:text-[#6C3BFF] hover:bg-[#F1EDFF] transition cursor-pointer"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(b)}
                            title="Edit Booking"
                            className="p-1.5 rounded-lg text-[#68738D] hover:text-[#6C3BFF] hover:bg-[#F1EDFF] transition cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStatusEditBooking(b);
                              setStatusDraft(b.status || 'Confirmed');
                            }}
                            title="Update Status"
                            className="p-1.5 rounded-lg text-[#68738D] hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          >
                            <RefreshCw size={14} />
                          </button>
                          {b.status !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(b)}
                              title="Cancel Booking"
                              className="p-1.5 rounded-lg text-[#68738D] hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            >
                              <XCircle size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Rows-per-page footer */}
        <div className="bp-surface-lavender border-t border-[#EAE8FB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 bp-text-muted">
            <span>
              Showing{' '}
              <strong className="bp-text-main">
                {filteredBookings.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1}
              </strong>
              –
              <strong className="bp-text-main">
                {Math.min(safePage * rowsPerPage, filteredBookings.length)}
              </strong>{' '}
              of <strong className="bp-text-main">{filteredBookings.length}</strong> bookings
            </span>
            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                className="bp-input border rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer"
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
              className="bp-surface-white border rounded-xl px-2.5 py-1.5 font-semibold bp-text-main disabled:opacity-40 hover:border-[#6C3BFF] transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                  pageNum === safePage
                    ? 'bg-[#6C3BFF] text-white shadow-sm'
                    : 'bp-surface-white border bp-text-muted hover:border-[#6C3BFF]'
                }`}
              >
                {pageNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="bp-surface-white border rounded-xl px-2.5 py-1.5 font-semibold bp-text-main disabled:opacity-40 hover:border-[#6C3BFF] transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= F. ADD / EDIT BOOKING MODAL ================= */}
      {formMode && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setFormMode(null);
            setEditingId(null);
          }}
        >
          <div
            className="bp-surface-white border rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bp-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <div>
                <h3 className="text-base font-black bp-text-main">
                  {formMode === 'add' ? 'Add New Studio Booking' : `Edit Booking #BKG-${editingId}`}
                </h3>
                <p className="text-[11px] bp-text-muted">
                  Complete customer, event, package & payment details. Calendar availability is checked live.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormMode(null);
                  setEditingId(null);
                }}
                className="p-1.5 rounded-xl bp-text-muted hover:bg-[#F1EDFF] hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBooking} className="p-6 space-y-5">
              {formError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Live Calendar & Availability Banner */}
              {formState.event_date && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                    conflictInfo.duplicateWarning ||
                    conflictInfo.localScheduleConflicts.some((s) => s.status === 'Blocked') ||
                    conflictInfo.localBookingConflicts.length > 0 ||
                    conflictInfo.apiResult?.has_conflict
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <ShieldCheck size={16} className="shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold">
                      {conflictInfo.loading
                        ? 'Checking Calendar & Availability...'
                        : conflictInfo.duplicateWarning
                        ? conflictInfo.duplicateWarning
                        : conflictInfo.localScheduleConflicts.some((s) => s.status === 'Blocked')
                        ? `Date ${formState.event_date} is Blocked in Availability Schedule.`
                        : conflictInfo.localBookingConflicts.length > 0
                        ? `Slot conflict: ${conflictInfo.localBookingConflicts[0].customer_name} is already booked (${conflictInfo.localBookingConflicts[0].start_time}–${conflictInfo.localBookingConflicts[0].end_time}).`
                        : conflictInfo.apiResult?.has_conflict
                        ? conflictInfo.apiResult.message
                        : `Calendar & Availability Clear: ${formState.event_date} is open!`}
                    </div>
                    {conflictInfo.apiResult?.suggested_alternatives?.length > 0 && (
                      <div className="text-[11px]">
                        Suggested open dates: {conflictInfo.apiResult.suggested_alternatives.join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 1. Customer Details */}
              <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                  1. Customer Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dilshan & Thisuri"
                      value={formState.customer_name}
                      onChange={(e) => setFormState({ ...formState, customer_name: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Phone Number * ({formState.customer_phone.length}/10)
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      placeholder="0771234567"
                      value={formState.customer_phone}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          customer_phone: e.target.value.replace(/\D/g, '').slice(0, 10)
                        })
                      }
                      className="bp-input w-full border rounded-xl p-2.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Email {formMode === 'edit' && <span className="text-[10px] font-normal bp-text-muted">(read-only on edit)</span>}
                    </label>
                    <input
                      type="email"
                      disabled={formMode === 'edit'}
                      placeholder="client@email.com"
                      value={formState.customer_email}
                      onChange={(e) => setFormState({ ...formState, customer_email: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Event Details */}
              <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                  2. Event Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Event Category *
                    </label>
                    <select
                      value={formState.event_type}
                      onChange={(e) => setFormState({ ...formState, event_type: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    >
                      {categoryOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">Event Date *</label>
                    <input
                      type="date"
                      required
                      value={formState.event_date}
                      onChange={(e) => setFormState({ ...formState, event_date: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold bp-text-main mb-1">Start *</label>
                      <input
                        type="time"
                        required
                        value={formState.start_time}
                        onChange={(e) => setFormState({ ...formState, start_time: e.target.value })}
                        className="bp-input w-full border rounded-xl p-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold bp-text-main mb-1">End *</label>
                      <input
                        type="time"
                        required
                        value={formState.end_time}
                        onChange={(e) => setFormState({ ...formState, end_time: e.target.value })}
                        className="bp-input w-full border rounded-xl p-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">Event Venue *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Shangri-La Hotel"
                      value={formState.venue}
                      onChange={(e) => setFormState({ ...formState, venue: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">Location / City</label>
                    <input
                      type="text"
                      placeholder="e.g. Colombo 01"
                      value={formState.location}
                      onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Package Details */}
              <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                  3. Package & Add-on Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Select Service Package
                    </label>
                    {packages.length > 0 ? (
                      <select
                        value={packages.some((p) => p.name === formState.selected_package) ? formState.selected_package : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            handlePackageSelect(e.target.value);
                          }
                        }}
                        className="bp-input w-full border rounded-xl p-2.5 text-xs mb-2"
                      >
                        <option value="__custom__">-- Custom / Existing Package Text --</option>
                        {packages.map((p) => (
                          <option key={p.package_id} value={p.name}>
                            {p.name} ({formatLKR(p.price)})
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <input
                      type="text"
                      placeholder="Package name or custom summary"
                      value={formState.selected_package}
                      onChange={(e) => setFormState({ ...formState, selected_package: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Special Requirements
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Drone shots, traditional Poruwa timing, multi-cam setup..."
                      value={formState.special_requirements}
                      onChange={(e) =>
                        setFormState({ ...formState, special_requirements: e.target.value })
                      }
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                </div>

                {services.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1.5">Add-ons</label>
                    <div className="flex flex-wrap gap-2">
                      {services.map((srv) => {
                        const checked = formState.selected_addon_ids.includes(srv.addon_id);
                        return (
                          <button
                            key={srv.addon_id}
                            type="button"
                            onClick={() => handleToggleAddon(srv.addon_id)}
                            className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                              checked
                                ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]'
                                : 'bp-surface-white bp-text-main border-[#E2E0F5] hover:border-[#6C3BFF]'
                            }`}
                          >
                            {srv.name} (+{formatLKR(srv.unit_price)})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Payment Details & 5. Booking Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                    4. Payment Details
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold bp-text-main mb-1">
                        Total Amount (LKR) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={formState.total_amount}
                        onChange={(e) =>
                          setFormState({ ...formState, total_amount: parseFloat(e.target.value) || 0 })
                        }
                        className="bp-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold bp-text-main mb-1">
                        Advance Payment {formMode === 'edit' && <span className="font-normal bp-text-muted">(from payments)</span>}
                      </label>
                      <input
                        type="number"
                        min="0"
                        disabled={formMode === 'edit'}
                        value={formState.advance_payment}
                        onChange={(e) =>
                          setFormState({ ...formState, advance_payment: parseFloat(e.target.value) || 0 })
                        }
                        className="bp-input w-full border rounded-xl p-2.5 text-xs font-mono disabled:opacity-60"
                      />
                    </div>
                  </div>
                  <div className="bp-surface-white border rounded-xl p-3 flex items-center justify-between">
                    <span className="text-xs font-semibold bp-text-muted">Calculated Balance:</span>
                    <span className="text-sm font-black text-[#6C3BFF] font-mono">
                      {formatLKR(calculatedBalance)}
                    </span>
                  </div>
                </div>

                <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                    5. Booking & Crew Details
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold bp-text-main mb-1">Booking Status</label>
                      <select
                        value={formState.status}
                        onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                        className="bp-input w-full border rounded-xl p-2.5 text-xs font-semibold"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold bp-text-main mb-1">Assign Crew</label>
                      <select
                        value={formState.assigned_crew_id}
                        onChange={(e) => setFormState({ ...formState, assigned_crew_id: e.target.value })}
                        className="bp-input w-full border rounded-xl p-2.5 text-xs"
                      >
                        <option value="">-- Optional --</option>
                        {crew.map((c) => (
                          <option key={c.crew_id} value={c.crew_id}>
                            {c.name} ({c.role})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold bp-text-main mb-1">
                      Admin Notes{' '}
                      <span className="text-[10px] font-normal text-amber-600">
                        (UI only — no admin_notes column in DB bookings table)
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="Internal studio note..."
                      value={formState.admin_notes}
                      onChange={(e) => setFormState({ ...formState, admin_notes: e.target.value })}
                      className="bp-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => {
                    setFormMode(null);
                    setEditingId(null);
                  }}
                  className="bp-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold bp-text-muted hover:bp-text-main cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'Saving...'
                    : formMode === 'add'
                    ? 'Create Booking'
                    : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= G. BOOKING DETAILS VIEW MODAL ================= */}
      {detailBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailBookingId(null)}
        >
          <div
            className="bp-surface-white border rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bp-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] font-mono text-xs font-black">
                  #BKG-{detailBooking.booking_id}
                </span>
                <div>
                  <h3 className="text-base font-black bp-text-main">{detailBooking.customer_name}</h3>
                  <p className="text-[11px] bp-text-muted">{detailBooking.event_type}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(() => {
                  const badge = getStatusBadge(detailBooking.status);
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${badge.bg}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                      {badge.label}
                    </span>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => setDetailBookingId(null)}
                  className="p-1.5 rounded-xl bp-text-muted hover:bg-[#F1EDFF] hover:text-[#6C3BFF] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* Customer & Event Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bp-surface-lavender border rounded-2xl p-4 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <Users2 size={14} /> Customer Information
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="bp-text-muted">Name:</span>
                      <span className="font-bold bp-text-main">{detailBooking.customer_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="bp-text-muted flex items-center gap-1">
                        <Phone size={11} /> Phone:
                      </span>
                      <span className="font-mono font-semibold bp-text-main">{detailBooking.customer_phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="bp-text-muted flex items-center gap-1">
                        <Mail size={11} /> Email:
                      </span>
                      <span className="bp-text-main">{detailBooking.customer_email || detailCustomer?.email || '-'}</span>
                    </div>
                    {detailCustomer && (
                      <div className="flex justify-between">
                        <span className="bp-text-muted">CRM Status:</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#EAE8FB] text-[10px] font-bold text-[#6C3BFF]">
                          {detailCustomer.pipeline_status}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bp-surface-lavender border rounded-2xl p-4 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <MapPin size={14} /> Event Information
                  </h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="bp-text-muted">Category:</span>
                      <span className="font-bold bp-text-main text-right">{detailBooking.event_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="bp-text-muted">Event Date:</span>
                      <span className="font-mono font-bold bp-text-main">
                        {String(detailBooking.event_date || '').slice(0, 10)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="bp-text-muted">Event Time:</span>
                      <span className="font-mono bp-text-main">
                        {detailBooking.start_time} – {detailBooking.end_time}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="bp-text-muted shrink-0">Venue:</span>
                      <span className="bp-text-main text-right">{detailBooking.venue_address}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Package & Quotation Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bp-surface-lavender border rounded-2xl p-4 space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <Package size={14} /> Package & Add-ons
                  </h4>
                  <p className="text-xs font-semibold bp-text-main leading-relaxed">
                    {detailBooking.selected_services || 'Standard Studio Package'}
                  </p>
                </div>

                <div className="bp-surface-lavender border rounded-2xl p-4 space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <FileText size={14} /> Quotation Information
                  </h4>
                  {detailQuotation ? (
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="bp-text-muted">Quote ID:</span>
                        <span className="font-mono font-bold text-[#6C3BFF]">#Q-{detailQuotation.quote_id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="bp-text-muted">Base + Add-ons:</span>
                        <span className="bp-text-main">
                          {formatLKR((detailQuotation.base_price || 0) + (detailQuotation.addons_price || 0))}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="bp-text-muted">Transport + Tax:</span>
                        <span className="bp-text-main">
                          {formatLKR((detailQuotation.transport_fee || 0) + (detailQuotation.tax_amount || 0))}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="bp-text-muted">Quote Status:</span>
                        <span className="font-bold bp-text-main">{detailQuotation.status}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs bp-text-muted">
                      Direct Booking (No linked quotation ID in database).
                    </p>
                  )}
                </div>
              </div>

              {/* Payment Summary */}
              <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                    <CreditCard size={14} /> Payment Summary
                  </h4>
                  <div className="flex items-center gap-4 text-xs">
                    <span>
                      Total: <strong className="bp-text-main">{formatLKR(detailBooking.total_amount || 0)}</strong>
                    </span>
                    <span className="text-emerald-600">
                      Paid: <strong>{formatLKR(detailBooking.advance_paid || 0)}</strong>
                    </span>
                    <span className="text-rose-600">
                      Balance:{' '}
                      <strong>
                        {formatLKR(
                          detailBooking.balance_due ??
                            Math.max(0, (detailBooking.total_amount || 0) - (detailBooking.advance_paid || 0))
                        )}
                      </strong>
                    </span>
                  </div>
                </div>

                {detailPaymentsList.length > 0 ? (
                  <div className="space-y-1.5">
                    {detailPaymentsList.map((p) => (
                      <div
                        key={p.payment_id}
                        className="bp-surface-white border rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold bp-text-main">{p.payment_type}</span>
                          <span className="bp-text-muted ml-2">({p.payment_method})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] bp-text-muted">
                            {p.payment_date ? new Date(p.payment_date).toLocaleDateString() : ''}
                          </span>
                          <span className="font-bold text-emerald-600">{formatLKR(p.amount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs bp-text-muted">No payment transactions recorded yet.</p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="number"
                    min="1"
                    placeholder="Record payment amount (LKR)"
                    value={detailPaymentAmt}
                    onChange={(e) => setDetailPaymentAmt(e.target.value)}
                    className="bp-input flex-1 border rounded-xl px-3 py-2 text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={detailActionBusy}
                    onClick={handleRecordPaymentInDetail}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    + Record Payment
                  </button>
                </div>
              </div>

              {/* Assigned Crew */}
              <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                  <Users2 size={14} /> Assigned Crew
                </h4>
                {detailCrewList.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {detailCrewList.map((a) => (
                      <div
                        key={a.assignment_id}
                        className="bp-surface-white border rounded-xl px-3 py-2 text-xs flex items-center gap-2"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#6C3BFF]" />
                        <span className="font-bold bp-text-main">{a.crew_name}</span>
                        <span className="text-[10px] bp-text-muted">({a.assigned_role})</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs bp-text-muted">No crew members assigned to this booking yet.</p>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={detailCrewId}
                    onChange={(e) => setDetailCrewId(e.target.value)}
                    className="bp-input flex-1 border rounded-xl px-3 py-2 text-xs"
                  >
                    <option value="">Select crew member to assign...</option>
                    {crew.map((c) => (
                      <option key={c.crew_id} value={c.crew_id}>
                        {c.name} — {c.role}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Role override (optional)"
                    value={detailCrewRole}
                    onChange={(e) => setDetailCrewRole(e.target.value)}
                    className="bp-input sm:w-44 border rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!detailCrewId || detailActionBusy}
                    onClick={handleAssignCrewInDetail}
                    className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    Assign Crew
                  </button>
                </div>
              </div>

              {/* Booking History & Status Updates */}
              <div className="bp-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF] flex items-center gap-1.5">
                  <Clock size={14} /> Booking History & Status Updates
                </h4>
                <div className="space-y-2 text-xs">
                  <div className="bp-surface-white border rounded-xl px-3 py-2 flex items-center justify-between">
                    <span className="font-semibold bp-text-main">Booking Created</span>
                    <span className="font-mono bp-text-muted">
                      {detailBooking.created_at ? new Date(detailBooking.created_at).toLocaleString() : '-'}
                    </span>
                  </div>
                  <div className="bp-surface-white border rounded-xl px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-semibold bp-text-main">Update Status:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {STATUS_OPTIONS.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusUpdate(detailBooking, st)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                            detailBooking.status === st
                              ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]'
                              : 'bp-surface-lavender bp-text-main hover:border-[#6C3BFF]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[10px] bp-text-muted">
                    Note: Full multi-step status audit log history is not stored in a separate backend table (`bookings` stores current status and `created_at`).
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailBooking;
                    setDetailBookingId(null);
                    openEditModal(target);
                  }}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Edit Booking
                </button>
                <button
                  type="button"
                  onClick={() => setDetailBookingId(null)}
                  className="bp-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold bp-text-muted cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= QUICK UPDATE STATUS MODAL ================= */}
      {statusEditBooking && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setStatusEditBooking(null)}
        >
          <div
            className="bp-surface-white border rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black bp-text-main">
                Update Status — #BKG-{statusEditBooking.booking_id}
              </h3>
              <button
                type="button"
                onClick={() => setStatusEditBooking(null)}
                className="bp-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs bp-text-muted">
              Client: <strong className="bp-text-main">{statusEditBooking.customer_name}</strong>
            </p>
            <select
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value)}
              className="bp-input w-full border rounded-xl p-2.5 text-xs font-semibold"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusEditBooking(null)}
                className="bp-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold bp-text-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleStatusUpdate(statusEditBooking, statusDraft)}
                className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CANCEL BOOKING CONFIRMATION MODAL ================= */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCancelTarget(null)}
        >
          <div
            className="bp-surface-white border rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertTriangle size={20} />
              <h3 className="text-sm font-black">Cancel Booking #BKG-{cancelTarget.booking_id}?</h3>
            </div>
            <p className="text-xs bp-text-muted">
              This will mark <strong>{cancelTarget.customer_name}</strong>&apos;s booking on{' '}
              <strong>{String(cancelTarget.event_date || '').slice(0, 10)}</strong> as{' '}
              <strong>Cancelled</strong> while keeping the record for financial audit.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="bp-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold bp-text-muted cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelBooking}
                className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
