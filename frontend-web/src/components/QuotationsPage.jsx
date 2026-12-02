import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Plus,
  LayoutTemplate,
  Search,
  Filter,
  RotateCcw,
  Eye,
  Edit3,
  Download,
  Send,
  Copy,
  CalendarCheck2,
  Trash2,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Printer,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Camera,
  Phone,
  Mail,
  MapPin,
  FileText,
  Sparkles,
  ShieldCheck,
  MessageSquare,
  Wallet
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../services/api';
import './QuotationsPage.css';

const STORAGE_KEYS = {
  quoteMeta: 'studio_quotes_meta_v1',
  drafts: 'studio_quote_drafts_v1',
  hiddenIds: 'studio_quote_hidden_v1',
  templates: 'studio_quote_templates_v1',
  // Read Pricing Engine shared rules (read-only reuse, no duplicate engine)
  pePkgRules: 'studio_pe_pkg_rules_v1',
  peExtraCharges: 'studio_pe_extra_charges_v1',
  peDiscounts: 'studio_pe_discounts_v1'
};

const EVENT_CATEGORIES = [
  'Sri Lankan Poruwa Ceremony & Reception',
  'Homecoming Ceremony',
  'Pre-Shoot / Engagement Session',
  'Birthday & Milestone Gala',
  'Corporate Summit & Gala',
  'Hindu Wedding Ceremony'
];

const QUOTATION_STATUSES = ['Draft', 'Sent', 'Viewed', 'Accepted', 'Declined', 'Expired'];

const DEFAULT_TERMS =
  '1. Advance payment of 30% is required to lock your shoot date.\n2. Final edited gallery & albums are delivered within 21–30 working days.\n3. Outstation travel & crew accommodation apply beyond free travel radius.\n4. Quotation validity expires on the stated Expiry Date.';

const DEFAULT_PAYMENT_TERMS = '30% Advance on Confirmation, 50% on Event Day, 20% on Album Delivery';

const DEFAULT_TEMPLATES = [
  {
    id: 'tpl-1',
    name: 'Royal Poruwa Wedding Standard',
    category: 'Sri Lankan Poruwa Ceremony & Reception',
    packageName: 'Gold Royal Poruwa & Reception',
    defaultServices: ['Candid Specialist Photographer', '4K Aerial Drone Coverage'],
    paymentTerms: DEFAULT_PAYMENT_TERMS,
    termsAndConditions: DEFAULT_TERMS,
    validityDays: 14,
    isActive: true
  },
  {
    id: 'tpl-2',
    name: 'Corporate & Milestone Express',
    category: 'Corporate Summit & Gala',
    packageName: 'Silver Elegance (Photo Only)',
    defaultServices: ['Same-Day Social Media Instagram Reel'],
    paymentTerms: '50% Advance on Confirmation, 50% Upon Final Delivery',
    termsAndConditions: DEFAULT_TERMS,
    validityDays: 10,
    isActive: true
  }
];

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

const normalizeStatus = (rawStatus, expiryDate, todayStr) => {
  const s = (rawStatus || 'Sent').trim();
  if (s === 'Confirmed' || s === 'Accepted') return 'Accepted';
  if (s === 'Quote Sent' || s === 'Sent') {
    if (expiryDate && todayStr && expiryDate < todayStr) return 'Expired';
    return 'Sent';
  }
  if (QUOTATION_STATUSES.includes(s)) return s;
  return 'Sent';
};

