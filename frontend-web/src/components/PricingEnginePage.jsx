import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Plus,
  Settings,
  Package,
  MapPin,
  Sparkles,
  Sliders,
  CheckCircle2,
  Edit3,
  Trash2,
  X,
  AlertTriangle,
  Clock,
  Users2,
  Percent,
  RefreshCw
} from 'lucide-react';
import api from '../services/api';
import './PricingEnginePage.css';

const STORAGE_KEYS = {
  pkgRules: 'studio_pe_pkg_rules_v1',
  travelRules: 'studio_pe_travel_rules_v1',
  extraCharges: 'studio_pe_extra_charges_v1',
  discounts: 'studio_pe_discounts_v1',
  customRules: 'studio_pe_custom_rules_v1'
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

const formatCurrencyLKR = (amount) => {
  const num = Math.round(Number(amount) || 0);
  const abs = Math.abs(num).toLocaleString('en-LK');
  return num < 0 ? `-LKR ${abs}` : `LKR ${abs}`;
};

const RULE_CATEGORIES = [
  'Package Pricing',
  'Travel Pricing',
  'Extra Charges',
  'Discounts',
  'Custom Pricing Rules'
];

const PRICING_TYPES = ['Fixed Price', 'Per Hour', 'Per Person', 'Per KM', 'Percentage'];
const TRAVEL_METHODS = ['Per KM', 'Fixed Location Price', 'Zone-Based Pricing'];
const EVENT_CATEGORIES = [
  'Sri Lankan Poruwa Ceremony & Reception',
  'Homecoming Ceremony',
  'Pre-Shoot / Engagement Session',
  'Birthday & Milestone Gala',
  'Corporate Summit & Gala',
  'Hindu Wedding Ceremony'
];

const DEFAULT_TRAVEL_RULES = (basePerKm = 120, freeKm = 20) => [
  {
    id: 'tr-1',
    location: 'Colombo Metro Zone (0–20 km)',
    distanceKm: 15,
    pricePerKm: basePerKm,
    minCharge: 0,
    freeDistanceKm: freeKm,
    method: 'Zone-Based Pricing',
    fixedPrice: 0,
    roundTrip: false,
    isActive: true
  },
  {
    id: 'tr-2',
    location: 'Negombo / Kalutara Coastal Belt',
    distanceKm: 42,
    pricePerKm: basePerKm,
    minCharge: 3500,
    freeDistanceKm: freeKm,
    method: 'Per KM',
    fixedPrice: 0,
    roundTrip: true,
    isActive: true
  },
  {
    id: 'tr-3',
    location: 'Kandy / Galle / Hill Country Outstation',
    distanceKm: 120,
    pricePerKm: basePerKm,
    minCharge: 15000,
    freeDistanceKm: freeKm,
    method: 'Fixed Location Price',
    fixedPrice: 18500,
    roundTrip: true,
    isActive: true
  }
];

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
    id: 'ec-2',
    name: 'Additional Photographer',
    pricingType: 'Per Person',
    price: 35000,
    description: 'Extra candid or traditional photographer for large guest counts',
    isActive: true
  },
  {
    id: 'ec-3',
    name: 'Additional Videographer',
    pricingType: 'Per Person',
    price: 42000,
    description: 'Secondary cinematographer with gimbal & prime lens kit',
    isActive: true
  },
  {
    id: 'ec-4',
    name: 'Drone Coverage',
    pricingType: 'Fixed Price',
    price: 35000,
    description: '4K aerial cinematography with licensed CAASL pilot',
    isActive: true
  },
  {
    id: 'ec-5',
    name: 'Extra Editing',
    pricingType: 'Fixed Price',
    price: 18000,
    description: 'Additional 100 fine-retouched portraits & color grading',
    isActive: true
  },
  {
    id: 'ec-6',
    name: 'Premium Album',
    pricingType: 'Fixed Price',
    price: 58000,
    description: '40-sheet Italian Karizma layflat heirloom album',
    isActive: true
  },
  {
    id: 'ec-7',
    name: 'Same-Day Delivery',
    pricingType: 'Fixed Price',
    price: 28000,
    description: 'Same-night curated social highlight reel & 50 photos',
    isActive: true
  },
  {
    id: 'ec-8',
    name: 'Transport / Accommodation',
    pricingType: 'Fixed Price',
    price: 15000,
    description: 'Outstation crew overnight stay & meals',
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
    value: seasonalPct || 5,
    minBookingAmount: 100000,
    validFrom: '2026-01-01',
    validUntil: '2026-12-31',
    applicablePackages: 'All Packages',
    isActive: true
  },
  {
    id: 'dc-2',
    name: 'Full Advance Early Bird',
    discountType: 'Promotional',
    mode: 'Fixed',
    value: 15000,
    minBookingAmount: 250000,
    validFrom: '2026-01-01',
    validUntil: '2026-12-31',
    applicablePackages: 'Gold Royal Poruwa & Reception, Platinum Sovereign',
    isActive: true
  }
];

const computeTravelCharge = (rule) => {
  if (!rule || rule.isActive === false) return 0;
  const dist = Number(rule.distanceKm) || 0;
  const free = Number(rule.freeDistanceKm) || 0;
  const perKm = Number(rule.pricePerKm) || 0;
  const minCharge = Number(rule.minCharge) || 0;
  const mult = rule.roundTrip ? 2 : 1;

  if (rule.method === 'Fixed Location Price') {
    return Math.max(minCharge, Number(rule.fixedPrice) || 0);
  }
  const billableKm = Math.max(0, dist * mult - free);
  const raw = billableKm * perKm;
  return Math.max(minCharge, raw);
};

const getPkgMeta = (pkg, pkgRuleMeta) => {
  const saved = pkgRuleMeta[pkg.package_id] || {};
  return {
    duration: saved.duration || '12 Hours',
    addHourPrice: saved.addHourPrice ?? 12500,
    addCrewCharge: saved.addCrewCharge ?? 35000,
    weekendSurchargePct: saved.weekendSurchargePct ?? 5,
    specialEventSurcharge: saved.specialEventSurcharge ?? 0
  };
};

