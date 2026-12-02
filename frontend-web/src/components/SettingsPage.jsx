import React, { useState, useEffect, useMemo } from 'react';
import {
  Settings,
  Building2,
  CalendarCheck2,
  Clock,
  Calculator,
  CreditCard,
  Bell,
  Mail,
  ShieldCheck,
  Users2,
  Save,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Upload,
  Image,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  Plus,
  Trash2,
  Edit3,
  X,
  RefreshCw,
  Sliders,
  ArrowRight,
  Info,
  Smartphone
} from 'lucide-react';
import api from '../services/api';
import './SettingsPage.css';

const STORAGE_KEYS = {
  systemSettings: 'studio_sys_settings_v1',
  notifSettings: 'studio_notif_settings_v1',
  peExtraCharges: 'studio_pe_extra_charges_v1',
  peDiscounts: 'studio_pe_discounts_v1',
  quoteTemplates: 'studio_quote_templates_v1'
};

const SECTIONS = [
  { id: 'general', label: 'General Settings', icon: Settings, desc: 'App identity, locale & dashboard defaults' },
  { id: 'profile', label: 'Studio Profile', icon: Building2, desc: 'Logo, address, contact & social presence' },
  { id: 'booking', label: 'Booking Settings', icon: CalendarCheck2, desc: 'Approval workflow, notice & prefix' },
  { id: 'availability', label: 'Availability Settings', icon: Clock, desc: 'Working hours, slots & holidays' },
  { id: 'pricing', label: 'Pricing Settings', icon: Calculator, desc: 'LKR rates, tax, travel & surcharges' },
  { id: 'payment', label: 'Payment Settings', icon: CreditCard, desc: 'Accepted channels, bank & reminders' },
  { id: 'notifications', label: 'Notification Settings', icon: Bell, desc: 'Alerts & active delivery channels' },
  { id: 'email', label: 'Email & Communication', icon: Mail, desc: 'Sender profile & message templates' },
  { id: 'security', label: 'Security Settings', icon: ShieldCheck, desc: 'Password, session & capability audit' },
  { id: 'users', label: 'User & Role Management', icon: Users2, desc: 'Admin account, staff roles & status' }
];

const DEFAULT_WORKING_DAYS = [
  { day: 'Monday', enabled: true, open: '08:00', close: '20:00' },
  { day: 'Tuesday', enabled: true, open: '08:00', close: '20:00' },
  { day: 'Wednesday', enabled: true, open: '08:00', close: '20:00' },
  { day: 'Thursday', enabled: true, open: '08:00', close: '20:00' },
  { day: 'Friday', enabled: true, open: '08:00', close: '22:00' },
  { day: 'Saturday', enabled: true, open: '06:00', close: '23:00' },
  { day: 'Sunday', enabled: true, open: '06:00', close: '23:00' }
];

const DEFAULT_NOTIF_SETTINGS = {
  newBooking: true,
  bookingConfirmation: true,
  bookingCancellation: true,
  upcomingEventReminders: true,
  quotationSent: true,
  quotationAccepted: true,
  quotationDeclined: true,
  quotationExpiry: true,
  paymentReceived: true,
  outstandingPaymentReminder: true,
  paymentOverdue: true,
  crewAssignment: true,
  crewConflict: true,
  crewAvailabilityChanges: true,
  inApp: true,
  email: false,
  whatsapp: false
};

const DEFAULT_EXTRA_CHARGES = [
  {
    id: 'ec-1',
    name: 'Extra Shooting Hour',
    pricingType: 'Per Hour',
    price: 12500,
    description: 'Overtime coverage beyond package base hours',
    isActive: true
  },
  {
    id: 'ec-9',
    name: 'Weekend Charge',
    pricingType: 'Percentage',
    price: 5,
    description: 'Peak Saturday/Sunday booking surcharge (%)',
    isActive: true
  }
];

const DEFAULT_DISCOUNTS = (seasonalPct = 5) => [
  {
    id: 'dc-1',
    name: 'Seasonal Off-Peak Privilege',
    discountType: 'Seasonal',
    mode: 'Percentage',
    value: seasonalPct ?? 5,
    minBookingAmount: 100000,
    validFrom: '2026-01-01',
    validUntil: '2026-12-31',
    applicablePackages: 'All Packages',
    isActive: true
  }
];

const buildDefaultSystemSettings = (pricingRules, user) => ({
  general: {
    appName: 'Smart Studio',
    studioName: 'Smart Studio Sri Lanka',
    timeZone: 'Asia/Colombo (UTC+05:30)',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '12h',
    currency: pricingRules?.currency || 'LKR',
    language: 'English (Sri Lanka)',
    defaultTab: 'dashboard',
    defaultAnalyticsRange: '30d',
    compactTables: false,
    autoRefreshMinutes: 5
  },
  profile: {
    logoUrl: '',
    studioName: 'Smart Studio Sri Lanka',
    businessEmail: user?.email || 'admin@studio.com',
    contactNumber: user?.phone || '+94 77 123 4567',
    whatsappNumber: '+94 77 123 4567',
    businessAddress: pricingRules?.studio_address || 'Galle Road, Kollupitiya, Colombo 03, Sri Lanka',
    websiteUrl: 'https://smartstudio.lk',
    description: 'Full-service luxury wedding, portrait, and commercial photography & cinematography studio based in Colombo, Sri Lanka.',
    instagramUrl: '',
    facebookUrl: '',
    youtubeUrl: ''
  },
  booking: {
    confirmationMode: 'manual',
    allowCustomerRequests: true,
    requireAdminApproval: true,
    defaultBookingStatus: 'Confirmed',
    minBookingNoticeHours: pricingRules?.tentative_hold_hours ?? 48,
    maxAdvanceBookingDays: 365,
    bookingIdPrefix: 'BKG-',
    cancellationPolicy: 'Advance deposits secure the event date and crew allocation. Rescheduling requests must be submitted at least 14 days prior to the event date.'
  },
  availability: {
    openingTime: '06:00',
    closingTime: '22:00',
    defaultSlotDuration: 'Full Day',
    breakTimeMinutes: 30,
    minNoticeHours: pricingRules?.tentative_hold_hours ?? 48,
    workingDays: DEFAULT_WORKING_DAYS
  },
  payment: {
    acceptedMethods: {
      Cash: true,
      'Bank Transfer': true,
      Card: true,
      'Online Payment': true
    },
    defaultAdvancePercent: 30,
    bankName: 'Commercial Bank of Ceylon PLC',
    bankBranch: 'Kollupitiya Branch',
    accountHolder: 'Smart Studio (Pvt) Ltd',
    accountNumber: '',
    paymentInstructions: 'Please settle the 30% advance via CEFTS / Bank Transfer or direct studio receipt and share your transaction reference for confirmation.',
    reminderLeadDays: 7,
    overdueAlertEnabled: true
  },
  email: {
    senderName: 'Smart Studio Sri Lanka',
    senderEmail: user?.email || 'admin@studio.com',
    replyToEmail: user?.email || 'admin@studio.com',
    includeBankDetailsInQuotes: true,
    includeStudioAddressInEmails: true,
    attachStandardTerms: true,
    bookingConfirmationTemplate: 'Dear {{customer_name}},\n\nYour booking (#{{booking_id}}) for {{event_type}} on {{event_date}} at {{venue_address}} is {{status}}.\nTotal Package Value: LKR {{total_amount}}.\n\nWarm regards,\n{{studio_name}}',
    quotationTemplate: 'Dear {{client_name}},\n\nThank you for inquiring about {{event_type}} on {{event_date}}.\nEstimated Total: LKR {{total_amount}} (Valid for {{hold_hours}} hours).\n\nPayment Terms: {{payment_terms}}',
    paymentReminderTemplate: 'Dear {{customer_name}},\n\nThis is a friendly reminder regarding the outstanding balance of LKR {{balance_due}} for Booking #{{booking_id}} scheduled on {{event_date}}.\n\nThank you,\n{{studio_name}}'
  }
});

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
    return true;
  } catch {
    return false;
  }
};

const deepMergeSettings = (defaults, stored) => {
  if (!stored || typeof stored !== 'object') return defaults;
  return {
    general: { ...defaults.general, ...(stored.general || {}) },
    profile: { ...defaults.profile, ...(stored.profile || {}) },
    booking: { ...defaults.booking, ...(stored.booking || {}) },
    availability: {
      ...defaults.availability,
      ...(stored.availability || {}),
      workingDays: Array.isArray(stored.availability?.workingDays)
        ? stored.availability.workingDays
        : defaults.availability.workingDays
    },
    payment: {
      ...defaults.payment,
      ...(stored.payment || {}),
      acceptedMethods: {
        ...defaults.payment.acceptedMethods,
        ...(stored.payment?.acceptedMethods || {})
      }
    },
    email: { ...defaults.email, ...(stored.email || {}) }
  };
};

const isValidEmail = (val) => {
  if (!val || !String(val).trim()) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim());
};

const isValidUrlOptional = (val) => {
  if (!val || !String(val).trim()) return true;
  try {
    const u = new URL(String(val).trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const decodeJwtPayload = (token) => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64)
        .split('')
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

const ROLE_PERMISSIONS = [
  {
    role: 'Super Admin',
    badge: 'bg-[#F1EDFF] text-[#6C3BFF] border-[#DDD6FE]',
    summary: 'Full studio control, pricing rules, security settings, and staff oversight.'
  },
  {
    role: 'Admin',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    summary: 'Manage bookings, quotations, payments, customers, and crew assignments.'
  },
  {
    role: 'Manager',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    summary: 'Coordinate schedules, crew availability, and event confirmations.'
  },
  {
    role: 'Staff',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    summary: 'View assigned shoots, studio calendar schedules, and customer event notes.'
  }
];

function ToggleSwitch({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || 'Toggle'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`st-switch ${checked ? 'on' : ''}`}
    >
      <span className="st-switch-thumb" />
    </button>
  );
}

function SectionHeading({ icon: Icon, title, subtitle, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EAE8F6]">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#F3EFFE] text-[#6C3BFF] border border-[#DDD6FE] flex items-center justify-center shrink-0">
          <Icon size={19} />
        </div>
        <div>
          <h3 className="text-base font-bold st-text-main">{title}</h3>
          <p className="text-xs st-text-muted">{subtitle}</p>
        </div>
      </div>
      {badge && <div>{badge}</div>}
    </div>
  );
}