const getStatusStyle = (status) => {
  switch (status) {
    case 'Draft':
      return { bg: 'bg-slate-100 border-slate-200 text-slate-700', dot: 'bg-slate-400' };
    case 'Sent':
      return { bg: 'bg-blue-50 border-blue-200 text-blue-700', dot: 'bg-blue-500' };
    case 'Viewed':
      return { bg: 'bg-purple-50 border-purple-200 text-[#6C3BFF]', dot: 'bg-[#6C3BFF]' };
    case 'Accepted':
      return { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500' };
    case 'Declined':
      return { bg: 'bg-rose-50 border-rose-200 text-rose-700', dot: 'bg-rose-500' };
    case 'Expired':
      return { bg: 'bg-orange-50 border-orange-200 text-orange-700', dot: 'bg-orange-500' };
    default:
      return { bg: 'bg-slate-100 border-slate-200 text-slate-700', dot: 'bg-slate-400' };
  }
};

const addDaysISO = (dateStr, days) => {
  const d = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const timesOverlap = (s1, e1, s2, e2) => {
  if (!s1 || !e1 || !s2 || !e2) return true;
  return s1 < e2 && s2 < e1;
};

const matchAmountRange = (amt, range) => {
  const n = Number(amt) || 0;
  switch (range) {
    case 'under_150k':
      return n < 150000;
    case '150k_350k':
      return n >= 150000 && n <= 350000;
    case '350k_600k':
      return n > 350000 && n <= 600000;
    case 'above_600k':
      return n > 600000;
    default:
      return true;
  }
};

export default function QuotationsPage({
  quotations = [],
  customers = [],
  packages = [],
  services = [],
  bookings = [],
  schedules = [],
  pricingRules,
  user,
  notify,
  loadAllData
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));

  // Local metadata, drafts, hidden deleted rows & templates
  const [quoteMetaMap, setQuoteMetaMap] = useState(() => loadJson(STORAGE_KEYS.quoteMeta, {}));
  const [drafts, setDrafts] = useState(() => loadJson(STORAGE_KEYS.drafts, []));
  const [hiddenIds, setHiddenIds] = useState(() => loadJson(STORAGE_KEYS.hiddenIds, []));
  const [templates, setTemplates] = useState(() => loadJson(STORAGE_KEYS.templates, DEFAULT_TEMPLATES));

  // Read Pricing Engine shared rules once
  const [pePkgRules] = useState(() => loadJson(STORAGE_KEYS.pePkgRules, {}));
  const [peExtraCharges] = useState(() => loadJson(STORAGE_KEYS.peExtraCharges, []));
  const [peDiscounts] = useState(() => loadJson(STORAGE_KEYS.peDiscounts, []));

  // Filters & Pagination
  const [searchId, setSearchId] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [amountFilter, setAmountFilter] = useState('All');
  const [sortBy, setSortBy] = useState('createdDate');
  const [sortDir, setSortDir] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // 6-Step Quotation Builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderStep, setBuilderStep] = useState(1);
  const [editingTarget, setEditingTarget] = useState(null); // null | { isDraft, id }
  const [builderError, setBuilderError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const makeInitialForm = () => {
    const defaultPkg = packages[0] || null;
    const defaultCreated = todayStr;
    return {
      // Step 1
      customerId: '',
      createNewCustomer: false,
      client_name: '',
      client_phone: '',
      client_email: '',
      client_address: '',
      // Step 2
      event_type: EVENT_CATEGORIES[0],
      event_date: addDaysISO(todayStr, 14),
      start_time: '06:30',
      end_time: '22:00',
      venue: 'Shangri-La Hotel',
      location: 'Colombo 01',
      special_requirements: '',
      // Step 3
      packageId: defaultPkg ? String(defaultPkg.package_id) : '',
      packageName: defaultPkg ? defaultPkg.name : 'Custom Studio Package',
      packagePrice: defaultPkg ? Number(defaultPkg.price) : 250000,
      selectedAddonIds: [],
      additionalHours: 0,
      additionalCrew: 0,
      customItems: [],
      newCustomName: '',
      newCustomQty: 1,
      newCustomPrice: 0,
      // Step 4 (Automated Pricing Engine params)
      distanceKm: 25,
      roundTrip: false,
      discountId: 'none',
      manualDiscount: 0,
      includeTax: true,
      // Step 5
      quoteNumber: `QT-${todayStr.slice(0, 4)}-${String((quotations.length || 0) + drafts.length + 101)}`,
      createdDate: defaultCreated,
      expiryDate: addDaysISO(defaultCreated, 14),
      paymentTerms: DEFAULT_PAYMENT_TERMS,
      advancePercent: 30,
      termsAndConditions: DEFAULT_TERMS,
      adminNotes: ''
    };
  };

  const [form, setForm] = useState(makeInitialForm);

  // View / Preview / Send / Convert / Templates Modals
  const [previewQuote, setPreviewQuote] = useState(null);
  const [sendTarget, setSendTarget] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [convertCheck, setConvertCheck] = useState({ loading: false, hasConflict: false, message: '' });
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState(null);
  const [tplForm, setTplForm] = useState({
    name: '',
    category: EVENT_CATEGORIES[0],
    packageName: '',
    defaultServices: [],
    paymentTerms: DEFAULT_PAYMENT_TERMS,
    termsAndConditions: DEFAULT_TERMS,
    validityDays: 14,
    isActive: true
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Merge DB quotations + local drafts into unified normalized list
  const unifiedQuotations = useMemo(() => {
    const dbList = quotations
      .filter((q) => !hiddenIds.includes(q.quote_id))
      .map((q) => {
        const meta = quoteMetaMap[q.quote_id] || {};
        const createdDate = meta.createdDate || (q.created_at ? String(q.created_at).slice(0, 10) : todayStr);
        const expiryDate = meta.expiryDate || addDaysISO(createdDate, 14);
        const rawStatus = meta.statusOverride || q.status;
        const status = normalizeStatus(rawStatus, expiryDate, todayStr);
        const linkedBooking = bookings.find((b) => b.quote_id === q.quote_id && b.status !== 'Cancelled');

        const timeline = meta.timeline || [
          {
            event: 'Quotation Created',
            timestamp: q.created_at || createdDate,
            detail: `Generated #Q-${q.quote_id} (${formatCurrencyLKR(q.total_amount)})`
          },
          ...(q.status === 'Quote Sent' || status !== 'Draft'
            ? [
                {
                  event: 'Quotation Sent',
                  timestamp: q.created_at || createdDate,
                  detail: `Issued to ${q.client_name} (${q.client_phone})`
                }
              ]
            : []),
          ...(linkedBooking
            ? [
                {
                  event: 'Converted to Booking',
                  timestamp: linkedBooking.created_at || linkedBooking.event_date,
                  detail: `Booking #BKG-${linkedBooking.booking_id} confirmed`
                }
              ]
            : [])
        ];

        return {
          ...q,
          isDraft: false,
          displayId: `#Q-${q.quote_id}`,
          packageName: meta.packageName || q.event_type,
          includedServicesText: meta.includedServicesText || 'Full Studio Coverage',
          extraHoursCost: meta.extraHoursCost || 0,
          extraCrewCost: meta.extraCrewCost || 0,
          customItems: meta.customItems || [],
          specialRequirements: meta.specialRequirements || '',
          paymentTerms: meta.paymentTerms || DEFAULT_PAYMENT_TERMS,
          advancePercent: meta.advancePercent ?? 30,
          termsAndConditions: meta.termsAndConditions || DEFAULT_TERMS,
          adminNotes: meta.adminNotes || '',
          createdDate,
          expiryDate,
          status,
          timeline,
          linkedBooking
        };
      });

    const draftList = drafts.map((d) => ({
      ...d,
      isDraft: true,
      displayId: `#DRF-${d.draftId}`,
      status: normalizeStatus(d.status || 'Draft', d.expiryDate, todayStr),
      linkedBooking: null
    }));

    return [...draftList, ...dbList];
  }, [quotations, drafts, hiddenIds, quoteMetaMap, bookings, todayStr]);

  // Summary Cards
  const summaryStats = useMemo(() => {
    const total = unifiedQuotations.length;
    const draft = unifiedQuotations.filter((q) => q.status === 'Draft').length;
    const sent = unifiedQuotations.filter((q) => q.status === 'Sent').length;
    const accepted = unifiedQuotations.filter((q) => q.status === 'Accepted').length;
    const pendingResp = unifiedQuotations.filter((q) => q.status === 'Sent' || q.status === 'Viewed').length;
    const totalValue = unifiedQuotations.reduce((s, q) => s + (Number(q.total_amount) || 0), 0);
    return { total, draft, sent, accepted, pendingResp, totalValue };
  }, [unifiedQuotations]);

  // Filtering + Sorting
  const filteredQuotations = useMemo(() => {
    const qId = searchId.trim().toLowerCase().replace('#', '');
    const qName = searchName.trim().toLowerCase();
    const qPhone = searchPhone.trim().replace(/\s+/g, '');

    const list = unifiedQuotations.filter((q) => {
      if (qId && !String(q.displayId).toLowerCase().includes(qId) && !String(q.quote_id || '').includes(qId)) {
        return false;
      }
      if (qName && !(q.client_name || '').toLowerCase().includes(qName)) return false;
      if (qPhone && !(q.client_phone || '').replace(/\s+/g, '').includes(qPhone)) return false;
      if (statusFilter !== 'All' && q.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && q.event_type !== categoryFilter) return false;
      if (dateFrom && q.createdDate < dateFrom) return false;
      if (dateTo && q.createdDate > dateTo) return false;
      if (!matchAmountRange(q.total_amount, amountFilter)) return false;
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
    unifiedQuotations,
    searchId,
    searchName,
    searchPhone,
    statusFilter,
    categoryFilter,
    dateFrom,
    dateTo,
    amountFilter,
    sortBy,
    sortDir
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredQuotations.length / rowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedQuotations = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredQuotations.slice(start, start + rowsPerPage);
  }, [filteredQuotations, safePage, rowsPerPage]);

  const hasActiveFilters = Boolean(
    searchId ||
      searchName ||
      searchPhone ||
      statusFilter !== 'All' ||
      categoryFilter !== 'All' ||
      dateFrom ||
      dateTo ||
      amountFilter !== 'All'
  );

  const clearFilters = () => {
    setSearchId('');
    setSearchName('');
    setSearchPhone('');
    setStatusFilter('All');
    setCategoryFilter('All');
    setDateFrom('');
    setDateTo('');
    setAmountFilter('All');
    setCurrentPage(1);
  };

  const toggleSort = (key) => {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(key);
      setSortDir('desc');
    }
  };

  // ---------------- STEP 4: AUTOMATED PRICING ENGINE CALCULATION ----------------
  const pricingBreakdown = useMemo(() => {
    const selectedPkg = packages.find((p) => String(p.package_id) === String(form.packageId));
    const pkgBasePrice = Number(form.packagePrice) || 0;
    const pkgMeta = selectedPkg ? pePkgRules[selectedPkg.package_id] || {} : {};

    // Rates reused from Pricing Engine rules
    const hourRateRule = peExtraCharges.find(
      (c) => c.isActive && c.name?.toLowerCase().includes('hour') && c.pricingType === 'Per Hour'
    );
    const crewRateRule = peExtraCharges.find(
      (c) => c.isActive && c.name?.toLowerCase().includes('photographer') && c.pricingType === 'Per Person'
    );
    const addHourRate = pkgMeta.addHourPrice ?? (hourRateRule ? Number(hourRateRule.price) : 12500);
    const addCrewRate = pkgMeta.addCrewCharge ?? (crewRateRule ? Number(crewRateRule.price) : 35000);

    const additionalHoursCost = Math.max(0, Number(form.additionalHours) || 0) * addHourRate;
    const additionalCrewCost = Math.max(0, Number(form.additionalCrew) || 0) * addCrewRate;

    const addonsCost = form.selectedAddonIds.reduce((sum, id) => {
      const srv = services.find((s) => Number(s.addon_id) === Number(id));
      return sum + (srv ? Number(srv.unit_price) || 0 : 0);
    }, 0);

    const customItemsCost = form.customItems.reduce(
      (sum, item) => sum + (Number(item.qty) || 1) * (Number(item.price) || 0),
      0
    );

    // Travel calculation matching Pricing Engine & Backend Formula
    const freeKm = Number(pricingRules?.free_travel_radius_km) || 20;
    const perKm = Number(pricingRules?.per_km_rate) || 120;
    const mult = form.roundTrip ? 2 : 1;
    const billableKm = Math.max(0, (Number(form.distanceKm) || 0) * mult - freeKm);
    const travelCharges = billableKm * perKm;

    // Weekend / special surcharge
    let specialCharges = 0;
    if (form.event_date) {
      const dow = new Date(`${form.event_date}T00:00:00`).getDay();
      if ((dow === 0 || dow === 6) && pkgMeta.weekendSurchargePct) {
        specialCharges += (pkgBasePrice * Number(pkgMeta.weekendSurchargePct)) / 100;
      }
    }
    if (pkgMeta.specialEventSurcharge) {
      specialCharges += Number(pkgMeta.specialEventSurcharge) || 0;
    }

    const preDiscount =
      pkgBasePrice + additionalHoursCost + additionalCrewCost + addonsCost + customItemsCost + travelCharges + specialCharges;

    let discountAmount = Number(form.manualDiscount) || 0;
    const chosenDisc = peDiscounts.find((d) => d.id === form.discountId && d.isActive);
    if (chosenDisc) {
      discountAmount +=
        chosenDisc.mode === 'Percentage'
          ? (preDiscount * (Number(chosenDisc.value) || 0)) / 100
          : Number(chosenDisc.value) || 0;
    }

    const subtotal = Math.max(0, preDiscount - discountAmount);
    const taxPct = form.includeTax ? Number(pricingRules?.tax_percent) || 18 : 0;
    const taxAmount = (subtotal * taxPct) / 100;
    const finalTotal = subtotal + taxAmount;
    const advanceAmount = Math.round((finalTotal * (Number(form.advancePercent) || 30)) / 100);
    const balanceAmount = Math.max(0, finalTotal - advanceAmount);

    return {
      pkgBasePrice,
      additionalHoursCost,
      additionalCrewCost,
      addonsCost,
      customItemsCost,
      travelCharges,
      specialCharges,
      discountAmount,
      subtotal,
      taxPct,
      taxAmount,
      finalTotal,
      advanceAmount,
      balanceAmount
    };
  }, [form, packages, services, pricingRules, pePkgRules, peExtraCharges, peDiscounts]);

  // ---------------- BUILDER OPEN / EDIT / DUPLICATE ----------------
  const openNewQuotation = () => {
    setEditingTarget(null);
    setForm(makeInitialForm());
    setBuilderStep(1);
    setBuilderError('');
    setBuilderOpen(true);
  };

  const openEditQuotation = (q) => {
    const venueParts = String(q.venue_address || '').split(',').map((s) => s.trim());
    setEditingTarget({ isDraft: q.isDraft, id: q.isDraft ? q.draftId : q.quote_id });
    setForm({
      ...makeInitialForm(),
      customerId: q.customer_id ? String(q.customer_id) : '',
      createNewCustomer: false,
      client_name: q.client_name || '',
      client_phone: (q.client_phone || '').replace(/\D/g, '').slice(-10),
      client_email: q.client_email || '',
      client_address: q.venue_address || '',
      event_type: q.event_type || EVENT_CATEGORIES[0],
      event_date: String(q.event_date || todayStr).slice(0, 10),
      start_time: q.start_time || '06:30',
      end_time: q.end_time || '22:00',
      venue: venueParts[0] || '',
      location: venueParts.slice(1).join(', '),
      special_requirements: q.specialRequirements || '',
      packageName: q.packageName || q.event_type,
      packagePrice: Number(q.base_price) || 0,
      selectedAddonIds: q.selectedAddonIds || [],
      customItems: q.customItems || [],
      distanceKm: Number(q.distance_km) || 0,
      manualDiscount: Number(q.discount_amount) || 0,
      quoteNumber: q.displayId,
      createdDate: q.createdDate || todayStr,
      expiryDate: q.expiryDate || addDaysISO(todayStr, 14),
      paymentTerms: q.paymentTerms || DEFAULT_PAYMENT_TERMS,
      advancePercent: q.advancePercent ?? 30,
      termsAndConditions: q.termsAndConditions || DEFAULT_TERMS,
      adminNotes: q.adminNotes || ''
    });
    setBuilderStep(1);
    setBuilderError('');
    setBuilderOpen(true);
  };

  const handleDuplicateQuotation = (q) => {
    const venueParts = String(q.venue_address || '').split(',').map((s) => s.trim());
    setEditingTarget(null);
    setForm({
      ...makeInitialForm(),
      customerId: q.customer_id ? String(q.customer_id) : '',
      client_name: q.client_name || '',
      client_phone: (q.client_phone || '').replace(/\D/g, '').slice(-10),
      client_email: q.client_email || '',
      event_type: q.event_type || EVENT_CATEGORIES[0],
      event_date: addDaysISO(todayStr, 14),
      start_time: q.start_time || '06:30',
      end_time: q.end_time || '22:00',
      venue: venueParts[0] || '',
      location: venueParts.slice(1).join(', '),
      packageName: q.packageName || q.event_type,
      packagePrice: Number(q.base_price) || Number(q.total_amount) || 0,
      selectedAddonIds: q.selectedAddonIds || [],
      customItems: q.customItems || [],
      distanceKm: Number(q.distance_km) || 0,
      manualDiscount: Number(q.discount_amount) || 0,
      paymentTerms: q.paymentTerms || DEFAULT_PAYMENT_TERMS,
      termsAndConditions: q.termsAndConditions || DEFAULT_TERMS
    });
    setBuilderStep(1);
    setBuilderError('');
    setBuilderOpen(true);
    notify(`Loaded copy of ${q.displayId} into Quotation Builder.`);
  };

  const applyTemplateToBuilder = (tpl) => {
    const matchedPkg = packages.find((p) => p.name === tpl.packageName);
    const matchedSrvIds = services
      .filter((s) => (tpl.defaultServices || []).includes(s.name))
      .map((s) => s.addon_id);
    setForm((prev) => ({
      ...prev,
      event_type: tpl.category || prev.event_type,
      packageId: matchedPkg ? String(matchedPkg.package_id) : prev.packageId,
      packageName: matchedPkg ? matchedPkg.name : tpl.packageName || prev.packageName,
      packagePrice: matchedPkg ? Number(matchedPkg.price) : prev.packagePrice,
      selectedAddonIds: matchedSrvIds,
      paymentTerms: tpl.paymentTerms || prev.paymentTerms,
      termsAndConditions: tpl.termsAndConditions || prev.termsAndConditions,
      expiryDate: addDaysISO(prev.createdDate, Number(tpl.validityDays) || 14)
    }));
    notify(`Applied template "${tpl.name}".`);
  };

  // ---------------- SAVE DRAFT OR PUBLISH/SEND TO DB ----------------
  const handleSaveQuotation = async (mode) => {
    // mode: 'draft' | 'send'
    if (submitting) return;
    setBuilderError('');

    const cleanName = form.client_name.trim();
    const cleanPhone = form.client_phone.replace(/\D/g, '');
    const combinedVenue = [form.venue.trim(), form.location.trim()].filter(Boolean).join(', ');

    if (!cleanName) {
      setBuilderStep(1);
      return setBuilderError('Customer Name is required.');
    }
    if (cleanPhone.length < 9 || cleanPhone.length > 10) {
      setBuilderStep(1);
      return setBuilderError('Please enter a valid 10-digit Phone Number.');
    }
    if (!form.event_date || !combinedVenue) {
      setBuilderStep(2);
      return setBuilderError('Event Date and Venue are required.');
    }

    if (mode === 'draft') {
      const draftObj = {
        draftId: editingTarget?.isDraft ? editingTarget.id : Date.now(),
        customer_id: form.customerId ? Number(form.customerId) : null,
        client_name: cleanName,
        client_phone: cleanPhone,
        client_email: form.client_email.trim() || null,
        event_type: form.event_type,
        event_date: form.event_date,
        start_time: form.start_time,
        end_time: form.end_time,
        time_slot: 'Full Day',
        venue_address: combinedVenue,
        distance_km: Number(form.distanceKm) || 0,
        transport_fee: pricingBreakdown.travelCharges,
        base_price: pricingBreakdown.pkgBasePrice,
        addons_price: pricingBreakdown.addonsCost,
        discount_amount: pricingBreakdown.discountAmount,
        tax_amount: pricingBreakdown.taxAmount,
        total_amount: pricingBreakdown.finalTotal,
        status: 'Draft',
        packageName: form.packageName,
        selectedAddonIds: form.selectedAddonIds,
        customItems: form.customItems,
        extraHoursCost: pricingBreakdown.additionalHoursCost,
        extraCrewCost: pricingBreakdown.additionalCrewCost,
        specialRequirements: form.special_requirements,
        paymentTerms: form.paymentTerms,
        advancePercent: form.advancePercent,
        termsAndConditions: form.termsAndConditions,
        adminNotes: form.adminNotes,
        createdDate: form.createdDate,
        expiryDate: form.expiryDate,
        timeline: [
          {
            event: 'Quotation Draft Saved',
            timestamp: new Date().toISOString(),
            detail: `Saved locally as Draft (${formatCurrencyLKR(pricingBreakdown.finalTotal)})`
          }
        ]
      };
      const nextDrafts = editingTarget?.isDraft
        ? drafts.map((d) => (d.draftId === editingTarget.id ? draftObj : d))
        : [draftObj, ...drafts];
      setDrafts(nextDrafts);
      saveJson(STORAGE_KEYS.drafts, nextDrafts);
      setBuilderOpen(false);
      notify(`Draft quotation saved for ${cleanName}.`);
      return;
    }

    // Publish / Send to PostgreSQL via POST /api/quotations
    setSubmitting(true);
    try {
      let linkedCustomerId = form.customerId ? Number(form.customerId) : null;
      if (form.createNewCustomer && !linkedCustomerId) {
        const existingCust = customers.find(
          (c) => String(c.phone || '').replace(/\D/g, '').slice(-9) === cleanPhone.slice(-9)
        );
        if (existingCust) {
          linkedCustomerId = existingCust.customer_id;
        } else {
          const custRes = await api.post('/customers', {
            name: cleanName,
            phone: cleanPhone,
            email: form.client_email.trim() || null,
            address: form.client_address.trim() || combinedVenue,
            pipeline_status: 'Quote Sent',
            notes: form.adminNotes || null
          });
          linkedCustomerId = custRes.data?.customer_id || null;
        }
      }

      // Combine base package + extra hours + extra crew + special + custom items cleanly into base_price
      // so backend total calculation matches the builder breakdown!
      const effectiveBasePrice =
        pricingBreakdown.pkgBasePrice +
        pricingBreakdown.additionalHoursCost +
        pricingBreakdown.additionalCrewCost +
        pricingBreakdown.customItemsCost +
        pricingBreakdown.specialCharges;

      const payload = {
        customer_id: linkedCustomerId,
        client_name: cleanName,
        client_phone: cleanPhone,
        client_email: form.client_email.trim() || null,
        event_type: form.event_type,
        event_date: form.event_date,
        start_time: form.start_time,
        end_time: form.end_time,
        time_slot: 'Full Day',
        venue_address: combinedVenue,
        distance_km: form.roundTrip ? (Number(form.distanceKm) || 0) * 2 : Number(form.distanceKm) || 0,
        base_price: effectiveBasePrice,
        selected_addon_ids: form.selectedAddonIds.map((id) => Number(id)),
        discount_amount: pricingBreakdown.discountAmount
      };

      let targetQuoteId = editingTarget && !editingTarget.isDraft ? editingTarget.id : null;
      if (!targetQuoteId) {
        const res = await api.post('/quotations', payload);
        targetQuoteId = res.data?.quote_id;
        // If converted from a Draft, remove the draft
        if (editingTarget?.isDraft) {
          const remDrafts = drafts.filter((d) => d.draftId !== editingTarget.id);
          setDrafts(remDrafts);
          saveJson(STORAGE_KEYS.drafts, remDrafts);
        }
      } else {
        notify('Updated quotation metadata locally (backend has no PUT /api/quotations/{id} endpoint).');
      }

      if (targetQuoteId) {
        const addonNames = form.selectedAddonIds
          .map((id) => services.find((s) => Number(s.addon_id) === Number(id))?.name)
          .filter(Boolean);
        const existingTimeline = quoteMetaMap[targetQuoteId]?.timeline || [
          {
            event: 'Quotation Created',
            timestamp: new Date().toISOString(),
            detail: `Created #Q-${targetQuoteId}`
          }
        ];
        const nextMeta = {
          ...quoteMetaMap,
          [targetQuoteId]: {
            ...(quoteMetaMap[targetQuoteId] || {}),
            packageName: form.packageName,
            includedServicesText: addonNames.join(', ') || 'Full Package Coverage',
            extraHoursCost: pricingBreakdown.additionalHoursCost,
            extraCrewCost: pricingBreakdown.additionalCrewCost,
            customItems: form.customItems,
            specialRequirements: form.special_requirements,
            paymentTerms: form.paymentTerms,
            advancePercent: form.advancePercent,
            termsAndConditions: form.termsAndConditions,
            adminNotes: form.adminNotes,
            createdDate: form.createdDate,
            expiryDate: form.expiryDate,
            timeline: [
              ...existingTimeline,
              {
                event: 'Quotation Sent',
                timestamp: new Date().toISOString(),
                detail: `Saved and ready for ${cleanName}`
              }
            ]
          }
        };
        setQuoteMetaMap(nextMeta);
        saveJson(STORAGE_KEYS.quoteMeta, nextMeta);
      }

      await loadAllData();
      setBuilderOpen(false);
      notify(`Quotation saved to PostgreSQL for ${cleanName}!`);
    } catch (err) {
      setBuilderError(err.response?.data?.detail || 'Failed to save quotation.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- PDF & PRINT GENERATOR (REAL jsPDF) ----------------
  const generateQuotationPDF = (q, openPrint = false) => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const purple = [108, 59, 255];
    const dark = [23, 32, 68];
    const muted = [104, 115, 141];

    // Header
    doc.setFillColor(...purple);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(255, 255, 255);
    doc.text('SMART STUDIO — SRI LANKA', 14, 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(235, 225, 255);
    doc.text(
      pricingRules?.studio_address || 'Galle Road, Kollupitiya, Colombo 03, Sri Lanka',
      14,
      18
    );
    doc.text('Tel: +94 77 000 0000  |  Email: studio@smartstudio.lk', 14, 23);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text('OFFICIAL QUOTATION', 196, 13, { align: 'right' });
    doc.setFontSize(9);
    doc.text(`${q.displayId}  •  ${q.status.toUpperCase()}`, 196, 20, { align: 'right' });

    // Customer & Event Details
    doc.setTextColor(...dark);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('PREPARED FOR:', 14, 38);
    doc.text('EVENT & QUOTE DETAILS:', 110, 38);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(`Client: ${q.client_name}`, 14, 44);
    doc.text(`Phone: ${q.client_phone}`, 14, 49);
    doc.text(`Email: ${q.client_email || 'N/A'}`, 14, 54);
    doc.text(`Venue: ${q.venue_address}`, 14, 59, { maxWidth: 88 });

    doc.text(`Issue Date: ${q.createdDate || todayStr}`, 110, 44);
    doc.text(`Expiry Date: ${q.expiryDate || '-'}`, 110, 49);
    doc.text(`Event Type: ${q.event_type}`, 110, 54, { maxWidth: 86 });
    doc.text(
      `Shoot Date: ${String(q.event_date || '').slice(0, 10)} (${q.start_time || '06:30'}–${q.end_time || '22:00'})`,
      110,
      59
    );

    // Line items table
    const rows = [
      [q.packageName || q.event_type, q.includedServicesText || 'Studio Coverage Package', formatCurrencyLKR(q.base_price)],
      ...(Number(q.addons_price) > 0
        ? [['Selected Add-ons & Extra Services', 'Photography / Videography Add-ons', formatCurrencyLKR(q.addons_price)]]
        : []),
      ...(Number(q.transport_fee) > 0
        ? [[`Travel & Outstation Transport (${q.distance_km || 0} km)`, 'Beyond studio free radius', formatCurrencyLKR(q.transport_fee)]]
        : []),
      ...(Number(q.discount_amount) > 0
        ? [['Studio Discount Applied', 'Seasonal / Promotional privilege', `-${formatCurrencyLKR(q.discount_amount)}`]]
        : []),
      ...(Number(q.tax_amount) > 0
        ? [[`VAT / SSCL (${pricingRules?.tax_percent ?? 18}%)`, 'Statutory Sri Lankan tax', formatCurrencyLKR(q.tax_amount)]]
        : [])
    ];

    autoTable(doc, {
      startY: 68,
      head: [['ITEM / PACKAGE', 'DESCRIPTION', 'AMOUNT (LKR)']],
      body: rows,
      theme: 'striped',
      headStyles: { fillColor: purple, textColor: [255, 255, 255], fontSize: 8, fontStyle: 'bold' },
      bodyStyles: { fontSize: 8, textColor: dark, cellPadding: 3 },
      columnStyles: {
        0: { cellWidth: 68, fontStyle: 'bold' },
        1: { cellWidth: 78 },
        2: { cellWidth: 36, halign: 'right', fontStyle: 'bold' }
      }
    });

    const yAfter = doc.lastAutoTable.finalY + 6;
    const totalAmt = Number(q.total_amount) || 0;
    const advAmt = Math.round((totalAmt * (q.advancePercent ?? 30)) / 100);
    const balAmt = Math.max(0, totalAmt - advAmt);

    autoTable(doc, {
      startY: yAfter,
      body: [
        ['GRAND TOTAL (LKR)', formatCurrencyLKR(totalAmt)],
        [`Advance Required (${q.advancePercent ?? 30}%)`, formatCurrencyLKR(advAmt)],
        ['Remaining Balance', formatCurrencyLKR(balAmt)]
      ],
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.8, textColor: dark },
      columnStyles: {
        0: { cellWidth: 132, fontStyle: 'bold' },
        1: { cellWidth: 50, halign: 'right', fontStyle: 'bold', textColor: purple }
      }
    });

    const yTerms = doc.lastAutoTable.finalY + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...dark);
    doc.text('PAYMENT TERMS:', 14, yTerms);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(q.paymentTerms || DEFAULT_PAYMENT_TERMS, 14, yTerms + 5, { maxWidth: 180 });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...dark);
    doc.text('TERMS & CONDITIONS:', 14, yTerms + 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(q.termsAndConditions || DEFAULT_TERMS, 14, yTerms + 19, { maxWidth: 180 });

    // Signature section
    doc.setDrawColor(200, 200, 220);
    doc.line(14, 265, 85, 265);
    doc.line(125, 265, 196, 265);
    doc.setFontSize(8);
    doc.text('Authorized Studio Signature', 14, 270);
    doc.text('Client Acceptance & Date', 125, 270);

    if (openPrint) {
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
      notify(`Opened printable PDF for ${q.displayId}.`);
    } else {
      doc.save(`SmartStudio_Quotation_${q.displayId.replace('#', '')}.pdf`);
      notify(`Downloaded PDF for ${q.displayId}.`);
    }
  };

  // ---------------- TRACKING STATUS UPDATE ----------------
  const handleStatusChange = (q, nextStatus) => {
    const stamp = new Date().toISOString();
    if (q.isDraft) {
      const nextDrafts = drafts.map((d) =>
        d.draftId === q.draftId
          ? {
              ...d,
              status: nextStatus,
              timeline: [
                ...(d.timeline || []),
                { event: `Status → ${nextStatus}`, timestamp: stamp, detail: `Marked as ${nextStatus}` }
              ]
            }
          : d
      );
      setDrafts(nextDrafts);
      saveJson(STORAGE_KEYS.drafts, nextDrafts);
    } else {
      const prevMeta = quoteMetaMap[q.quote_id] || {};
      const nextMeta = {
        ...quoteMetaMap,
        [q.quote_id]: {
          ...prevMeta,
          statusOverride: nextStatus,
          timeline: [
            ...(prevMeta.timeline || q.timeline || []),
            {
              event: nextStatus === 'Viewed' ? 'Customer Viewed' : `Marked ${nextStatus}`,
              timestamp: stamp,
              detail: `Quotation status updated to ${nextStatus}`
            }
          ]
        }
      };
      setQuoteMetaMap(nextMeta);
      saveJson(STORAGE_KEYS.quoteMeta, nextMeta);
    }
    if (previewQuote && previewQuote.displayId === q.displayId) {
      setPreviewQuote((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
    notify(`${q.displayId} status updated to ${nextStatus}.`);
  };

  // ---------------- CONVERT TO BOOKING WITH CONFLICT CHECK ----------------
  const openConvertModal = async (q) => {
    setConvertTarget(q);
    if (q.isDraft) {
      setConvertCheck({
        loading: false,
        hasConflict: true,
        message: 'Save/Publish this Draft to PostgreSQL first before converting it to a Booking.'
      });
      return;
    }
    if (q.linkedBooking) {
      setConvertCheck({
        loading: false,
        hasConflict: true,
        message: `Already converted to Booking #BKG-${q.linkedBooking.booking_id}. Duplicate conversion blocked.`
      });
      return;
    }

    const evDate = String(q.event_date || '').slice(0, 10);
    setConvertCheck({ loading: true, hasConflict: false, message: 'Checking Calendar & Availability...' });

    const localBookConflict = bookings.find(
      (b) =>
        b.status !== 'Cancelled' &&
        String(b.event_date || '').slice(0, 10) === evDate &&
        timesOverlap(q.start_time, q.end_time, b.start_time, b.end_time)
    );
    const localSchedConflict = schedules.find(
      (s) =>
        String(s.event_date || '').slice(0, 10) === evDate &&
        ['Blocked', 'Confirmed', 'Tentative Hold'].includes(s.status) &&
        (s.time_slot === 'Full Day' || timesOverlap(q.start_time, q.end_time, s.start_time, s.end_time))
    );

    try {
      const res = await api.get(`/calendar/conflict-check?date=${evDate}`);
      if (localSchedConflict?.status === 'Blocked') {
        setConvertCheck({
          loading: false,
          hasConflict: true,
          message: `Blocked Date: ${evDate} is blocked in Studio Availability (${localSchedConflict.notes || 'Blocked'}).`
        });
      } else if (localBookConflict) {
        setConvertCheck({
          loading: false,
          hasConflict: true,
          message: `Time Conflict: ${localBookConflict.customer_name} already has Booking #BKG-${localBookConflict.booking_id} on ${evDate}.`
        });
      } else if (res.data?.has_conflict) {
        setConvertCheck({
          loading: false,
          hasConflict: true,
          message: res.data.message
        });
      } else {
        setConvertCheck({
          loading: false,
          hasConflict: false,
          message: `Calendar & Availability Clear: ${evDate} is ready for booking conversion.`
        });
      }
    } catch {
      setConvertCheck({
        loading: false,
        hasConflict: Boolean(localBookConflict || localSchedConflict),
        message: localBookConflict || localSchedConflict ? 'Date conflict found locally.' : 'Date appears open.'
      });
    }
  };

  const handleConfirmConvert = async () => {
    if (!convertTarget || convertCheck.hasConflict || convertCheck.loading || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.post(`/quotations/${convertTarget.quote_id}/convert-to-booking`);
      const prevMeta = quoteMetaMap[convertTarget.quote_id] || {};
      const nextMeta = {
        ...quoteMetaMap,
        [convertTarget.quote_id]: {
          ...prevMeta,
          statusOverride: 'Accepted',
          timeline: [
            ...(prevMeta.timeline || convertTarget.timeline || []),
            {
              event: 'Converted to Booking',
              timestamp: new Date().toISOString(),
              detail: `Created Booking #BKG-${res.data?.booking_id || ''} while preserving quote history`
            }
          ]
        }
      };
      setQuoteMetaMap(nextMeta);
      saveJson(STORAGE_KEYS.quoteMeta, nextMeta);
      await loadAllData();
      setConvertTarget(null);
      notify(`Quotation ${convertTarget.displayId} converted to Booking #BKG-${res.data?.booking_id}!`);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to convert quotation.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---------------- DELETE HANDLER ----------------
  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.isDraft) {
      const nextDrafts = drafts.filter((d) => d.draftId !== deleteTarget.draftId);
      setDrafts(nextDrafts);
      saveJson(STORAGE_KEYS.drafts, nextDrafts);
      notify(`Draft ${deleteTarget.displayId} deleted.`);
    } else {
      // Backend lacks DELETE /api/quotations/{id}; hide cleanly without modifying DB
      const nextHidden = [...hiddenIds, deleteTarget.quote_id];
      setHiddenIds(nextHidden);
      saveJson(STORAGE_KEYS.hiddenIds, nextHidden);
      notify(`${deleteTarget.displayId} archived from view (backend has no DELETE /api/quotations endpoint).`);
    }
    setDeleteTarget(null);
  };

  // ---------------- TEMPLATE CRUD ----------------
  const handleSaveTemplate = (e) => {
    e.preventDefault();
    const nm = tplForm.name.trim();
    if (!nm) return notify('Template Name is required.');
    const obj = {
      ...tplForm,
      id: editingTemplateId || `tpl-${Date.now()}`,
      name: nm,
      validityDays: Math.max(1, parseInt(tplForm.validityDays, 10) || 14)
    };
    const next = editingTemplateId
      ? templates.map((t) => (t.id === editingTemplateId ? obj : t))
      : [...templates, obj];
    setTemplates(next);
    saveJson(STORAGE_KEYS.templates, next);
    setEditingTemplateId(null);
    setTplForm({
      name: '',
      category: EVENT_CATEGORIES[0],
      packageName: '',
      defaultServices: [],
      paymentTerms: DEFAULT_PAYMENT_TERMS,
      termsAndConditions: DEFAULT_TERMS,
      validityDays: 14,
      isActive: true
    });
    notify(`Template "${nm}" saved.`);
  };

  return (
    <div className="qt-page-scope space-y-5 qt-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="qt-surface-white qt-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <FileSpreadsheet size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black qt-text-main tracking-tight">Quotations Management</h2>
            <p className="text-xs qt-text-muted mt-0.5">
              Create, manage, track, and send professional quotations to customers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="qt-surface-lavender border px-4 py-2.5 rounded-xl text-xs font-bold qt-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 transition cursor-pointer"
          >
            <LayoutTemplate size={14} className="text-[#6C3BFF]" />
            <span>Quotation Templates</span>
          </button>

          <button
            type="button"
            onClick={openNewQuotation}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Create New Quotation</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          { label: 'Total Quotations', val: summaryStats.total, icon: FileSpreadsheet, bg: 'bg-[#F1EDFF] text-[#6C3BFF]', cls: 'text-[#172044]', filter: 'All' },
          { label: 'Draft Quotations', val: summaryStats.draft, icon: FileText, bg: 'bg-slate-100 text-slate-600', cls: 'text-slate-700', filter: 'Draft' },
          { label: 'Sent Quotations', val: summaryStats.sent, icon: Send, bg: 'bg-blue-50 text-blue-600', cls: 'text-blue-600', filter: 'Sent' },
          { label: 'Accepted Quotations', val: summaryStats.accepted, icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600', cls: 'text-emerald-600', filter: 'Accepted' },
          { label: 'Pending Responses', val: summaryStats.pendingResp, icon: Clock, bg: 'bg-orange-50 text-orange-600', cls: 'text-orange-600', filter: 'Sent' },
          { label: 'Total Quotation Value', val: formatCurrencyLKR(summaryStats.totalValue), icon: Wallet, bg: 'bg-[#F1EDFF] text-[#6C3BFF]', cls: 'text-[#6C3BFF]', filter: 'All' }
        ].map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => { setStatusFilter(c.filter); setCurrentPage(1); }}
              className="qt-surface-white qt-card-shadow rounded-2xl border p-3.5 text-left hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold qt-text-muted leading-tight">{c.label}</span>
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${c.bg}`}>
                  <Icon size={14} />
                </div>
              </div>
              <div className={`text-lg font-black mt-2 truncate ${c.cls}`}>{c.val}</div>
            </button>
          );
        })}
      </div>

      {/* ================= 5. SEARCH & FILTERS ================= */}
      <div className="qt-surface-white qt-card-shadow rounded-3xl border p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold qt-text-main">
            <Filter size={14} className="text-[#6C3BFF]" />
            <span>Search &amp; Filter Quotations</span>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-2.5">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Quotation ID"
              value={searchId}
              onChange={(e) => { setSearchId(e.target.value); setCurrentPage(1); }}
              className="qt-input w-full border rounded-xl pl-8 pr-2 py-2 text-xs"
            />
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Customer Name"
              value={searchName}
              onChange={(e) => { setSearchName(e.target.value); setCurrentPage(1); }}
              className="qt-input w-full border rounded-xl pl-8 pr-2 py-2 text-xs"
            />
          </div>
          <div className="relative">
            <Phone size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Phone Number"
              value={searchPhone}
              onChange={(e) => { setSearchPhone(e.target.value); setCurrentPage(1); }}
              className="qt-input w-full border rounded-xl pl-8 pr-2 py-2 text-xs font-mono"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="qt-input w-full border rounded-xl px-2.5 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Statuses</option>
            {QUOTATION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
            className="qt-input w-full border rounded-xl px-2.5 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Categories</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="date"
            title="Created Date From"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }}
            className="qt-input w-full border rounded-xl px-2.5 py-2 text-xs"
          />
          <input
            type="date"
            title="Created Date To"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }}
            className="qt-input w-full border rounded-xl px-2.5 py-2 text-xs"
          />
          <select
            value={amountFilter}
            onChange={(e) => { setAmountFilter(e.target.value); setCurrentPage(1); }}
            className="qt-input w-full border rounded-xl px-2.5 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Amounts</option>
            <option value="under_150k">Under LKR 150k</option>
            <option value="150k_350k">LKR 150k – 350k</option>
            <option value="350k_600k">LKR 350k – 600k</option>
            <option value="above_600k">Above LKR 600k</option>
          </select>
        </div>
      </div>

      {/* ================= 6. QUOTATIONS TABLE ================= */}
      <div className="qt-surface-white qt-card-shadow rounded-3xl border overflow-hidden">
        <div className="qt-table-scroll overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1140px]">
            <thead className="qt-surface-lavender border-b border-[#EAE8FB]">
              <tr>
                {[
                  { label: 'Quotation ID', key: 'displayId' },
                  { label: 'Customer Name', key: 'client_name' },
                  { label: 'Event Category', key: null },
                  { label: 'Event Date', key: 'event_date' },
                  { label: 'Package', key: null },
                  { label: 'Quotation Amount (LKR)', key: 'total_amount' },
                  { label: 'Created Date', key: 'createdDate' },
                  { label: 'Expiry Date', key: 'expiryDate' },
                  { label: 'Quotation Status', key: null },
                  { label: 'Actions', key: null }
                ].map((col, idx) => (
                  <th
                    key={col.label}
                    className={`py-3.5 px-3 text-[11px] font-bold uppercase tracking-wide qt-text-muted whitespace-nowrap ${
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
              {paginatedQuotations.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center">
                    <FileSpreadsheet size={28} className="mx-auto text-[#B8AAF7] mb-2" />
                    <p className="text-sm font-bold qt-text-main">No matching quotations found</p>
                    <p className="text-xs qt-text-muted">
                      Click &quot;Create New Quotation&quot; to build a studio quote.
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedQuotations.map((q) => {
                  const st = getStatusStyle(q.status);
                  return (
                    <tr
                      key={q.displayId}
                      onClick={() => setPreviewQuote(q)}
                      className="hover:bg-[#F8F7FF] transition cursor-pointer"
                    >
                      <td className="py-3.5 px-3 font-mono font-bold text-[#6C3BFF] whitespace-nowrap">
                        {q.displayId}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-bold qt-text-main">{q.client_name}</div>
                        <div className="text-[10px] font-mono qt-text-muted">{q.client_phone}</div>
                      </td>
                      <td className="py-3.5 px-3 qt-text-main max-w-[165px]">
                        <div className="truncate font-medium" title={q.event_type}>{q.event_type}</div>
                      </td>
                      <td className="py-3.5 px-3 font-mono qt-text-main whitespace-nowrap">
                        {String(q.event_date || '').slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-3 qt-text-muted max-w-[155px]">
                        <div className="truncate" title={q.packageName}>{q.packageName}</div>
                      </td>
                      <td className="py-3.5 px-3 font-black text-[#172044] font-mono whitespace-nowrap">
                        {formatCurrencyLKR(q.total_amount)}
                      </td>
                      <td className="py-3.5 px-3 font-mono qt-text-muted whitespace-nowrap">
                        {q.createdDate}
                      </td>
                      <td className="py-3.5 px-3 font-mono qt-text-muted whitespace-nowrap">
                        {q.expiryDate}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={q.status}
                          onChange={(e) => handleStatusChange(q, e.target.value)}
                          className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${st.bg}`}
                        >
                          {QUOTATION_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td
                        className="py-3.5 px-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewQuote(q)}
                            title="View Quotation"
                            className="p-1.5 rounded-lg qt-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditQuotation(q)}
                            title="Edit Quotation"
                            className="p-1.5 rounded-lg qt-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => generateQuotationPDF(q, false)}
                            title="Download PDF"
                            className="p-1.5 rounded-lg qt-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Download size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSendTarget(q)}
                            title="Send Quotation"
                            className="p-1.5 rounded-lg qt-text-muted hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                          >
                            <Send size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateQuotation(q)}
                            title="Duplicate Quotation"
                            className="p-1.5 rounded-lg qt-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openConvertModal(q)}
                            title="Convert to Booking"
                            className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <CalendarCheck2 size={12} />
                            <span>Convert</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(q)}
                            title="Delete"
                            className="p-1.5 rounded-lg qt-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 size={14} />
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

        {/* Pagination */}
        <div className="qt-surface-lavender border-t border-[#EAE8FB] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 qt-text-muted">
            <span>
              Showing{' '}
              <strong className="qt-text-main">
                {filteredQuotations.length === 0 ? 0 : (safePage - 1) * rowsPerPage + 1}
              </strong>
              –
              <strong className="qt-text-main">
                {Math.min(safePage * rowsPerPage, filteredQuotations.length)}
              </strong>{' '}
              of <strong className="qt-text-main">{filteredQuotations.length}</strong> quotations
            </span>
            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={rowsPerPage}
                onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                className="qt-input border rounded-lg px-2 py-1 text-xs font-semibold cursor-pointer"
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="qt-surface-white border rounded-xl px-2.5 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pn) => (
              <button
                key={pn}
                type="button"
                onClick={() => setCurrentPage(pn)}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  pn === safePage ? 'bg-[#6C3BFF] text-white shadow-sm' : 'qt-surface-white border qt-text-muted'
                }`}
              >
                {pn}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="qt-surface-white border rounded-xl px-2.5 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* ================= 8. 6-STEP CREATE / EDIT QUOTATION BUILDER MODAL ================= */}
      {builderOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBuilderOpen(false)}
        >
          <div
            className="qt-surface-white border rounded-3xl w-full max-w-4xl max-h-[93vh] overflow-y-auto shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header + Template Quick Apply */}
            <div className="sticky top-0 qt-surface-white border-b border-[#EAE8FB] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 z-10 rounded-t-3xl">
              <div>
                <h3 className="text-base font-black qt-text-main">
                  {editingTarget ? `Edit Quotation ${form.quoteNumber}` : 'Create New Quotation'}
                </h3>
                <p className="text-[11px] qt-text-muted">
                  6-Step Automated Studio Quotation Builder
                </p>
              </div>
              <div className="flex items-center gap-2">
                {templates.filter((t) => t.isActive).length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const tpl = templates.find((t) => t.id === e.target.value);
                      if (tpl) applyTemplateToBuilder(tpl);
                    }}
                    className="qt-input border rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <option value="">Apply Template...</option>
                    {templates.filter((t) => t.isActive).map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => setBuilderOpen(false)}
                  className="p-1.5 rounded-xl qt-text-muted hover:text-[#6C3BFF] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Stepper Pills */}
            <div className="px-6 py-3 qt-surface-lavender border-b border-[#EAE8FB] flex flex-wrap gap-1.5">
              {[
                '1. Customer',
                '2. Event',
                '3. Packages & Services',
                '4. Pricing Engine',
                '5. Details & Terms',
                '6. Preview & Save'
              ].map((lbl, idx) => {
                const stepNum = idx + 1;
                const active = builderStep === stepNum;
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setBuilderStep(stepNum)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition ${
                      active ? 'bg-[#6C3BFF] text-white shadow-xs' : 'qt-surface-white border qt-text-muted hover:text-[#6C3BFF]'
                    }`}
                  >
                    {lbl}
                  </button>
                );
              })}
            </div>

            <div className="p-6 space-y-5 flex-1">
              {builderError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} />
                  <span>{builderError}</span>
                </div>
              )}

              {/* STEP 1 – Customer Information */}
              {builderStep === 1 && (
                <div className="qt-surface-lavender border rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                      Step 1 – Customer Information
                    </h4>
                    <label className="flex items-center gap-2 text-xs font-semibold qt-text-main cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.createNewCustomer}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            createNewCustomer: e.target.checked,
                            customerId: e.target.checked ? '' : form.customerId
                          })
                        }
                        className="accent-[#6C3BFF]"
                      />
                      Create as New CRM Customer
                    </label>
                  </div>

                  {!form.createNewCustomer && customers.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">
                        Select Existing Customer from CRM
                      </label>
                      <select
                        value={form.customerId}
                        onChange={(e) => {
                          const cid = e.target.value;
                          const c = customers.find((x) => String(x.customer_id) === cid);
                          setForm((prev) => ({
                            ...prev,
                            customerId: cid,
                            client_name: c ? c.name : prev.client_name,
                            client_phone: c ? (c.phone || '').replace(/\D/g, '').slice(-10) : prev.client_phone,
                            client_email: c ? c.email || '' : prev.client_email,
                            client_address: c ? c.address || '' : prev.client_address
                          }));
                        }}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-semibold"
                      >
                        <option value="">-- Choose Existing Customer (or type below) --</option>
                        {customers.map((c) => (
                          <option key={c.customer_id} value={c.customer_id}>
                            {c.name} ({c.phone})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Customer Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Kavindi & Ashan"
                        value={form.client_name}
                        onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">
                        Phone Number * ({form.client_phone.length}/10)
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        required
                        placeholder="0771234567"
                        value={form.client_phone}
                        onChange={(e) =>
                          setForm({ ...form, client_phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                        }
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Email</label>
                      <input
                        type="email"
                        placeholder="client@email.com"
                        value={form.client_email}
                        onChange={(e) => setForm({ ...form, client_email: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Customer Address</label>
                      <input
                        type="text"
                        placeholder="e.g. Colombo 05"
                        value={form.client_address}
                        onChange={(e) => setForm({ ...form, client_address: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2 – Event Information */}
              {builderStep === 2 && (
                <div className="qt-surface-lavender border rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Step 2 – Event Information</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Event Category *</label>
                      <select
                        value={form.event_type}
                        onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      >
                        {EVENT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Event Date *</label>
                      <input
                        type="date"
                        value={form.event_date}
                        onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold qt-text-main mb-1">Start</label>
                        <input
                          type="time"
                          value={form.start_time}
                          onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                          className="qt-input w-full border rounded-xl p-2 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold qt-text-main mb-1">End</label>
                        <input
                          type="time"
                          value={form.end_time}
                          onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                          className="qt-input w-full border rounded-xl p-2 text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Event Venue *</label>
                      <input
                        type="text"
                        value={form.venue}
                        onChange={(e) => setForm({ ...form, venue: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Event Location / City</label>
                      <input
                        type="text"
                        value={form.location}
                        onChange={(e) => setForm({ ...form, location: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold qt-text-main mb-1">Special Requirements</label>
                    <textarea
                      rows={2}
                      placeholder="Poruwa Nakath timing, special family group shots..."
                      value={form.special_requirements}
                      onChange={(e) => setForm({ ...form, special_requirements: e.target.value })}
                      className="qt-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3 – Packages & Services */}
              {builderStep === 3 && (
                <div className="qt-surface-lavender border rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                    Step 3 – Packages, Services &amp; Custom Items
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Select Package</label>
                      <select
                        value={form.packageId}
                        onChange={(e) => {
                          const p = packages.find((x) => String(x.package_id) === e.target.value);
                          setForm({
                            ...form,
                            packageId: e.target.value,
                            packageName: p ? p.name : 'Custom Package',
                            packagePrice: p ? Number(p.price) : form.packagePrice
                          });
                        }}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-semibold"
                      >
                        <option value="">-- Custom Package --</option>
                        {packages.map((p) => (
                          <option key={p.package_id} value={p.package_id}>
                            {p.name} ({formatCurrencyLKR(p.price)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">
                        Package Base Price (LKR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={form.packagePrice}
                        onChange={(e) => setForm({ ...form, packagePrice: parseFloat(e.target.value) || 0 })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Additional Hours</label>
                      <input
                        type="number"
                        min="0"
                        value={form.additionalHours}
                        onChange={(e) => setForm({ ...form, additionalHours: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Additional Crew</label>
                      <input
                        type="number"
                        min="0"
                        value={form.additionalCrew}
                        onChange={(e) => setForm({ ...form, additionalCrew: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold qt-text-main mb-1.5">
                      Add Services &amp; Add-ons (Database)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {services.map((srv) => {
                        const checked = form.selectedAddonIds.includes(srv.addon_id);
                        return (
                          <button
                            key={srv.addon_id}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                selectedAddonIds: checked
                                  ? prev.selectedAddonIds.filter((id) => id !== srv.addon_id)
                                  : [...prev.selectedAddonIds, srv.addon_id]
                              }))
                            }
                            className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                              checked
                                ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]'
                                : 'qt-surface-white qt-text-main border-[#E2E0F5]'
                            }`}
                          >
                            {srv.name} (+{formatCurrencyLKR(srv.unit_price)})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Line Items */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold qt-text-main">Custom Items (Editable Qty &amp; Price)</label>
                    <div className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        placeholder="Custom item name"
                        value={form.newCustomName}
                        onChange={(e) => setForm({ ...form, newCustomName: e.target.value })}
                        className="qt-input col-span-6 border rounded-xl px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={form.newCustomQty}
                        onChange={(e) => setForm({ ...form, newCustomQty: e.target.value })}
                        className="qt-input col-span-2 border rounded-xl px-2 py-2 text-xs font-mono"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="Price"
                        value={form.newCustomPrice}
                        onChange={(e) => setForm({ ...form, newCustomPrice: e.target.value })}
                        className="qt-input col-span-2 border rounded-xl px-2 py-2 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!form.newCustomName.trim()) return;
                          setForm((prev) => ({
                            ...prev,
                            customItems: [
                              ...prev.customItems,
                              {
                                id: Date.now(),
                                name: prev.newCustomName.trim(),
                                qty: Math.max(1, Number(prev.newCustomQty) || 1),
                                price: Math.max(0, Number(prev.newCustomPrice) || 0)
                              }
                            ],
                            newCustomName: '',
                            newCustomQty: 1,
                            newCustomPrice: 0
                          }));
                        }}
                        className="col-span-2 bg-[#6C3BFF] text-white rounded-xl text-xs font-bold cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                    {form.customItems.map((it) => (
                      <div key={it.id} className="qt-surface-white border rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                        <span className="font-semibold qt-text-main">{it.name} (x{it.qty})</span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-[#6C3BFF]">
                            {formatCurrencyLKR(it.qty * it.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                customItems: prev.customItems.filter((x) => x.id !== it.id)
                              }))
                            }
                            className="text-rose-500 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 4 – Automated Pricing (Uses existing Pricing Engine rules) */}
              {builderStep === 4 && (
                <div className="qt-surface-lavender border rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                    Step 4 – Automated Pricing Engine Breakdown
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Distance (KM)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.distanceKm}
                        onChange={(e) => setForm({ ...form, distanceKm: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Apply Discount Rule</label>
                      <select
                        value={form.discountId}
                        onChange={(e) => setForm({ ...form, discountId: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      >
                        <option value="none">No Rule Selected</option>
                        {peDiscounts.filter((d) => d.isActive).map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.mode === 'Percentage' ? `${d.value}%` : formatCurrencyLKR(d.value)})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Extra Discount (LKR)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.manualDiscount}
                        onChange={(e) => setForm({ ...form, manualDiscount: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 text-xs font-semibold qt-text-main cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.roundTrip}
                        onChange={(e) => setForm({ ...form, roundTrip: e.target.checked })}
                        className="accent-[#6C3BFF]"
                      />
                      Round Trip Travel
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold qt-text-main cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.includeTax}
                        onChange={(e) => setForm({ ...form, includeTax: e.target.checked })}
                        className="accent-[#6C3BFF]"
                      />
                      Include VAT / SSCL ({pricingRules?.tax_percent ?? 18}%)
                    </label>
                  </div>

                  <div className="qt-surface-white border rounded-2xl p-4 space-y-2 text-xs">
                    {[
                      ['Package Base Price', formatCurrencyLKR(pricingBreakdown.pkgBasePrice)],
                      ['Additional Hours', formatCurrencyLKR(pricingBreakdown.additionalHoursCost)],
                      ['Additional Crew', formatCurrencyLKR(pricingBreakdown.additionalCrewCost)],
                      ['Add-ons & Custom Items', formatCurrencyLKR(pricingBreakdown.addonsCost + pricingBreakdown.customItemsCost)],
                      ['Travel Charges', formatCurrencyLKR(pricingBreakdown.travelCharges)],
                      ['Weekend / Special Charges', formatCurrencyLKR(pricingBreakdown.specialCharges)],
                      ['Discounts', `-${formatCurrencyLKR(pricingBreakdown.discountAmount)}`],
                      ['Subtotal', formatCurrencyLKR(pricingBreakdown.subtotal)],
                      ...(form.includeTax ? [[`VAT (${pricingBreakdown.taxPct}%)`, formatCurrencyLKR(pricingBreakdown.taxAmount)]] : [])
                    ].map(([l, v]) => (
                      <div key={l} className="flex justify-between">
                        <span className="qt-text-muted">{l}</span>
                        <span className="font-mono font-bold qt-text-main">{v}</span>
                      </div>
                    ))}
                    <div className="qt-surface-tint rounded-xl p-3 flex justify-between items-center mt-2">
                      <span className="font-black uppercase">Final Total (LKR)</span>
                      <span className="text-base font-black font-mono">
                        {formatCurrencyLKR(pricingBreakdown.finalTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5 – Quotation Details */}
              {builderStep === 5 && (
                <div className="qt-surface-lavender border rounded-2xl p-5 space-y-4">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                    Step 5 – Quotation Details &amp; Terms
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Quotation Number</label>
                      <input
                        type="text"
                        value={form.quoteNumber}
                        readOnly
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold opacity-75"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Created Date</label>
                      <input
                        type="date"
                        value={form.createdDate}
                        onChange={(e) => setForm({ ...form, createdDate: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={form.expiryDate}
                        onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold qt-text-main mb-1">Advance Required (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={form.advancePercent}
                        onChange={(e) => setForm({ ...form, advancePercent: e.target.value })}
                        className="qt-input w-full border rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold qt-text-main mb-1">Payment Terms</label>
                    <input
                      type="text"
                      value={form.paymentTerms}
                      onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
                      className="qt-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold qt-text-main mb-1">Terms &amp; Conditions</label>
                    <textarea
                      rows={3}
                      value={form.termsAndConditions}
                      onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })}
                      className="qt-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold qt-text-main mb-1">Admin Notes (Internal)</label>
                    <input
                      type="text"
                      placeholder="Internal studio notes..."
                      value={form.adminNotes}
                      onChange={(e) => setForm({ ...form, adminNotes: e.target.value })}
                      className="qt-input w-full border rounded-xl p-2.5 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 6 – Preview & Save */}
              {builderStep === 6 && (
                <div className="qt-surface-lavender border rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                      Step 6 – Customer Quotation Preview
                    </h4>
                    <span className="text-[11px] font-mono font-bold qt-text-muted">{form.quoteNumber}</span>
                  </div>
                  <div className="qt-surface-white border rounded-2xl p-5 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-[#EAE8FB] pb-3">
                      <div>
                        <div className="font-black text-sm text-[#6C3BFF]">SMART STUDIO — SRI LANKA</div>
                        <div className="qt-text-muted">{pricingRules?.studio_address || 'Colombo 03'}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold qt-text-main">Prepared for: {form.client_name || '—'}</div>
                        <div className="qt-text-muted font-mono">{form.client_phone}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div><span className="qt-text-muted">Event:</span> <strong>{form.event_type}</strong></div>
                      <div><span className="qt-text-muted">Shoot Date:</span> <strong className="font-mono">{form.event_date}</strong></div>
                      <div><span className="qt-text-muted">Package:</span> <strong>{form.packageName}</strong></div>
                      <div><span className="qt-text-muted">Expiry:</span> <strong className="font-mono">{form.expiryDate}</strong></div>
                    </div>
                    <div className="qt-surface-tint rounded-xl p-3 flex justify-between items-center">
                      <div>
                        <div className="text-[10px] font-bold uppercase">Total Quotation Amount</div>
                        <div className="text-[10px]">Advance ({form.advancePercent}%): {formatCurrencyLKR(pricingBreakdown.advanceAmount)}</div>
                      </div>
                      <div className="text-lg font-black font-mono">{formatCurrencyLKR(pricingBreakdown.finalTotal)}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="sticky bottom-0 qt-surface-white border-t border-[#EAE8FB] px-6 py-4 flex flex-wrap items-center justify-between gap-2 rounded-b-3xl">
              <div className="flex gap-2">
                {builderStep > 1 && (
                  <button
                    type="button"
                    onClick={() => setBuilderStep((s) => s - 1)}
                    className="qt-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold qt-text-main cursor-pointer"
                  >
                    ← Back
                  </button>
                )}
                {builderStep < 6 && (
                  <button
                    type="button"
                    onClick={() => setBuilderStep((s) => s + 1)}
                    className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Next Step →
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setBuilderOpen(false)}
                  className="qt-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold qt-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setBuilderStep(6)}
                  className="qt-surface-tint border border-[#DDD6FE] px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Preview Quotation
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveQuotation('draft')}
                  className="bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveQuotation('send')}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Send Quotation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 9, 10, 12. QUOTATION PREVIEW & TRACKING TIMELINE MODAL ================= */}
      {previewQuote && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewQuote(null)}
        >
          <div
            className="qt-surface-white border rounded-3xl w-full max-w-4xl max-h-[93vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Action Bar */}
            <div className="sticky top-0 qt-surface-white border-b border-[#EAE8FB] px-6 py-4 flex flex-wrap items-center justify-between gap-2 z-10 rounded-t-3xl">
              <div className="flex items-center gap-2.5">
                <span className="px-3 py-1 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] font-mono text-xs font-black">
                  {previewQuote.displayId}
                </span>
                <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${getStatusStyle(previewQuote.status).bg}`}>
                  {previewQuote.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => generateQuotationPDF(previewQuote, true)}
                  className="qt-surface-lavender border px-3 py-1.5 rounded-xl text-xs font-bold qt-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={13} /> Print
                </button>
                <button
                  type="button"
                  onClick={() => generateQuotationPDF(previewQuote, false)}
                  className="qt-surface-tint border border-[#DDD6FE] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={13} /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => { setSendTarget(previewQuote); }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send size={13} /> Send
                </button>
                <button
                  type="button"
                  onClick={() => openConvertModal(previewQuote)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarCheck2 size={13} /> Convert to Booking
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewQuote(null)}
                  className="p-1.5 rounded-xl qt-text-muted hover:text-[#6C3BFF] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Customer-Facing Document */}
              <div className="border border-[#EAE8FB] rounded-3xl overflow-hidden">
                <div className="bg-gradient-to-r from-[#6C3BFF] to-[#8B5CF6] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
                      <Camera size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-black">SMART STUDIO — SRI LANKA</h3>
                      <p className="text-xs text-purple-100">
                        {pricingRules?.studio_address || 'Galle Road, Kollupitiya, Colombo 03'}
                      </p>
                      <p className="text-[11px] text-purple-100">
                        +94 77 000 0000 · {user?.email || 'studio@smartstudio.lk'}
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <div className="text-xs uppercase font-bold tracking-wider text-purple-100">Official Quotation</div>
                    <div className="text-xl font-black font-mono">{previewQuote.displayId}</div>
                    <div className="text-[11px] text-purple-100">
                      Issued: {previewQuote.createdDate} · Expires: {previewQuote.expiryDate}
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5 qt-surface-white text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="qt-surface-lavender border rounded-2xl p-4 space-y-1">
                      <div className="text-[10px] font-black uppercase text-[#6C3BFF]">Customer Information</div>
                      <div className="font-bold qt-text-main text-sm">{previewQuote.client_name}</div>
                      <div className="qt-text-muted font-mono flex items-center gap-1">
                        <Phone size={11} /> {previewQuote.client_phone}
                      </div>
                      <div className="qt-text-muted flex items-center gap-1">
                        <Mail size={11} /> {previewQuote.client_email || 'N/A'}
                      </div>
                    </div>
                    <div className="qt-surface-lavender border rounded-2xl p-4 space-y-1">
                      <div className="text-[10px] font-black uppercase text-[#6C3BFF]">Event Details</div>
                      <div className="font-bold qt-text-main">{previewQuote.event_type}</div>
                      <div className="qt-text-muted font-mono">
                        {String(previewQuote.event_date || '').slice(0, 10)} ({previewQuote.start_time} – {previewQuote.end_time})
                      </div>
                      <div className="qt-text-muted flex items-center gap-1">
                        <MapPin size={11} /> {previewQuote.venue_address}
                      </div>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="border border-[#EAE8FB] rounded-2xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="qt-surface-lavender border-b border-[#EAE8FB] text-[10px] uppercase qt-text-muted">
                        <tr>
                          <th className="py-2.5 px-4">Package / Service</th>
                          <th className="py-2.5 px-4">Details</th>
                          <th className="py-2.5 px-4 text-right">Amount (LKR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EFFB]">
                        <tr>
                          <td className="py-3 px-4 font-bold qt-text-main">{previewQuote.packageName}</td>
                          <td className="py-3 px-4 qt-text-muted">{previewQuote.includedServicesText}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold">
                            {formatCurrencyLKR(previewQuote.base_price)}
                          </td>
                        </tr>
                        {Number(previewQuote.addons_price) > 0 && (
                          <tr>
                            <td className="py-3 px-4 font-bold qt-text-main">Additional Services &amp; Add-ons</td>
                            <td className="py-3 px-4 qt-text-muted">Selected studio add-ons</td>
                            <td className="py-3 px-4 text-right font-mono font-bold">
                              {formatCurrencyLKR(previewQuote.addons_price)}
                            </td>
                          </tr>
                        )}
                        {Number(previewQuote.transport_fee) > 0 && (
                          <tr>
                            <td className="py-3 px-4 font-bold qt-text-main">Travel Charges</td>
                            <td className="py-3 px-4 qt-text-muted">{previewQuote.distance_km} km</td>
                            <td className="py-3 px-4 text-right font-mono font-bold">
                              {formatCurrencyLKR(previewQuote.transport_fee)}
                            </td>
                          </tr>
                        )}
                        {Number(previewQuote.discount_amount) > 0 && (
                          <tr>
                            <td className="py-3 px-4 font-bold text-emerald-600">Discount</td>
                            <td className="py-3 px-4 qt-text-muted">Studio privilege</td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600">
                              -{formatCurrencyLKR(previewQuote.discount_amount)}
                            </td>
                          </tr>
                        )}
                        {Number(previewQuote.tax_amount) > 0 && (
                          <tr>
                            <td className="py-3 px-4 font-bold qt-text-main">VAT / SSCL</td>
                            <td className="py-3 px-4 qt-text-muted">{pricingRules?.tax_percent ?? 18}%</td>
                            <td className="py-3 px-4 text-right font-mono font-bold">
                              {formatCurrencyLKR(previewQuote.tax_amount)}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals & Advance */}
                  {(() => {
                    const tot = Number(previewQuote.total_amount) || 0;
                    const adv = Math.round((tot * (previewQuote.advancePercent ?? 30)) / 100);
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="qt-surface-tint rounded-2xl p-4">
                          <div className="text-[10px] font-bold uppercase">Total Quotation (LKR)</div>
                          <div className="text-lg font-black font-mono mt-1">{formatCurrencyLKR(tot)}</div>
                        </div>
                        <div className="qt-surface-lavender border rounded-2xl p-4">
                          <div className="text-[10px] font-bold uppercase qt-text-muted">
                            Advance ({previewQuote.advancePercent ?? 30}%)
                          </div>
                          <div className="text-base font-black font-mono text-emerald-600 mt-1">
                            {formatCurrencyLKR(adv)}
                          </div>
                        </div>
                        <div className="qt-surface-lavender border rounded-2xl p-4">
                          <div className="text-[10px] font-bold uppercase qt-text-muted">Balance Payment</div>
                          <div className="text-base font-black font-mono qt-text-main mt-1">
                            {formatCurrencyLKR(Math.max(0, tot - adv))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div>
                      <div className="font-bold qt-text-main mb-1">Payment Terms</div>
                      <p className="qt-text-muted">{previewQuote.paymentTerms}</p>
                    </div>
                    <div>
                      <div className="font-bold qt-text-main mb-1">Terms &amp; Conditions</div>
                      <p className="qt-text-muted whitespace-pre-line">{previewQuote.termsAndConditions}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 pt-6 border-t border-dashed border-[#E2E0F5]">
                    <div>
                      <div className="border-b border-[#CBD5E1] h-6" />
                      <div className="text-[10px] qt-text-muted mt-1">Authorized Studio Signature</div>
                    </div>
                    <div>
                      <div className="border-b border-[#CBD5E1] h-6" />
                      <div className="text-[10px] qt-text-muted mt-1">Client Signature &amp; Acceptance Date</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 12. Quotation Tracking Timeline */}
              <div className="qt-surface-lavender border rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                    Quotation Tracking &amp; Activity Timeline
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {QUOTATION_STATUSES.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleStatusChange(previewQuote, s)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          previewQuote.status === s
                            ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]'
                            : 'qt-surface-white qt-text-muted'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-l-2 border-[#DDD6FE] pl-4 ml-2">
                  {(previewQuote.timeline || []).map((ev, idx) => (
                    <div key={idx} className="qt-surface-white border rounded-xl p-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="font-bold text-[#6C3BFF]">{ev.event}</span>
                        <span className="font-mono text-[10px] qt-text-muted">
                          {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '-'}
                        </span>
                      </div>
                      <p className="qt-text-muted mt-0.5">{ev.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 11. SEND QUOTATION MODAL ================= */}
      {sendTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSendTarget(null)}
        >
          <div
            className="qt-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black qt-text-main">Send Quotation {sendTarget.displayId}</h3>
              <button type="button" onClick={() => setSendTarget(null)} className="qt-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="qt-surface-lavender border rounded-2xl p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="qt-text-muted">Customer Contact:</span>
                <strong className="qt-text-main">{sendTarget.client_name} ({sendTarget.client_phone})</strong>
              </div>
              <div className="flex justify-between">
                <span className="qt-text-muted">Quotation Amount:</span>
                <strong className="text-[#6C3BFF] font-mono">{formatCurrencyLKR(sendTarget.total_amount)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="qt-text-muted">Expiry Date:</span>
                <strong className="font-mono">{sendTarget.expiryDate}</strong>
              </div>
              <div className="flex justify-between">
                <span className="qt-text-muted">Current Status:</span>
                <strong>{sendTarget.status}</strong>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>
                <strong>Integration Notice:</strong> Automated server-side Email (SMTP) &amp; WhatsApp Business API are{' '}
                <strong>not configured</strong> in the backend. You can launch your Email client or WhatsApp Web below with a pre-filled message (attach the downloaded PDF).
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={`mailto:${sendTarget.client_email || ''}?subject=${encodeURIComponent(
                  `Smart Studio Quotation ${sendTarget.displayId}`
                )}&body=${encodeURIComponent(
                  `Hello ${sendTarget.client_name},\n\nPlease find your quotation ${sendTarget.displayId} for ${sendTarget.event_type} on ${sendTarget.event_date}.\nTotal Amount: ${formatCurrencyLKR(
                    sendTarget.total_amount
                  )}\nValid Until: ${sendTarget.expiryDate}\n\nThank you,\nSmart Studio Sri Lanka`
                )}`}
                onClick={() => handleStatusChange(sendTarget, 'Sent')}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                <Mail size={14} /> Open Email App
              </a>

              <a
                href={`https://wa.me/${String(sendTarget.client_phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Hello ${sendTarget.client_name}, here is your Smart Studio Quotation ${sendTarget.displayId} for ${sendTarget.event_type} (${sendTarget.event_date}). Total: ${formatCurrencyLKR(
                    sendTarget.total_amount
                  )}. Valid until ${sendTarget.expiryDate}.`
                )}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => handleStatusChange(sendTarget, 'Sent')}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <MessageSquare size={14} /> Open WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================= 13. CONVERT QUOTATION TO BOOKING MODAL ================= */}
      {convertTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConvertTarget(null)}
        >
          <div
            className="qt-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black qt-text-main">
                Convert {convertTarget.displayId} to Booking
              </h3>
              <button type="button" onClick={() => setConvertTarget(null)} className="qt-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="qt-surface-lavender border rounded-2xl p-3.5 space-y-1 text-xs">
              <div><span className="qt-text-muted">Customer:</span> <strong>{convertTarget.client_name}</strong></div>
              <div><span className="qt-text-muted">Event:</span> <strong>{convertTarget.event_type}</strong></div>
              <div><span className="qt-text-muted">Date:</span> <strong className="font-mono">{String(convertTarget.event_date).slice(0, 10)}</strong></div>
              <div><span className="qt-text-muted">Final Total:</span> <strong className="text-[#6C3BFF] font-mono">{formatCurrencyLKR(convertTarget.total_amount)}</strong></div>
            </div>

            <div
              className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2 ${
                convertCheck.loading
                  ? 'bg-slate-50 border-slate-200 text-slate-700'
                  : convertCheck.hasConflict
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <ShieldCheck size={16} className="shrink-0 mt-0.5" />
              <span className="font-semibold">{convertCheck.message}</span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConvertTarget(null)}
                className="qt-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold qt-text-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={convertCheck.hasConflict || convertCheck.loading || submitting}
                onClick={handleConfirmConvert}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Converting...' : 'Confirm & Create Booking'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 14. QUOTATION TEMPLATES MODAL ================= */}
      {templatesOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTemplatesOpen(false)}
        >
          <div
            className="qt-surface-white border rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <div>
                <h3 className="text-base font-black qt-text-main">Quotation Templates</h3>
                <p className="text-[11px] qt-text-muted">
                  Configure reusable package defaults, validity days &amp; terms for faster quoting
                </p>
              </div>
              <button type="button" onClick={() => setTemplatesOpen(false)} className="qt-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Existing Templates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {templates.map((tpl) => (
                <div key={tpl.id} className="qt-surface-lavender border rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-black qt-text-main">{tpl.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${tpl.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                      {tpl.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="qt-text-muted">{tpl.category} · {tpl.packageName || 'Custom'}</div>
                  <div className="text-[10px] qt-text-muted">Validity: {tpl.validityDays} days</div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTemplateId(tpl.id);
                        setTplForm({ ...tpl });
                      }}
                      className="text-[#6C3BFF] font-bold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = templates.filter((t) => t.id !== tpl.id);
                        setTemplates(next);
                        saveJson(STORAGE_KEYS.templates, next);
                        notify(`Template "${tpl.name}" deleted.`);
                      }}
                      className="text-rose-600 font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add/Edit Template Form */}
            <form onSubmit={handleSaveTemplate} className="qt-surface-lavender border rounded-2xl p-4 space-y-3">
              <div className="text-xs font-black uppercase text-[#6C3BFF]">
                {editingTemplateId ? 'Edit Template' : 'Create Template'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Template Name"
                  value={tplForm.name}
                  onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
                  className="qt-input border rounded-xl p-2 text-xs"
                />
                <select
                  value={tplForm.packageName}
                  onChange={(e) => setTplForm({ ...tplForm, packageName: e.target.value })}
                  className="qt-input border rounded-xl p-2 text-xs"
                >
                  <option value="">Default Package...</option>
                  {packages.map((p) => (
                    <option key={p.package_id} value={p.name}>{p.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  placeholder="Validity Days"
                  value={tplForm.validityDays}
                  onChange={(e) => setTplForm({ ...tplForm, validityDays: e.target.value })}
                  className="qt-input border rounded-xl p-2 text-xs font-mono"
                />
              </div>
              <input
                type="text"
                placeholder="Default Payment Terms"
                value={tplForm.paymentTerms}
                onChange={(e) => setTplForm({ ...tplForm, paymentTerms: e.target.value })}
                className="qt-input w-full border rounded-xl p-2 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Default Terms & Conditions"
                value={tplForm.termsAndConditions}
                onChange={(e) => setTplForm({ ...tplForm, termsAndConditions: e.target.value })}
                className="qt-input w-full border rounded-xl p-2 text-xs"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tplForm.isActive}
                    onChange={(e) => setTplForm({ ...tplForm, isActive: e.target.checked })}
                    className="accent-[#6C3BFF]"
                  />
                  Template Active
                </label>
                <button
                  type="submit"
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION ================= */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="qt-surface-white border rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-rose-600">
              <Sparkles size={18} />
              <h3 className="text-sm font-black">Remove {deleteTarget.displayId}?</h3>
            </div>
            <p className="text-xs qt-text-muted">
              {deleteTarget.isDraft
                ? 'This will permanently delete the local draft quotation.'
                : 'Backend does not expose a DELETE /api/quotations endpoint, so this removes it from your active view while keeping historical DB records intact.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="qt-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold qt-text-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