export default function PricingEnginePage({
  pricingRules,
  setPricingRules,
  packages = [],
  services = [],
  notify,
  loadAllData
}) {
  // Active tab
  const [activeSection, setActiveSection] = useState('package'); // package | travel | extra | discounts | custom

  // Persistent rule collections
  const [pkgRuleMeta, setPkgRuleMeta] = useState(() => loadJson(STORAGE_KEYS.pkgRules, {}));
  const [travelRules, setTravelRules] = useState(() =>
    loadJson(
      STORAGE_KEYS.travelRules,
      DEFAULT_TRAVEL_RULES(pricingRules?.per_km_rate || 120, pricingRules?.free_travel_radius_km || 20)
    )
  );
  const [extraCharges, setExtraCharges] = useState(() =>
    loadJson(STORAGE_KEYS.extraCharges, DEFAULT_EXTRA_CHARGES)
  );
  const [discounts, setDiscounts] = useState(() =>
    loadJson(STORAGE_KEYS.discounts, DEFAULT_DISCOUNTS(pricingRules?.seasonal_discount_percent || 5))
  );
  const [customRules, setCustomRules] = useState(() => loadJson(STORAGE_KEYS.customRules, []));

  // Modals state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsForm, setSettingsForm] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [pkgEditTarget, setPkgEditTarget] = useState(null);
  const [pkgEditForm, setPkgEditForm] = useState({
    price: 0,
    duration: 'Full Day (12 hrs)',
    addHourPrice: 12500,
    addCrewCharge: 35000,
    weekendSurchargePct: 5,
    specialEventSurcharge: 0,
    is_active: true
  });

  const [travelModalOpen, setTravelModalOpen] = useState(false);
  const [editingTravelId, setEditingTravelId] = useState(null);
  const [travelForm, setTravelForm] = useState({
    location: '',
    distanceKm: 30,
    pricePerKm: pricingRules?.per_km_rate || 120,
    minCharge: 2500,
    freeDistanceKm: pricingRules?.free_travel_radius_km || 20,
    method: 'Per KM',
    fixedPrice: 0,
    roundTrip: true,
    isActive: true
  });

  const [chargeModalOpen, setChargeModalOpen] = useState(false);
  const [editingChargeId, setEditingChargeId] = useState(null);
  const [chargeForm, setChargeForm] = useState({
    name: '',
    pricingType: 'Fixed Price',
    price: 0,
    description: '',
    isActive: true
  });

  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [editingDiscountId, setEditingDiscountId] = useState(null);
  const [discountForm, setDiscountForm] = useState({
    name: '',
    discountType: 'Seasonal',
    mode: 'Percentage',
    value: 5,
    minBookingAmount: 100000,
    validFrom: '2026-01-01',
    validUntil: '2026-12-31',
    applicablePackages: 'All Packages',
    isActive: true
  });

  // Generic Add/Edit Pricing Rule modal (Prompt Section 12)
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    category: 'Custom Pricing Rules',
    pricingType: 'Fixed Price',
    amount: 0,
    percentage: 0,
    applicablePackage: 'All Packages',
    applicableService: 'All Services',
    startDate: '',
    endDate: '',
    priority: 1,
    isActive: true,
    description: ''
  });
  const [ruleError, setRuleError] = useState('');

  // Automated Pricing Calculator state (Prompt Sections 10 & 11)
  const [calcState, setCalcState] = useState(() => ({
    packageId: packages[0]?.package_id ? String(packages[0].package_id) : '',
    eventCategory: EVENT_CATEGORIES[0],
    eventDate: new Date().toISOString().split('T')[0],
    eventDurationHrs: 12,
    additionalHours: 0,
    additionalCrew: 0,
    eventLocation: 'Colombo Venue',
    travelRuleId: 'custom',
    distanceKm: 25,
    roundTrip: false,
    travelMethod: 'Per KM',
    selectedAddonIds: [],
    selectedExtraIds: [],
    discountId: 'none',
    includeTax: false
  }));
  const [calcPulse, setCalcPulse] = useState(false);

  // Summary Metrics
  const summaryStats = useMemo(() => {
    const total =
      packages.length +
      travelRules.length +
      extraCharges.length +
      discounts.length +
      customRules.length;
    const active =
      packages.filter((p) => p.is_active !== false).length +
      travelRules.filter((r) => r.isActive).length +
      extraCharges.filter((c) => c.isActive).length +
      discounts.filter((d) => d.isActive).length +
      customRules.filter((r) => r.isActive).length;
    return {
      totalRules: total,
      activeRules: active,
      travelRules: travelRules.length,
      extraCharges: extraCharges.length
    };
  }, [packages, travelRules, extraCharges, discounts, customRules]);

  // ---------------- LIVE PRICING CALCULATION ----------------
  const breakdown = useMemo(() => {
    const selectedPkg =
      packages.find((p) => String(p.package_id) === String(calcState.packageId)) || packages[0] || null;
    const pkgMeta = selectedPkg ? getPkgMeta(selectedPkg, pkgRuleMeta) : null;

    const packagePrice = selectedPkg ? Number(selectedPkg.price) || 0 : 0;

    // Additional hours charge
    const hourRule = extraCharges.find(
      (c) => c.isActive && c.name.toLowerCase().includes('hour') && c.pricingType === 'Per Hour'
    );
    const addHourRate = pkgMeta?.addHourPrice ?? (hourRule ? Number(hourRule.price) : 12500);
    const additionalHoursCost = Math.max(0, Number(calcState.additionalHours) || 0) * addHourRate;

    // Additional crew charge
    const crewRule = extraCharges.find(
      (c) => c.isActive && c.name.toLowerCase().includes('photographer') && c.pricingType === 'Per Person'
    );
    const addCrewRate = pkgMeta?.addCrewCharge ?? (crewRule ? Number(crewRule.price) : 35000);
    const additionalCrewCost = Math.max(0, Number(calcState.additionalCrew) || 0) * addCrewRate;

    // Selected Add-ons from DB services + selected extra charges
    const dbAddonsCost = calcState.selectedAddonIds.reduce((sum, id) => {
      const srv = services.find((s) => String(s.addon_id) === String(id));
      return sum + (srv ? Number(srv.unit_price) || 0 : 0);
    }, 0);

    const extraRuleCost = calcState.selectedExtraIds.reduce((sum, id) => {
      const chg = extraCharges.find((c) => c.id === id && c.isActive);
      if (!chg) return sum;
      if (chg.pricingType === 'Percentage') {
        return sum + (packagePrice * (Number(chg.price) || 0)) / 100;
      }
      return sum + (Number(chg.price) || 0);
    }, 0);
    const addonsCost = dbAddonsCost + extraRuleCost;

    // Travel calculation
    let travelCost = 0;
    const chosenTravel = travelRules.find((t) => t.id === calcState.travelRuleId && t.isActive);
    if (chosenTravel) {
      travelCost = computeTravelCharge(chosenTravel);
    } else {
      const dist = Number(calcState.distanceKm) || 0;
      const freeKm = Number(pricingRules?.free_travel_radius_km) || 20;
      const perKm = Number(pricingRules?.per_km_rate) || 120;
      const mult = calcState.roundTrip ? 2 : 1;
      if (calcState.travelMethod === 'Zone-Based Pricing') {
        travelCost = dist <= freeKm ? 0 : dist <= 60 ? 6500 : 15000;
      } else if (calcState.travelMethod === 'Fixed Location Price') {
        travelCost = dist <= freeKm ? 0 : Number(pricingRules?.outstation_stay_fee) || 15000;
      } else {
        const billable = Math.max(0, dist * mult - freeKm);
        travelCost = billable * perKm;
      }
    }

    // Weekend & Special Charges + active Custom Rules matching package/date
    let specialCharges = 0;
    let isWeekend = false;
    if (calcState.eventDate) {
      const day = new Date(`${calcState.eventDate}T00:00:00`).getDay();
      isWeekend = day === 0 || day === 6;
    }
    const weekendRule = extraCharges.find(
      (c) => c.isActive && c.name.toLowerCase().includes('weekend')
    );
    if (isWeekend && weekendRule) {
      specialCharges +=
        weekendRule.pricingType === 'Percentage'
          ? (packagePrice * (Number(weekendRule.price) || 0)) / 100
          : Number(weekendRule.price) || 0;
    } else if (isWeekend && pkgMeta?.weekendSurchargePct) {
      specialCharges += (packagePrice * pkgMeta.weekendSurchargePct) / 100;
    }
    if (pkgMeta?.specialEventSurcharge) {
      specialCharges += Number(pkgMeta.specialEventSurcharge) || 0;
    }

    // Active custom pricing rules
    customRules.forEach((rule) => {
      if (!rule.isActive) return;
      if (
        rule.applicablePackage &&
        rule.applicablePackage !== 'All Packages' &&
        selectedPkg &&
        rule.applicablePackage !== selectedPkg.name
      ) {
        return;
      }
      if (rule.startDate && calcState.eventDate && calcState.eventDate < rule.startDate) return;
      if (rule.endDate && calcState.eventDate && calcState.eventDate > rule.endDate) return;

      if (rule.pricingType === 'Percentage') {
        specialCharges += (packagePrice * (Number(rule.percentage) || 0)) / 100;
      } else if (rule.pricingType === 'Per Hour') {
        specialCharges += (Number(rule.amount) || 0) * (Number(calcState.eventDurationHrs) || 0);
      } else if (rule.pricingType === 'Per KM') {
        specialCharges += (Number(rule.amount) || 0) * (Number(calcState.distanceKm) || 0);
      } else {
        specialCharges += Number(rule.amount) || 0;
      }
    });

    const preDiscountSubtotal =
      packagePrice + additionalHoursCost + additionalCrewCost + addonsCost + travelCost + specialCharges;

    // Discount calculation
    let discountAmount = 0;
    const chosenDiscount = discounts.find((d) => d.id === calcState.discountId && d.isActive);
    if (chosenDiscount) {
      const dateOk =
        (!chosenDiscount.validFrom || !calcState.eventDate || calcState.eventDate >= chosenDiscount.validFrom) &&
        (!chosenDiscount.validUntil || !calcState.eventDate || calcState.eventDate <= chosenDiscount.validUntil);
      const minOk = preDiscountSubtotal >= (Number(chosenDiscount.minBookingAmount) || 0);
      if (dateOk && minOk) {
        discountAmount =
          chosenDiscount.mode === 'Percentage'
            ? (preDiscountSubtotal * (Number(chosenDiscount.value) || 0)) / 100
            : Number(chosenDiscount.value) || 0;
      }
    }

    const subtotal = Math.max(0, preDiscountSubtotal - discountAmount);
    const taxPct = calcState.includeTax ? Number(pricingRules?.tax_percent) || 18 : 0;
    const taxAmount = (subtotal * taxPct) / 100;
    const finalTotal = subtotal + taxAmount;

    return {
      packagePrice,
      additionalHoursCost,
      additionalCrewCost,
      addonsCost,
      travelCost,
      specialCharges,
      discountAmount,
      subtotal,
      taxPct,
      taxAmount,
      finalTotal,
      isWeekend,
      selectedPkgName: selectedPkg?.name || 'No package selected'
    };
  }, [
    calcState,
    packages,
    services,
    extraCharges,
    travelRules,
    discounts,
    customRules,
    pricingRules,
    pkgRuleMeta
  ]);

  // ---------------- SETTINGS HANDLER (POSTGRESQL) ----------------
  const openSettingsModal = () => {
    setSettingsForm({
      studio_address: pricingRules?.studio_address || 'Galle Road, Colombo 03, Sri Lanka',
      free_travel_radius_km: pricingRules?.free_travel_radius_km ?? 20,
      per_km_rate: pricingRules?.per_km_rate ?? 120,
      outstation_stay_fee: pricingRules?.outstation_stay_fee ?? 15000,
      tax_percent: pricingRules?.tax_percent ?? 18,
      tentative_hold_hours: pricingRules?.tentative_hold_hours ?? 48,
      seasonal_discount_percent: pricingRules?.seasonal_discount_percent ?? 5,
      currency: pricingRules?.currency || 'LKR'
    });
    setSettingsOpen(true);
  };

  const handleSaveGlobalSettings = async (e) => {
    e.preventDefault();
    if (!settingsForm || savingSettings) return;
    setSavingSettings(true);
    try {
      const res = await api.put('/pricing-rules', {
        ...settingsForm,
        free_travel_radius_km: parseFloat(settingsForm.free_travel_radius_km) || 0,
        per_km_rate: parseFloat(settingsForm.per_km_rate) || 0,
        outstation_stay_fee: parseFloat(settingsForm.outstation_stay_fee) || 0,
        tax_percent: parseFloat(settingsForm.tax_percent) || 0,
        tentative_hold_hours: parseInt(settingsForm.tentative_hold_hours, 10) || 48,
        seasonal_discount_percent: parseFloat(settingsForm.seasonal_discount_percent) || 0
      });
      if (setPricingRules && res.data) setPricingRules(res.data);
      await loadAllData();
      setSettingsOpen(false);
      notify('Global PostgreSQL Pricing Settings updated successfully!');
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to save pricing settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // ---------------- PACKAGE PRICING HANDLERS ----------------
  const openPkgRuleEdit = (pkg) => {
    const meta = getPkgMeta(pkg, pkgRuleMeta);
    setPkgEditTarget(pkg);
    setPkgEditForm({
      price: Number(pkg.price) || 0,
      duration: meta.duration,
      addHourPrice: meta.addHourPrice,
      addCrewCharge: meta.addCrewCharge,
      weekendSurchargePct: meta.weekendSurchargePct,
      specialEventSurcharge: meta.specialEventSurcharge,
      is_active: pkg.is_active !== false
    });
  };

  const handleSavePkgRule = async (e) => {
    e.preventDefault();
    if (!pkgEditTarget) return;
    const nextPrice = parseFloat(pkgEditForm.price);
    if (Number.isNaN(nextPrice) || nextPrice < 0) {
      notify('Package base price must be 0 or greater.');
      return;
    }

    try {
      await api.put(`/packages/${pkgEditTarget.package_id}`, {
        name: pkgEditTarget.name,
        category: pkgEditTarget.category || 'Wedding',
        price: nextPrice,
        description: pkgEditTarget.description || null,
        included_services: pkgEditTarget.included_services || '',
        is_active: Boolean(pkgEditForm.is_active)
      });

      const nextMeta = {
        ...pkgRuleMeta,
        [pkgEditTarget.package_id]: {
          duration: pkgEditForm.duration,
          addHourPrice: parseFloat(pkgEditForm.addHourPrice) || 0,
          addCrewCharge: parseFloat(pkgEditForm.addCrewCharge) || 0,
          weekendSurchargePct: parseFloat(pkgEditForm.weekendSurchargePct) || 0,
          specialEventSurcharge: parseFloat(pkgEditForm.specialEventSurcharge) || 0
        }
      };
      setPkgRuleMeta(nextMeta);
      saveJson(STORAGE_KEYS.pkgRules, nextMeta);

      await loadAllData();
      setPkgEditTarget(null);
      notify(`Updated pricing rules for "${pkgEditTarget.name}".`);
    } catch {
      notify('Failed to update package base price.');
    }
  };

  const handleTogglePkgActive = async (pkg) => {
    try {
      await api.put(`/packages/${pkg.package_id}`, {
        name: pkg.name,
        category: pkg.category || 'Wedding',
        price: Number(pkg.price) || 0,
        description: pkg.description || null,
        included_services: pkg.included_services || '',
        is_active: !(pkg.is_active !== false)
      });
      await loadAllData();
      notify(`Package "${pkg.name}" ${pkg.is_active !== false ? 'deactivated' : 'activated'}.`);
    } catch {
      notify('Failed to toggle package status.');
    }
  };

  // ---------------- TRAVEL RULE HANDLERS ----------------
  const openAddTravel = () => {
    setEditingTravelId(null);
    setTravelForm({
      location: '',
      distanceKm: 35,
      pricePerKm: pricingRules?.per_km_rate || 120,
      minCharge: 3000,
      freeDistanceKm: pricingRules?.free_travel_radius_km || 20,
      method: 'Per KM',
      fixedPrice: 0,
      roundTrip: true,
      isActive: true
    });
    setTravelModalOpen(true);
  };

  const openEditTravel = (tr) => {
    setEditingTravelId(tr.id);
    setTravelForm({ ...tr });
    setTravelModalOpen(true);
  };

  const handleSaveTravel = (e) => {
    e.preventDefault();
    const loc = travelForm.location.trim();
    if (!loc) return notify('Destination Location / Zone is required.');
    const dup = travelRules.find(
      (t) => t.location.toLowerCase() === loc.toLowerCase() && t.id !== editingTravelId
    );
    if (dup) return notify(`Travel rule for "${loc}" already exists.`);

    const entry = {
      ...travelForm,
      id: editingTravelId || `tr-${Date.now()}`,
      location: loc,
      distanceKm: Math.max(0, parseFloat(travelForm.distanceKm) || 0),
      pricePerKm: Math.max(0, parseFloat(travelForm.pricePerKm) || 0),
      minCharge: Math.max(0, parseFloat(travelForm.minCharge) || 0),
      freeDistanceKm: Math.max(0, parseFloat(travelForm.freeDistanceKm) || 0),
      fixedPrice: Math.max(0, parseFloat(travelForm.fixedPrice) || 0)
    };

    const next = editingTravelId
      ? travelRules.map((t) => (t.id === editingTravelId ? entry : t))
      : [...travelRules, entry];
    setTravelRules(next);
    saveJson(STORAGE_KEYS.travelRules, next);
    setTravelModalOpen(false);
    notify(`Travel rule "${loc}" saved.`);
  };

  // ---------------- EXTRA CHARGE HANDLERS ----------------
  const openAddCharge = () => {
    setEditingChargeId(null);
    setChargeForm({ name: '', pricingType: 'Fixed Price', price: 0, description: '', isActive: true });
    setChargeModalOpen(true);
  };

  const openEditCharge = (ch) => {
    setEditingChargeId(ch.id);
    setChargeForm({ ...ch });
    setChargeModalOpen(true);
  };

  const handleSaveCharge = (e) => {
    e.preventDefault();
    const nm = chargeForm.name.trim();
    if (!nm) return notify('Charge Name is required.');
    const val = parseFloat(chargeForm.price);
    if (Number.isNaN(val) || val < 0) return notify('Price must be 0 or greater.');
    const dup = extraCharges.find(
      (c) => c.name.toLowerCase() === nm.toLowerCase() && c.id !== editingChargeId
    );
    if (dup) return notify(`Extra charge "${nm}" already exists.`);

    const entry = {
      ...chargeForm,
      id: editingChargeId || `ec-${Date.now()}`,
      name: nm,
      price: val
    };
    const next = editingChargeId
      ? extraCharges.map((c) => (c.id === editingChargeId ? entry : c))
      : [...extraCharges, entry];
    setExtraCharges(next);
    saveJson(STORAGE_KEYS.extraCharges, next);
    setChargeModalOpen(false);
    notify(`Extra charge "${nm}" saved.`);
  };

  // ---------------- DISCOUNT HANDLERS ----------------
  const openAddDiscount = () => {
    setEditingDiscountId(null);
    setDiscountForm({
      name: '',
      discountType: 'Promotional',
      mode: 'Percentage',
      value: 10,
      minBookingAmount: 100000,
      validFrom: '2026-01-01',
      validUntil: '2026-12-31',
      applicablePackages: 'All Packages',
      isActive: true
    });
    setDiscountModalOpen(true);
  };

  const openEditDiscount = (d) => {
    setEditingDiscountId(d.id);
    setDiscountForm({ ...d });
    setDiscountModalOpen(true);
  };

  const handleSaveDiscount = (e) => {
    e.preventDefault();
    const nm = discountForm.name.trim();
    if (!nm) return notify('Discount Name is required.');
    const val = parseFloat(discountForm.value);
    if (Number.isNaN(val) || val < 0) return notify('Discount value must be 0 or greater.');
    if (discountForm.mode === 'Percentage' && val > 100) {
      return notify('Percentage discount cannot exceed 100%.');
    }
    const dup = discounts.find(
      (d) => d.name.toLowerCase() === nm.toLowerCase() && d.id !== editingDiscountId
    );
    if (dup) return notify(`Discount "${nm}" already exists.`);

    const entry = {
      ...discountForm,
      id: editingDiscountId || `dc-${Date.now()}`,
      name: nm,
      value: val,
      minBookingAmount: Math.max(0, parseFloat(discountForm.minBookingAmount) || 0)
    };
    const next = editingDiscountId
      ? discounts.map((d) => (d.id === editingDiscountId ? entry : d))
      : [...discounts, entry];
    setDiscounts(next);
    saveJson(STORAGE_KEYS.discounts, next);
    setDiscountModalOpen(false);
    notify(`Discount rule "${nm}" saved.`);
  };

  // ---------------- GENERIC PRICING RULE MODAL (SECTION 12) ----------------
  const openGenericRuleModal = (existing = null) => {
    setRuleError('');
    if (existing) {
      setEditingRuleId(existing.id);
      setRuleForm({ ...existing });
    } else {
      setEditingRuleId(null);
      setRuleForm({
        name: '',
        category: 'Custom Pricing Rules',
        pricingType: 'Fixed Price',
        amount: 0,
        percentage: 0,
        applicablePackage: 'All Packages',
        applicableService: 'All Services',
        startDate: '',
        endDate: '',
        priority: 1,
        isActive: true,
        description: ''
      });
    }
    setRuleModalOpen(true);
  };

  const handleSaveGenericRule = (e) => {
    e.preventDefault();
    setRuleError('');
    const nm = ruleForm.name.trim();
    if (!nm) return setRuleError('Rule Name is required.');
    const amt = parseFloat(ruleForm.amount) || 0;
    const pct = parseFloat(ruleForm.percentage) || 0;
    if (amt < 0 || pct < 0 || pct > 100) {
      return setRuleError('Amount must be >= 0 and Percentage must be 0–100.');
    }

    // Route directly into matching section if user picked Travel, Extra Charges, or Discounts
    if (!editingRuleId && ruleForm.category === 'Travel Pricing') {
      const next = [
        ...travelRules,
        {
          id: `tr-${Date.now()}`,
          location: nm,
          distanceKm: 30,
          pricePerKm: amt || pricingRules?.per_km_rate || 120,
          minCharge: amt,
          freeDistanceKm: pricingRules?.free_travel_radius_km || 20,
          method: ruleForm.pricingType === 'Per KM' ? 'Per KM' : 'Fixed Location Price',
          fixedPrice: amt,
          roundTrip: false,
          isActive: ruleForm.isActive
        }
      ];
      setTravelRules(next);
      saveJson(STORAGE_KEYS.travelRules, next);
      setRuleModalOpen(false);
      setActiveSection('travel');
      return notify(`Travel rule "${nm}" added.`);
    }

    if (!editingRuleId && ruleForm.category === 'Extra Charges') {
      const next = [
        ...extraCharges,
        {
          id: `ec-${Date.now()}`,
          name: nm,
          pricingType: ruleForm.pricingType,
          price: ruleForm.pricingType === 'Percentage' ? pct : amt,
          description: ruleForm.description || 'Custom extra charge',
          isActive: ruleForm.isActive
        }
      ];
      setExtraCharges(next);
      saveJson(STORAGE_KEYS.extraCharges, next);
      setRuleModalOpen(false);
      setActiveSection('extra');
      return notify(`Extra charge "${nm}" added.`);
    }

    if (!editingRuleId && ruleForm.category === 'Discounts') {
      const next = [
        ...discounts,
        {
          id: `dc-${Date.now()}`,
          name: nm,
          discountType: 'Custom',
          mode: ruleForm.pricingType === 'Percentage' ? 'Percentage' : 'Fixed',
          value: ruleForm.pricingType === 'Percentage' ? pct : amt,
          minBookingAmount: 0,
          validFrom: ruleForm.startDate || '2026-01-01',
          validUntil: ruleForm.endDate || '2026-12-31',
          applicablePackages: ruleForm.applicablePackage,
          isActive: ruleForm.isActive
        }
      ];
      setDiscounts(next);
      saveJson(STORAGE_KEYS.discounts, next);
      setRuleModalOpen(false);
      setActiveSection('discounts');
      return notify(`Discount "${nm}" added.`);
    }

    const dup = customRules.find(
      (r) => r.name.toLowerCase() === nm.toLowerCase() && r.id !== editingRuleId
    );
    if (dup) return setRuleError(`Custom rule "${nm}" already exists.`);

    const entry = {
      ...ruleForm,
      id: editingRuleId || `cr-${Date.now()}`,
      name: nm,
      amount: amt,
      percentage: pct,
      priority: parseInt(ruleForm.priority, 10) || 1
    };
    const next = editingRuleId
      ? customRules.map((r) => (r.id === editingRuleId ? entry : r))
      : [...customRules, entry];
    setCustomRules(next);
    saveJson(STORAGE_KEYS.customRules, next);
    setRuleModalOpen(false);
    setActiveSection('custom');
    notify(`Pricing rule "${nm}" saved.`);
  };

  return (
    <div className="pe-page-scope space-y-5 pe-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <Calculator size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black pe-text-main tracking-tight">Pricing Engine</h2>
            <p className="text-xs pe-text-muted mt-0.5">
              Configure pricing rules, travel costs, extra charges, discounts, and automated quotation calculations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={openSettingsModal}
            className="pe-surface-lavender border px-4 py-2.5 rounded-xl text-xs font-bold pe-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 transition cursor-pointer"
          >
            <Settings size={14} className="text-[#6C3BFF]" />
            <span>Pricing Settings</span>
          </button>

          <button
            type="button"
            onClick={() => openGenericRuleModal(null)}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Add Pricing Rule</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Total Pricing Rules',
            value: summaryStats.totalRules,
            sub: 'Configured across all categories',
            icon: Sliders,
            bg: 'bg-[#F1EDFF] text-[#6C3BFF]',
            num: 'text-[#172044]'
          },
          {
            label: 'Active Rules',
            value: summaryStats.activeRules,
            sub: 'Enabled for live calculations',
            icon: CheckCircle2,
            bg: 'bg-emerald-50 text-emerald-600',
            num: 'text-emerald-600'
          },
          {
            label: 'Travel Pricing Rules',
            value: summaryStats.travelRules,
            sub: `Base ${formatCurrencyLKR(pricingRules?.per_km_rate || 120)} / km`,
            icon: MapPin,
            bg: 'bg-blue-50 text-blue-600',
            num: 'text-blue-600'
          },
          {
            label: 'Additional Charges',
            value: summaryStats.extraCharges,
            sub: 'Crew, hours, drone & weekend fees',
            icon: Sparkles,
            bg: 'bg-amber-50 text-amber-600',
            num: 'text-amber-600'
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="pe-surface-white pe-card-shadow rounded-2xl border p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold pe-text-muted">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.bg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black mt-2.5 ${card.num}`}>{card.value}</div>
              <div className="text-[10px] pe-text-muted mt-0.5">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* ================= MAIN WORKSPACE: RULES + LIVE CALCULATOR ================= */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS: RULE CATEGORIES & TABLES */}
        <div className="xl:col-span-8 space-y-5">
          {/* 5. Pricing Rule Category Tabs */}
          <div className="pe-surface-white pe-card-shadow rounded-2xl border p-2 flex flex-wrap gap-1.5">
            {[
              { id: 'package', label: 'Package Pricing', icon: Package },
              { id: 'travel', label: 'Travel Pricing', icon: MapPin },
              { id: 'extra', label: 'Extra Charges', icon: Sparkles },
              { id: 'discounts', label: 'Discounts', icon: Percent },
              { id: 'custom', label: 'Custom Pricing Rules', icon: Sliders }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#6C3BFF] text-white shadow-sm'
                      : 'pe-text-muted hover:bg-[#F1EDFF] hover:text-[#6C3BFF]'
                  }`}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 6. PACKAGE PRICING TAB */}
          {activeSection === 'package' && (
            <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAE8FB] pb-4">
                <div>
                  <h3 className="text-sm font-black pe-text-main">Package Pricing Configuration</h3>
                  <p className="text-[11px] pe-text-muted">
                    Base prices sync directly with PostgreSQL Packages; duration, extra hour & weekend rules configure calculator rates.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                  <thead className="pe-surface-lavender border-b border-[#EAE8FB]">
                    <tr>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Package Name</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Base Price (LKR)</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Duration</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Additional Hour Price</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Status</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFFB]">
                    {packages.map((pkg) => {
                      const meta = getPkgMeta(pkg, pkgRuleMeta);
                      const isActive = pkg.is_active !== false;
                      return (
                        <tr key={pkg.package_id} className="hover:bg-[#F8F7FF] transition">
                          <td className="py-3.5 px-3">
                            <div className="font-bold pe-text-main">{pkg.name}</div>
                            <div className="text-[10px] text-[#6C3BFF] font-semibold">
                              {pkg.category} · Weekend +{meta.weekendSurchargePct}%
                            </div>
                          </td>
                          <td className="py-3.5 px-3 font-black pe-text-main font-mono">
                            {formatCurrencyLKR(pkg.price)}
                          </td>
                          <td className="py-3.5 px-3 pe-text-muted">{meta.duration}</td>
                          <td className="py-3.5 px-3 font-semibold pe-text-main font-mono">
                            {formatCurrencyLKR(meta.addHourPrice)} / hr
                          </td>
                          <td className="py-3.5 px-3">
                            <button
                              type="button"
                              onClick={() => handleTogglePkgActive(pkg)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-slate-100 border-slate-200 text-slate-600'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                              {isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="py-3.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => openPkgRuleEdit(pkg)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F1EDFF] hover:bg-[#E4DBFF] text-[#6C3BFF] text-[11px] font-bold cursor-pointer"
                            >
                              <Edit3 size={13} /> Configure
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. TRAVEL PRICING ENGINE TAB */}
          {activeSection === 'travel' && (
            <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
                <div>
                  <h3 className="text-sm font-black pe-text-main">Travel Pricing Engine</h3>
                  <p className="text-[11px] pe-text-muted">
                    Studio Origin: <strong>{pricingRules?.studio_address || 'Colombo 03'}</strong> · Free Radius:{' '}
                    <strong>{pricingRules?.free_travel_radius_km ?? 20} km</strong> · Global Rate:{' '}
                    <strong>{formatCurrencyLKR(pricingRules?.per_km_rate ?? 120)}/km</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddTravel}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer w-fit"
                >
                  <Plus size={14} /> Add Travel Rule
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[740px]">
                  <thead className="pe-surface-lavender border-b border-[#EAE8FB]">
                    <tr>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Location / Zone</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Distance</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Price per KM</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Minimum Charge</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Total Travel Charge</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Status</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFFB]">
                    {travelRules.map((tr) => (
                      <tr key={tr.id} className="hover:bg-[#F8F7FF] transition">
                        <td className="py-3.5 px-3">
                          <div className="font-bold pe-text-main">{tr.location}</div>
                          <div className="text-[10px] text-[#6C3BFF] font-semibold">
                            {tr.method} {tr.roundTrip ? '· Round Trip' : '· One-Way'}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono pe-text-main">{tr.distanceKm} km</td>
                        <td className="py-3.5 px-3 font-mono pe-text-muted">{formatCurrencyLKR(tr.pricePerKm)}</td>
                        <td className="py-3.5 px-3 font-mono pe-text-muted">{formatCurrencyLKR(tr.minCharge)}</td>
                        <td className="py-3.5 px-3 font-black text-[#6C3BFF] font-mono">
                          {formatCurrencyLKR(computeTravelCharge({ ...tr, isActive: true }))}
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => {
                              const next = travelRules.map((x) =>
                                x.id === tr.id ? { ...x, isActive: !x.isActive } : x
                              );
                              setTravelRules(next);
                              saveJson(STORAGE_KEYS.travelRules, next);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                              tr.isActive
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-100 border-slate-200 text-slate-600'
                            }`}
                          >
                            {tr.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditTravel(tr)}
                            className="p-1.5 rounded-lg pe-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = travelRules.filter((x) => x.id !== tr.id);
                              setTravelRules(next);
                              saveJson(STORAGE_KEYS.travelRules, next);
                              notify(`Travel rule "${tr.location}" deleted.`);
                            }}
                            className="p-1.5 rounded-lg pe-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. EXTRA CHARGES CONFIGURATION TAB */}
          {activeSection === 'extra' && (
            <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
                <div>
                  <h3 className="text-sm font-black pe-text-main">Extra Charges Configuration</h3>
                  <p className="text-[11px] pe-text-muted">
                    Configure extra hours, additional crew, drone, editing, albums & weekend surcharges
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddCharge}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer w-fit"
                >
                  <Plus size={14} /> Add Extra Charge
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                  <thead className="pe-surface-lavender border-b border-[#EAE8FB]">
                    <tr>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Charge Name</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Pricing Type</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Price (LKR / %)</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Description</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Status</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFFB]">
                    {extraCharges.map((ch) => (
                      <tr key={ch.id} className="hover:bg-[#F8F7FF] transition">
                        <td className="py-3.5 px-3 font-bold pe-text-main">{ch.name}</td>
                        <td className="py-3.5 px-3">
                          <span className="px-2.5 py-1 rounded-lg bg-[#F1EDFF] text-[#6C3BFF] text-[10px] font-bold">
                            {ch.pricingType}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-black font-mono pe-text-main">
                          {ch.pricingType === 'Percentage' ? `${ch.price}%` : formatCurrencyLKR(ch.price)}
                        </td>
                        <td className="py-3.5 px-3 pe-text-muted max-w-[220px] truncate">{ch.description}</td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => {
                              const next = extraCharges.map((x) =>
                                x.id === ch.id ? { ...x, isActive: !x.isActive } : x
                              );
                              setExtraCharges(next);
                              saveJson(STORAGE_KEYS.extraCharges, next);
                            }}
                            className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                              ch.isActive
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-100 border-slate-200 text-slate-600'
                            }`}
                          >
                            {ch.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditCharge(ch)}
                            className="p-1.5 rounded-lg pe-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = extraCharges.filter((x) => x.id !== ch.id);
                              setExtraCharges(next);
                              saveJson(STORAGE_KEYS.extraCharges, next);
                              notify(`Extra charge "${ch.name}" deleted.`);
                            }}
                            className="p-1.5 rounded-lg pe-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 9. DISCOUNT MANAGEMENT TAB */}
          {activeSection === 'discounts' && (
            <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
                <div>
                  <h3 className="text-sm font-black pe-text-main">Discount Management</h3>
                  <p className="text-[11px] pe-text-muted">
                    Configure seasonal, early-bird & package discounts with validity dates
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddDiscount}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer w-fit"
                >
                  <Plus size={14} /> Add Discount Rule
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[740px]">
                  <thead className="pe-surface-lavender border-b border-[#EAE8FB]">
                    <tr>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Discount Name</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Type / Mode</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Value</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Min Booking</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Validity</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Status</th>
                      <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFFB]">
                    {discounts.map((d) => (
                      <tr key={d.id} className="hover:bg-[#F8F7FF] transition">
                        <td className="py-3.5 px-3">
                          <div className="font-bold pe-text-main">{d.name}</div>
                          <div className="text-[10px] pe-text-muted truncate max-w-[180px]">
                            {d.applicablePackages}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-[#F1EDFF] text-[#6C3BFF] text-[10px] font-bold">
                            {d.discountType} · {d.mode}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-black text-emerald-600 font-mono">
                          {d.mode === 'Percentage' ? `${d.value}%` : formatCurrencyLKR(d.value)}
                        </td>
                        <td className="py-3.5 px-3 font-mono pe-text-muted">
                          {formatCurrencyLKR(d.minBookingAmount)}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-[11px] pe-text-muted">
                          {d.validFrom} → {d.validUntil}
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => {
                              const next = discounts.map((x) =>
                                x.id === d.id ? { ...x, isActive: !x.isActive } : x
                              );
                              setDiscounts(next);
                              saveJson(STORAGE_KEYS.discounts, next);
                            }}
                            className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                              d.isActive
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-100 border-slate-200 text-slate-600'
                            }`}
                          >
                            {d.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditDiscount(d)}
                            className="p-1.5 rounded-lg pe-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = discounts.filter((x) => x.id !== d.id);
                              setDiscounts(next);
                              saveJson(STORAGE_KEYS.discounts, next);
                              notify(`Discount "${d.name}" deleted.`);
                            }}
                            className="p-1.5 rounded-lg pe-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5/12. CUSTOM PRICING RULES TAB */}
          {activeSection === 'custom' && (
            <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
                <div>
                  <h3 className="text-sm font-black pe-text-main">Custom Pricing Rules</h3>
                  <p className="text-[11px] pe-text-muted">
                    Priority-ordered studio surcharges, seasonal adjustments, and package-specific rules
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openGenericRuleModal(null)}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer w-fit"
                >
                  <Plus size={14} /> Add Custom Rule
                </button>
              </div>

              {customRules.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Sliders size={26} className="mx-auto text-[#C4B5FD]" />
                  <p className="text-xs font-bold pe-text-main">No custom pricing rules yet</p>
                  <p className="text-[11px] pe-text-muted">
                    Click &quot;+ Add Pricing Rule&quot; to create priority-based studio pricing rules.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                    <thead className="pe-surface-lavender border-b border-[#EAE8FB]">
                      <tr>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Rule Name</th>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Type</th>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Value</th>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Applicable To</th>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Priority</th>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted">Status</th>
                        <th className="py-3 px-3 text-[11px] font-bold uppercase pe-text-muted text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EFFB]">
                      {customRules
                        .slice()
                        .sort((a, b) => (a.priority || 1) - (b.priority || 1))
                        .map((rule) => (
                          <tr key={rule.id} className="hover:bg-[#F8F7FF] transition">
                            <td className="py-3.5 px-3">
                              <div className="font-bold pe-text-main">{rule.name}</div>
                              <div className="text-[10px] pe-text-muted">{rule.description}</div>
                            </td>
                            <td className="py-3.5 px-3">{rule.pricingType}</td>
                            <td className="py-3.5 px-3 font-bold font-mono text-[#6C3BFF]">
                              {rule.pricingType === 'Percentage'
                                ? `${rule.percentage}%`
                                : formatCurrencyLKR(rule.amount)}
                            </td>
                            <td className="py-3.5 px-3 pe-text-muted">{rule.applicablePackage}</td>
                            <td className="py-3.5 px-3 font-mono font-bold">#{rule.priority}</td>
                            <td className="py-3.5 px-3">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = customRules.map((r) =>
                                    r.id === rule.id ? { ...r, isActive: !r.isActive } : r
                                  );
                                  setCustomRules(next);
                                  saveJson(STORAGE_KEYS.customRules, next);
                                }}
                                className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                                  rule.isActive
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                    : 'bg-slate-100 border-slate-200 text-slate-600'
                                }`}
                              >
                                {rule.isActive ? 'Active' : 'Inactive'}
                              </button>
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => openGenericRuleModal(rule)}
                                className="p-1.5 rounded-lg pe-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = customRules.filter((r) => r.id !== rule.id);
                                  setCustomRules(next);
                                  saveJson(STORAGE_KEYS.customRules, next);
                                  notify(`Rule "${rule.name}" deleted.`);
                                }}
                                className="p-1.5 rounded-lg pe-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT 4 COLS: 10 & 11. AUTOMATED PRICING CALCULATOR & BREAKDOWN UI */}
        <div className="xl:col-span-4 space-y-4">
          <div className="pe-surface-white pe-card-shadow rounded-3xl border p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] flex items-center justify-center">
                  <Calculator size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-black pe-text-main">Automated Pricing Calculator</h3>
                  <p className="text-[10px] pe-text-muted">Real-time LKR quotation estimator</p>
                </div>
              </div>
              {breakdown.isWeekend && (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                  Weekend
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">Select Package</label>
                <select
                  value={calcState.packageId}
                  onChange={(e) => setCalcState({ ...calcState, packageId: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2 text-xs font-semibold"
                >
                  {packages.map((p) => (
                    <option key={p.package_id} value={p.package_id}>
                      {p.name} ({formatCurrencyLKR(p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Event Category</label>
                  <select
                    value={calcState.eventCategory}
                    onChange={(e) => setCalcState({ ...calcState, eventCategory: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Event Date</label>
                  <input
                    type="date"
                    value={calcState.eventDate}
                    onChange={(e) => setCalcState({ ...calcState, eventDate: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold pe-text-main mb-1 flex items-center gap-1">
                    <Clock size={10} /> Hrs
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={calcState.eventDurationHrs}
                    onChange={(e) => setCalcState({ ...calcState, eventDurationHrs: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold pe-text-main mb-1">+ Extra Hrs</label>
                  <input
                    type="number"
                    min="0"
                    value={calcState.additionalHours}
                    onChange={(e) => setCalcState({ ...calcState, additionalHours: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold pe-text-main mb-1 flex items-center gap-1">
                    <Users2 size={10} /> + Crew
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={calcState.additionalCrew}
                    onChange={(e) => setCalcState({ ...calcState, additionalCrew: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Travel Rule / Zone</label>
                  <select
                    value={calcState.travelRuleId}
                    onChange={(e) => setCalcState({ ...calcState, travelRuleId: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs"
                  >
                    <option value="custom">Custom Distance (KM)</option>
                    {travelRules
                      .filter((t) => t.isActive)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.location}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Distance (KM)</label>
                  <input
                    type="number"
                    min="0"
                    disabled={calcState.travelRuleId !== 'custom'}
                    value={calcState.distanceKm}
                    onChange={(e) => setCalcState({ ...calcState, distanceKm: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs font-mono disabled:opacity-50"
                  />
                </div>
              </div>

              {calcState.travelRuleId === 'custom' && (
                <div className="flex items-center justify-between gap-2 pe-surface-lavender border rounded-xl px-3 py-2">
                  <select
                    value={calcState.travelMethod}
                    onChange={(e) => setCalcState({ ...calcState, travelMethod: e.target.value })}
                    className="bg-transparent text-[11px] font-semibold pe-text-main focus:outline-none"
                  >
                    {TRAVEL_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold pe-text-main cursor-pointer">
                    <input
                      type="checkbox"
                      checked={calcState.roundTrip}
                      onChange={(e) => setCalcState({ ...calcState, roundTrip: e.target.checked })}
                      className="accent-[#6C3BFF]"
                    />
                    Round Trip
                  </label>
                </div>
              )}

              {/* Add-ons multi-select chips */}
              {services.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1.5">
                    Selected Add-ons (Database Services)
                  </label>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {services.map((srv) => {
                      const active = calcState.selectedAddonIds.includes(srv.addon_id);
                      return (
                        <button
                          key={srv.addon_id}
                          type="button"
                          onClick={() =>
                            setCalcState((prev) => ({
                              ...prev,
                              selectedAddonIds: active
                                ? prev.selectedAddonIds.filter((id) => id !== srv.addon_id)
                                : [...prev.selectedAddonIds, srv.addon_id]
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[10px] font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]'
                              : 'pe-surface-lavender pe-text-main border-[#E2E0F5]'
                          }`}
                        >
                          {srv.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 items-end">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Apply Discount</label>
                  <select
                    value={calcState.discountId}
                    onChange={(e) => setCalcState({ ...calcState, discountId: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2 text-xs"
                  >
                    <option value="none">No Discount</option>
                    {discounts
                      .filter((d) => d.isActive)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.mode === 'Percentage' ? `${d.value}%` : formatCurrencyLKR(d.value)})
                        </option>
                      ))}
                  </select>
                </div>
                <label className="pe-surface-lavender border rounded-xl px-3 py-2 flex items-center justify-between text-[11px] font-semibold pe-text-main cursor-pointer">
                  <span>VAT ({pricingRules?.tax_percent ?? 18}%)</span>
                  <input
                    type="checkbox"
                    checked={calcState.includeTax}
                    onChange={(e) => setCalcState({ ...calcState, includeTax: e.target.checked })}
                    className="accent-[#6C3BFF]"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCalcPulse(true);
                  setTimeout(() => setCalcPulse(false), 300);
                  notify(`Calculated Final Total: ${formatCurrencyLKR(breakdown.finalTotal)}`);
                }}
                className="w-full py-2.5 bg-[#6C3BFF] hover:bg-[#5826ea] text-white rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={13} className={calcPulse ? 'animate-spin' : ''} />
                <span>Calculate Price</span>
              </button>
            </div>
          </div>

          {/* 11. PRICING BREAKDOWN CARD */}
          <div
            className={`pe-surface-white pe-card-shadow rounded-3xl border p-5 space-y-3 transition ${
              calcPulse ? 'ring-2 ring-[#6C3BFF]' : ''
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-2.5">
              <span className="text-xs font-black uppercase tracking-wide text-[#6C3BFF]">
                Pricing Breakdown
              </span>
              <span className="text-[10px] font-semibold pe-text-muted truncate max-w-[160px]">
                {breakdown.selectedPkgName}
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {[
                ['Package Price', formatCurrencyLKR(breakdown.packagePrice), 'pe-text-main'],
                ['Additional Hours', formatCurrencyLKR(breakdown.additionalHoursCost), 'pe-text-main'],
                ['Additional Crew', formatCurrencyLKR(breakdown.additionalCrewCost), 'pe-text-main'],
                ['Add-ons', formatCurrencyLKR(breakdown.addonsCost), 'pe-text-main'],
                ['Travel Charges', formatCurrencyLKR(breakdown.travelCost), 'pe-text-main'],
                ['Special Charges', formatCurrencyLKR(breakdown.specialCharges), 'pe-text-main'],
                [
                  'Discount',
                  breakdown.discountAmount > 0
                    ? `-${formatCurrencyLKR(breakdown.discountAmount)}`
                    : 'LKR 0',
                  'text-emerald-600'
                ]
              ].map(([label, val, cls]) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="pe-text-muted">{label}</span>
                  <span className={`font-bold font-mono ${cls}`}>{val}</span>
                </div>
              ))}

              <div className="border-t border-dashed border-[#E2E0F5] pt-2 flex items-center justify-between">
                <span className="font-semibold pe-text-muted">Subtotal</span>
                <span className="font-bold font-mono pe-text-main">
                  {formatCurrencyLKR(breakdown.subtotal)}
                </span>
              </div>

              {calcState.includeTax && (
                <div className="flex items-center justify-between">
                  <span className="pe-text-muted">VAT / SSCL ({breakdown.taxPct}%)</span>
                  <span className="font-bold font-mono pe-text-main">
                    {formatCurrencyLKR(breakdown.taxAmount)}
                  </span>
                </div>
              )}
            </div>

            <div className="pe-surface-tint rounded-2xl p-3.5 flex items-center justify-between">
              <span className="text-xs font-black uppercase">Final Total</span>
              <span className="text-lg font-black font-mono">
                {formatCurrencyLKR(breakdown.finalTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= PRICING SETTINGS MODAL (POSTGRESQL) ================= */}
      {settingsOpen && settingsForm && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="pe-surface-white border rounded-3xl w-full max-w-lg p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <div>
                <h3 className="text-sm font-black pe-text-main">Global Studio Pricing Settings</h3>
                <p className="text-[11px] pe-text-muted">
                  Saved directly to PostgreSQL pricing_rules table (used by Automated Quotations)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="pe-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveGlobalSettings} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">
                  Studio / Business Location
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.studio_address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, studio_address: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Free Travel Distance (KM)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={settingsForm.free_travel_radius_km}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, free_travel_radius_km: e.target.value })
                    }
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Price per KM (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={settingsForm.per_km_rate}
                    onChange={(e) => setSettingsForm({ ...settingsForm, per_km_rate: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Outstation Stay Fee (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={settingsForm.outstation_stay_fee}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, outstation_stay_fee: e.target.value })
                    }
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Tax / VAT (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={settingsForm.tax_percent}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tax_percent: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="pe-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold pe-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= PACKAGE RULE EDIT MODAL ================= */}
      {pkgEditTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPkgEditTarget(null)}
        >
          <div
            className="pe-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <div>
                <h3 className="text-sm font-black pe-text-main">Configure Package Pricing</h3>
                <p className="text-[11px] pe-text-muted">{pkgEditTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPkgEditTarget(null)}
                className="pe-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePkgRule} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Package Base Price (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={pkgEditForm.price}
                    onChange={(e) => setPkgEditForm({ ...pkgEditForm, price: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Package Duration
                  </label>
                  <input
                    type="text"
                    value={pkgEditForm.duration}
                    onChange={(e) => setPkgEditForm({ ...pkgEditForm, duration: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Additional Hour Rate (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgEditForm.addHourPrice}
                    onChange={(e) => setPkgEditForm({ ...pkgEditForm, addHourPrice: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Additional Crew Rate (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgEditForm.addCrewCharge}
                    onChange={(e) => setPkgEditForm({ ...pkgEditForm, addCrewCharge: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Weekend Pricing (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={pkgEditForm.weekendSurchargePct}
                    onChange={(e) =>
                      setPkgEditForm({ ...pkgEditForm, weekendSurchargePct: e.target.value })
                    }
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Special Event Charge (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgEditForm.specialEventSurcharge}
                    onChange={(e) =>
                      setPkgEditForm({ ...pkgEditForm, specialEventSurcharge: e.target.value })
                    }
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPkgEditTarget(null)}
                  className="pe-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold pe-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Package Pricing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= TRAVEL RULE MODAL ================= */}
      {travelModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTravelModalOpen(false)}
        >
          <div
            className="pe-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black pe-text-main">
                {editingTravelId ? 'Edit Travel Rule' : 'Add Travel Rule'}
              </h3>
              <button
                type="button"
                onClick={() => setTravelModalOpen(false)}
                className="pe-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTravel} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">
                  Destination Location / Zone *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bentota / Galle"
                  value={travelForm.location}
                  onChange={(e) => setTravelForm({ ...travelForm, location: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Travel Pricing Method
                  </label>
                  <select
                    value={travelForm.method}
                    onChange={(e) => setTravelForm({ ...travelForm, method: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {TRAVEL_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Distance (KM)</label>
                  <input
                    type="number"
                    min="0"
                    value={travelForm.distanceKm}
                    onChange={(e) => setTravelForm({ ...travelForm, distanceKm: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Price per KM (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={travelForm.pricePerKm}
                    onChange={(e) => setTravelForm({ ...travelForm, pricePerKm: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Free Travel Distance (KM)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={travelForm.freeDistanceKm}
                    onChange={(e) => setTravelForm({ ...travelForm, freeDistanceKm: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Minimum Charge (LKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={travelForm.minCharge}
                    onChange={(e) => setTravelForm({ ...travelForm, minCharge: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                {travelForm.method === 'Fixed Location Price' && (
                  <div>
                    <label className="block text-[11px] font-bold pe-text-main mb-1">
                      Fixed Location Price (LKR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={travelForm.fixedPrice}
                      onChange={(e) => setTravelForm({ ...travelForm, fixedPrice: e.target.value })}
                      className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                    />
                  </div>
                )}
              </div>

              <label className="pe-surface-lavender border rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold pe-text-main cursor-pointer">
                <span>Round Trip Calculation (2x distance)</span>
                <input
                  type="checkbox"
                  checked={travelForm.roundTrip}
                  onChange={(e) => setTravelForm({ ...travelForm, roundTrip: e.target.checked })}
                  className="accent-[#6C3BFF]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTravelModalOpen(false)}
                  className="pe-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold pe-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Travel Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EXTRA CHARGE MODAL ================= */}
      {chargeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setChargeModalOpen(false)}
        >
          <div
            className="pe-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black pe-text-main">
                {editingChargeId ? 'Edit Extra Charge' : 'Add Extra Charge'}
              </h3>
              <button
                type="button"
                onClick={() => setChargeModalOpen(false)}
                className="pe-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCharge} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">Charge Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Same-Day Delivery"
                  value={chargeForm.name}
                  onChange={(e) => setChargeForm({ ...chargeForm, name: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Pricing Type</label>
                  <select
                    value={chargeForm.pricingType}
                    onChange={(e) => setChargeForm({ ...chargeForm, pricingType: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {PRICING_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    {chargeForm.pricingType === 'Percentage' ? 'Percentage (%)' : 'Price (LKR)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={chargeForm.price}
                    onChange={(e) => setChargeForm({ ...chargeForm, price: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">Description</label>
                <textarea
                  rows={2}
                  value={chargeForm.description}
                  onChange={(e) => setChargeForm({ ...chargeForm, description: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChargeModalOpen(false)}
                  className="pe-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold pe-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Charge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= DISCOUNT MODAL ================= */}
      {discountModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDiscountModalOpen(false)}
        >
          <div
            className="pe-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black pe-text-main">
                {editingDiscountId ? 'Edit Discount Rule' : 'Add Discount Rule'}
              </h3>
              <button
                type="button"
                onClick={() => setDiscountModalOpen(false)}
                className="pe-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveDiscount} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">Discount Name *</label>
                <input
                  type="text"
                  required
                  value={discountForm.name}
                  onChange={(e) => setDiscountForm({ ...discountForm, name: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Discount Type</label>
                  <input
                    type="text"
                    value={discountForm.discountType}
                    onChange={(e) => setDiscountForm({ ...discountForm, discountType: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Mode</label>
                  <select
                    value={discountForm.mode}
                    onChange={(e) => setDiscountForm({ ...discountForm, mode: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    <option value="Percentage">Percentage (%)</option>
                    <option value="Fixed">Fixed Amount (LKR)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    {discountForm.mode === 'Percentage' ? 'Percentage (%)' : 'Discount Amount (LKR)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={discountForm.value}
                    onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Min Booking Amount
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={discountForm.minBookingAmount}
                    onChange={(e) =>
                      setDiscountForm({ ...discountForm, minBookingAmount: e.target.value })
                    }
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Valid From</label>
                  <input
                    type="date"
                    value={discountForm.validFrom}
                    onChange={(e) => setDiscountForm({ ...discountForm, validFrom: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Valid Until</label>
                  <input
                    type="date"
                    value={discountForm.validUntil}
                    onChange={(e) => setDiscountForm({ ...discountForm, validUntil: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">
                  Applicable Packages
                </label>
                <input
                  type="text"
                  value={discountForm.applicablePackages}
                  onChange={(e) =>
                    setDiscountForm({ ...discountForm, applicablePackages: e.target.value })
                  }
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDiscountModalOpen(false)}
                  className="pe-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold pe-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Save Discount
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= 12. ADD / EDIT PRICING RULE MODAL ================= */}
      {ruleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRuleModalOpen(false)}
        >
          <div
            className="pe-surface-white border rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 pe-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <div>
                <h3 className="text-base font-black pe-text-main">
                  {editingRuleId ? 'Edit Pricing Rule' : 'Add Pricing Rule'}
                </h3>
                <p className="text-[11px] pe-text-muted">
                  Configure rule priority, pricing type, package scope & validity dates
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRuleModalOpen(false)}
                className="pe-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveGenericRule} className="p-6 space-y-4">
              {ruleError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} />
                  <span>{ruleError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Rule Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Peak December Surcharge"
                    value={ruleForm.name}
                    onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Rule Category</label>
                  <select
                    value={ruleForm.category}
                    onChange={(e) => setRuleForm({ ...ruleForm, category: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {RULE_CATEGORIES.map((rc) => (
                      <option key={rc} value={rc}>
                        {rc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Pricing Type</label>
                  <select
                    value={ruleForm.pricingType}
                    onChange={(e) => setRuleForm({ ...ruleForm, pricingType: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {PRICING_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Amount (LKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={ruleForm.amount}
                    onChange={(e) => setRuleForm({ ...ruleForm, amount: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Percentage (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={ruleForm.percentage}
                    onChange={(e) => setRuleForm({ ...ruleForm, percentage: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Applicable Package
                  </label>
                  <select
                    value={ruleForm.applicablePackage}
                    onChange={(e) => setRuleForm({ ...ruleForm, applicablePackage: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    <option value="All Packages">All Packages</option>
                    {packages.map((p) => (
                      <option key={p.package_id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">
                    Applicable Service
                  </label>
                  <select
                    value={ruleForm.applicableService}
                    onChange={(e) => setRuleForm({ ...ruleForm, applicableService: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    <option value="All Services">All Services</option>
                    {services.map((s) => (
                      <option key={s.addon_id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Start Date</label>
                  <input
                    type="date"
                    value={ruleForm.startDate}
                    onChange={(e) => setRuleForm({ ...ruleForm, startDate: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">End Date</label>
                  <input
                    type="date"
                    value={ruleForm.endDate}
                    onChange={(e) => setRuleForm({ ...ruleForm, endDate: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold pe-text-main mb-1">Rule Priority</label>
                  <input
                    type="number"
                    min="1"
                    value={ruleForm.priority}
                    onChange={(e) => setRuleForm({ ...ruleForm, priority: e.target.value })}
                    className="pe-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold pe-text-main mb-1">Description</label>
                <textarea
                  rows={2}
                  value={ruleForm.description}
                  onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })}
                  className="pe-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex items-center justify-between pe-surface-lavender border rounded-xl px-4 py-2.5">
                <span className="text-xs font-bold pe-text-main">Rule Status (Active)</span>
                <button
                  type="button"
                  onClick={() => setRuleForm({ ...ruleForm, isActive: !ruleForm.isActive })}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                    ruleForm.isActive ? 'bg-[#6C3BFF]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      ruleForm.isActive ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => setRuleModalOpen(false)}
                  className="pe-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold pe-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 cursor-pointer"
                >
                  Save Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