export default function SettingsPage({
  user,
  setUser,
  defaultAvatar,
  pricingRules,
  setPricingRules,
  schedules = [],
  crew = [],
  bookings = [],
  payments = [],
  notify,
  loadAllData,
  setActiveTab,
  openProfileModal,
  onLogout,
  onBrandUpdate
}) {
  const [activeSection, setActiveSection] = useState('general');
  const [loadingBackend, setLoadingBackend] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', text: string }
  const [errors, setErrors] = useState({});

  // Live backend snapshots mirrored cleanly
  const [liveSchedules, setLiveSchedules] = useState(() => schedules);
  const [liveCrew, setLiveCrew] = useState(() => crew);

  // Build unified saved baseline & working draft
  const initialCombinedState = useMemo(() => {
    const sysDefaults = buildDefaultSystemSettings(pricingRules, user);
    const storedSys = loadJson(STORAGE_KEYS.systemSettings, null);
    const system = deepMergeSettings(sysDefaults, storedSys);

    // Ensure DB pricingRules wins for DB-authoritative fields
    if (pricingRules) {
      system.general.currency = pricingRules.currency || system.general.currency;
      system.profile.businessAddress = pricingRules.studio_address || system.profile.businessAddress;
      system.booking.minBookingNoticeHours = pricingRules.tentative_hold_hours ?? system.booking.minBookingNoticeHours;
      system.availability.minNoticeHours = pricingRules.tentative_hold_hours ?? system.availability.minNoticeHours;
    }

    const pricing = {
      currency: pricingRules?.currency || system.general.currency || 'LKR',
      tax_percent: pricingRules?.tax_percent ?? 18,
      free_travel_radius_km: pricingRules?.free_travel_radius_km ?? 20,
      per_km_rate: pricingRules?.per_km_rate ?? 120,
      outstation_stay_fee: pricingRules?.outstation_stay_fee ?? 15000,
      seasonal_discount_percent: pricingRules?.seasonal_discount_percent ?? 5,
      tentative_hold_hours: pricingRules?.tentative_hold_hours ?? 48,
      studio_address: pricingRules?.studio_address || system.profile.businessAddress
    };

    const notifStored = loadJson(STORAGE_KEYS.notifSettings, null);
    const notifications = { ...DEFAULT_NOTIF_SETTINGS, ...(notifStored || {}) };

    const extraCharges = loadJson(STORAGE_KEYS.peExtraCharges, DEFAULT_EXTRA_CHARGES);
    const discounts = loadJson(
      STORAGE_KEYS.peDiscounts,
      DEFAULT_DISCOUNTS(pricing.seasonal_discount_percent)
    );

    return { system, pricing, notifications, extraCharges, discounts };
  }, [pricingRules, user]);

  const [savedSnapshot, setSavedSnapshot] = useState(() => initialCombinedState);
  const [draft, setDraft] = useState(() => initialCombinedState);

  // Dirty check
  const dirtySections = useMemo(() => {
    const changed = [];
    if (JSON.stringify(draft.system.general) !== JSON.stringify(savedSnapshot.system.general)) changed.push('general');
    if (JSON.stringify(draft.system.profile) !== JSON.stringify(savedSnapshot.system.profile)) changed.push('profile');
    if (JSON.stringify(draft.system.booking) !== JSON.stringify(savedSnapshot.system.booking)) changed.push('booking');
    if (JSON.stringify(draft.system.availability) !== JSON.stringify(savedSnapshot.system.availability)) changed.push('availability');
    if (
      JSON.stringify(draft.pricing) !== JSON.stringify(savedSnapshot.pricing) ||
      JSON.stringify(draft.extraCharges) !== JSON.stringify(savedSnapshot.extraCharges) ||
      JSON.stringify(draft.discounts) !== JSON.stringify(savedSnapshot.discounts)
    ) {
      changed.push('pricing');
    }
    if (JSON.stringify(draft.system.payment) !== JSON.stringify(savedSnapshot.system.payment)) changed.push('payment');
    if (JSON.stringify(draft.notifications) !== JSON.stringify(savedSnapshot.notifications)) changed.push('notifications');
    if (JSON.stringify(draft.system.email) !== JSON.stringify(savedSnapshot.system.email)) changed.push('email');
    return changed;
  }, [draft, savedSnapshot]);

  const isDirty = dirtySections.length > 0;

  // Browser tab close warning when unsaved changes exist
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // Fetch authoritative DB data on mount
  useEffect(() => {
    let active = true;
    const fetchSettingsData = async () => {
      setLoadingBackend(true);
      try {
        const [ruleRes, schedRes, crewRes] = await Promise.allSettled([
          api.get('/pricing-rules'),
          api.get('/schedules'),
          api.get('/crew')
        ]);
        if (!active) return;

        if (schedRes.status === 'fulfilled' && Array.isArray(schedRes.value.data)) {
          setLiveSchedules(schedRes.value.data);
        }
        if (crewRes.status === 'fulfilled' && Array.isArray(crewRes.value.data)) {
          setLiveCrew(crewRes.value.data);
        }
        if (ruleRes.status === 'fulfilled' && ruleRes.value.data) {
          const rule = ruleRes.value.data;
          if (setPricingRules) setPricingRules(rule);
        }
      } finally {
        if (active) setLoadingBackend(false);
      }
    };
    fetchSettingsData();
    return () => {
      active = false;
    };
  }, [setPricingRules]);

  // Modal states
  const [confirmModal, setConfirmModal] = useState(null); // { title, message, confirmLabel, tone, onConfirm }
  const [holidayForm, setHolidayForm] = useState({
    event_date: '',
    start_time: '06:00',
    end_time: '22:00',
    time_slot: 'Full Day',
    status: 'Blocked',
    notes: 'Public Holiday / Studio Closed'
  });
  const [holidayBusy, setHolidayBusy] = useState(false);

  // Security Section State
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [pwdVis, setPwdVis] = useState({ current: false, next: false, confirm: false });
  const [pwdStatus, setPwdStatus] = useState(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  // User & Role Management Modals
  const [staffModal, setStaffModal] = useState(null); // { mode: 'add'|'edit', data: {...} }
  const [staffSaving, setStaffSaving] = useState(false);
  const [adminEditModal, setAdminEditModal] = useState(false);
  const [adminForm, setAdminForm] = useState(() => ({
    full_name: user?.full_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    role: user?.role || 'SuperAdmin'
  }));
  const [adminSaving, setAdminSaving] = useState(false);

  const sessionTokenInfo = useMemo(() => {
    const token = localStorage.getItem('studio_token');
    const payload = decodeJwtPayload(token);
    const expDate = payload?.exp ? new Date(payload.exp * 1000).toLocaleString() : 'Active Session';
    return {
      hasToken: Boolean(token),
      subject: payload?.sub || user?.email || 'admin@studio.com',
      role: payload?.role || user?.role || 'Super Admin',
      expiresAt: expDate
    };
  }, [user]);

  // Helper updaters
  const updateSystemField = (section, field, value) => {
    setDraft((prev) => ({
      ...prev,
      system: {
        ...prev.system,
        [section]: {
          ...prev.system[section],
          [field]: value
        }
      }
    }));
    setFeedback(null);
  };

  const updatePricingField = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        [field]: value
      }
    }));
    setFeedback(null);
  };

  const updateNotifField = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [field]: value
      }
    }));
    setFeedback(null);
  };

  const handleStudioLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file (PNG, JPG, WebP, SVG).' });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Studio logo image must be smaller than 4 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawDataUrl = ev.target?.result || '';
      if (!rawDataUrl || file.type === 'image/svg+xml' || file.size <= 150 * 1024) {
        updateSystemField('profile', 'logoUrl', rawDataUrl);
        if (notify) notify('Logo preview loaded — click Save Changes to apply it across the system.');
        return;
      }

      // Compress raster images (>150KB) to fit comfortably inside browser storage quota
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const targetW = Math.max(1, Math.round((img.width || maxDim) * scale));
        const targetH = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          updateSystemField('profile', 'logoUrl', rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outputType, 0.88);
        updateSystemField('profile', 'logoUrl', compressed);
        if (notify) notify('Logo preview loaded — click Save Changes to apply it across the system.');
      };
      img.onerror = () => {
        updateSystemField('profile', 'logoUrl', rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Comprehensive validation across all settings
  const validateAll = (stateToCheck) => {
    const errs = {};
    const { system, pricing } = stateToCheck;

    if (!system.general.appName.trim()) errs['general.appName'] = 'Application Name is required.';
    if (!system.general.studioName.trim()) errs['general.studioName'] = 'Studio Name is required.';

    if (!system.profile.studioName.trim()) errs['profile.studioName'] = 'Studio Name is required.';
    if (!isValidEmail(system.profile.businessEmail)) errs['profile.businessEmail'] = 'Enter a valid business email address.';
    if (!system.profile.contactNumber.trim()) errs['profile.contactNumber'] = 'Contact number is required.';
    if (!system.profile.businessAddress.trim()) errs['profile.businessAddress'] = 'Business address is required.';
    if (!isValidUrlOptional(system.profile.websiteUrl)) errs['profile.websiteUrl'] = 'Website URL must start with http:// or https://.';
    if (!isValidUrlOptional(system.profile.instagramUrl)) errs['profile.instagramUrl'] = 'Instagram URL must start with http:// or https://.';
    if (!isValidUrlOptional(system.profile.facebookUrl)) errs['profile.facebookUrl'] = 'Facebook URL must start with http:// or https://.';
    if (!isValidUrlOptional(system.profile.youtubeUrl)) errs['profile.youtubeUrl'] = 'YouTube URL must start with http:// or https://.';

    if (Number(system.booking.minBookingNoticeHours) < 0) errs['booking.minBookingNoticeHours'] = 'Notice period cannot be negative.';
    if (Number(system.booking.maxAdvanceBookingDays) < 1) errs['booking.maxAdvanceBookingDays'] = 'Advance booking period must be at least 1 day.';
    if (!system.booking.bookingIdPrefix.trim()) errs['booking.bookingIdPrefix'] = 'Booking ID prefix cannot be empty.';

    if (system.availability.openingTime >= system.availability.closingTime) {
      errs['availability.hours'] = 'Closing time must be later than opening time.';
    }
    if (Number(system.availability.breakTimeMinutes) < 0 || Number(system.availability.breakTimeMinutes) > 240) {
      errs['availability.breakTimeMinutes'] = 'Break time must be between 0 and 240 minutes.';
    }

    if (Number(pricing.free_travel_radius_km) < 0) errs['pricing.free_travel_radius_km'] = 'Free radius must be 0 or greater.';
    if (Number(pricing.per_km_rate) < 0) errs['pricing.per_km_rate'] = 'Per-km rate cannot be negative.';
    if (Number(pricing.outstation_stay_fee) < 0) errs['pricing.outstation_stay_fee'] = 'Outstation fee cannot be negative.';
    if (Number(pricing.tax_percent) < 0 || Number(pricing.tax_percent) > 100) errs['pricing.tax_percent'] = 'Tax percentage must be between 0 and 100.';
    if (Number(pricing.seasonal_discount_percent) < 0 || Number(pricing.seasonal_discount_percent) > 100) {
      errs['pricing.seasonal_discount_percent'] = 'Discount percentage must be between 0 and 100.';
    }

    const advPct = Number(system.payment.defaultAdvancePercent);
    if (Number.isNaN(advPct) || advPct < 0 || advPct > 100) {
      errs['payment.defaultAdvancePercent'] = 'Advance percentage must be between 0% and 100%.';
    }
    const anyPaymentMethod = Object.values(system.payment.acceptedMethods || {}).some(Boolean);
    if (!anyPaymentMethod) errs['payment.acceptedMethods'] = 'Enable at least one payment method.';

    if (!system.email.senderName.trim()) errs['email.senderName'] = 'Sender name is required.';
    if (!isValidEmail(system.email.senderEmail)) errs['email.senderEmail'] = 'Enter a valid sender email.';
    if (!isValidEmail(system.email.replyToEmail)) errs['email.replyToEmail'] = 'Enter a valid reply-to email.';

    return errs;
  };

  const formatSaveError = (err) => {
    const rawDetail = err?.response?.data?.detail;
    if (Array.isArray(rawDetail)) {
      const msg = rawDetail
        .map((item) => item?.msg || (typeof item === 'string' ? item : JSON.stringify(item)))
        .filter(Boolean)
        .join(', ');
      if (msg) return `Validation error: ${msg}`;
    }
    if (typeof rawDetail === 'string' && rawDetail.trim()) {
      return rawDetail;
    }
    if (err?.response?.status) {
      return `Backend returned HTTP ${err.response.status}${err.response.statusText ? ` (${err.response.statusText})` : ''}.`;
    }
    return err?.message
      ? `Cannot reach backend server (${err.message}). Make sure FastAPI is running on http://127.0.0.1:8000.`
      : 'Failed to save settings to backend server.';
  };

  const handleSaveAll = async () => {
    // Synchronize shared fields consistently before validating
    const syncedDraft = {
      ...draft,
      system: {
        ...draft.system,
        general: {
          ...draft.system.general,
          currency: draft.pricing.currency || draft.system.general.currency
        },
        profile: {
          ...draft.system.profile,
          businessAddress: draft.pricing.studio_address || draft.system.profile.businessAddress
        }
      }
    };

    const validationErrors = validateAll(syncedDraft);
    setErrors(validationErrors);
    const errKeys = Object.keys(validationErrors);
    if (errKeys.length > 0) {
      const firstSection = errKeys[0].split('.')[0];
      setActiveSection(firstSection);
      setFeedback({ type: 'error', text: validationErrors[errKeys[0]] });
      return;
    }

    const toSafeFloat = (val, fallback = 0) => {
      const n = Number(val);
      return Number.isFinite(n) ? n : fallback;
    };
    const rawHoldHours = syncedDraft.system.availability?.minNoticeHours ?? syncedDraft.pricing.tentative_hold_hours;
    const safeHoldHours = Number.isFinite(Number(rawHoldHours))
      ? Math.max(0, Math.round(Number(rawHoldHours)))
      : 48;

    const rulePayload = {
      free_travel_radius_km: Math.max(0, toSafeFloat(syncedDraft.pricing.free_travel_radius_km, 20)),
      per_km_rate: Math.max(0, toSafeFloat(syncedDraft.pricing.per_km_rate, 120)),
      outstation_stay_fee: Math.max(0, toSafeFloat(syncedDraft.pricing.outstation_stay_fee, 15000)),
      tax_percent: Math.min(100, Math.max(0, toSafeFloat(syncedDraft.pricing.tax_percent, 18))),
      tentative_hold_hours: safeHoldHours,
      studio_address: String(syncedDraft.system.profile.businessAddress || 'Colombo 03, Sri Lanka').trim().slice(0, 255),
      currency: String(syncedDraft.system.general.currency || 'LKR').trim().slice(0, 10),
      seasonal_discount_percent: Math.min(100, Math.max(0, toSafeFloat(syncedDraft.pricing.seasonal_discount_percent, 5)))
    };

    const dbPricingChanged =
      JSON.stringify(syncedDraft.pricing) !== JSON.stringify(savedSnapshot.pricing) ||
      syncedDraft.system.general.currency !== savedSnapshot.system.general.currency ||
      syncedDraft.system.profile.businessAddress !== savedSnapshot.system.profile.businessAddress ||
      syncedDraft.system.availability?.minNoticeHours !== savedSnapshot.system.availability?.minNoticeHours;

    setSaving(true);
    setFeedback(null);
    try {
      let savedRule = rulePayload;
      let backendSyncWarning = '';

      try {
        const res = await api.put('/pricing-rules', rulePayload);
        savedRule = res.data || rulePayload;
        if (setPricingRules) setPricingRules(savedRule);
      } catch (apiErr) {
        if (dbPricingChanged) {
          throw apiErr;
        }
        backendSyncWarning = formatSaveError(apiErr);
      }

      // Persist synchronized frontend preferences
      const sysSaved = saveJson(STORAGE_KEYS.systemSettings, syncedDraft.system);
      if (!sysSaved) {
        setFeedback({
          type: 'error',
          text: 'Could not save system settings in browser storage (logo image may be too large).'
        });
        setSaving(false);
        return;
      }
      saveJson(STORAGE_KEYS.notifSettings, syncedDraft.notifications);
      saveJson(STORAGE_KEYS.peExtraCharges, syncedDraft.extraCharges);
      saveJson(STORAGE_KEYS.peDiscounts, syncedDraft.discounts);

      // Keep quotation template terms synchronized if user edited quotationTemplate
      const existingTemplates = loadJson(STORAGE_KEYS.quoteTemplates, []);
      if (Array.isArray(existingTemplates) && existingTemplates.length > 0) {
        const updatedTemplates = existingTemplates.map((tpl, idx) =>
          idx === 0 && tpl && typeof tpl === 'object'
            ? {
                ...tpl,
                paymentTerms: `${syncedDraft.system.payment.defaultAdvancePercent}% Advance on Confirmation, Balance Prior to Delivery`
              }
            : tpl
        );
        saveJson(STORAGE_KEYS.quoteTemplates, updatedTemplates);
      }

      const finalState = {
        ...syncedDraft,
        pricing: {
          currency: savedRule.currency,
          tax_percent: savedRule.tax_percent,
          free_travel_radius_km: savedRule.free_travel_radius_km,
          per_km_rate: savedRule.per_km_rate,
          outstation_stay_fee: savedRule.outstation_stay_fee,
          seasonal_discount_percent: savedRule.seasonal_discount_percent,
          tentative_hold_hours: savedRule.tentative_hold_hours,
          studio_address: savedRule.studio_address
        }
      };

      setDraft(finalState);
      setSavedSnapshot(finalState);
      if (onBrandUpdate) {
        onBrandUpdate({
          logoUrl: finalState.system.profile.logoUrl || '',
          appName: finalState.system.general.appName || 'Smart Studio'
        });
      }
      if (!backendSyncWarning && loadAllData) loadAllData();
      if (notify) {
        notify(
          backendSyncWarning
            ? 'Preferences saved locally (backend pricing sync skipped).'
            : 'Settings saved and synchronized with PostgreSQL database!'
        );
      }
      setFeedback(
        backendSyncWarning
          ? {
              type: 'success',
              text: `Preferences saved locally. Note: backend pricing sync could not connect (${backendSyncWarning}).`
            }
          : {
              type: 'success',
              text: 'All settings validated, saved to database, and synchronized across the studio platform.'
            }
      );
    } catch (err) {
      setFeedback({ type: 'error', text: formatSaveError(err) });
    } finally {
      setSaving(false);
    }
  };

  const requestReset = () => {
    if (!isDirty) return;
    setConfirmModal({
      title: 'Reset Unsaved Changes?',
      message: `You have unsaved changes in ${dirtySections.length} section(s). Resetting will restore your last saved configuration without deleting any database records.`,
      confirmLabel: 'Restore Saved Values',
      tone: 'amber',
      onConfirm: () => {
        setDraft(savedSnapshot);
        setErrors({});
        setFeedback({ type: 'success', text: 'Restored last saved settings.' });
        setConfirmModal(null);
      }
    });
  };

  // Availability Holiday Handlers (Live PostgreSQL /api/schedules)
  const handleAddHoliday = async (e) => {
    e.preventDefault();
    if (!holidayForm.event_date) {
      setFeedback({ type: 'error', text: 'Select a holiday or block date first.' });
      return;
    }
    setHolidayBusy(true);
    try {
      const res = await api.post('/schedules', {
        ...holidayForm,
        assigned_crew: ''
      });
      setLiveSchedules((prev) => [res.data, ...prev]);
      setHolidayForm({
        event_date: '',
        start_time: '06:00',
        end_time: '22:00',
        time_slot: 'Full Day',
        status: 'Blocked',
        notes: 'Public Holiday / Studio Closed'
      });
      if (loadAllData) loadAllData();
      if (notify) notify('Holiday / blocked slot saved to studio calendar!');
      setFeedback({ type: 'success', text: `Blocked ${res.data.event_date} in Availability Management.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Could not block selected date (possible booking conflict).' });
    } finally {
      setHolidayBusy(false);
    }
  };

  const handleDeleteHoliday = (sch) => {
    setConfirmModal({
      title: 'Release Blocked Date?',
      message: `Release ${sch.event_date} (${sch.time_slot}) from blocked studio schedules?`,
      confirmLabel: 'Release Date',
      tone: 'rose',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await api.delete(`/schedules/${sch.schedule_id}`);
          setLiveSchedules((prev) => prev.filter((item) => item.schedule_id !== sch.schedule_id));
          if (loadAllData) loadAllData();
          if (notify) notify(`Released ${sch.event_date} schedule.`);
        } catch (err) {
          setFeedback({ type: 'error', text: err.response?.data?.detail || 'Failed to release schedule.' });
        }
      }
    });
  };

  // Security: Real Password Change verified via /api/auth/login -> /api/auth/profile
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdStatus(null);
    const { currentPassword, newPassword, confirmPassword } = pwdForm;

    if (!currentPassword.trim()) {
      setPwdStatus({ type: 'error', text: 'Enter your current password to verify your identity.' });
      return;
    }
    if (newPassword.trim().length < 8) {
      setPwdStatus({ type: 'error', text: 'Security requirement: New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdStatus({ type: 'error', text: 'New password and confirmation password do not match.' });
      return;
    }
    if (newPassword === currentPassword) {
      setPwdStatus({ type: 'error', text: 'New password must be different from your current password.' });
      return;
    }

    setPwdSaving(true);
    try {
      // Step 1: Verify current password using existing /auth/login endpoint
      await api.post('/auth/login', {
        email: user?.email || 'admin@studio.com',
        password: currentPassword
      });

      // Step 2: Update password in PostgreSQL using existing /auth/profile endpoint
      await api.put('/auth/profile', {
        user_id: user?.user_id || 1,
        password: newPassword
      });

      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdStatus({ type: 'success', text: 'Password verified and updated securely in PostgreSQL.' });
      if (notify) notify('Password updated successfully!');
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (err.response?.status === 401) {
        setPwdStatus({ type: 'error', text: 'Current password is incorrect.' });
      } else {
        setPwdStatus({ type: 'error', text: detail || 'Unable to update password right now.' });
      }
    } finally {
      setPwdSaving(false);
    }
  };

  // User & Role Management handlers (Admin via /api/auth/profile, Staff via /api/crew)
  const handleSaveAdminProfile = async (e) => {
    e.preventDefault();
    if (!adminForm.full_name.trim() || !isValidEmail(adminForm.email)) {
      setFeedback({ type: 'error', text: 'Admin name and valid email are required.' });
      return;
    }
    setAdminSaving(true);
    try {
      const res = await api.put('/auth/profile', {
        user_id: user?.user_id || 1,
        full_name: adminForm.full_name.trim(),
        email: adminForm.email.trim(),
        phone: adminForm.phone.trim(),
        role: adminForm.role
      });
      const updated = { ...user, ...res.data };
      if (setUser) setUser(updated);
      localStorage.setItem('studio_user', JSON.stringify(updated));
      setAdminEditModal(false);
      if (notify) notify('Admin profile & role updated in PostgreSQL.');
      setFeedback({ type: 'success', text: 'Primary administrator account updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Failed to update admin account.' });
    } finally {
      setAdminSaving(false);
    }
  };

  const handleSaveStaffMember = async (e) => {
    e.preventDefault();
    if (!staffModal?.data) return;
    const d = staffModal.data;
    if (!d.name.trim() || !d.phone.trim()) {
      setFeedback({ type: 'error', text: 'Staff name and phone number are required.' });
      return;
    }
    if (d.email && !isValidEmail(d.email)) {
      setFeedback({ type: 'error', text: 'Enter a valid staff email address.' });
      return;
    }
    setStaffSaving(true);
    try {
      const payload = {
        name: d.name.trim(),
        role: d.role,
        phone: d.phone.trim(),
        email: d.email?.trim() || null,
        is_active: Boolean(d.is_active)
      };
      if (staffModal.mode === 'add') {
        const res = await api.post('/crew', payload);
        setLiveCrew((prev) => [...prev, res.data]);
        if (notify) notify(`Added ${res.data.name} to studio directory.`);
      } else {
        const res = await api.put(`/crew/${d.crew_id}`, payload);
        setLiveCrew((prev) => prev.map((c) => (c.crew_id === d.crew_id ? res.data : c)));
        if (notify) notify(`Updated ${res.data.name} role & details.`);
      }
      if (loadAllData) loadAllData();
      setStaffModal(null);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Failed to save staff member.' });
    } finally {
      setStaffSaving(false);
    }
  };

  const handleToggleStaffStatus = async (member) => {
    try {
      const res = await api.put(`/crew/${member.crew_id}`, {
        name: member.name,
        role: member.role,
        phone: member.phone,
        email: member.email || null,
        is_active: !member.is_active
      });
      setLiveCrew((prev) => prev.map((c) => (c.crew_id === member.crew_id ? res.data : c)));
      if (loadAllData) loadAllData();
      if (notify) notify(`${member.name} marked as ${res.data.is_active ? 'Active' : 'Inactive'}.`);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Failed to update staff status.' });
    }
  };

  const activeSectionMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  const handleExtraChargeChange = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      extraCharges: prev.extraCharges.map((ec) => (ec.id === id ? { ...ec, ...patch } : ec))
    }));
  };

  const handleDiscountChange = (id, patch) => {
    setDraft((prev) => ({
      ...prev,
      discounts: prev.discounts.map((dc) => (dc.id === id ? { ...dc, ...patch } : dc))
    }));
  };

  const weekendRule = draft.extraCharges.find(
    (ec) => ec.id === 'ec-9' || ec.name.toLowerCase().includes('weekend')
  );

  return (
    <div className="st-page-scope space-y-5">
      {/* ================= PAGE HEADER ================= */}
      <div className="st-header-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-lg shadow-purple-500/25 shrink-0">
            <Settings size={23} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-extrabold st-text-main tracking-tight">Settings</h1>
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <AlertTriangle size={12} />
                  Unsaved Changes ({dirtySections.length})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 size={12} />
                  All Changes Saved
                </span>
              )}
              {loadingBackend && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold st-text-muted">
                  <RefreshCw size={11} className="animate-spin" /> Syncing DB...
                </span>
              )}
            </div>
            <p className="text-xs st-text-muted mt-0.5">
              Manage your studio, business preferences and system configuration.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!isDirty || saving}
            onClick={requestReset}
            className="st-btn-secondary px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            <span>Reset Changes</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="st-btn-primary px-5 py-2 text-xs flex items-center gap-2"
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Global Success / Error Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ================= MOBILE SETTINGS NAVIGATION ================= */}
      <div className="lg:hidden space-y-2.5">
        <div className="st-card p-3 flex items-center gap-2">
          <Sliders size={15} className="text-[#6C3BFF] shrink-0" />
          <select
            value={activeSection}
            onChange={(e) => setActiveSection(e.target.value)}
            aria-label="Select settings section"
            className="st-select font-semibold"
          >
            {SECTIONS.map((sec, idx) => (
              <option key={sec.id} value={sec.id}>
                {idx + 1}. {sec.label}{dirtySections.includes(sec.id) ? ' (Unsaved)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="st-mobile-tabs">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            const secDirty = dirtySections.includes(sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`st-mobile-pill ${active ? 'active' : ''}`}
              >
                <Icon size={13} />
                <span>{sec.label}</span>
                {secDirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= DESKTOP 2-COLUMN SETTINGS WORKSPACE ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Vertical Navigation */}
        <aside className="hidden lg:block lg:col-span-3 st-card p-3 sticky top-4 space-y-1">
          <div className="px-2.5 pt-1 pb-2 text-[10px] font-bold uppercase tracking-wider st-text-subtle">
            Configuration Sections
          </div>
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            const secDirty = dirtySections.includes(sec.id);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`st-nav-item ${active ? 'active' : ''}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={16} className={active ? 'text-[#6C3BFF]' : 'text-[#8A94A6]'} />
                  <span className="truncate">{sec.label}</span>
                </span>
                {secDirty && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                    title="Unsaved changes in this section"
                  />
                )}
              </button>
            );
          })}

          {/* Database Sync Status Card */}
          <div className="mt-3 p-3 st-lavender-box text-[11px] space-y-1.5">
            <div className="font-bold text-[#6C3BFF] flex items-center gap-1.5">
              <CheckCircle2 size={13} /> Live PostgreSQL Sync
            </div>
            <p className="st-text-muted leading-relaxed">
              Pricing rules, schedules, admin profile, passwords & crew roster save directly to PostgreSQL.
            </p>
            <div className="pt-1 flex items-center justify-between text-[10px] st-text-subtle font-semibold">
              <span>{bookings.length} Bookings</span>
              <span>{payments.length} Payments</span>
              <span>{liveCrew.length} Crew</span>
            </div>
          </div>
        </aside>

        {/* Right Active Section Content */}
        <section className="lg:col-span-9 space-y-5">
          {/* 1. GENERAL SETTINGS */}
          {activeSection === 'general' && (
            <div className="st-card p-5 sm:p-6 space-y-6">
              <SectionHeading
                icon={Settings}
                title={activeSectionMeta.label}
                subtitle={activeSectionMeta.desc}
                badge={
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F3EFFE] text-[#6C3BFF]">
                    Light SaaS Theme Active
                  </span>
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Application Name</label>
                  <input
                    type="text"
                    value={draft.system.general.appName}
                    onChange={(e) => updateSystemField('general', 'appName', e.target.value)}
                    className={`st-input ${errors['general.appName'] ? 'st-input-error' : ''}`}
                    placeholder="Smart Studio"
                  />
                  {errors['general.appName'] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors['general.appName']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Studio Name</label>
                  <input
                    type="text"
                    value={draft.system.general.studioName}
                    onChange={(e) => {
                      updateSystemField('general', 'studioName', e.target.value);
                      updateSystemField('profile', 'studioName', e.target.value);
                    }}
                    className={`st-input ${errors['general.studioName'] ? 'st-input-error' : ''}`}
                  />
                  {errors['general.studioName'] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors['general.studioName']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Time Zone</label>
                  <select
                    value={draft.system.general.timeZone}
                    onChange={(e) => updateSystemField('general', 'timeZone', e.target.value)}
                    className="st-select"
                  >
                    <option value="Asia/Colombo (UTC+05:30)">Asia/Colombo (UTC+05:30) — Sri Lanka Standard Time</option>
                    <option value="Asia/Kolkata (UTC+05:30)">Asia/Kolkata (UTC+05:30)</option>
                    <option value="Asia/Dubai (UTC+04:00)">Asia/Dubai (UTC+04:00)</option>
                    <option value="UTC (UTC+00:00)">UTC (Coordinated Universal Time)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Date Format</label>
                  <select
                    value={draft.system.general.dateFormat}
                    onChange={(e) => updateSystemField('general', 'dateFormat', e.target.value)}
                    className="st-select"
                  >
                    <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-02)</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY (02/12/2026)</option>
                    <option value="MMM DD, YYYY">MMM DD, YYYY (Dec 02, 2026)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Time Format</label>
                  <select
                    value={draft.system.general.timeFormat}
                    onChange={(e) => updateSystemField('general', 'timeFormat', e.target.value)}
                    className="st-select"
                  >
                    <option value="12h">12-Hour Format (06:30 PM)</option>
                    <option value="24h">24-Hour Format (18:30)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">
                    Primary Currency <span className="text-[10px] text-[#6C3BFF]">(Synced with DB)</span>
                  </label>
                  <select
                    value={draft.system.general.currency}
                    onChange={(e) => {
                      updateSystemField('general', 'currency', e.target.value);
                      updatePricingField('currency', e.target.value);
                    }}
                    className="st-select"
                  >
                    <option value="LKR">LKR — Sri Lankan Rupee (Rs.)</option>
                    <option value="USD">USD — US Dollar ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Language</label>
                  <select
                    value={draft.system.general.language}
                    onChange={(e) => updateSystemField('general', 'language', e.target.value)}
                    className="st-select"
                  >
                    <option value="English (Sri Lanka)">English (Sri Lanka)</option>
                    <option value="English (International)">English (International)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Default Dashboard Landing View</label>
                  <select
                    value={draft.system.general.defaultTab}
                    onChange={(e) => updateSystemField('general', 'defaultTab', e.target.value)}
                    className="st-select"
                  >
                    <option value="dashboard">Executive Dashboard Overview</option>
                    <option value="bookings">Bookings Management</option>
                    <option value="calendar">Studio Calendar</option>
                    <option value="quotations">Automated Quotations</option>
                    <option value="reports">Reports & Analytics</option>
                  </select>
                </div>
              </div>

              <div className="st-lavender-box p-4 space-y-3">
                <h4 className="text-xs font-bold st-text-main">Default Dashboard Preferences</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-semibold st-text-muted mb-1">Default Analytics Window</label>
                    <select
                      value={draft.system.general.defaultAnalyticsRange}
                      onChange={(e) => updateSystemField('general', 'defaultAnalyticsRange', e.target.value)}
                      className="st-select"
                    >
                      <option value="7d">Last 7 Days</option>
                      <option value="30d">Last 30 Days</option>
                      <option value="month">This Month</option>
                      <option value="year">This Year</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between bg-white border border-[#EAE8F6] rounded-xl px-3.5 py-2.5">
                    <div>
                      <div className="text-xs font-bold st-text-main">Compact Data Tables</div>
                      <div className="text-[11px] st-text-muted">Denser row spacing on large datasets</div>
                    </div>
                    <ToggleSwitch
                      checked={draft.system.general.compactTables}
                      onChange={(val) => updateSystemField('general', 'compactTables', val)}
                      label="Compact Data Tables"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. STUDIO PROFILE */}
          {activeSection === 'profile' && (
            <div className="space-y-5">
              {/* Attractive Studio Profile Card Preview */}
              <div className="st-card p-5 sm:p-6 bg-gradient-to-br from-white via-white to-[#F5F3FF]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-[#F3EFFE] border-2 border-[#DDD6FE] flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                      {draft.system.profile.logoUrl ? (
                        <img
                          src={draft.system.profile.logoUrl}
                          alt="Studio Logo Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Image size={28} className="text-[#6C3BFF]" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-extrabold st-text-main">
                          {draft.system.profile.studioName || 'Smart Studio Sri Lanka'}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F3EFFE] text-[#6C3BFF] border border-[#DDD6FE]">
                          Verified Studio Profile
                        </span>
                      </div>
                      <p className="text-xs st-text-muted">
                        {draft.system.profile.businessEmail} · {draft.system.profile.contactNumber}
                      </p>
                      <p className="text-[11px] st-text-subtle">
                        {draft.system.profile.businessAddress}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="studio-logo-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleStudioLogoUpload}
                    />
                    <label
                      htmlFor="studio-logo-upload"
                      className="st-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <Upload size={13} />
                      <span>Upload Logo</span>
                    </label>
                    {draft.system.profile.logoUrl && (
                      <button
                        type="button"
                        onClick={() => updateSystemField('profile', 'logoUrl', '')}
                        className="st-btn-secondary px-3 py-2 text-xs"
                      >
                        Remove
                      </button>
                    )}
                    {openProfileModal && (
                      <button
                        type="button"
                        onClick={openProfileModal}
                        className="st-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5"
                      >
                        <Edit3 size={13} />
                        <span>Admin Avatar</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Studio Profile Details Form */}
              <div className="st-card p-5 sm:p-6 space-y-5">
                <SectionHeading
                  icon={Building2}
                  title="Business Information & Social Presence"
                  subtitle="Shown on client quotations, invoices, and communication templates."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Studio Name</label>
                    <input
                      type="text"
                      value={draft.system.profile.studioName}
                      onChange={(e) => {
                        updateSystemField('profile', 'studioName', e.target.value);
                        updateSystemField('general', 'studioName', e.target.value);
                      }}
                      className={`st-input ${errors['profile.studioName'] ? 'st-input-error' : ''}`}
                    />
                    {errors['profile.studioName'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.studioName']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Business Email</label>
                    <input
                      type="email"
                      value={draft.system.profile.businessEmail}
                      onChange={(e) => updateSystemField('profile', 'businessEmail', e.target.value)}
                      className={`st-input ${errors['profile.businessEmail'] ? 'st-input-error' : ''}`}
                    />
                    {errors['profile.businessEmail'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.businessEmail']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Contact Number</label>
                    <input
                      type="text"
                      value={draft.system.profile.contactNumber}
                      onChange={(e) => updateSystemField('profile', 'contactNumber', e.target.value)}
                      className={`st-input ${errors['profile.contactNumber'] ? 'st-input-error' : ''}`}
                    />
                    {errors['profile.contactNumber'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.contactNumber']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">WhatsApp Business Number</label>
                    <input
                      type="text"
                      value={draft.system.profile.whatsappNumber}
                      onChange={(e) => updateSystemField('profile', 'whatsappNumber', e.target.value)}
                      className="st-input"
                      placeholder="+94 77 123 4567"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold st-text-main mb-1.5">
                      Business Address <span className="text-[10px] text-[#6C3BFF]">(Synced with Pricing Engine Origin)</span>
                    </label>
                    <input
                      type="text"
                      value={draft.system.profile.businessAddress}
                      onChange={(e) => {
                        updateSystemField('profile', 'businessAddress', e.target.value);
                        updatePricingField('studio_address', e.target.value);
                      }}
                      className={`st-input ${errors['profile.businessAddress'] ? 'st-input-error' : ''}`}
                    />
                    {errors['profile.businessAddress'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.businessAddress']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Website URL</label>
                    <input
                      type="url"
                      value={draft.system.profile.websiteUrl}
                      onChange={(e) => updateSystemField('profile', 'websiteUrl', e.target.value)}
                      className={`st-input ${errors['profile.websiteUrl'] ? 'st-input-error' : ''}`}
                      placeholder="https://smartstudio.lk"
                    />
                    {errors['profile.websiteUrl'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.websiteUrl']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Instagram URL</label>
                    <input
                      type="url"
                      value={draft.system.profile.instagramUrl}
                      onChange={(e) => updateSystemField('profile', 'instagramUrl', e.target.value)}
                      className={`st-input ${errors['profile.instagramUrl'] ? 'st-input-error' : ''}`}
                      placeholder="https://instagram.com/smartstudiolk"
                    />
                    {errors['profile.instagramUrl'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.instagramUrl']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Facebook URL</label>
                    <input
                      type="url"
                      value={draft.system.profile.facebookUrl}
                      onChange={(e) => updateSystemField('profile', 'facebookUrl', e.target.value)}
                      className={`st-input ${errors['profile.facebookUrl'] ? 'st-input-error' : ''}`}
                      placeholder="https://facebook.com/smartstudiolk"
                    />
                    {errors['profile.facebookUrl'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.facebookUrl']}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">YouTube URL</label>
                    <input
                      type="url"
                      value={draft.system.profile.youtubeUrl}
                      onChange={(e) => updateSystemField('profile', 'youtubeUrl', e.target.value)}
                      className={`st-input ${errors['profile.youtubeUrl'] ? 'st-input-error' : ''}`}
                      placeholder="https://youtube.com/@smartstudiolk"
                    />
                    {errors['profile.youtubeUrl'] && (
                      <p className="text-[11px] text-rose-600 mt-1">{errors['profile.youtubeUrl']}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Business Description</label>
                    <textarea
                      rows={3}
                      value={draft.system.profile.description}
                      onChange={(e) => updateSystemField('profile', 'description', e.target.value)}
                      className="st-textarea"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. BOOKING SETTINGS */}
          {activeSection === 'booking' && (
            <div className="st-card p-5 sm:p-6 space-y-6">
              <SectionHeading
                icon={CalendarCheck2}
                title={activeSectionMeta.label}
                subtitle="Configure booking rules supported by the Smart Studio booking engine."
                badge={
                  setActiveTab && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookings')}
                      className="st-btn-secondary px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                    >
                      <span>Open Bookings</span>
                      <ArrowRight size={12} />
                    </button>
                  )
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Booking Confirmation Mode</label>
                  <select
                    value={draft.system.booking.confirmationMode}
                    onChange={(e) => updateSystemField('booking', 'confirmationMode', e.target.value)}
                    className="st-select"
                  >
                    <option value="manual">Manual Admin Review & Confirmation</option>
                    <option value="auto_quote">Auto-Confirm on Quotation Conversion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Default Booking Status</label>
                  <select
                    value={draft.system.booking.defaultBookingStatus}
                    onChange={(e) => updateSystemField('booking', 'defaultBookingStatus', e.target.value)}
                    className="st-select"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">
                    Minimum Booking Notice / Hold (Hours)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={draft.system.booking.minBookingNoticeHours}
                    onChange={(e) => {
                      updateSystemField('booking', 'minBookingNoticeHours', Number(e.target.value));
                      updateSystemField('availability', 'minNoticeHours', Number(e.target.value));
                      updatePricingField('tentative_hold_hours', Number(e.target.value));
                    }}
                    className={`st-input ${errors['booking.minBookingNoticeHours'] ? 'st-input-error' : ''}`}
                  />
                  {errors['booking.minBookingNoticeHours'] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors['booking.minBookingNoticeHours']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">
                    Maximum Advance Booking Period (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={draft.system.booking.maxAdvanceBookingDays}
                    onChange={(e) => updateSystemField('booking', 'maxAdvanceBookingDays', Number(e.target.value))}
                    className={`st-input ${errors['booking.maxAdvanceBookingDays'] ? 'st-input-error' : ''}`}
                  />
                  {errors['booking.maxAdvanceBookingDays'] && (
                    <p className="text-[11px] text-rose-600 mt-1">{errors['booking.maxAdvanceBookingDays']}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Booking ID Prefix</label>
                  <input
                    type="text"
                    maxLength={10}
                    value={draft.system.booking.bookingIdPrefix}
                    onChange={(e) => updateSystemField('booking', 'bookingIdPrefix', e.target.value.toUpperCase())}
                    className={`st-input ${errors['booking.bookingIdPrefix'] ? 'st-input-error' : ''}`}
                  />
                  <p className="text-[10px] st-text-subtle mt-1">
                    Preview: #{draft.system.booking.bookingIdPrefix || 'BKG-'}104
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="st-lavender-box p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold st-text-main">Allow Customer Booking Requests</div>
                    <div className="text-[11px] st-text-muted">Accept incoming shoot inquiries into booking queue</div>
                  </div>
                  <ToggleSwitch
                    checked={draft.system.booking.allowCustomerRequests}
                    onChange={(val) => updateSystemField('booking', 'allowCustomerRequests', val)}
                    label="Allow Customer Booking Requests"
                  />
                </div>

                <div className="st-lavender-box p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold st-text-main">Require Admin Approval</div>
                    <div className="text-[11px] st-text-muted">Hold tentative bookings until admin approval</div>
                  </div>
                  <ToggleSwitch
                    checked={draft.system.booking.requireAdminApproval}
                    onChange={(val) => updateSystemField('booking', 'requireAdminApproval', val)}
                    label="Require Admin Approval"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold st-text-main mb-1.5">Booking Cancellation Policy</label>
                <textarea
                  rows={3}
                  value={draft.system.booking.cancellationPolicy}
                  onChange={(e) => updateSystemField('booking', 'cancellationPolicy', e.target.value)}
                  className="st-textarea"
                />
              </div>
            </div>
          )}

          {/* 4. AVAILABILITY SETTINGS */}
          {activeSection === 'availability' && (
            <div className="space-y-5">
              <div className="st-card p-5 sm:p-6 space-y-5">
                <SectionHeading
                  icon={Clock}
                  title={activeSectionMeta.label}
                  subtitle="Synchronize working hours, slot durations, notice periods & blocked holidays with Availability Management."
                  badge={
                    setActiveTab && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('availability')}
                        className="st-btn-secondary px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                      >
                        <span>Open Availability Page</span>
                        <ArrowRight size={12} />
                      </button>
                    )
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Opening Time</label>
                    <input
                      type="time"
                      value={draft.system.availability.openingTime}
                      onChange={(e) => updateSystemField('availability', 'openingTime', e.target.value)}
                      className={`st-input ${errors['availability.hours'] ? 'st-input-error' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Closing Time</label>
                    <input
                      type="time"
                      value={draft.system.availability.closingTime}
                      onChange={(e) => updateSystemField('availability', 'closingTime', e.target.value)}
                      className={`st-input ${errors['availability.hours'] ? 'st-input-error' : ''}`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Default Slot Duration</label>
                    <select
                      value={draft.system.availability.defaultSlotDuration}
                      onChange={(e) => updateSystemField('availability', 'defaultSlotDuration', e.target.value)}
                      className="st-select"
                    >
                      <option value="Full Day">Full Day (06:00 – 22:00)</option>
                      <option value="Morning Session">Morning Session (06:00 – 13:00)</option>
                      <option value="Evening Session">Evening Session (14:00 – 22:00)</option>
                      <option value="Half Day">Half Day (4 Hours)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Break Buffer (Mins)</label>
                    <input
                      type="number"
                      min="0"
                      max="240"
                      value={draft.system.availability.breakTimeMinutes}
                      onChange={(e) => updateSystemField('availability', 'breakTimeMinutes', Number(e.target.value))}
                      className={`st-input ${errors['availability.breakTimeMinutes'] ? 'st-input-error' : ''}`}
                    />
                  </div>
                </div>
                {errors['availability.hours'] && (
                  <p className="text-[11px] text-rose-600">{errors['availability.hours']}</p>
                )}

                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">
                    Minimum Notice / Tentative Hold Expiry (Hours) <span className="text-[10px] text-[#6C3BFF]">(Synced with DB)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={draft.system.availability.minNoticeHours}
                    onChange={(e) => {
                      const hrs = Number(e.target.value);
                      updateSystemField('availability', 'minNoticeHours', hrs);
                      updateSystemField('booking', 'minBookingNoticeHours', hrs);
                      updatePricingField('tentative_hold_hours', hrs);
                    }}
                    className="st-input max-w-xs"
                  />
                </div>

                {/* Working Days Matrix */}
                <div className="space-y-2.5">
                  <div className="text-xs font-bold st-text-main">Weekly Working Days Schedule</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {draft.system.availability.workingDays.map((wd, idx) => (
                      <div
                        key={wd.day}
                        className="st-lavender-box p-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <ToggleSwitch
                            checked={wd.enabled}
                            onChange={(val) => {
                              const nextDays = draft.system.availability.workingDays.map((d, i) =>
                                i === idx ? { ...d, enabled: val } : d
                              );
                              updateSystemField('availability', 'workingDays', nextDays);
                            }}
                            label={`Toggle ${wd.day}`}
                          />
                          <span className="text-xs font-bold st-text-main">{wd.day}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            disabled={!wd.enabled}
                            value={wd.open}
                            onChange={(e) => {
                              const nextDays = draft.system.availability.workingDays.map((d, i) =>
                                i === idx ? { ...d, open: e.target.value } : d
                              );
                              updateSystemField('availability', 'workingDays', nextDays);
                            }}
                            className="st-input py-1 px-2 text-[11px] w-24"
                          />
                          <span className="text-[11px] st-text-subtle">–</span>
                          <input
                            type="time"
                            disabled={!wd.enabled}
                            value={wd.close}
                            onChange={(e) => {
                              const nextDays = draft.system.availability.workingDays.map((d, i) =>
                                i === idx ? { ...d, close: e.target.value } : d
                              );
                              updateSystemField('availability', 'workingDays', nextDays);
                            }}
                            className="st-input py-1 px-2 text-[11px] w-24"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Holiday Management (Live DB Schedules) */}
              <div className="st-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold st-text-main">Holiday & Blocked Dates Management</h4>
                    <p className="text-xs st-text-muted">
                      Reads & updates live PostgreSQL <code>/api/schedules</code> records shared with Calendar & Availability.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F3EFFE] text-[#6C3BFF]">
                    {liveSchedules.length} Scheduled Block(s)
                  </span>
                </div>

                <form onSubmit={handleAddHoliday} className="st-lavender-box p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                  <div>
                    <label className="block text-[11px] font-semibold st-text-muted mb-1">Holiday / Date</label>
                    <input
                      type="date"
                      required
                      value={holidayForm.event_date}
                      onChange={(e) => setHolidayForm({ ...holidayForm, event_date: e.target.value })}
                      className="st-input"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold st-text-muted mb-1">Slot</label>
                    <select
                      value={holidayForm.time_slot}
                      onChange={(e) => setHolidayForm({ ...holidayForm, time_slot: e.target.value })}
                      className="st-select"
                    >
                      <option value="Full Day">Full Day</option>
                      <option value="Morning Session">Morning Session</option>
                      <option value="Evening Session">Evening Session</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold st-text-muted mb-1">Reason / Label</label>
                    <input
                      type="text"
                      value={holidayForm.notes}
                      onChange={(e) => setHolidayForm({ ...holidayForm, notes: e.target.value })}
                      className="st-input"
                      placeholder="Poya Day / Studio Maintenance"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={holidayBusy}
                    className="st-btn-primary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Plus size={14} />
                    <span>{holidayBusy ? 'Blocking...' : 'Block Holiday'}</span>
                  </button>
                </form>

                {liveSchedules.length === 0 ? (
                  <div className="p-6 text-center text-xs st-text-subtle border border-dashed border-[#DDD6FE] rounded-2xl">
                    No blocked dates or holidays found in the studio schedule.
                  </div>
                ) : (
                  <div className="st-table-wrap">
                    <table className="st-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Slot & Hours</th>
                          <th>Status</th>
                          <th>Notes</th>
                          <th className="text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {liveSchedules.slice(0, 12).map((sch) => (
                          <tr key={sch.schedule_id}>
                            <td className="font-bold">{String(sch.event_date).slice(0, 10)}</td>
                            <td>{sch.time_slot} ({sch.start_time} – {sch.end_time})</td>
                            <td>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                {sch.status}
                              </span>
                            </td>
                            <td className="st-text-muted">{sch.notes || '—'}</td>
                            <td className="text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteHoliday(sch)}
                                className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 text-xs font-semibold cursor-pointer"
                              >
                                <Trash2 size={13} /> Release
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. PRICING SETTINGS */}
          {activeSection === 'pricing' && (
            <div className="space-y-5">
              <div className="st-card p-5 sm:p-6 space-y-5">
                <SectionHeading
                  icon={Calculator}
                  title={activeSectionMeta.label}
                  subtitle="Directly synchronized with PostgreSQL /api/pricing-rules and Pricing Engine rules."
                  badge={
                    setActiveTab && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('pricing')}
                        className="st-btn-secondary px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                      >
                        <span>Open Pricing Engine</span>
                        <ArrowRight size={12} />
                      </button>
                    )
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Default Currency</label>
                    <select
                      value={draft.pricing.currency}
                      onChange={(e) => {
                        updatePricingField('currency', e.target.value);
                        updateSystemField('general', 'currency', e.target.value);
                      }}
                      className="st-select"
                    >
                      <option value="LKR">LKR (Sri Lankan Rupees)</option>
                      <option value="USD">USD (US Dollars)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">VAT / Statutory Tax (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={draft.pricing.tax_percent}
                      onChange={(e) => updatePricingField('tax_percent', Number(e.target.value))}
                      className={`st-input ${errors['pricing.tax_percent'] ? 'st-input-error' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Default Advance Payment (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={draft.system.payment.defaultAdvancePercent}
                      onChange={(e) => updateSystemField('payment', 'defaultAdvancePercent', Number(e.target.value))}
                      className={`st-input ${errors['payment.defaultAdvancePercent'] ? 'st-input-error' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Free Travel Radius (km)</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.pricing.free_travel_radius_km}
                      onChange={(e) => updatePricingField('free_travel_radius_km', Number(e.target.value))}
                      className={`st-input ${errors['pricing.free_travel_radius_km'] ? 'st-input-error' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Travel Per-KM Rate (LKR)</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.pricing.per_km_rate}
                      onChange={(e) => updatePricingField('per_km_rate', Number(e.target.value))}
                      className={`st-input ${errors['pricing.per_km_rate'] ? 'st-input-error' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Outstation Overnight Stay Fee (LKR)</label>
                    <input
                      type="number"
                      min="0"
                      value={draft.pricing.outstation_stay_fee}
                      onChange={(e) => updatePricingField('outstation_stay_fee', Number(e.target.value))}
                      className={`st-input ${errors['pricing.outstation_stay_fee'] ? 'st-input-error' : ''}`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Seasonal Default Discount (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={draft.pricing.seasonal_discount_percent}
                      onChange={(e) => updatePricingField('seasonal_discount_percent', Number(e.target.value))}
                      className={`st-input ${errors['pricing.seasonal_discount_percent'] ? 'st-input-error' : ''}`}
                    />
                  </div>
                </div>

                {/* Weekend Charge Control Synced with Pricing Engine */}
                {weekendRule && (
                  <div className="st-lavender-box p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold st-text-main">Weekend Peak Surcharge ({weekendRule.name})</div>
                      <div className="text-[11px] st-text-muted">
                        Applied on Saturday/Sunday studio & wedding events in Pricing Engine ({weekendRule.pricingType}).
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-24">
                        <input
                          type="number"
                          min="0"
                          value={weekendRule.price}
                          onChange={(e) => handleExtraChargeChange(weekendRule.id, { price: Number(e.target.value) })}
                          className="st-input py-1.5 text-xs"
                        />
                      </div>
                      <ToggleSwitch
                        checked={Boolean(weekendRule.isActive)}
                        onChange={(val) => handleExtraChargeChange(weekendRule.id, { isActive: val })}
                        label="Toggle Weekend Surcharge"
                      />
                    </div>
                  </div>
                )}

                {/* Additional Service Charges & Discount Rules Synced with PricingEnginePage */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="border border-[#EAE8F6] rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-bold st-text-main">Additional Service Charges (Pricing Engine)</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {draft.extraCharges.map((ec) => (
                        <div key={ec.id} className="flex items-center justify-between gap-2 bg-[#F8F7FF] border border-[#EAE8F6] rounded-xl p-2.5 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold st-text-main truncate">{ec.name}</div>
                            <div className="text-[10px] st-text-muted">
                              {ec.pricingType === 'Percentage' ? `${ec.price}%` : `LKR ${Number(ec.price).toLocaleString('en-LK')}`} · {ec.pricingType}
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={Boolean(ec.isActive)}
                            onChange={(val) => handleExtraChargeChange(ec.id, { isActive: val })}
                            label={`Toggle ${ec.name}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border border-[#EAE8F6] rounded-2xl p-4 space-y-3">
                    <h4 className="text-xs font-bold st-text-main">Configured Discount Rules (Pricing Engine)</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {draft.discounts.map((dc) => (
                        <div key={dc.id} className="flex items-center justify-between gap-2 bg-[#F8F7FF] border border-[#EAE8F6] rounded-xl p-2.5 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold st-text-main truncate">{dc.name}</div>
                            <div className="text-[10px] st-text-muted">
                              {dc.mode === 'Percentage' ? `${dc.value}%` : `LKR ${Number(dc.value).toLocaleString('en-LK')}`} · {dc.discountType}
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={Boolean(dc.isActive)}
                            onChange={(val) => handleDiscountChange(dc.id, { isActive: val })}
                            label={`Toggle ${dc.name}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. PAYMENT SETTINGS */}
          {activeSection === 'payment' && (
            <div className="st-card p-5 sm:p-6 space-y-6">
              <SectionHeading
                icon={CreditCard}
                title={activeSectionMeta.label}
                subtitle="Configure supported manual payment recording methods, bank details & client reminders."
                badge={
                  setActiveTab && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('payments')}
                      className="st-btn-secondary px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                    >
                      <span>Open Payments</span>
                      <ArrowRight size={12} />
                    </button>
                  )
                }
              />

              {/* Honest Gateway Status Notice */}
              <div className="rounded-2xl p-3.5 bg-[#F8F7FF] border border-[#DDD6FE] text-xs flex items-start gap-2.5">
                <Info size={16} className="text-[#6C3BFF] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold st-text-main">Supported Payment Recording Mode:</span>{' '}
                  <span className="st-text-muted">
                    Transactions are recorded in PostgreSQL via <code>/api/payments</code> (Cash, Bank Transfer / CEFTS, Card POS, and Online Payment reference receipts). Automated third-party payment gateways (Stripe / PayHere / Paykassa) are not integrated on the backend.
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-bold st-text-main">Accepted Payment Methods</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['Cash', 'Bank Transfer', 'Card', 'Online Payment'].map((method) => (
                    <div key={method} className="st-lavender-box p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold st-text-main">{method}</div>
                        <div className="text-[10px] st-text-muted">
                          {method === 'Bank Transfer'
                            ? 'CEFTS / Direct Bank Deposit Slip'
                            : method === 'Online Payment'
                            ? 'FriMi / LankaQR / Instant Transfer Ref'
                            : method === 'Card'
                            ? 'In-Studio Visa / Mastercard POS Terminal'
                            : 'Studio Counter Cash Receipt'}
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={Boolean(draft.system.payment.acceptedMethods[method])}
                        onChange={(val) =>
                          updateSystemField('payment', 'acceptedMethods', {
                            ...draft.system.payment.acceptedMethods,
                            [method]: val
                          })
                        }
                        label={`Accept ${method}`}
                      />
                    </div>
                  ))}
                </div>
                {errors['payment.acceptedMethods'] && (
                  <p className="text-[11px] text-rose-600">{errors['payment.acceptedMethods']}</p>
                )}
              </div>

              {/* Bank Account Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Bank Name</label>
                  <input
                    type="text"
                    value={draft.system.payment.bankName}
                    onChange={(e) => updateSystemField('payment', 'bankName', e.target.value)}
                    className="st-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Branch</label>
                  <input
                    type="text"
                    value={draft.system.payment.bankBranch}
                    onChange={(e) => updateSystemField('payment', 'bankBranch', e.target.value)}
                    className="st-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Account Holder Name</label>
                  <input
                    type="text"
                    value={draft.system.payment.accountHolder}
                    onChange={(e) => updateSystemField('payment', 'accountHolder', e.target.value)}
                    className="st-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Bank Account Number</label>
                  <input
                    type="text"
                    value={draft.system.payment.accountNumber}
                    onChange={(e) => updateSystemField('payment', 'accountNumber', e.target.value)}
                    className="st-input"
                    placeholder="Enter studio bank account number"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Default Advance Payment (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={draft.system.payment.defaultAdvancePercent}
                    onChange={(e) => updateSystemField('payment', 'defaultAdvancePercent', Number(e.target.value))}
                    className={`st-input ${errors['payment.defaultAdvancePercent'] ? 'st-input-error' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Reminder Lead Time (Days Before Event)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={draft.system.payment.reminderLeadDays}
                    onChange={(e) => updateSystemField('payment', 'reminderLeadDays', Number(e.target.value))}
                    className="st-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Customer Payment Instructions</label>
                  <textarea
                    rows={3}
                    value={draft.system.payment.paymentInstructions}
                    onChange={(e) => updateSystemField('payment', 'paymentInstructions', e.target.value)}
                    className="st-textarea"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 7. NOTIFICATION SETTINGS */}
          {activeSection === 'notifications' && (
            <div className="st-card p-5 sm:p-6 space-y-6">
              <SectionHeading
                icon={Bell}
                title={activeSectionMeta.label}
                subtitle="Synchronized directly with the Notifications Center preferences."
                badge={
                  setActiveTab && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('notifications')}
                      className="st-btn-secondary px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5"
                    >
                      <span>Open Notifications</span>
                      <ArrowRight size={12} />
                    </button>
                  )
                }
              />

              {/* Event Preferences */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { key: 'newBooking', label: 'New Booking', desc: 'Alert when a new booking is created' },
                  { key: 'bookingConfirmation', label: 'Booking Confirmation', desc: 'Notify when bookings are confirmed' },
                  { key: 'bookingCancellation', label: 'Booking Cancellation', desc: 'Warn immediately when a booking is cancelled' },
                  { key: 'quotationAccepted', label: 'Quotation Accepted', desc: 'Notify when quotes convert to confirmed events' },
                  { key: 'quotationExpiry', label: 'Quotation Expiring', desc: 'Alert before tentative quote hold windows expire' },
                  { key: 'paymentReceived', label: 'Payment Received', desc: 'Confirm logged advance or balance receipts' },
                  { key: 'outstandingPaymentReminder', label: 'Outstanding Payment', desc: 'Flag upcoming events with unpaid balances' },
                  { key: 'crewAssignment', label: 'Crew Assignment', desc: 'Track crew dispatch and assignment alerts' }
                ].map((item) => (
                  <div key={item.key} className="st-lavender-box p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold st-text-main">{item.label}</div>
                      <div className="text-[11px] st-text-muted">{item.desc}</div>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(draft.notifications[item.key])}
                      onChange={(val) => updateNotifField(item.key, val)}
                      label={item.label}
                    />
                  </div>
                ))}
              </div>

              {/* Delivery Channels */}
              <div className="space-y-3 pt-2 border-t border-[#EAE8F6]">
                <h4 className="text-xs font-bold st-text-main">Notification Delivery Channels</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="border border-[#DDD6FE] bg-[#F8F7FF] rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold st-text-main flex items-center gap-1.5">
                        <Bell size={14} className="text-[#6C3BFF]" /> In-App
                      </span>
                      <ToggleSwitch
                        checked={Boolean(draft.notifications.inApp)}
                        onChange={(val) => updateNotifField('inApp', val)}
                        label="In-App Channel"
                      />
                    </div>
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Configured & Active
                    </span>
                  </div>

                  <div className="border border-[#EAE8F6] bg-white rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold st-text-main flex items-center gap-1.5">
                        <Mail size={14} className="text-[#68738D]" /> Email
                      </span>
                      <ToggleSwitch
                        checked={false}
                        disabled
                        onChange={() => {}}
                        label="Email Channel Not Configured"
                      />
                    </div>
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                      SMTP Gateway Not Configured
                    </span>
                  </div>

                  <div className="border border-[#EAE8F6] bg-white rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold st-text-main flex items-center gap-1.5">
                        <Smartphone size={14} className="text-[#68738D]" /> WhatsApp
                      </span>
                      <ToggleSwitch
                        checked={false}
                        disabled
                        onChange={() => {}}
                        label="WhatsApp Channel Not Configured"
                      />
                    </div>
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                      WhatsApp API Not Connected
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. EMAIL & COMMUNICATION */}
          {activeSection === 'email' && (
            <div className="st-card p-5 sm:p-6 space-y-6">
              <SectionHeading
                icon={Mail}
                title={activeSectionMeta.label}
                subtitle="Configure outbound communication sender identity and reusable client templates."
              />

              <div className="rounded-2xl p-3.5 bg-[#F8F7FF] border border-[#DDD6FE] text-xs flex items-start gap-2.5">
                <ShieldCheck size={16} className="text-[#6C3BFF] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold st-text-main">Secret Protection Active:</span>{' '}
                  <span className="st-text-muted">
                    SMTP passwords, mail server secrets, and third-party API keys are never stored in browser state or exposed in this UI.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Sender Name</label>
                  <input
                    type="text"
                    value={draft.system.email.senderName}
                    onChange={(e) => updateSystemField('email', 'senderName', e.target.value)}
                    className={`st-input ${errors['email.senderName'] ? 'st-input-error' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Sender Email</label>
                  <input
                    type="email"
                    value={draft.system.email.senderEmail}
                    onChange={(e) => updateSystemField('email', 'senderEmail', e.target.value)}
                    className={`st-input ${errors['email.senderEmail'] ? 'st-input-error' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1.5">Reply-To Email</label>
                  <input
                    type="email"
                    value={draft.system.email.replyToEmail}
                    onChange={(e) => updateSystemField('email', 'replyToEmail', e.target.value)}
                    className={`st-input ${errors['email.replyToEmail'] ? 'st-input-error' : ''}`}
                  />
                </div>
              </div>

              {/* Communication Preferences */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="st-lavender-box p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold st-text-main">Include Studio Address</span>
                  <ToggleSwitch
                    checked={draft.system.email.includeStudioAddressInEmails}
                    onChange={(val) => updateSystemField('email', 'includeStudioAddressInEmails', val)}
                    label="Include Studio Address"
                  />
                </div>
                <div className="st-lavender-box p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold st-text-main">Include Bank Details</span>
                  <ToggleSwitch
                    checked={draft.system.email.includeBankDetailsInQuotes}
                    onChange={(val) => updateSystemField('email', 'includeBankDetailsInQuotes', val)}
                    label="Include Bank Details"
                  />
                </div>
                <div className="st-lavender-box p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold st-text-main">Attach Standard Terms</span>
                  <ToggleSwitch
                    checked={draft.system.email.attachStandardTerms}
                    onChange={(val) => updateSystemField('email', 'attachStandardTerms', val)}
                    label="Attach Standard Terms"
                  />
                </div>
              </div>

              {/* Reusable Templates */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold st-text-main mb-1.5">Booking Confirmation Template</label>
                  <textarea
                    rows={4}
                    value={draft.system.email.bookingConfirmationTemplate}
                    onChange={(e) => updateSystemField('email', 'bookingConfirmationTemplate', e.target.value)}
                    className="st-textarea font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold st-text-main mb-1.5">Quotation Template</label>
                  <textarea
                    rows={4}
                    value={draft.system.email.quotationTemplate}
                    onChange={(e) => updateSystemField('email', 'quotationTemplate', e.target.value)}
                    className="st-textarea font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold st-text-main mb-1.5">Payment Reminder Template</label>
                  <textarea
                    rows={4}
                    value={draft.system.email.paymentReminderTemplate}
                    onChange={(e) => updateSystemField('email', 'paymentReminderTemplate', e.target.value)}
                    className="st-textarea font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 9. SECURITY SETTINGS */}
          {activeSection === 'security' && (
            <div className="space-y-5">
              {/* Change Password Card */}
              <div className="st-card p-5 sm:p-6 space-y-5">
                <SectionHeading
                  icon={KeyRound}
                  title="Change Account Password"
                  subtitle="Verifies your current password against PostgreSQL and updates your encrypted bcrypt hash."
                />

                {pwdStatus && (
                  <div
                    className={`rounded-xl px-4 py-2.5 text-xs font-semibold border flex items-center gap-2 ${
                      pwdStatus.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {pwdStatus.type === 'success' ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                    <span>{pwdStatus.text}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Current Password</label>
                    <div className="relative">
                      <input
                        type={pwdVis.current ? 'text' : 'password'}
                        value={pwdForm.currentPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                        className="st-input pr-9"
                        placeholder="Enter current password"
                      />
                      <button
                        type="button"
                        onClick={() => setPwdVis((v) => ({ ...v, current: !v.current }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68738D] hover:text-[#172044] cursor-pointer"
                      >
                        {pwdVis.current ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">New Password (min 8 chars)</label>
                    <div className="relative">
                      <input
                        type={pwdVis.next ? 'text' : 'password'}
                        value={pwdForm.newPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                        className="st-input pr-9"
                        placeholder="At least 8 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setPwdVis((v) => ({ ...v, next: !v.next }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68738D] hover:text-[#172044] cursor-pointer"
                      >
                        {pwdVis.next ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold st-text-main mb-1.5">Confirm New Password</label>
                    <div className="relative">
                      <input
                        type={pwdVis.confirm ? 'text' : 'password'}
                        value={pwdForm.confirmPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                        className="st-input pr-9"
                        placeholder="Repeat new password"
                      />
                      <button
                        type="button"
                        onClick={() => setPwdVis((v) => ({ ...v, confirm: !v.confirm }))}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68738D] hover:text-[#172044] cursor-pointer"
                      >
                        {pwdVis.confirm ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="md:col-span-3 flex justify-end">
                    <button
                      type="submit"
                      disabled={pwdSaving}
                      className="st-btn-primary px-5 py-2 text-xs inline-flex items-center gap-2"
                    >
                      <Lock size={14} />
                      <span>{pwdSaving ? 'Updating Password...' : 'Update Password'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Active Session Information */}
              <div className="st-card p-5 sm:p-6 space-y-4">
                <SectionHeading
                  icon={ShieldCheck}
                  title="Session Information & Security Capabilities"
                  subtitle="Real browser JWT authentication state and honest backend capability indicators."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="st-lavender-box p-4 space-y-1.5 text-xs">
                    <div className="font-bold st-text-main">Current Browser Session</div>
                    <div className="st-text-muted">Account: <strong>{sessionTokenInfo.subject}</strong></div>
                    <div className="st-text-muted">Role: <strong>{sessionTokenInfo.role}</strong></div>
                    <div className="st-text-muted">JWT Token: <strong>{sessionTokenInfo.hasToken ? 'Present (HS256)' : 'Local Fallback'}</strong></div>
                    <div className="st-text-muted">Expires: <strong>{sessionTokenInfo.expiresAt}</strong></div>
                    {onLogout && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={onLogout}
                          className="st-btn-secondary px-3 py-1.5 text-xs text-rose-600"
                        >
                          Sign Out This Session
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="border border-[#EAE8F6] rounded-2xl p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold st-text-main">Two-Factor Authentication (2FA)</div>
                        <div className="text-[11px] st-text-muted">TOTP / SMS verification is not implemented on backend</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                        Not Implemented
                      </span>
                    </div>

                    <div className="border border-[#EAE8F6] rounded-2xl p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold st-text-main">Logout from Other Sessions</div>
                        <div className="text-[11px] st-text-muted">Backend uses stateless JWT without a server revocation list</div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                        Not Supported
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 10. USER & ROLE MANAGEMENT */}
          {activeSection === 'users' && (
            <div className="space-y-5">
              {/* Primary Authenticated Admin Account */}
              <div className="st-card p-5 sm:p-6 space-y-4">
                <SectionHeading
                  icon={Users2}
                  title={activeSectionMeta.label}
                  subtitle="Manage primary administrator profile and PostgreSQL staff/crew roles."
                  badge={
                    <button
                      type="button"
                      onClick={() =>
                        setStaffModal({
                          mode: 'add',
                          data: { name: '', role: 'Staff', phone: '+94 ', email: '', is_active: true }
                        })
                      }
                      className="st-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <Plus size={14} />
                      <span>Add Staff User</span>
                    </button>
                  }
                />

                <div className="rounded-2xl p-3.5 bg-[#F8F7FF] border border-[#DDD6FE] text-xs flex items-start gap-2.5">
                  <Info size={16} className="text-[#6C3BFF] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold st-text-main">Authentication & Role Integrity:</span>{' '}
                    <span className="st-text-muted">
                      Primary login authentication uses PostgreSQL <code>users</code> via <code>/api/auth/login</code> & <code>/api/auth/profile</code>. Studio staff entries added below persist directly to PostgreSQL <code>/api/crew</code> without creating insecure client-only passwords.
                    </span>
                  </div>
                </div>

                {/* Role Capabilities Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {ROLE_PERMISSIONS.map((rp) => (
                    <div key={rp.role} className="st-lavender-box p-3.5 space-y-1.5">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${rp.badge}`}>
                        {rp.role}
                      </span>
                      <p className="text-[11px] st-text-muted leading-relaxed">{rp.summary}</p>
                    </div>
                  ))}
                </div>

                {/* Primary Admin Row */}
                <div className="border border-[#DDD6FE] bg-[#FAF9FF] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={user?.avatar_url || defaultAvatar}
                      alt={user?.full_name || 'Admin'}
                      className="w-11 h-11 rounded-full object-cover border-2 border-[#6C3BFF]/40"
                    />
                    <div>
                      <div className="text-xs font-extrabold st-text-main flex items-center gap-2">
                        <span>{user?.full_name || 'AM.Sakeeb'}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F1EDFF] text-[#6C3BFF] border border-[#DDD6FE]">
                          {user?.role || 'Super Admin'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Signed In
                        </span>
                      </div>
                      <div className="text-[11px] st-text-muted">
                        {user?.email || 'admin@studio.com'} · {user?.phone || '+94 77 123 4567'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminForm({
                        full_name: user?.full_name || '',
                        email: user?.email || '',
                        phone: user?.phone || '',
                        role: user?.role || 'SuperAdmin'
                      });
                      setAdminEditModal(true);
                    }}
                    className="st-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 self-start sm:self-center"
                  >
                    <Edit3 size={13} />
                    <span>Edit Admin</span>
                  </button>
                </div>

                {/* Staff & Crew Users Table */}
                <div className="st-table-wrap">
                  <table className="st-table">
                    <thead>
                      <tr>
                        <th>Staff Member</th>
                        <th>Contact</th>
                        <th>Assigned Role</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liveCrew.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-8 st-text-subtle">
                            No staff accounts added yet. Click &ldquo;Add Staff User&rdquo; to create one.
                          </td>
                        </tr>
                      ) : (
                        liveCrew.map((member) => (
                          <tr key={member.crew_id}>
                            <td className="font-bold">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-[#F3EFFE] text-[#6C3BFF] font-bold flex items-center justify-center text-xs">
                                  {member.name?.charAt(0) || 'S'}
                                </div>
                                <div>
                                  <div>{member.name}</div>
                                  <div className="text-[10px] st-text-subtle">{member.email || 'No email'}</div>
                                </div>
                              </div>
                            </td>
                            <td className="st-text-muted">{member.phone}</td>
                            <td>
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EFFE] text-[#6C3BFF] border border-[#DDD6FE]">
                                {member.role}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleToggleStaffStatus(member)}
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                  member.is_active
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {member.is_active ? 'Active' : 'Inactive'}
                              </button>
                            </td>
                            <td className="text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setStaffModal({
                                    mode: 'edit',
                                    data: { ...member }
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#6C3BFF] hover:underline cursor-pointer"
                              >
                                <Edit3 size={13} /> Edit
                              </button>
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
        </section>
      </div>

      {/* ================= CONFIRMATION MODAL ================= */}
      {confirmModal && (
        <div className="st-modal-backdrop">
          <div className="st-modal-panel max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmModal.tone === 'rose'
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold st-text-main">{confirmModal.title}</h3>
                <p className="text-xs st-text-muted mt-1 leading-relaxed">{confirmModal.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="st-btn-secondary px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="st-btn-primary px-4 py-2 text-xs"
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= EDIT ADMIN ACCOUNT MODAL ================= */}
      {adminEditModal && (
        <div className="st-modal-backdrop">
          <div className="st-modal-panel max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAE8F6] pb-3">
              <h3 className="text-sm font-bold st-text-main">Edit Administrator Account</h3>
              <button type="button" onClick={() => setAdminEditModal(false)} className="st-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveAdminProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold st-text-main mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={adminForm.full_name}
                  onChange={(e) => setAdminForm({ ...adminForm, full_name: e.target.value })}
                  className="st-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold st-text-main mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  className="st-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold st-text-main mb-1">Phone</label>
                <input
                  type="text"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  className="st-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold st-text-main mb-1">Role</label>
                <select
                  value={adminForm.role}
                  onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value })}
                  className="st-select"
                >
                  <option value="SuperAdmin">Super Admin</option>
                  <option value="Admin">Admin</option>
                  <option value="Manager">Manager</option>
                  <option value="Staff">Staff</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAdminEditModal(false)} className="st-btn-secondary px-4 py-2 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={adminSaving} className="st-btn-primary px-4 py-2 text-xs">
                  {adminSaving ? 'Saving...' : 'Save Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= ADD / EDIT STAFF MODAL ================= */}
      {staffModal && (
        <div className="st-modal-backdrop">
          <div className="st-modal-panel max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAE8F6] pb-3">
              <h3 className="text-sm font-bold st-text-main">
                {staffModal.mode === 'add' ? 'Add Staff Member' : 'Edit Staff Member & Role'}
              </h3>
              <button type="button" onClick={() => setStaffModal(null)} className="st-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveStaffMember} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold st-text-main mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={staffModal.data.name}
                  onChange={(e) =>
                    setStaffModal({ ...staffModal, data: { ...staffModal.data, name: e.target.value } })
                  }
                  className="st-input"
                  placeholder="e.g. Kasun Perera"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1">Role</label>
                  <select
                    value={staffModal.data.role}
                    onChange={(e) =>
                      setStaffModal({ ...staffModal, data: { ...staffModal.data, role: e.target.value } })
                    }
                    className="st-select"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Staff">Staff</option>
                    <option value="Lead Photographer">Lead Photographer</option>
                    <option value="Cinematographer">Cinematographer</option>
                    <option value="Drone Pilot">Drone Pilot</option>
                    <option value="Photo Editor">Photo Editor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold st-text-main mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={staffModal.data.phone}
                    onChange={(e) =>
                      setStaffModal({ ...staffModal, data: { ...staffModal.data, phone: e.target.value } })
                    }
                    className="st-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold st-text-main mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={staffModal.data.email || ''}
                  onChange={(e) =>
                    setStaffModal({ ...staffModal, data: { ...staffModal.data, email: e.target.value } })
                  }
                  className="st-input"
                />
              </div>
              <div className="st-lavender-box p-3 flex items-center justify-between">
                <span className="text-xs font-semibold st-text-main">Active Status</span>
                <ToggleSwitch
                  checked={Boolean(staffModal.data.is_active)}
                  onChange={(val) =>
                    setStaffModal({ ...staffModal, data: { ...staffModal.data, is_active: val } })
                  }
                  label="Staff Active Status"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setStaffModal(null)} className="st-btn-secondary px-4 py-2 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={staffSaving} className="st-btn-primary px-4 py-2 text-xs">
                  {staffSaving ? 'Saving...' : 'Save Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
