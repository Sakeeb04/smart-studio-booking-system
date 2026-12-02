import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  Download,
  CalendarDays,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Package,
  CreditCard,
  UserCheck,
  FileSpreadsheet,
  FileText,
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Crown,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import './ReportsPage.css';

const STORAGE_KEY_REPORTS = 'studio_reports_history_v1';
const STORAGE_KEY_CRM_TAGS = 'studio_crm_tags_v1';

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

const formatCurrencyLKR = (val) => `LKR ${Math.round(Number(val) || 0).toLocaleString('en-LK')}`;

const addDaysISO = (baseStr, days) => {
  const d = new Date(`${baseStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const getPresetRange = (preset, todayStr) => {
  switch (preset) {
    case 'today':
      return { start: todayStr, end: todayStr, label: 'Today' };
    case '7d':
      return { start: addDaysISO(todayStr, -6), end: todayStr, label: 'Last 7 Days' };
    case '30d':
      return { start: addDaysISO(todayStr, -29), end: todayStr, label: 'Last 30 Days' };
    case 'this_month': {
      const ym = todayStr.slice(0, 7);
      const [y, m] = ym.split('-').map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      return { start: `${ym}-01`, end: `${ym}-${String(lastDay).padStart(2, '0')}`, label: 'This Month' };
    }
    case 'this_year': {
      const y = todayStr.slice(0, 4);
      return { start: `${y}-01-01`, end: `${y}-12-31`, label: 'This Year' };
    }
    default:
      return { start: '2020-01-01', end: '2099-12-31', label: 'All Time' };
  }
};

const getPreviousRange = (startStr, endStr) => {
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  const diffDays = Math.max(1, Math.round((e - s) / 86400000) + 1);
  const prevEnd = new Date(s);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (diffDays - 1));
  return {
    start: prevStart.toISOString().slice(0, 10),
    end: prevEnd.toISOString().slice(0, 10)
  };
};

const calcDelta = (current, prev) => {
  if (!prev || prev <= 0) return null;
  return Math.round(((current - prev) / prev) * 100);
};

const classifyEventCategory = (rawType) => {
  const t = String(rawType || '').toLowerCase();
  if (t.includes('poruwa') || t.includes('wedding') || t.includes('homecoming') || t.includes('hindu')) {
    return 'Wedding';
  }
  if (t.includes('engagement') || t.includes('pre-shoot') || t.includes('preshoot')) {
    return 'Engagement';
  }
  if (t.includes('birthday') || t.includes('milestone')) {
    return 'Birthday';
  }
  if (t.includes('corporate') || t.includes('summit') || t.includes('gala')) {
    return 'Corporate';
  }
  return 'Other Events';
};

const classifyPaymentMethod = (rawMethod) => {
  const m = String(rawMethod || '').toLowerCase();
  if (m.includes('cash')) return 'Cash';
  if (m.includes('bank') || m.includes('ceft') || m.includes('transfer')) return 'Bank Transfer';
  if (m.includes('card') || m.includes('visa') || m.includes('master')) return 'Card';
  if (m.includes('online') || m.includes('frimi') || m.includes('vishwa') || m.includes('qr')) return 'Online';
  return 'Other';
};

export default function ReportsPage({
  bookings = [],
  payments = [],
  customers = [],
  packages = [],
  crew = [],
  loading = false,
  user,
  setActiveTab,
  notify,
  loadAllData
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [preset, setPreset] = useState('30d');
  const [customStart, setCustomStart] = useState(() => getPresetRange('30d', new Date().toISOString().slice(0, 10)).start);
  const [customEnd, setCustomEnd] = useState(() => getPresetRange('30d', new Date().toISOString().slice(0, 10)).end);

  const [crewAssignments, setCrewAssignments] = useState([]);
  const [fetchError, setFetchError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Recent Reports state (only real generated exports/snapshots)
  const [recentReports, setRecentReports] = useState(() => loadJson(STORAGE_KEY_REPORTS, []));
  const [reportSearch, setReportSearch] = useState('');
  const [reportTypeFilter, setReportTypeFilter] = useState('All');
  const [reportPage, setReportPage] = useState(1);
  const [viewingReport, setViewingReport] = useState(null);

  const [crmTagsMap] = useState(() => loadJson(STORAGE_KEY_CRM_TAGS, {}));

  useEffect(() => {
    let active = true;
    api
      .get('/crew/assignments')
      .then((res) => {
        if (active) setCrewAssignments(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setFetchError('Could not load crew assignments from API.');
      });
    return () => {
      active = false;
    };
  }, [bookings.length]);

  const selectQuickPreset = (p) => {
    setPreset(p);
    const rng = getPresetRange(p, todayStr);
    setCustomStart(rng.start);
    setCustomEnd(rng.end);
  };

  const activeRange = useMemo(() => {
    if (preset === 'custom') {
      return {
        start: customStart || '2020-01-01',
        end: customEnd || todayStr,
        label: `${customStart || '...'} → ${customEnd || todayStr}`
      };
    }
    return getPresetRange(preset, todayStr);
  }, [preset, customStart, customEnd, todayStr]);

  const prevRange = useMemo(
    () => getPreviousRange(activeRange.start, activeRange.end),
    [activeRange.start, activeRange.end]
  );

  const inRange = (dateVal, rng) => {
    if (!dateVal) return false;
    const ds = String(dateVal).slice(0, 10);
    return ds >= rng.start && ds <= rng.end;
  };

  // ---------------- FILTERED DATA FOR SELECTED RANGE ----------------
  const rangeBookings = useMemo(
    () => bookings.filter((b) => inRange(b.event_date, activeRange)),
    [bookings, activeRange]
  );

  const prevBookings = useMemo(
    () => bookings.filter((b) => inRange(b.event_date, prevRange)),
    [bookings, prevRange]
  );

  const rangePayments = useMemo(
    () => payments.filter((p) => inRange(p.payment_date, activeRange)),
    [payments, activeRange]
  );

  const prevPayments = useMemo(
    () => payments.filter((p) => inRange(p.payment_date, prevRange)),
    [payments, prevRange]
  );

  const rangeCustomers = useMemo(
    () => customers.filter((c) => inRange(c.created_at, activeRange)),
    [customers, activeRange]
  );

  const prevCustomers = useMemo(
    () => customers.filter((c) => inRange(c.created_at, prevRange)),
    [customers, prevRange]
  );

  // ---------------- 2. KPI SUMMARY CARDS ----------------
  const kpiStats = useMemo(() => {
    const activeB = rangeBookings.filter((b) => b.status !== 'Cancelled');
    const prevActiveB = prevBookings.filter((b) => b.status !== 'Cancelled');

    // Total Revenue = cleared payments in range (fallback to non-cancelled booking contract value only if payment date filter yields 0? Keep strictly accurate: collected payments + contract value clearly shown)
    const collectedRevenue = rangePayments
      .filter((p) => p.payment_status !== 'Refunded' && p.payment_status !== 'Pending')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const prevCollectedRevenue = prevPayments
      .filter((p) => p.payment_status !== 'Refunded' && p.payment_status !== 'Pending')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);

    const contractRevenue = activeB.reduce((s, b) => s + (Number(b.total_amount) || 0), 0);
    const prevContractRevenue = prevActiveB.reduce((s, b) => s + (Number(b.total_amount) || 0), 0);

    // Use real collected payments if > 0, else contract value (or show both cleanly!)
    const totalRevenue = collectedRevenue > 0 ? collectedRevenue : contractRevenue;
    const prevRevenue = collectedRevenue > 0 ? prevCollectedRevenue : prevContractRevenue;

    const totalBookingsCount = rangeBookings.length;
    const completedCount = rangeBookings.filter((b) => b.status === 'Completed').length;
    const pendingCount = rangeBookings.filter((b) =>
      ['Pending', 'Tentative Hold', 'Tentative'].includes(b.status)
    ).length;

    const outstandingPayments = activeB.reduce(
      (s, b) => s + Math.max(0, Number(b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.advance_paid || 0)))),
      0
    );
    const prevOutstanding = prevActiveB.reduce(
      (s, b) => s + Math.max(0, Number(b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.advance_paid || 0)))),
      0
    );

    return {
      totalRevenue,
      prevRevenue,
      collectedRevenue,
      contractRevenue,
      revenueDelta: calcDelta(totalRevenue, prevRevenue),
      totalBookingsCount,
      bookingsDelta: calcDelta(totalBookingsCount, prevBookings.length),
      completedCount,
      completedDelta: calcDelta(
        completedCount,
        prevBookings.filter((b) => b.status === 'Completed').length
      ),
      pendingCount,
      pendingDelta: calcDelta(
        pendingCount,
        prevBookings.filter((b) => ['Pending', 'Tentative Hold', 'Tentative'].includes(b.status)).length
      ),
      outstandingPayments,
      outstandingDelta: calcDelta(outstandingPayments, prevOutstanding),
      newCustomersCount: rangeCustomers.length,
      customersDelta: calcDelta(rangeCustomers.length, prevCustomers.length)
    };
  }, [rangeBookings, prevBookings, rangePayments, prevPayments, rangeCustomers, prevCustomers]);

  // ---------------- 3. REVENUE TREND & BREAKDOWN ----------------
  const revenueSeries = useMemo(() => {
    const startMs = new Date(`${activeRange.start}T00:00:00`).getTime();
    const endMs = new Date(`${activeRange.end}T00:00:00`).getTime();
    const spanDays = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
    const useMonthly = spanDays > 65;

    const buckets = {};
    // Build real records per date/month from payments + non-cancelled bookings
    rangeBookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) => {
        const key = useMonthly ? String(b.event_date).slice(0, 7) : String(b.event_date).slice(0, 10);
        if (!buckets[key]) buckets[key] = { key, revenue: 0, bookings: 0, collected: 0 };
        buckets[key].revenue += Number(b.total_amount) || 0;
        buckets[key].bookings += 1;
      });

    rangePayments
      .filter((p) => p.payment_status !== 'Refunded' && p.payment_status !== 'Pending')
      .forEach((p) => {
        const ds = String(p.payment_date || '').slice(0, 10);
        const key = useMonthly ? ds.slice(0, 7) : ds;
        if (!buckets[key]) buckets[key] = { key, revenue: 0, bookings: 0, collected: 0 };
        buckets[key].collected += Number(p.amount) || 0;
      });

    const list = Object.values(buckets).sort((a, b) => a.key.localeCompare(b.key));
    const maxVal = Math.max(...list.map((d) => Math.max(d.revenue, d.collected)), 1);
    return { list, maxVal, useMonthly };
  }, [rangeBookings, rangePayments, activeRange]);

  // ---------------- 4. BOOKING ANALYTICS (DONUT) ----------------
  const bookingStatusStats = useMemo(() => {
    const total = rangeBookings.length;
    const counts = {
      Confirmed: rangeBookings.filter((b) => b.status === 'Confirmed').length,
      Pending: rangeBookings.filter((b) => ['Pending', 'Tentative Hold', 'Tentative'].includes(b.status)).length,
      Completed: rangeBookings.filter((b) => b.status === 'Completed').length,
      Cancelled: rangeBookings.filter((b) => b.status === 'Cancelled').length
    };
    const items = [
      { label: 'Confirmed', count: counts.Confirmed, color: '#10B981' },
      { label: 'Pending', count: counts.Pending, color: '#F59E0B' },
      { label: 'Completed', count: counts.Completed, color: '#6C3BFF' },
      { label: 'Cancelled', count: counts.Cancelled, color: '#94A3B8' }
    ].map((it) => ({
      ...it,
      pct: total > 0 ? Math.round((it.count / total) * 100) : 0
    }));
    return { total, counts, items };
  }, [rangeBookings]);

  // ---------------- 5. EVENT CATEGORY ANALYTICS ----------------
  const categoryStats = useMemo(() => {
    const cats = ['Wedding', 'Engagement', 'Birthday', 'Corporate', 'Other Events'];
    const map = {};
    cats.forEach((c) => {
      map[c] = { category: c, count: 0, revenue: 0 };
    });

    rangeBookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) => {
        const cat = classifyEventCategory(b.event_type);
        map[cat].count += 1;
        map[cat].revenue += Number(b.total_amount) || 0;
      });

    const list = Object.values(map);
    const maxRev = Math.max(...list.map((x) => x.revenue), 1);
    const sorted = list.slice().sort((a, b) => b.count - a.count || b.revenue - a.revenue);
    const topCategory = sorted[0]?.count > 0 ? sorted[0].category : null;
    return { list, maxRev, topCategory };
  }, [rangeBookings]);

  // ---------------- 6. PACKAGE PERFORMANCE ----------------
  const packageStats = useMemo(() => {
    const pkgMap = {};
    packages.forEach((p) => {
      pkgMap[p.name] = { name: p.name, category: p.category, count: 0, revenue: 0 };
    });

    rangeBookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) => {
        const txt = (b.selected_services || '').toLowerCase();
        const matched = packages.find((p) => txt.includes((p.name || '').toLowerCase()));
        const key = matched ? matched.name : b.selected_services || 'Custom Studio Package';
        if (!pkgMap[key]) pkgMap[key] = { name: key, category: 'Custom', count: 0, revenue: 0 };
        pkgMap[key].count += 1;
        pkgMap[key].revenue += Number(b.total_amount) || 0;
      });

    const list = Object.values(pkgMap)
      .filter((p) => p.count > 0)
      .map((p) => ({
        ...p,
        avgValue: p.count > 0 ? Math.round(p.revenue / p.count) : 0
      }))
      .sort((a, b) => b.revenue - a.revenue || b.count - a.count);

    const maxRev = Math.max(...list.map((p) => p.revenue), 1);
    return { list, maxRev };
  }, [packages, rangeBookings]);

  // ---------------- 7. CUSTOMER ANALYTICS ----------------
  const customerAnalytics = useMemo(() => {
    const total = customers.length;
    const custSpending = customers.map((c) => {
      const cPhone9 = String(c.phone || '').replace(/\D/g, '').slice(-9);
      const custBookings = bookings.filter(
        (b) =>
          b.status !== 'Cancelled' &&
          (b.customer_id === c.customer_id ||
            (cPhone9 && String(b.customer_phone || '').replace(/\D/g, '').slice(-9) === cPhone9))
      );
      const spend = custBookings.reduce((s, b) => s + (Number(b.total_amount) || 0), 0);
      const tags = crmTagsMap[c.customer_id] || [];
      const isVip = tags.includes('VIP') || c.pipeline_status === 'VIP' || spend >= 400000;
      return {
        ...c,
        bookingCount: custBookings.length,
        spend,
        isVip,
        isReturning: custBookings.length >= 2
      };
    });

    const returningCount = custSpending.filter((c) => c.isReturning).length;
    const vipCount = custSpending.filter((c) => c.isVip).length;
    const newCount = rangeCustomers.length;
    const topSpenders = custSpending
      .filter((c) => c.spend > 0)
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 5);

    // Growth trend by registration month
    const growthMap = {};
    customers.forEach((c) => {
      if (!c.created_at) return;
      const ym = String(c.created_at).slice(0, 7);
      growthMap[ym] = (growthMap[ym] || 0) + 1;
    });
    const growthSeries = Object.entries(growthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, count]) => ({ month, count }));
    const maxGrowth = Math.max(...growthSeries.map((g) => g.count), 1);

    return { total, newCount, returningCount, vipCount, topSpenders, growthSeries, maxGrowth };
  }, [customers, bookings, rangeCustomers, crmTagsMap]);

  // ---------------- 8. PAYMENT ANALYTICS ----------------
  const paymentAnalytics = useMemo(() => {
    const methods = { Cash: 0, 'Bank Transfer': 0, Card: 0, Online: 0, Other: 0 };
    let received = 0;
    let refunds = 0;

    rangePayments.forEach((p) => {
      const amt = Number(p.amount) || 0;
      if (p.payment_status === 'Refunded') {
        refunds += amt;
      } else if (p.payment_status !== 'Pending') {
        received += amt;
        const cat = classifyPaymentMethod(p.payment_method);
        methods[cat] += amt;
      }
    });

    const totalSum = Object.values(methods).reduce((a, b) => a + b, 0) || 1;
    const methodList = Object.entries(methods).map(([name, amount]) => ({
      name,
      amount,
      pct: Math.round((amount / totalSum) * 100)
    }));

    return {
      totalRevenue: kpiStats.contractRevenue,
      received,
      outstanding: kpiStats.outstandingPayments,
      refunds,
      methodList
    };
  }, [rangePayments, kpiStats]);

  // ---------------- 9. CREW PERFORMANCE ----------------
  const crewPerformance = useMemo(() => {
    return crew
      .map((c) => {
        const myAssigns = crewAssignments.filter((a) => {
          if (a.crew_id !== c.crew_id) return false;
          return inRange(a.assignment_date, activeRange);
        });
        const assignedBookings = myAssigns
          .map((a) => bookings.find((b) => b.booking_id === a.booking_id))
          .filter(Boolean);
        const completed = assignedBookings.filter((b) => b.status === 'Completed').length;
        const revenue = assignedBookings
          .filter((b) => b.status !== 'Cancelled')
          .reduce((s, b) => s + (Number(b.total_amount) || 0), 0);

        return {
          crew_id: c.crew_id,
          name: c.name,
          role: c.role,
          assignedCount: myAssigns.length,
          completedCount: completed,
          revenue,
          isActive: c.is_active !== false
        };
      })
      .sort((a, b) => b.assignedCount - a.assignedCount || b.revenue - a.revenue);
  }, [crew, crewAssignments, bookings, activeRange]);

  // ---------------- 11. REAL EXPORTS (PDF, CSV, EXCEL) & REPORT LOG ----------------
  const logGeneratedReport = (name, type) => {
    const entry = {
      id: `RPT-${Date.now()}`,
      name,
      type,
      dateRange: activeRange.label,
      start: activeRange.start,
      end: activeRange.end,
      generatedDate: new Date().toISOString(),
      status: 'Generated',
      snapshot: {
        totalRevenue: kpiStats.totalRevenue,
        totalBookings: kpiStats.totalBookingsCount,
        completedEvents: kpiStats.completedCount,
        outstanding: kpiStats.outstandingPayments,
        newCustomers: kpiStats.newCustomersCount
      }
    };
    const next = [entry, ...recentReports].slice(0, 30);
    setRecentReports(next);
    saveJson(STORAGE_KEY_REPORTS, next);
  };

  const handleExportPDF = (customTitle = null) => {
    setExportOpen(false);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const purple = [108, 59, 255];
    const dark = [23, 32, 68];

    doc.setFillColor(...purple);
    doc.rect(0, 0, 210, 24, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text('SMART STUDIO — REPORTS & ANALYTICS', 14, 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Period: ${activeRange.label} (${activeRange.start} to ${activeRange.end})  |  By: ${user?.full_name || 'Admin'}`, 14, 18);

    autoTable(doc, {
      startY: 30,
      head: [['TOTAL REVENUE', 'BOOKINGS', 'COMPLETED', 'PENDING', 'OUTSTANDING', 'NEW CLIENTS']],
      body: [[
        formatCurrencyLKR(kpiStats.totalRevenue),
        String(kpiStats.totalBookingsCount),
        String(kpiStats.completedCount),
        String(kpiStats.pendingCount),
        formatCurrencyLKR(kpiStats.outstandingPayments),
        String(kpiStats.newCustomersCount)
      ]],
      theme: 'grid',
      headStyles: { fillColor: [240, 235, 255], textColor: purple, fontSize: 7 },
      bodyStyles: { fontSize: 8, textColor: dark, fontStyle: 'bold' }
    });

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 8,
      head: [['ID', 'Client', 'Event Category', 'Date', 'Amount (LKR)', 'Status']],
      body: rangeBookings.map((b) => [
        `#BKG-${b.booking_id}`,
        b.customer_name,
        b.event_type,
        String(b.event_date).slice(0, 10),
        formatCurrencyLKR(b.total_amount),
        b.status
      ]),
      theme: 'striped',
      headStyles: { fillColor: purple, textColor: [255, 255, 255], fontSize: 7.5 },
      bodyStyles: { fontSize: 7.5, textColor: dark }
    });

    const fname = `SmartStudio_Analytics_${activeRange.start}_${activeRange.end}.pdf`;
    doc.save(fname);
    logGeneratedReport(customTitle || `Studio Analytics (${activeRange.label})`, 'PDF');
    notify(`Exported ${fname}`);
  };

  const handleExportCSV = () => {
    setExportOpen(false);
    const headers = ['Booking ID', 'Customer', 'Category', 'Event Date', 'Package', 'Total (LKR)', 'Paid (LKR)', 'Balance (LKR)', 'Status'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = rangeBookings.map((b) =>
      [
        `#BKG-${b.booking_id}`,
        b.customer_name,
        b.event_type,
        String(b.event_date).slice(0, 10),
        b.selected_services || '',
        b.total_amount || 0,
        b.advance_paid || 0,
        b.balance_due || 0,
        b.status
      ].map(esc).join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartStudio_Analytics_${activeRange.start}_${activeRange.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    logGeneratedReport(`Bookings & Revenue Export (${activeRange.label})`, 'CSV');
    notify('Exported filtered analytics to CSV.');
  };

  const handleExportExcel = () => {
    setExportOpen(false);
    const rowsHtml = rangeBookings
      .map(
        (b) => `<tr>
          <td>#BKG-${b.booking_id}</td>
          <td>${b.customer_name || ''}</td>
          <td>${b.event_type || ''}</td>
          <td>${String(b.event_date || '').slice(0, 10)}</td>
          <td>${b.total_amount || 0}</td>
          <td>${b.advance_paid || 0}</td>
          <td>${b.balance_due || 0}</td>
          <td>${b.status || ''}</td>
        </tr>`
      )
      .join('');
    const html = `<html><head><meta charset="utf-8"/></head><body>
      <h3>Smart Studio Analytics (${activeRange.start} to ${activeRange.end})</h3>
      <table border="1">
        <tr><th>Total Revenue</th><th>Bookings</th><th>Completed</th><th>Outstanding</th></tr>
        <tr><td>${kpiStats.totalRevenue}</td><td>${kpiStats.totalBookingsCount}</td><td>${kpiStats.completedCount}</td><td>${kpiStats.outstandingPayments}</td></tr>
      </table><br/>
      <table border="1">
        <tr><th>Booking ID</th><th>Customer</th><th>Event</th><th>Date</th><th>Total (LKR)</th><th>Paid (LKR)</th><th>Balance (LKR)</th><th>Status</th></tr>
        ${rowsHtml}
      </table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SmartStudio_Analytics_${activeRange.start}_${activeRange.end}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    logGeneratedReport(`Financial Workbook (${activeRange.label})`, 'Excel');
    notify('Exported Excel (.xls) workbook.');
  };

  // ---------------- RECENT REPORTS TABLE FILTER & PAGINATION ----------------
  const filteredReports = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return recentReports.filter((r) => {
      if (q && !r.name.toLowerCase().includes(q) && !r.dateRange.toLowerCase().includes(q)) return false;
      if (reportTypeFilter !== 'All' && r.type !== reportTypeFilter) return false;
      return true;
    });
  }, [recentReports, reportSearch, reportTypeFilter]);

  const reportsPerPage = 5;
  const totalReportPages = Math.max(1, Math.ceil(filteredReports.length / reportsPerPage));
  const safeReportPage = Math.min(reportPage, totalReportPages);
  const paginatedReports = filteredReports.slice(
    (safeReportPage - 1) * reportsPerPage,
    safeReportPage * reportsPerPage
  );

  // Build SVG Donut arcs cleanly
  const donutSegments = useMemo(() => {
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const segments = [];
    let accumulatedPct = 0;
    bookingStatusStats.items.forEach((item) => {
      if (item.pct <= 0) return;
      const dash = (item.pct / 100) * circumference;
      const offset = -((accumulatedPct / 100) * circumference);
      accumulatedPct += item.pct;
      segments.push({ ...item, dash, offset, circumference, radius });
    });
    return segments;
  }, [bookingStatusStats]);

  if (loading && bookings.length === 0 && payments.length === 0) {
    return (
      <div className="rep-page-scope space-y-5">
        <div className="rep-surface-white rounded-3xl border p-6 h-24 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="rep-surface-white rounded-2xl border p-4 h-28 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rep-page-scope space-y-5 rep-animate-in">
      {fetchError && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertTriangle size={14} /> {fetchError}</span>
          <button type="button" onClick={loadAllData} className="underline font-bold cursor-pointer">Retry</button>
        </div>
      )}

      {/* ================= 1. PAGE HEADER ================= */}
      <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
              <BarChart3 size={22} />
            </div>
            <div>
              <h2 className="text-lg font-black rep-text-main tracking-tight">Reports &amp; Analytics</h2>
              <p className="text-xs rep-text-muted mt-0.5">
                Monitor your studio performance, revenue and booking trends.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={loadAllData}
              className="rep-surface-lavender border px-3.5 py-2.5 rounded-xl text-xs font-bold rep-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw size={13} className="text-[#6C3BFF]" /> Refresh
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((o) => !o)}
                className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Download size={14} />
                <span>Export Report</span>
              </button>
              {exportOpen && (
                <div
                  className="rep-surface-white absolute right-0 mt-2 w-48 rounded-2xl border shadow-xl z-30 py-1.5"
                  onMouseLeave={() => setExportOpen(false)}
                >
                  <button type="button" onClick={() => handleExportPDF()} className="w-full text-left px-4 py-2 text-xs font-semibold rep-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer">
                    <FileText size={13} /> Download PDF (.pdf)
                  </button>
                  <button type="button" onClick={handleExportCSV} className="w-full text-left px-4 py-2 text-xs font-semibold rep-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer">
                    <FileSpreadsheet size={13} /> Download CSV (.csv)
                  </button>
                  <button type="button" onClick={handleExportExcel} className="w-full text-left px-4 py-2 text-xs font-semibold rep-text-main hover:bg-[#F1EDFF] hover:text-[#6C3BFF] flex items-center gap-2 cursor-pointer">
                    <Download size={13} /> Download Excel (.xls)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Date Range Quick Filters + Custom Date Range */}
        <div className="pt-3 border-t border-[#EAE8FB] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'this_month', label: 'This Month' },
              { id: 'this_year', label: 'This Year' },
              { id: 'all', label: 'All Time' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectQuickPreset(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                  preset === p.id ? 'bg-[#6C3BFF] text-white shadow-xs' : 'rep-surface-lavender rep-text-muted hover:text-[#6C3BFF]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <CalendarDays size={14} className="text-[#6C3BFF]" />
            <input
              type="date"
              value={customStart}
              onChange={(e) => { setPreset('custom'); setCustomStart(e.target.value); }}
              className="rep-input border rounded-xl px-2.5 py-1.5 text-xs"
            />
            <span className="rep-text-muted">→</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => { setPreset('custom'); setCustomEnd(e.target.value); }}
              className="rep-input border rounded-xl px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* ================= 2. KPI SUMMARY CARDS (6) ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {[
          { label: 'Total Revenue', val: formatCurrencyLKR(kpiStats.totalRevenue), delta: kpiStats.revenueDelta, icon: Wallet, bg: 'bg-[#F1EDFF] text-[#6C3BFF]', tab: 'payments' },
          { label: 'Total Bookings', val: kpiStats.totalBookingsCount, delta: kpiStats.bookingsDelta, icon: CalendarCheck2, bg: 'bg-blue-50 text-blue-600', tab: 'bookings' },
          { label: 'Completed Events', val: kpiStats.completedCount, delta: kpiStats.completedDelta, icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600', tab: 'bookings' },
          { label: 'Pending Bookings', val: kpiStats.pendingCount, delta: kpiStats.pendingDelta, icon: Clock, bg: 'bg-orange-50 text-orange-600', tab: 'bookings' },
          { label: 'Outstanding Payments', val: formatCurrencyLKR(kpiStats.outstandingPayments), delta: kpiStats.outstandingDelta, icon: AlertTriangle, bg: 'bg-rose-50 text-rose-600', tab: 'payments' },
          { label: 'New Customers', val: kpiStats.newCustomersCount, delta: kpiStats.customersDelta, icon: Users2, bg: 'bg-purple-50 text-[#6C3BFF]', tab: 'customers' }
        ].map((card) => {
          const Icon = card.icon;
          const hasDelta = card.delta !== null;
          const isPositive = hasDelta && card.delta >= 0;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveTab(card.tab)}
              className="rep-surface-white rep-card-shadow rounded-2xl border p-4 text-left hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold rep-text-muted">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${card.bg}`}>
                  <Icon size={15} />
                </div>
              </div>
              <div className="text-lg font-black rep-text-main mt-2.5 truncate">{card.val}</div>
              <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold">
                {hasDelta ? (
                  <span className={`inline-flex items-center gap-0.5 ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {isPositive ? `+${card.delta}%` : `${card.delta}%`} vs prev period
                  </span>
                ) : (
                  <span className="rep-text-muted font-medium">No prior period data</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* ================= 3. REVENUE ANALYTICS & 4. BOOKING ANALYTICS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Revenue Trend Line Chart */}
        <div className="lg:col-span-8 rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAE8FB] pb-3">
            <div>
              <h3 className="text-sm font-black rep-text-main">Revenue Overview &amp; Trend</h3>
              <p className="text-[11px] rep-text-muted">
                {revenueSeries.useMonthly ? 'Monthly' : 'Daily'} contract revenue vs collected payments ({activeRange.label})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div><span className="rep-text-muted">Contracted:</span> <strong className="text-[#6C3BFF] font-mono">{formatCurrencyLKR(kpiStats.contractRevenue)}</strong></div>
              <div><span className="rep-text-muted">Prev Period:</span> <strong className="font-mono">{formatCurrencyLKR(kpiStats.prevRevenue)}</strong></div>
            </div>
          </div>

          {revenueSeries.list.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <BarChart3 size={28} className="mx-auto text-[#C4B5FD]" />
              <p className="text-xs font-bold rep-text-main">No revenue data in selected date range</p>
              <p className="text-[11px] rep-text-muted">Select &quot;This Year&quot; or &quot;All Time&quot; to inspect historical bookings.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Interactive SVG Line & Area Chart */}
              <div className="relative h-52 rep-surface-lavender border rounded-2xl p-4">
                {hoveredPoint && (
                  <div className="absolute top-3 right-3 rep-surface-white border rounded-xl px-3 py-2 text-[11px] shadow-md z-10">
                    <div className="font-mono font-bold text-[#6C3BFF]">{hoveredPoint.key}</div>
                    <div>Contracted: <strong>{formatCurrencyLKR(hoveredPoint.revenue)}</strong></div>
                    <div>Collected: <strong className="text-emerald-600">{formatCurrencyLKR(hoveredPoint.collected)}</strong></div>
                    <div>Bookings: <strong>{hoveredPoint.bookings}</strong></div>
                  </div>
                )}

                {(() => {
                  const pts = revenueSeries.list;
                  const w = 600;
                  const h = 150;
                  const padX = 24;
                  const padY = 16;
                  const step = pts.length > 1 ? (w - padX * 2) / (pts.length - 1) : 0;
                  const coords = pts.map((pt, i) => ({
                    ...pt,
                    x: pts.length === 1 ? w / 2 : padX + i * step,
                    y: h - padY - ((pt.revenue / revenueSeries.maxVal) * (h - padY * 2))
                  }));
                  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
                  const area = coords.length > 1
                    ? `M ${coords[0].x},${h - padY} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${coords[coords.length - 1].x},${h - padY} Z`
                    : '';

                  return (
                    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
                      <defs>
                        <linearGradient id="repRevGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6C3BFF" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#6C3BFF" stopOpacity="0.01" />
                        </linearGradient>
                      </defs>
                      {area && <path d={area} fill="url(#repRevGrad)" />}
                      {coords.length > 1 && (
                        <polyline fill="none" stroke="#6C3BFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={polyline} />
                      )}
                      {coords.map((c) => (
                        <g key={c.key} onMouseEnter={() => setHoveredPoint(c)} onMouseLeave={() => setHoveredPoint(null)} className="cursor-pointer">
                          <circle cx={c.x} cy={c.y} r="6" fill="#6C3BFF" stroke="#ffffff" strokeWidth="2" />
                          <text x={c.x} y={h - 2} textAnchor="middle" fontSize="10" fill="#68738D">
                            {revenueSeries.useMonthly ? c.key.slice(2) : c.key.slice(5)}
                          </text>
                        </g>
                      ))}
                    </svg>
                  );
                })()}
              </div>

              {/* Revenue Breakdown Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rep-surface-lavender border rounded-2xl p-3">
                  <div className="text-[10px] font-bold uppercase rep-text-muted">Collected Payments</div>
                  <div className="text-sm font-black font-mono text-emerald-600 mt-0.5">{formatCurrencyLKR(kpiStats.collectedRevenue)}</div>
                </div>
                <div className="rep-surface-lavender border rounded-2xl p-3">
                  <div className="text-[10px] font-bold uppercase rep-text-muted">Contracted Bookings</div>
                  <div className="text-sm font-black font-mono text-[#6C3BFF] mt-0.5">{formatCurrencyLKR(kpiStats.contractRevenue)}</div>
                </div>
                <div className="rep-surface-lavender border rounded-2xl p-3">
                  <div className="text-[10px] font-bold uppercase rep-text-muted">Outstanding Balance</div>
                  <div className="text-sm font-black font-mono text-orange-600 mt-0.5">{formatCurrencyLKR(kpiStats.outstandingPayments)}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Booking Analytics Donut */}
        <div className="lg:col-span-4 rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#EAE8FB] pb-3">
            <h3 className="text-sm font-black rep-text-main">Booking Performance</h3>
            <p className="text-[11px] rep-text-muted">Status distribution ({bookingStatusStats.total} total)</p>
          </div>

          {bookingStatusStats.total === 0 ? (
            <div className="py-12 text-center text-xs rep-text-muted">No bookings in this period.</div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-2">
                <div className="relative w-36 h-36">
                  <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                    <circle cx="55" cy="55" r="42" fill="none" stroke="#F1EDFF" strokeWidth="14" />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.label}
                        cx="55"
                        cy="55"
                        r={seg.radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${seg.dash} ${seg.circumference - seg.dash}`}
                        strokeDashoffset={seg.offset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black rep-text-main">{bookingStatusStats.total}</span>
                    <span className="text-[10px] rep-text-muted font-semibold">Bookings</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {bookingStatusStats.items.map((it) => (
                  <div key={it.label} className="flex items-center justify-between rep-surface-lavender border rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: it.color }} />
                      <span className="font-bold rep-text-main">{it.label}</span>
                    </div>
                    <span className="font-mono font-bold rep-text-muted">{it.count} ({it.pct}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= 5. EVENT CATEGORY ANALYTICS & 6. PACKAGE PERFORMANCE ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Event Categories */}
        <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
            <div>
              <h3 className="text-sm font-black rep-text-main">Event Category Analytics</h3>
              <p className="text-[11px] rep-text-muted">Studio performance across Sri Lankan ceremony categories</p>
            </div>
            {categoryStats.topCategory && (
              <span className="px-2.5 py-1 rounded-full bg-[#F1EDFF] text-[#6C3BFF] text-[10px] font-black flex items-center gap-1">
                <Sparkles size={11} /> Top: {categoryStats.topCategory}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {categoryStats.list.map((cat) => {
              const pct = Math.round((cat.revenue / categoryStats.maxRev) * 100);
              return (
                <div key={cat.category} className="rep-surface-lavender border rounded-2xl p-3.5 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold rep-text-main">{cat.category}</span>
                    <span className="font-mono font-black text-[#6C3BFF]">{formatCurrencyLKR(cat.revenue)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] rep-text-muted">
                    <span>{cat.count} booking(s)</span>
                    <span>{pct}% of top category</span>
                  </div>
                  <div className="h-2 rounded-full bg-white overflow-hidden border border-[#EAE8FB]">
                    <div className="h-full bg-gradient-to-r from-[#6C3BFF] to-[#8B5CF6] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Package Performance */}
        <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
            <div>
              <h3 className="text-sm font-black rep-text-main flex items-center gap-1.5">
                <Package size={15} className="text-[#6C3BFF]" /> Package Performance
              </h3>
              <p className="text-[11px] rep-text-muted">Top-selling packages &amp; average booking values</p>
            </div>
            <span className="text-xs font-bold text-[#6C3BFF]">{packageStats.list.length} Active</span>
          </div>

          {packageStats.list.length === 0 ? (
            <div className="py-12 text-center text-xs rep-text-muted">No package booking records in selected period.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="rep-surface-lavender border-b border-[#EAE8FB] text-[10px] uppercase rep-text-muted">
                  <tr>
                    <th className="py-2.5 px-3">Package</th>
                    <th className="py-2.5 px-3">Bookings</th>
                    <th className="py-2.5 px-3">Avg Value</th>
                    <th className="py-2.5 px-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFFB]">
                  {packageStats.list.map((p) => (
                    <tr key={p.name} className="hover:bg-[#F8F7FF]">
                      <td className="py-3 px-3">
                        <div className="font-bold rep-text-main max-w-[190px] truncate" title={p.name}>{p.name}</div>
                        <div className="h-1.5 w-24 rounded-full bg-[#F1EDFF] mt-1 overflow-hidden">
                          <div className="h-full bg-[#6C3BFF]" style={{ width: `${Math.round((p.revenue / packageStats.maxRev) * 100)}%` }} />
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold">{p.count}</td>
                      <td className="py-3 px-3 font-mono rep-text-muted">{formatCurrencyLKR(p.avgValue)}</td>
                      <td className="py-3 px-3 text-right font-mono font-black text-[#6C3BFF]">{formatCurrencyLKR(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ================= 7. CUSTOMER ANALYTICS & 8. PAYMENT ANALYTICS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Customer Insights */}
        <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#EAE8FB] pb-3">
            <h3 className="text-sm font-black rep-text-main">Customer Insights</h3>
            <p className="text-[11px] rep-text-muted">New vs returning clients &amp; top spenders</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              ['Total', customerAnalytics.total, 'rep-text-main'],
              ['New (Period)', customerAnalytics.newCount, 'text-blue-600'],
              ['Returning (2+)', customerAnalytics.returningCount, 'text-emerald-600'],
              ['VIP Clients', customerAnalytics.vipCount, 'text-amber-600']
            ].map(([lbl, val, cls]) => (
              <div key={lbl} className="rep-surface-lavender border rounded-2xl p-3">
                <div className="text-[10px] font-bold uppercase rep-text-muted">{lbl}</div>
                <div className={`text-lg font-black mt-0.5 ${cls}`}>{val}</div>
              </div>
            ))}
          </div>

          {/* New vs Returning bar */}
          {customerAnalytics.total > 0 && (
            <div className="space-y-1 text-xs">
              <div className="flex justify-between font-bold">
                <span className="text-emerald-600">Returning ({Math.round((customerAnalytics.returningCount / customerAnalytics.total) * 100)}%)</span>
                <span className="text-[#6C3BFF]">First-Time / Lead ({Math.round(((customerAnalytics.total - customerAnalytics.returningCount) / customerAnalytics.total) * 100)}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#F1EDFF] overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${Math.round((customerAnalytics.returningCount / customerAnalytics.total) * 100)}%` }} />
              </div>
            </div>
          )}

          {/* Top Customers by Spending */}
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase rep-text-muted">Top Customers by Spending</div>
            {customerAnalytics.topSpenders.length === 0 ? (
              <p className="text-xs rep-text-muted py-4 text-center">No customer spending records yet.</p>
            ) : (
              customerAnalytics.topSpenders.map((c) => (
                <div key={c.customer_id} className="rep-surface-lavender border rounded-xl px-3.5 py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold rep-text-main">{c.name}</span>
                    {c.isVip && <Crown size={12} className="text-amber-500" />}
                    <span className="text-[10px] rep-text-muted">({c.bookingCount} booking{c.bookingCount !== 1 ? 's' : ''})</span>
                  </div>
                  <span className="font-mono font-black text-[#6C3BFF]">{formatCurrencyLKR(c.spend)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Payment Performance */}
        <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
          <div className="border-b border-[#EAE8FB] pb-3">
            <h3 className="text-sm font-black rep-text-main flex items-center gap-1.5">
              <CreditCard size={15} className="text-[#6C3BFF]" /> Payment Performance
            </h3>
            <p className="text-[11px] rep-text-muted">Collections, refunds &amp; payment method breakdown</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              ['Contracted', paymentAnalytics.totalRevenue, 'rep-text-main'],
              ['Received', paymentAnalytics.received, 'text-emerald-600'],
              ['Outstanding', paymentAnalytics.outstanding, 'text-orange-600'],
              ['Refunds', paymentAnalytics.refunds, 'text-slate-500']
            ].map(([lbl, val, cls]) => (
              <div key={lbl} className="rep-surface-lavender border rounded-2xl p-3">
                <div className="text-[10px] font-bold uppercase rep-text-muted">{lbl}</div>
                <div className={`text-xs font-black font-mono mt-1 truncate ${cls}`}>{formatCurrencyLKR(val)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-1">
            {paymentAnalytics.methodList.map((m) => (
              <div key={m.name} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold rep-text-main">{m.name}</span>
                  <span className="font-mono rep-text-muted">{formatCurrencyLKR(m.amount)} ({m.pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-[#F1EDFF] overflow-hidden">
                  <div className="h-full bg-[#6C3BFF] rounded-full" style={{ width: `${m.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ================= 9. CREW PERFORMANCE ================= */}
      <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
          <div>
            <h3 className="text-sm font-black rep-text-main flex items-center gap-1.5">
              <UserCheck size={15} className="text-[#6C3BFF]" /> Crew Performance
            </h3>
            <p className="text-[11px] rep-text-muted">Assignments, completed shoots &amp; associated booking value ({activeRange.label})</p>
          </div>
          <span className="text-xs font-bold text-[#6C3BFF]">{crewPerformance.length} Members</span>
        </div>

        {crewPerformance.length === 0 ? (
          <p className="text-xs rep-text-muted py-6 text-center">No crew members found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="rep-surface-lavender border-b border-[#EAE8FB] text-[10px] uppercase rep-text-muted">
                <tr>
                  <th className="py-3 px-3.5">Crew Member</th>
                  <th className="py-3 px-3.5">Role</th>
                  <th className="py-3 px-3.5">Assigned Events</th>
                  <th className="py-3 px-3.5">Completed Events</th>
                  <th className="py-3 px-3.5">Associated Revenue</th>
                  <th className="py-3 px-3.5 text-right">Workload / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EFFB]">
                {crewPerformance.map((c) => (
                  <tr key={c.crew_id} className="hover:bg-[#F8F7FF]">
                    <td className="py-3 px-3.5 font-bold rep-text-main">{c.name}</td>
                    <td className="py-3 px-3.5 text-[#6C3BFF] font-semibold">{c.role}</td>
                    <td className="py-3 px-3.5 font-bold">{c.assignedCount}</td>
                    <td className="py-3 px-3.5 font-bold text-emerald-600">{c.completedCount}</td>
                    <td className="py-3 px-3.5 font-mono font-bold">{formatCurrencyLKR(c.revenue)}</td>
                    <td className="py-3 px-3.5 text-right">
                      <span
                        className={`px-2.5 py-1 rounded-full border text-[10px] font-bold ${
                          !c.isActive
                            ? 'bg-slate-100 border-slate-200 text-slate-500'
                            : c.assignedCount >= 3
                            ? 'bg-orange-50 border-orange-200 text-orange-700'
                            : c.assignedCount > 0
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}
                      >
                        {!c.isActive ? 'Inactive' : c.assignedCount >= 3 ? 'High Workload' : c.assignedCount > 0 ? 'Active Assigned' : 'Available'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= 10. RECENT REPORTS TABLE ================= */}
      <div className="rep-surface-white rep-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
          <div>
            <h3 className="text-sm font-black rep-text-main">Recent Reports</h3>
            <p className="text-[11px] rep-text-muted">Real exports &amp; snapshots generated from PostgreSQL analytics</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
              <input
                type="text"
                placeholder="Search report..."
                value={reportSearch}
                onChange={(e) => { setReportSearch(e.target.value); setReportPage(1); }}
                className="rep-input border rounded-xl pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <select
              value={reportTypeFilter}
              onChange={(e) => { setReportTypeFilter(e.target.value); setReportPage(1); }}
              className="rep-input border rounded-xl px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <option value="All">All Types</option>
              <option value="PDF">PDF</option>
              <option value="CSV">CSV</option>
              <option value="Excel">Excel</option>
            </select>
          </div>
        </div>

        {paginatedReports.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <FileSpreadsheet size={28} className="mx-auto text-[#C4B5FD]" />
            <p className="text-xs font-bold rep-text-main">No exported reports logged yet</p>
            <p className="text-[11px] rep-text-muted">
              Click &quot;Export Report&quot; above (PDF, CSV, or Excel) to generate a real report and log it here.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[720px]">
                <thead className="rep-surface-lavender border-b border-[#EAE8FB] text-[10px] uppercase rep-text-muted">
                  <tr>
                    <th className="py-3 px-3.5">Report Name</th>
                    <th className="py-3 px-3.5">Report Type</th>
                    <th className="py-3 px-3.5">Date Range</th>
                    <th className="py-3 px-3.5">Generated Date</th>
                    <th className="py-3 px-3.5">Status</th>
                    <th className="py-3 px-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EFFB]">
                  {paginatedReports.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8F7FF]">
                      <td className="py-3 px-3.5 font-bold rep-text-main">{r.name}</td>
                      <td className="py-3 px-3.5">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#F1EDFF] text-[#6C3BFF] text-[10px] font-bold">{r.type}</span>
                      </td>
                      <td className="py-3 px-3.5 rep-text-muted">{r.dateRange}</td>
                      <td className="py-3 px-3.5 font-mono rep-text-muted">{new Date(r.generatedDate).toLocaleString()}</td>
                      <td className="py-3 px-3.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap space-x-1">
                        <button type="button" onClick={() => setViewingReport(r)} title="View Snapshot" className="p-1.5 rounded-lg hover:bg-[#F1EDFF] hover:text-[#6C3BFF] cursor-pointer"><Eye size={14} /></button>
                        <button type="button" onClick={() => handleExportPDF(r.name)} title="Download PDF" className="p-1.5 rounded-lg hover:bg-[#F1EDFF] hover:text-[#6C3BFF] cursor-pointer"><Download size={14} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-xs pt-2">
              <span className="rep-text-muted">Page {safeReportPage} of {totalReportPages}</span>
              <div className="flex gap-1.5">
                <button type="button" disabled={safeReportPage <= 1} onClick={() => setReportPage((p) => p - 1)} className="rep-surface-lavender border rounded-xl px-2.5 py-1 disabled:opacity-40 cursor-pointer"><ChevronLeft size={14} /></button>
                <button type="button" disabled={safeReportPage >= totalReportPages} onClick={() => setReportPage((p) => p + 1)} className="rep-surface-lavender border rounded-xl px-2.5 py-1 disabled:opacity-40 cursor-pointer"><ChevronRight size={14} /></button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Report Snapshot View Modal */}
      {viewingReport && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setViewingReport(null)}>
          <div className="rep-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black rep-text-main">{viewingReport.name}</h3>
              <button type="button" onClick={() => setViewingReport(null)} className="rep-text-muted cursor-pointer"><X size={18} /></button>
            </div>
            <div className="rep-surface-lavender border rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between"><span className="rep-text-muted">Type:</span><strong>{viewingReport.type}</strong></div>
              <div className="flex justify-between"><span className="rep-text-muted">Range:</span><strong className="font-mono">{viewingReport.start} → {viewingReport.end}</strong></div>
              <div className="flex justify-between"><span className="rep-text-muted">Total Revenue:</span><strong className="font-mono text-[#6C3BFF]">{formatCurrencyLKR(viewingReport.snapshot?.totalRevenue)}</strong></div>
              <div className="flex justify-between"><span className="rep-text-muted">Total Bookings:</span><strong>{viewingReport.snapshot?.totalBookings}</strong></div>
              <div className="flex justify-between"><span className="rep-text-muted">Completed Events:</span><strong>{viewingReport.snapshot?.completedEvents}</strong></div>
              <div className="flex justify-between"><span className="rep-text-muted">Outstanding:</span><strong className="font-mono text-orange-600">{formatCurrencyLKR(viewingReport.snapshot?.outstanding)}</strong></div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setViewingReport(null)} className="rep-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold rep-text-muted cursor-pointer">Close</button>
              <button type="button" onClick={() => handleExportPDF(viewingReport.name)} className="bg-[#6C3BFF] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">Re-Export PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
