import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Plus,
  Download,
  Search,
  Filter,
  RotateCcw,
  Eye,
  Edit3,
  FileText,
  Printer,
  X,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  TrendingUp,
  Clock,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Camera,
  Receipt
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import './PaymentsPage.css';

const STORAGE_KEY_PAY_META = 'studio_pay_meta_v1';

const PAYMENT_STATUSES = ['Paid', 'Partially Paid', 'Pending', 'Refunded'];
const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card', 'Online Payment', 'Other'];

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

const formatCurrencyLKR = (val) => {
  const n = Math.round(Number(val) || 0);
  const abs = Math.abs(n).toLocaleString('en-LK');
  return n < 0 ? `-LKR ${abs}` : `LKR ${abs}`;
};

const normalizeMethodCategory = (rawMethod) => {
  const m = String(rawMethod || '').toLowerCase();
  if (m.includes('cash')) return 'Cash';
  if (m.includes('bank') || m.includes('ceft') || m.includes('transfer')) return 'Bank Transfer';
  if (m.includes('card') || m.includes('visa') || m.includes('master')) return 'Card';
  if (m.includes('online') || m.includes('frimi') || m.includes('vishwa') || m.includes('payhere')) {
    return 'Online Payment';
  }
  return 'Other';
};

const getPaymentStatusBadge = (status) => {
  switch (status) {
    case 'Paid':
      return { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500' };
    case 'Partially Paid':
      return { bg: 'bg-orange-50 border-orange-200 text-orange-700', dot: 'bg-orange-500' };
    case 'Pending':
      return { bg: 'bg-rose-50 border-rose-200 text-rose-700', dot: 'bg-rose-500' };
    case 'Refunded':
      return { bg: 'bg-slate-100 border-slate-200 text-slate-600', dot: 'bg-slate-400' };
    default:
      return { bg: 'bg-slate-100 border-slate-200 text-slate-600', dot: 'bg-slate-400' };
  }
};

export default function PaymentsPage({
  payments = [],
  bookings = [],
  customers = [],
  pricingRules,
  user,
  notify,
  loadAllData
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [payMetaMap, setPayMetaMap] = useState(() => loadJson(STORAGE_KEY_PAY_META, {}));

  // Search & Filter states
  const [searchPayId, setSearchPayId] = useState('');
  const [searchBookingId, setSearchBookingId] = useState('');
  const [searchCustomer, setSearchCustomer] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Sorting & Pagination
  const [sortBy, setSortBy] = useState('payment_id');
  const [sortDir, setSortDir] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modals
  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [payForm, setPayForm] = useState(() => ({
    booking_id: bookings[0]?.booking_id ? String(bookings[0].booking_id) : '',
    amount: '',
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: 'Bank Transfer',
    payment_type: 'Advance',
    transaction_ref: '',
    notes: '',
    status: 'Paid'
  }));

  const [detailPaymentId, setDetailPaymentId] = useState(null);
  const [receiptPayment, setReceiptPayment] = useState(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Enrich payments with Booking, Customer, Previous/Remaining Balance & Effective Status
  const enrichedPayments = useMemo(() => {
    // Group paid amounts per booking to compute cumulative balances cleanly
    const bookingTotals = {};
    bookings.forEach((b) => {
      bookingTotals[b.booking_id] = {
        totalAmount: Number(b.total_amount) || 0,
        paidSum: 0
      };
    });

    const sortedChrono = payments
      .slice()
      .sort((a, b) => Number(a.payment_id) - Number(b.payment_id));

    const runningPaidMap = {};
    sortedChrono.forEach((p) => {
      const meta = payMetaMap[p.payment_id] || {};
      const rawStatus = meta.statusOverride || p.payment_status || 'Paid';
      const amt = Number(p.amount) || 0;
      const prevPaid = runningPaidMap[p.booking_id] || 0;
      const addsToPaid = rawStatus !== 'Pending' && rawStatus !== 'Refunded';
      const afterPaid = addsToPaid ? prevPaid + amt : prevPaid;
      runningPaidMap[p.booking_id] = afterPaid;
      if (bookingTotals[p.booking_id]) {
        bookingTotals[p.booking_id].paidSum = afterPaid;
      }
    });

    const runningBeforeMap = {};
    return sortedChrono
      .map((p) => {
        const meta = payMetaMap[p.payment_id] || {};
        const booking = bookings.find((b) => b.booking_id === p.booking_id) || null;
        const customer =
          (booking &&
            (customers.find((c) => c.customer_id === booking.customer_id) ||
              customers.find(
                (c) =>
                  String(c.phone || '').replace(/\D/g, '').slice(-9) ===
                  String(booking.customer_phone || '').replace(/\D/g, '').slice(-9)
              ))) ||
          null;

        const bookingTotal = Number(booking?.total_amount) || 0;
        const rawStatus = meta.statusOverride || p.payment_status || 'Paid';
        const amt = Number(p.amount) || 0;
        const prevPaidBeforeThis = runningBeforeMap[p.booking_id] || 0;
        const addsToPaid = rawStatus !== 'Pending' && rawStatus !== 'Refunded';
        const paidAfterThis = addsToPaid ? prevPaidBeforeThis + amt : prevPaidBeforeThis;
        runningBeforeMap[p.booking_id] = paidAfterThis;

        const totalPaidForBooking = bookingTotals[p.booking_id]?.paidSum ?? paidAfterThis;
        const remainingBalance = Math.max(0, bookingTotal - totalPaidForBooking);
        const previousBalanceBefore = Math.max(0, bookingTotal - prevPaidBeforeThis);

        let effectiveStatus = rawStatus;
        if (rawStatus === 'Paid' && booking && remainingBalance > 0) {
          effectiveStatus = 'Partially Paid';
        }

        const payDate = meta.customDate || (p.payment_date ? String(p.payment_date).slice(0, 10) : todayStr);
        const methodDisplay = meta.methodOverride || p.payment_method || 'Bank Transfer';
        const methodCategory = normalizeMethodCategory(methodDisplay);

        return {
          ...p,
          displayId: `#PAY-${p.payment_id}`,
          receiptNumber: `RCP-${String(p.payment_id).padStart(4, '0')}`,
          booking,
          customer,
          customerName: booking?.customer_name || 'Studio Client',
          eventDate: booking?.event_date ? String(booking.event_date).slice(0, 10) : '-',
          bookingTotal,
          amountPaid: amt,
          totalPaidForBooking,
          previousBalanceBefore,
          remainingBalance,
          methodDisplay,
          methodCategory,
          payDate,
          effectiveStatus,
          txRef: meta.refOverride ?? p.transaction_ref ?? '',
          notesDisplay: meta.notesOverride ?? p.notes ?? '',
          recordedBy: meta.recordedBy || user?.full_name || 'AM.Sakeeb'
        };
      })
      .reverse();
  }, [payments, bookings, customers, payMetaMap, todayStr, user]);

  // Summary Cards Metrics
  const summaryStats = useMemo(() => {
    const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
    const totalRevenue = activeBookings.reduce((s, b) => s + (Number(b.total_amount) || 0), 0);
    const totalReceived = enrichedPayments
      .filter((p) => p.effectiveStatus !== 'Pending' && p.effectiveStatus !== 'Refunded')
      .reduce((s, p) => s + p.amountPaid, 0);
    const outstandingBalance = activeBookings.reduce(
      (s, b) => s + Math.max(0, Number(b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.advance_paid || 0)))),
      0
    );
    const todaysPayments = enrichedPayments
      .filter((p) => p.payDate === todayStr && p.effectiveStatus !== 'Refunded')
      .reduce((s, p) => s + p.amountPaid, 0);

    return { totalRevenue, totalReceived, outstandingBalance, todaysPayments };
  }, [bookings, enrichedPayments, todayStr]);

  // Filtering + Sorting
  const filteredPayments = useMemo(() => {
    const qPay = searchPayId.trim().toLowerCase().replace('#', '').replace('pay-', '');
    const qBkg = searchBookingId.trim().toLowerCase().replace('#', '').replace('bkg-', '');
    const qCust = searchCustomer.trim().toLowerCase();

    const list = enrichedPayments.filter((p) => {
      if (qPay && !String(p.payment_id).includes(qPay) && !p.displayId.toLowerCase().includes(qPay)) {
        return false;
      }
      if (qBkg && !String(p.booking_id).includes(qBkg)) return false;
      if (qCust && !p.customerName.toLowerCase().includes(qCust)) return false;
      if (statusFilter !== 'All' && p.effectiveStatus !== statusFilter) return false;
      if (methodFilter !== 'All' && p.methodCategory !== methodFilter) return false;
      if (dateFrom && p.payDate < dateFrom) return false;
      if (dateTo && p.payDate > dateTo) return false;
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
    enrichedPayments,
    searchPayId,
    searchBookingId,
    searchCustomer,
    statusFilter,
    methodFilter,
    dateFrom,
    dateTo,
    sortBy,
    sortDir
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPayments = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredPayments.slice(start, start + rowsPerPage);
  }, [filteredPayments, safePage, rowsPerPage]);

  const hasFilters = Boolean(
    searchPayId ||
      searchBookingId ||
      searchCustomer ||
      statusFilter !== 'All' ||
      methodFilter !== 'All' ||
      dateFrom ||
      dateTo
  );

  const clearFilters = () => {
    setSearchPayId('');
    setSearchBookingId('');
    setSearchCustomer('');
    setStatusFilter('All');
    setMethodFilter('All');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };

  const toggleSort = (field) => {
    if (sortBy === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  // ---------------- ANALYTICS CALCULATIONS ----------------
  const analytics = useMemo(() => {
    const monthTotals = {};
    const methodTotals = { Cash: 0, 'Bank Transfer': 0, Card: 0, 'Online Payment': 0, Other: 0 };

    enrichedPayments.forEach((p) => {
      if (p.effectiveStatus === 'Refunded' || p.effectiveStatus === 'Pending') return;
      const ym = (p.payDate || todayStr).slice(0, 7);
      monthTotals[ym] = (monthTotals[ym] || 0) + p.amountPaid;
      methodTotals[p.methodCategory] = (methodTotals[p.methodCategory] || 0) + p.amountPaid;
    });

    const monthlySeries = Object.entries(monthTotals)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, total]) => ({ month, total }));
    const maxMonth = Math.max(...monthlySeries.map((m) => m.total), 1);

    const methodTotalSum = Object.values(methodTotals).reduce((a, b) => a + b, 0) || 1;
    const methodBreakdown = Object.entries(methodTotals).map(([name, amount]) => ({
      name,
      amount,
      pct: Math.round((amount / methodTotalSum) * 100)
    }));

    const paidRatio =
      summaryStats.totalRevenue > 0
        ? Math.min(100, Math.round((summaryStats.totalReceived / summaryStats.totalRevenue) * 100))
        : 0;

    return { monthlySeries, maxMonth, methodBreakdown, paidRatio };
  }, [enrichedPayments, summaryStats, todayStr]);

  // ---------------- RECORD / EDIT PAYMENT MODAL ----------------
  const selectedFormBooking = useMemo(
    () => bookings.find((b) => String(b.booking_id) === String(payForm.booking_id)) || null,
    [bookings, payForm.booking_id]
  );

  const formBookingPaidBefore = useMemo(() => {
    if (!selectedFormBooking) return 0;
    return enrichedPayments
      .filter(
        (p) =>
          p.booking_id === selectedFormBooking.booking_id &&
          p.payment_id !== editingPaymentId &&
          p.effectiveStatus !== 'Pending' &&
          p.effectiveStatus !== 'Refunded'
      )
      .reduce((s, p) => s + p.amountPaid, 0);
  }, [selectedFormBooking, enrichedPayments, editingPaymentId]);

  const formOutstandingBefore = useMemo(() => {
    if (!selectedFormBooking) return 0;
    return Math.max(0, (Number(selectedFormBooking.total_amount) || 0) - formBookingPaidBefore);
  }, [selectedFormBooking, formBookingPaidBefore]);

  const formRemainingAfter = useMemo(() => {
    const amt = parseFloat(payForm.amount) || 0;
    return Math.max(0, formOutstandingBefore - amt);
  }, [formOutstandingBefore, payForm.amount]);

  const openRecordForBooking = (bookingId = '') => {
    setEditingPaymentId(null);
    const chosenId = bookingId ? String(bookingId) : bookings[0]?.booking_id ? String(bookings[0].booking_id) : '';
    setPayForm({
      booking_id: chosenId,
      amount: '',
      payment_date: todayStr,
      payment_method: 'Bank Transfer',
      payment_type: 'Advance',
      transaction_ref: '',
      notes: '',
      status: 'Paid'
    });
    setFormError('');
    setRecordModalOpen(true);
  };

  const openEditPayment = (p) => {
    setEditingPaymentId(p.payment_id);
    setPayForm({
      booking_id: String(p.booking_id),
      amount: String(p.amountPaid),
      payment_date: p.payDate,
      payment_method: p.methodCategory,
      payment_type: p.payment_type || 'Advance',
      transaction_ref: p.txRef,
      notes: p.notesDisplay,
      status: p.effectiveStatus === 'Partially Paid' ? 'Paid' : p.effectiveStatus
    });
    setFormError('');
    setRecordModalOpen(true);
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');

    if (!selectedFormBooking) return setFormError('Please select a valid Booking.');
    const amt = parseFloat(payForm.amount);
    if (!amt || amt <= 0) return setFormError('Payment amount must be greater than zero.');
    if (!editingPaymentId && amt > formOutstandingBefore && formOutstandingBefore > 0) {
      return setFormError(
        `Payment exceeds outstanding balance (${formatCurrencyLKR(formOutstandingBefore)}). Overpayment is disabled.`
      );
    }
    if (!editingPaymentId && formOutstandingBefore === 0) {
      return setFormError('This booking is already fully paid (Outstanding Balance: LKR 0).');
    }
    if (!payForm.payment_date) return setFormError('Payment Date is required.');

    const cleanRef = payForm.transaction_ref.trim();
    if (cleanRef) {
      const dupRef = enrichedPayments.find(
        (p) =>
          p.txRef &&
          p.txRef.toLowerCase() === cleanRef.toLowerCase() &&
          p.payment_id !== editingPaymentId
      );
      if (dupRef) {
        return setFormError(`Duplicate transaction reference "${cleanRef}" already used on ${dupRef.displayId}.`);
      }
    }

    setSubmitting(true);
    try {
      if (editingPaymentId) {
        // Backend lacks PUT /api/payments/{id}; store non-destructive metadata override cleanly
        const nextMap = {
          ...payMetaMap,
          [editingPaymentId]: {
            ...(payMetaMap[editingPaymentId] || {}),
            customDate: payForm.payment_date,
            methodOverride: payForm.payment_method,
            refOverride: cleanRef,
            notesOverride: payForm.notes.trim(),
            statusOverride: payForm.status,
            recordedBy: user?.full_name || 'AM.Sakeeb'
          }
        };
        setPayMetaMap(nextMap);
        saveJson(STORAGE_KEY_PAY_META, nextMap);
        setRecordModalOpen(false);
        notify(`Updated metadata for #PAY-${editingPaymentId} (backend lacks PUT /api/payments/{id}).`);
        return;
      }

      const autoType =
        formRemainingAfter === 0 && formBookingPaidBefore > 0
          ? 'Final Balance'
          : formBookingPaidBefore === 0
          ? 'Advance'
          : 'Installment';

      const res = await api.post('/payments', {
        booking_id: selectedFormBooking.booking_id,
        amount: amt,
        payment_type: payForm.payment_type || autoType,
        payment_method: payForm.payment_method,
        payment_status: payForm.status === 'Pending' || payForm.status === 'Refunded' ? payForm.status : 'Paid',
        transaction_ref: cleanRef || null,
        notes: payForm.notes.trim() || null
      });

      if (res.data?.payment_id) {
        const nextMap = {
          ...payMetaMap,
          [res.data.payment_id]: {
            customDate: payForm.payment_date,
            recordedBy: user?.full_name || 'AM.Sakeeb'
          }
        };
        setPayMetaMap(nextMap);
        saveJson(STORAGE_KEY_PAY_META, nextMap);
      }

      await loadAllData();
      setRecordModalOpen(false);
      notify(`Payment of ${formatCurrencyLKR(amt)} recorded for #BKG-${selectedFormBooking.booking_id}!`);
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save payment.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- REAL PDF RECEIPT GENERATOR ----------------
  const generateReceiptPDF = (p, printMode = false) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
    const purple = [108, 59, 255];
    const dark = [23, 32, 68];

    doc.setFillColor(...purple);
    doc.rect(0, 0, 148, 26, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('SMART STUDIO — SRI LANKA', 10, 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(pricingRules?.studio_address || 'Galle Road, Colombo 03, Sri Lanka', 10, 17);
    doc.text('Tel: +94 77 000 0000  |  Official Payment Receipt', 10, 22);

    doc.setTextColor(...dark);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`RECEIPT #${p.receiptNumber}`, 10, 35);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Payment ID: ${p.displayId}   |   Booking ID: #BKG-${p.booking_id}`, 10, 41);
    doc.text(`Customer: ${p.customerName}`, 10, 46);
    doc.text(`Payment Date: ${p.payDate}   |   Method: ${p.methodDisplay}`, 10, 51);
    if (p.txRef) doc.text(`Transaction Ref: ${p.txRef}`, 10, 56);

    autoTable(doc, {
      startY: 62,
      head: [['DESCRIPTION', 'AMOUNT (LKR)']],
      body: [
        ['Booking Total', formatCurrencyLKR(p.bookingTotal)],
        ['Previous Balance', formatCurrencyLKR(p.previousBalanceBefore)],
        ['Amount Received Now', formatCurrencyLKR(p.amountPaid)],
        ['Remaining Balance', formatCurrencyLKR(p.remainingBalance)]
      ],
      theme: 'grid',
      headStyles: { fillColor: purple, textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8.5, textColor: dark },
      columnStyles: {
        0: { cellWidth: 82 },
        1: { cellWidth: 46, halign: 'right', fontStyle: 'bold' }
      }
    });

    const yNotes = doc.lastAutoTable.finalY + 8;
    doc.setFontSize(8);
    doc.text(`Payment Notes: ${p.notesDisplay || 'Thank you for your payment.'}`, 10, yNotes, { maxWidth: 128 });
    doc.text(`Status: ${p.effectiveStatus}  |  Recorded By: ${p.recordedBy}`, 10, yNotes + 10);

    if (printMode) {
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
      notify(`Opened printable receipt for ${p.displayId}.`);
    } else {
      doc.save(`SmartStudio_Receipt_${p.receiptNumber}.pdf`);
      notify(`Downloaded Receipt ${p.receiptNumber}.pdf`);
    }
  };

  // Export Payments CSV / PDF
  const handleExportCSV = () => {
    setExportMenuOpen(false);
    const headers = [
      'Payment ID', 'Booking ID', 'Customer Name', 'Event Date', 'Booking Total (LKR)',
      'Amount Paid (LKR)', 'Remaining Balance (LKR)', 'Payment Method', 'Payment Date', 'Status', 'Reference'
    ];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredPayments.map((p) =>
      [
        p.displayId, `#BKG-${p.booking_id}`, p.customerName, p.eventDate, p.bookingTotal,
        p.amountPaid, p.remainingBalance, p.methodDisplay, p.payDate, p.effectiveStatus, p.txRef
      ].map(esc).join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartStudio_Payments_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredPayments.length} payment(s) to CSV.`);
  };

  const handleExportPDF = () => {
    setExportMenuOpen(false);
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    doc.setFillColor(108, 59, 255);
    doc.rect(0, 0, 297, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('SMART STUDIO — PAYMENTS & FINANCIAL TRANSACTIONS', 14, 13);

    autoTable(doc, {
      startY: 26,
      head: [['Payment ID', 'Booking ID', 'Customer', 'Event Date', 'Total (LKR)', 'Paid (LKR)', 'Balance (LKR)', 'Method', 'Date', 'Status']],
      body: filteredPayments.map((p) => [
        p.displayId, `#BKG-${p.booking_id}`, p.customerName, p.eventDate,
        formatCurrencyLKR(p.bookingTotal), formatCurrencyLKR(p.amountPaid),
        formatCurrencyLKR(p.remainingBalance), p.methodDisplay, p.payDate, p.effectiveStatus
      ]),
      theme: 'striped',
      headStyles: { fillColor: [108, 59, 255], textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7, textColor: [23, 32, 68] }
    });
    doc.save(`SmartStudio_Payments_${todayStr}.pdf`);
    notify(`Exported ${filteredPayments.length} payment(s) to PDF.`);
  };

  const detailPayment = useMemo(
    () => (detailPaymentId ? enrichedPayments.find((p) => p.payment_id === detailPaymentId) || null : null),
    [detailPaymentId, enrichedPayments]
  );

  const detailBookingHistory = useMemo(() => {
    if (!detailPayment) return [];
    return enrichedPayments.filter((p) => p.booking_id === detailPayment.booking_id);
  }, [detailPayment, enrichedPayments]);

  return (
    <div className="pay-page-scope space-y-5 pay-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="pay-surface-white pay-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <CreditCard size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black pay-text-main tracking-tight">Payments Management</h2>
            <p className="text-xs pay-text-muted mt-0.5">
              Track customer payments, advances, outstanding balances, and transactions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((o) => !o)}
              className="pay-surface-lavender border px-4 py-2.5 rounded-xl text-xs font-bold pay-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} className="text-[#6C3BFF]" />
              <span>Export Payments</span>
            </button>
            {exportMenuOpen && (
              <div
                className="pay-surface-white absolute right-0 mt-2 w-44 rounded-2xl border shadow-xl z-30 py-1.5"
                onMouseLeave={() => setExportMenuOpen(false)}
              >
                <button type="button" onClick={handleExportCSV} className="w-full text-left px-4 py-2 text-xs font-semibold pay-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer">
                  <FileText size={13} /> Export CSV (.csv)
                </button>
                <button type="button" onClick={handleExportPDF} className="w-full text-left px-4 py-2 text-xs font-semibold pay-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer">
                  <Download size={13} /> Export PDF (.pdf)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => openRecordForBooking()}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Revenue (LKR)', val: formatCurrencyLKR(summaryStats.totalRevenue), sub: 'Active booked contracts', icon: TrendingUp, bg: 'bg-[#F1EDFF] text-[#6C3BFF]', cls: 'text-[#172044]' },
          { label: 'Total Payments Received', val: formatCurrencyLKR(summaryStats.totalReceived), sub: 'Cleared advances & balances', icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600', cls: 'text-emerald-600' },
          { label: 'Outstanding Balance', val: formatCurrencyLKR(summaryStats.outstandingBalance), sub: 'Remaining receivables', icon: AlertTriangle, bg: 'bg-orange-50 text-orange-600', cls: 'text-orange-600' },
          { label: "Today's Payments", val: formatCurrencyLKR(summaryStats.todaysPayments), sub: `Recorded on ${todayStr}`, icon: Wallet, bg: 'bg-blue-50 text-blue-600', cls: 'text-blue-600' }
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="pay-surface-white pay-card-shadow rounded-2xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold pay-text-muted">{c.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${c.bg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-xl font-black mt-2.5 font-mono truncate ${c.cls}`}>{c.val}</div>
              <div className="text-[10px] pay-text-muted mt-0.5">{c.sub}</div>
            </div>
          );
        })}
      </div>

      {/* ================= 5. SEARCH & FILTERS ================= */}
      <div className="pay-surface-white pay-card-shadow rounded-3xl border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold pay-text-main">
            <Filter size={14} className="text-[#6C3BFF]" />
            <span>Search &amp; Filter Payments</span>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="flex items-center gap-1 text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] px-3 py-1 rounded-lg cursor-pointer">
              <RotateCcw size={12} /> Clear Filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input type="text" placeholder="Payment ID (#PAY)" value={searchPayId} onChange={(e) => { setSearchPayId(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl pl-8 pr-2 py-2 text-xs" />
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input type="text" placeholder="Booking ID (#BKG)" value={searchBookingId} onChange={(e) => { setSearchBookingId(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl pl-8 pr-2 py-2 text-xs" />
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input type="text" placeholder="Customer Name" value={searchCustomer} onChange={(e) => { setSearchCustomer(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl pl-8 pr-2 py-2 text-xs" />
          </div>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl px-2.5 py-2 text-xs font-medium cursor-pointer">
            <option value="All">All Statuses</option>
            {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl px-2.5 py-2 text-xs font-medium cursor-pointer">
            <option value="All">All Methods</option>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <input type="date" title="Payment Date From" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl px-2.5 py-2 text-xs" />
          <input type="date" title="Payment Date To" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }} className="pay-input w-full border rounded-xl px-2.5 py-2 text-xs" />
        </div>
      </div>

      {/* ================= 6. PAYMENTS TABLE ================= */}
      <div className="pay-surface-white pay-card-shadow rounded-3xl border overflow-hidden">
        <div className="pay-table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1160px]">
            <thead className="pay-surface-lavender border-b border-[#EAE8FB]">
              <tr>
                {[
                  { label: 'Payment ID', key: 'payment_id' },
                  { label: 'Booking ID', key: 'booking_id' },
                  { label: 'Customer Name', key: 'customerName' },
                  { label: 'Event Date', key: 'eventDate' },
                  { label: 'Total Booking (LKR)', key: 'bookingTotal' },
                  { label: 'Amount Paid (LKR)', key: 'amountPaid' },
                  { label: 'Remaining Balance', key: 'remainingBalance' },
                  { label: 'Payment Method', key: null },
                  { label: 'Payment Date', key: 'payDate' },
                  { label: 'Status', key: null },
                  { label: 'Actions', key: null }
                ].map((col, idx) => (
                  <th key={col.label} className={`py-3.5 px-3 text-[11px] font-bold uppercase tracking-wide pay-text-muted whitespace-nowrap ${idx === 10 ? 'text-right pr-4' : ''}`}>
                    {col.key ? (
                      <button type="button" onClick={() => toggleSort(col.key)} className="inline-flex items-center gap-1 hover:text-[#6C3BFF] cursor-pointer">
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
              {paginatedPayments.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center">
                    <CreditCard size={28} className="mx-auto text-[#B8AAF7] mb-2" />
                    <p className="text-sm font-bold pay-text-main">No matching payment records found</p>
                    <p className="text-xs pay-text-muted">Adjust filters or click &quot;Record Payment&quot; to log a transaction.</p>
                  </td>
                </tr>
              ) : (
                paginatedPayments.map((p) => {
                  const badge = getPaymentStatusBadge(p.effectiveStatus);
                  return (
                    <tr key={p.payment_id} onClick={() => setDetailPaymentId(p.payment_id)} className="hover:bg-[#F8F7FF] transition cursor-pointer">
                      <td className="py-3.5 px-3 font-mono font-bold text-[#6C3BFF] whitespace-nowrap">{p.displayId}</td>
                      <td className="py-3.5 px-3 font-mono font-bold pay-text-main whitespace-nowrap">#BKG-{p.booking_id}</td>
                      <td className="py-3.5 px-3 font-bold pay-text-main whitespace-nowrap">{p.customerName}</td>
                      <td className="py-3.5 px-3 font-mono pay-text-muted whitespace-nowrap">{p.eventDate}</td>
                      <td className="py-3.5 px-3 font-mono font-semibold pay-text-main whitespace-nowrap">{formatCurrencyLKR(p.bookingTotal)}</td>
                      <td className="py-3.5 px-3 font-mono font-black text-emerald-600 whitespace-nowrap">{formatCurrencyLKR(p.amountPaid)}</td>
                      <td className="py-3.5 px-3 font-mono font-bold whitespace-nowrap">
                        <span className={p.remainingBalance > 0 ? 'text-orange-600' : 'text-emerald-600'}>
                          {formatCurrencyLKR(p.remainingBalance)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 pay-text-main whitespace-nowrap">{p.methodDisplay}</td>
                      <td className="py-3.5 px-3 font-mono pay-text-muted whitespace-nowrap">{p.payDate}</td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold ${badge.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          {p.effectiveStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 pr-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => setDetailPaymentId(p.payment_id)} title="View Details" className="p-1.5 rounded-lg pay-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"><Eye size={14} /></button>
                          <button type="button" onClick={() => openRecordForBooking(p.booking_id)} title="Record Another Payment" className="p-1.5 rounded-lg pay-text-muted hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer"><Plus size={14} /></button>
                          <button type="button" onClick={() => openEditPayment(p)} title="Edit" className="p-1.5 rounded-lg pay-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"><Edit3 size={14} /></button>
                          <button type="button" onClick={() => setReceiptPayment(p)} title="Preview / Download Receipt" className="p-1.5 rounded-lg pay-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"><Receipt size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="pay-surface-lavender border-t border-[#EAE8FB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 pay-text-muted">
            <span>
              Showing <strong className="pay-text-main">{filteredPayments.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1}</strong>–
              <strong className="pay-text-main">{Math.min(safePage * rowsPerPage, filteredPayments.length)}</strong> of{' '}
              <strong className="pay-text-main">{filteredPayments.length}</strong> payments
            </span>
            <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="pay-input border rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer">
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} / page</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" disabled={safePage <= 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} className="pay-surface-white border rounded-xl px-2.5 py-1.5 disabled:opacity-40 cursor-pointer"><ChevronLeft size={14} /></button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pn) => (
              <button key={pn} type="button" onClick={() => setCurrentPage(pn)} className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${pn === safePage ? 'bg-[#6C3BFF] text-white' : 'pay-surface-white border pay-text-muted'}`}>{pn}</button>
            ))}
            <button type="button" disabled={safePage >= totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} className="pay-surface-white border rounded-xl px-2.5 py-1.5 disabled:opacity-40 cursor-pointer"><ChevronRight size={14} /></button>
          </div>
        </div>
      </div>

      {/* ================= 13. PAYMENT ANALYTICS SECTION ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Payments by Month */}
        <div className="pay-surface-white pay-card-shadow rounded-3xl border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">Payments by Month</h3>
            <TrendingUp size={15} className="text-[#6C3BFF]" />
          </div>
          {analytics.monthlySeries.length === 0 ? (
            <p className="text-xs pay-text-muted py-6 text-center">No payment data yet.</p>
          ) : (
            <div className="flex items-end gap-3 h-36 pt-4">
              {analytics.monthlySeries.map((m) => {
                const h = Math.max(16, Math.round((m.total / analytics.maxMonth) * 100));
                return (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-1.5">
                    <span className="text-[9px] font-mono font-bold text-[#6C3BFF]">
                      {Math.round(m.total / 1000)}k
                    </span>
                    <div className="w-full max-w-[34px] rounded-t-xl bg-gradient-to-t from-[#6C3BFF] to-[#A78BFA]" style={{ height: `${h}%` }} />
                    <span className="text-[10px] font-mono pay-text-muted">{m.month.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment Method Breakdown */}
        <div className="pay-surface-white pay-card-shadow rounded-3xl border p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">Payment Method Breakdown</h3>
          <div className="space-y-2.5">
            {analytics.methodBreakdown.map((m) => (
              <div key={m.name} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold pay-text-main">{m.name}</span>
                  <span className="font-mono font-bold pay-text-muted">{formatCurrencyLKR(m.amount)} ({m.pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-[#F1EDFF] overflow-hidden">
                  <div className="h-full rounded-full bg-[#6C3BFF]" style={{ width: `${m.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Paid vs Outstanding + Recent Transactions */}
        <div className="pay-surface-white pay-card-shadow rounded-3xl border p-5 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">Paid vs Outstanding</h3>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between font-bold">
              <span className="text-emerald-600">Collected ({analytics.paidRatio}%)</span>
              <span className="text-orange-600">Remaining ({100 - analytics.paidRatio}%)</span>
            </div>
            <div className="h-3 rounded-full bg-orange-100 overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${analytics.paidRatio}%` }} />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="text-[10px] font-bold uppercase pay-text-muted">Recent Transactions</div>
            {enrichedPayments.slice(0, 3).map((p) => (
              <div key={p.payment_id} className="pay-surface-lavender border rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                <span className="font-bold pay-text-main truncate max-w-[140px]">{p.customerName}</span>
                <span className="font-mono font-black text-emerald-600">{formatCurrencyLKR(p.amountPaid)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================= 8 & 9. RECORD / EDIT PAYMENT MODAL ================= */}
      {recordModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setRecordModalOpen(false)}>
          <div className="pay-surface-white border rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 pay-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <h3 className="text-base font-black pay-text-main">
                {editingPaymentId ? `Edit Payment #PAY-${editingPaymentId}` : 'Record New Payment'}
              </h3>
              <button type="button" onClick={() => setRecordModalOpen(false)} className="pay-text-muted cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleSavePayment} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} /> {formError}
                </div>
              )}

              {/* Booking Info */}
              <div className="pay-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Booking Information</h4>
                <select
                  disabled={Boolean(editingPaymentId)}
                  value={payForm.booking_id}
                  onChange={(e) => setPayForm({ ...payForm, booking_id: e.target.value })}
                  className="pay-input w-full border rounded-xl p-2.5 text-xs font-semibold disabled:opacity-60"
                >
                  <option value="">-- Select Booking ID --</option>
                  {bookings.map((b) => (
                    <option key={b.booking_id} value={b.booking_id}>
                      #BKG-{b.booking_id} — {b.customer_name} ({String(b.event_date).slice(0, 10)})
                    </option>
                  ))}
                </select>

                {selectedFormBooking && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs pt-1">
                    <div><span className="pay-text-muted block text-[10px]">Customer</span><strong>{selectedFormBooking.customer_name}</strong></div>
                    <div><span className="pay-text-muted block text-[10px]">Event Category</span><strong className="truncate block">{selectedFormBooking.event_type}</strong></div>
                    <div><span className="pay-text-muted block text-[10px]">Event Date</span><strong className="font-mono">{String(selectedFormBooking.event_date).slice(0, 10)}</strong></div>
                    <div><span className="pay-text-muted block text-[10px]">Booking Total</span><strong className="font-mono">{formatCurrencyLKR(selectedFormBooking.total_amount)}</strong></div>
                    <div><span className="pay-text-muted block text-[10px]">Previous Payments</span><strong className="font-mono text-emerald-600">{formatCurrencyLKR(formBookingPaidBefore)}</strong></div>
                    <div><span className="pay-text-muted block text-[10px]">Outstanding Balance</span><strong className="font-mono text-orange-600">{formatCurrencyLKR(formOutstandingBefore)}</strong></div>
                  </div>
                )}
              </div>

              {/* Payment Info */}
              <div className="pay-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Payment Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold pay-text-main mb-1">Payment Amount (LKR) *</label>
                    <input
                      type="number"
                      min="1"
                      required
                      disabled={Boolean(editingPaymentId)}
                      placeholder="e.g. 50000"
                      value={payForm.amount}
                      onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                      className="pay-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold pay-text-main mb-1">Payment Date *</label>
                    <input
                      type="date"
                      required
                      value={payForm.payment_date}
                      onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })}
                      className="pay-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold pay-text-main mb-1">Payment Method</label>
                    <select
                      value={payForm.payment_method}
                      onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                      className="pay-input w-full border rounded-xl p-2.5 text-xs font-semibold"
                    >
                      {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold pay-text-main mb-1">Transaction Reference</label>
                    <input
                      type="text"
                      placeholder="e.g. CEFTS-90412"
                      value={payForm.transaction_ref}
                      onChange={(e) => setPayForm({ ...payForm, transaction_ref: e.target.value })}
                      className="pay-input w-full border rounded-xl p-2.5 text-xs font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold pay-text-main mb-1">Payment Notes</label>
                  <input
                    type="text"
                    placeholder="Advance installment / bank deposit details..."
                    value={payForm.notes}
                    onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                    className="pay-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>

                {!editingPaymentId && selectedFormBooking && (
                  <div className="pay-surface-white border rounded-xl p-3 flex justify-between items-center text-xs">
                    <span className="font-semibold pay-text-muted">Auto-Calculated Remaining Balance:</span>
                    <span className="font-mono font-black text-[#6C3BFF]">{formatCurrencyLKR(formRemainingAfter)}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRecordModalOpen(false)} className="pay-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold pay-text-muted cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer">
                  {submitting ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= 10 & 11. PAYMENT DETAILS & BOOKING HISTORY DRAWER ================= */}
      {detailPayment && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end" onClick={() => setDetailPaymentId(null)}>
          <div className="pay-surface-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl border-l border-[#EAE8FB] p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black pay-text-main">Payment Details {detailPayment.displayId}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${getPaymentStatusBadge(detailPayment.effectiveStatus).bg}`}>
                    {detailPayment.effectiveStatus}
                  </span>
                </div>
                <p className="text-xs pay-text-muted">Receipt #{detailPayment.receiptNumber}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setReceiptPayment(detailPayment)} className="px-3 py-1.5 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] text-xs font-bold cursor-pointer flex items-center gap-1">
                  <Receipt size={13} /> Receipt
                </button>
                <button type="button" onClick={() => setDetailPaymentId(null)} className="pay-text-muted cursor-pointer"><X size={18} /></button>
              </div>
            </div>

            {/* Customer & Booking Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="pay-surface-lavender border rounded-2xl p-4 space-y-1.5">
                <div className="text-[10px] font-black uppercase text-[#6C3BFF]">Customer Details</div>
                <div><span className="pay-text-muted">Name:</span> <strong>{detailPayment.customerName}</strong></div>
                <div><span className="pay-text-muted">Phone:</span> <strong className="font-mono">{detailPayment.booking?.customer_phone || detailPayment.customer?.phone || '-'}</strong></div>
                <div><span className="pay-text-muted">Email:</span> <strong>{detailPayment.booking?.customer_email || detailPayment.customer?.email || '-'}</strong></div>
              </div>
              <div className="pay-surface-lavender border rounded-2xl p-4 space-y-1.5">
                <div className="text-[10px] font-black uppercase text-[#6C3BFF]">Booking Details</div>
                <div><span className="pay-text-muted">Booking ID:</span> <strong className="font-mono text-[#6C3BFF]">#BKG-{detailPayment.booking_id}</strong></div>
                <div><span className="pay-text-muted">Category:</span> <strong>{detailPayment.booking?.event_type || '-'}</strong></div>
                <div><span className="pay-text-muted">Event Date:</span> <strong className="font-mono">{detailPayment.eventDate}</strong></div>
                <div><span className="pay-text-muted">Package:</span> <strong>{detailPayment.booking?.selected_services || '-'}</strong></div>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="pay-surface-lavender border rounded-2xl p-3.5">
                <div className="text-[10px] font-bold uppercase pay-text-muted">Booking Total</div>
                <div className="text-sm font-black font-mono mt-1">{formatCurrencyLKR(detailPayment.bookingTotal)}</div>
              </div>
              <div className="pay-surface-lavender border rounded-2xl p-3.5">
                <div className="text-[10px] font-bold uppercase pay-text-muted">Total Paid</div>
                <div className="text-sm font-black font-mono text-emerald-600 mt-1">{formatCurrencyLKR(detailPayment.totalPaidForBooking)}</div>
              </div>
              <div className="pay-surface-lavender border rounded-2xl p-3.5">
                <div className="text-[10px] font-bold uppercase pay-text-muted">Remaining Balance</div>
                <div className="text-sm font-black font-mono text-orange-600 mt-1">{formatCurrencyLKR(detailPayment.remainingBalance)}</div>
              </div>
            </div>

            {/* Transaction History for this Booking */}
            <div className="pay-surface-lavender border rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black uppercase text-[#6C3BFF] flex items-center gap-1.5">
                  <Clock size={13} /> Transaction History (#BKG-{detailPayment.booking_id})
                </span>
                {detailPayment.remainingBalance > 0 && (
                  <button
                    type="button"
                    onClick={() => { setDetailPaymentId(null); openRecordForBooking(detailPayment.booking_id); }}
                    className="bg-[#6C3BFF] text-white px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer"
                  >
                    + Add Installment
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {detailBookingHistory.map((tx) => (
                  <div key={tx.payment_id} className="pay-surface-white border rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold pay-text-main">
                        <span className="font-mono text-[#6C3BFF] mr-2">{tx.displayId}</span>
                        {tx.payment_type} ({tx.methodDisplay})
                      </div>
                      <div className="text-[10px] pay-text-muted">
                        Date: {tx.payDate} · Ref: {tx.txRef || '—'} · Recorded by: {tx.recordedBy}
                      </div>
                    </div>
                    <div className="font-mono font-black text-emerald-600">{formatCurrencyLKR(tx.amountPaid)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 12. PAYMENT RECEIPT PREVIEW / PRINT / PDF MODAL ================= */}
      {receiptPayment && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setReceiptPayment(null)}>
          <div className="pay-surface-white border rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-[#6C3BFF] to-[#8B5CF6] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <Camera size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-black">SMART STUDIO — SRI LANKA</h3>
                  <p className="text-[11px] text-purple-100">{pricingRules?.studio_address || 'Colombo 03'}</p>
                </div>
              </div>
              <button type="button" onClick={() => setReceiptPayment(null)} className="text-white/80 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex justify-between border-b border-[#EAE8FB] pb-3">
                <div>
                  <div className="text-[10px] uppercase font-bold pay-text-muted">Receipt Number</div>
                  <div className="text-sm font-black font-mono text-[#6C3BFF]">#{receiptPayment.receiptNumber}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold pay-text-muted">Payment / Booking</div>
                  <div className="font-mono font-bold">{receiptPayment.displayId} · #BKG-{receiptPayment.booking_id}</div>
                </div>
              </div>

              <div className="pay-surface-lavender border rounded-2xl p-4 space-y-1.5">
                <div className="flex justify-between"><span className="pay-text-muted">Customer Name:</span><strong>{receiptPayment.customerName}</strong></div>
                <div className="flex justify-between"><span className="pay-text-muted">Payment Date:</span><strong className="font-mono">{receiptPayment.payDate}</strong></div>
                <div className="flex justify-between"><span className="pay-text-muted">Payment Method:</span><strong>{receiptPayment.methodDisplay}</strong></div>
                <div className="flex justify-between"><span className="pay-text-muted">Previous Balance:</span><strong className="font-mono">{formatCurrencyLKR(receiptPayment.previousBalanceBefore)}</strong></div>
                <div className="flex justify-between"><span className="pay-text-muted">Amount Received:</span><strong className="font-mono text-emerald-600">{formatCurrencyLKR(receiptPayment.amountPaid)}</strong></div>
                <div className="flex justify-between border-t border-[#EAE8FB] pt-1.5"><span className="font-bold">Remaining Balance:</span><strong className="font-mono text-[#6C3BFF]">{formatCurrencyLKR(receiptPayment.remainingBalance)}</strong></div>
              </div>

              {receiptPayment.notesDisplay && (
                <div className="text-[11px] pay-text-muted">
                  <strong>Notes:</strong> {receiptPayment.notesDisplay}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => generateReceiptPDF(receiptPayment, true)} className="pay-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold pay-text-main flex items-center gap-1.5 cursor-pointer">
                  <Printer size={13} /> Print Receipt
                </button>
                <button type="button" onClick={() => generateReceiptPDF(receiptPayment, false)} className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <Download size={13} /> Download Receipt PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
