import React, { useState, useMemo } from 'react';
import {
  Package,
  Layers,
  Sparkles,
  Plus,
  Search,
  Filter,
  Edit3,
  Trash2,
  Eye,
  X,
  Clock,
  Users2,
  Camera,
  CheckCircle2,
  XCircle,
  Upload,
  RotateCcw,
  Tag,
  AlertTriangle,
  SlidersHorizontal
} from 'lucide-react';
import api from '../services/api';
import './ServicesPackagesPage.css';

const PKG_META_STORAGE_KEY = 'studio_pkg_meta_v1';
const SRV_META_STORAGE_KEY = 'studio_srv_meta_v1';
const CAT_STORAGE_KEY = 'studio_sp_categories_v1';

const DEFAULT_CATEGORIES = [
  'Wedding',
  'Photography',
  'Videography',
  'Combo',
  'Drone',
  'Live',
  'Album',
  'Engagement',
  'Birthday',
  'Corporate',
  'Event',
  'Add-on'
];

const PRICING_TYPES = ['Fixed Price', 'Hourly Price', 'Custom Price'];

const loadStoredJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const saveStoredJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

/** Derive clean UI metadata for a DB Package if extended fields haven't been customized yet. */
const derivePackageMeta = (pkg, storedMeta) => {
  const saved = storedMeta[pkg.package_id] || {};
  const desc = `${pkg.description || ''} ${pkg.included_services || ''}`.toLowerCase();

  let defaultDuration = 'Full Day (12 hrs)';
  if (desc.includes('2-day') || desc.includes('2 day')) defaultDuration = '2 Days Coverage';
  else if (desc.includes('6 hr') || desc.includes('pre-shoot')) defaultDuration = '6 Hours';

  let defaultPhotographers = 1;
  if (desc.includes('2 photographer')) defaultPhotographers = 2;
  else if (desc.includes('vip crew') || desc.includes('all-inclusive')) defaultPhotographers = 3;

  let defaultVideographers = 0;
  if (desc.includes('2 cinematographer')) defaultVideographers = 2;
  else if (desc.includes('cinematic') || desc.includes('video') || desc.includes('drone')) {
    defaultVideographers = 1;
  }

  return {
    duration: saved.duration || defaultDuration,
    photographers: saved.photographers ?? defaultPhotographers,
    videographers: saved.videographers ?? defaultVideographers,
    deliverables: saved.deliverables || pkg.included_services || 'Edited High-Res Gallery & USB',
    specialFeatures: saved.specialFeatures || pkg.description || 'Priority Color Grading & Studio Support',
    imageUrl: saved.imageUrl || ''
  };
};

/** Classify whether a ServiceAddon row is a Core Service or an Add-on Service cleanly. */
const deriveServiceMeta = (srv, storedMeta) => {
  const saved = storedMeta[srv.addon_id] || {};
  const cat = (srv.category || '').toLowerCase();
  const name = (srv.name || '').toLowerCase();

  const looksLikeAddon =
    cat === 'add-on' ||
    cat === 'addon' ||
    cat === 'drone' ||
    cat === 'album' ||
    cat === 'live' ||
    name.includes('additional') ||
    name.includes('extra') ||
    name.includes('same-day') ||
    name.includes('drone') ||
    name.includes('album');

  return {
    kind: saved.kind || (looksLikeAddon ? 'addon' : 'service'),
    pricingType: saved.pricingType || (name.includes('hour') ? 'Hourly Price' : 'Fixed Price'),
    duration: saved.duration || (name.includes('hour') ? 'Per Hour' : 'Per Event'),
    imageUrl: saved.imageUrl || ''
  };
};

const splitPhotographyVideoServices = (includedText) => {
  const items = String(includedText || '')
    .split(/[,|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const videoKeywords = ['video', 'cinematic', 'cinema', 'reel', 'film', 'drone', 'live', 'stream'];
  const photography = [];
  const videography = [];
  items.forEach((item) => {
    const lower = item.toLowerCase();
    if (videoKeywords.some((k) => lower.includes(k))) {
      videography.push(item);
    } else {
      photography.push(item);
    }
  });
  return { photography, videography };
};

const matchPriceRange = (price, range) => {
  const p = Number(price) || 0;
  switch (range) {
    case 'under_50k':
      return p < 50000;
    case '50k_150k':
      return p >= 50000 && p <= 150000;
    case '150k_350k':
      return p > 150000 && p <= 350000;
    case 'above_350k':
      return p > 350000;
    default:
      return true;
  }
};

const filterServiceList = (list, searchTerm, categoryFilter, statusFilter, priceFilter) => {
  const q = searchTerm.trim().toLowerCase();
  return list.filter((s) => {
    if (q) {
      const hay = `${s.name} ${s.description || ''} ${s.category || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
    if (statusFilter === 'Active' && s.is_active === false) return false;
    if (statusFilter === 'Inactive' && s.is_active !== false) return false;
    if (!matchPriceRange(s.unit_price, priceFilter)) return false;
    return true;
  });
};

export default function ServicesPackagesPage({
  packages = [],
  services = [],
  formatLKR,
  notify,
  loadAllData
}) {
  // Extended client metadata (for fields not in PostgreSQL Package/ServiceAddon schemas)
  const [pkgMetaMap, setPkgMetaMap] = useState(() => loadStoredJson(PKG_META_STORAGE_KEY, {}));
  const [srvMetaMap, setSrvMetaMap] = useState(() => loadStoredJson(SRV_META_STORAGE_KEY, {}));
  const [customCategories, setCustomCategories] = useState(() =>
    loadStoredJson(CAT_STORAGE_KEY, DEFAULT_CATEGORIES)
  );

  // Navigation & Filters
  const [activeSection, setActiveSection] = useState('all'); // 'all' | 'packages' | 'services' | 'addons'
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priceFilter, setPriceFilter] = useState('All');

  // Package Modal state
  const [pkgModalMode, setPkgModalMode] = useState(null); // null | 'add' | 'edit'
  const [editingPkgId, setEditingPkgId] = useState(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    category: 'Wedding',
    description: '',
    price: 0,
    duration: 'Full Day (12 hrs)',
    includedText: '',
    selectedServiceNames: [],
    photographers: 2,
    videographers: 1,
    deliverables: '',
    specialFeatures: '',
    imageUrl: '',
    is_active: true
  });
  const [pkgError, setPkgError] = useState('');
  const [pkgDetailItem, setPkgDetailItem] = useState(null);

  // Service / Add-on Modal state
  const [srvModalMode, setSrvModalMode] = useState(null); // null | 'add' | 'edit'
  const [editingSrvId, setEditingSrvId] = useState(null);
  const [srvForm, setSrvForm] = useState({
    name: '',
    category: 'Photography',
    description: '',
    kind: 'service', // 'service' | 'addon'
    pricingType: 'Fixed Price',
    unit_price: 0,
    duration: 'Per Event',
    imageUrl: '',
    is_active: true
  });
  const [srvError, setSrvError] = useState('');

  // Manage Categories modal
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'package'|'service', id, name }
  const [saving, setSaving] = useState(false);

  // Enrich DB rows with metadata
  const enrichedPackages = useMemo(
    () =>
      packages.map((p) => ({
        ...p,
        meta: derivePackageMeta(p, pkgMetaMap)
      })),
    [packages, pkgMetaMap]
  );

  const enrichedServicesAll = useMemo(
    () =>
      services.map((s) => ({
        ...s,
        meta: deriveServiceMeta(s, srvMetaMap)
      })),
    [services, srvMetaMap]
  );

  const coreServices = useMemo(
    () => enrichedServicesAll.filter((s) => s.meta.kind === 'service'),
    [enrichedServicesAll]
  );

  const addonServices = useMemo(
    () => enrichedServicesAll.filter((s) => s.meta.kind === 'addon'),
    [enrichedServicesAll]
  );

  // Summary counts
  const summaryStats = useMemo(
    () => ({
      totalPackages: packages.length,
      activePackages: packages.filter((p) => p.is_active !== false).length,
      totalServices: coreServices.length,
      addonServices: addonServices.length
    }),
    [packages, coreServices.length, addonServices.length]
  );

  // Dynamic category list combining DB categories + custom categories
  const allCategories = useMemo(() => {
    const set = new Set(customCategories);
    packages.forEach((p) => p.category && set.add(p.category));
    services.forEach((s) => s.category && set.add(s.category));
    return Array.from(set);
  }, [customCategories, packages, services]);

  // Apply Search + Filters
  const filteredPackages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return enrichedPackages.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.description || ''} ${p.included_services || ''} ${p.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (statusFilter === 'Active' && p.is_active === false) return false;
      if (statusFilter === 'Inactive' && p.is_active !== false) return false;
      if (!matchPriceRange(p.price, priceFilter)) return false;
      return true;
    });
  }, [enrichedPackages, searchTerm, categoryFilter, statusFilter, priceFilter]);

  const filteredCoreServices = useMemo(
    () => filterServiceList(coreServices, searchTerm, categoryFilter, statusFilter, priceFilter),
    [coreServices, searchTerm, categoryFilter, statusFilter, priceFilter]
  );

  const filteredAddonServices = useMemo(
    () => filterServiceList(addonServices, searchTerm, categoryFilter, statusFilter, priceFilter),
    [addonServices, searchTerm, categoryFilter, statusFilter, priceFilter]
  );

  const hasFilters = Boolean(
    searchTerm || categoryFilter !== 'All' || statusFilter !== 'All' || priceFilter !== 'All'
  );

  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setPriceFilter('All');
  };

  // Image upload helper (Data URL)
  const handleImageFileUpload = (file, onLoaded) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Please pick an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onLoaded(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  // ---------------- PACKAGE HANDLERS ----------------
  const openAddPackage = () => {
    setPkgModalMode('add');
    setEditingPkgId(null);
    setPkgForm({
      name: '',
      category: 'Wedding',
      description: '',
      price: 150000,
      duration: 'Full Day (12 hrs)',
      includedText: '',
      selectedServiceNames: [],
      photographers: 2,
      videographers: 1,
      deliverables: 'Retouched Online Gallery, USB Box & Print Album',
      specialFeatures: 'Dedicated Lead Photographer & Color Grading',
      imageUrl: '',
      is_active: true
    });
    setPkgError('');
  };

  const openEditPackage = (pkg) => {
    const existingNames = String(pkg.included_services || '')
      .split(/[,|]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const dbSrvNames = new Set(services.map((s) => s.name));
    const matched = existingNames.filter((n) => dbSrvNames.has(n));
    const customOnly = existingNames.filter((n) => !dbSrvNames.has(n));

    setPkgModalMode('edit');
    setEditingPkgId(pkg.package_id);
    setPkgForm({
      name: pkg.name || '',
      category: pkg.category || 'Wedding',
      description: pkg.description || '',
      price: Number(pkg.price) || 0,
      duration: pkg.meta.duration || 'Full Day (12 hrs)',
      includedText: customOnly.join(', '),
      selectedServiceNames: matched,
      photographers: pkg.meta.photographers ?? 1,
      videographers: pkg.meta.videographers ?? 0,
      deliverables: pkg.meta.deliverables || '',
      specialFeatures: pkg.meta.specialFeatures || '',
      imageUrl: pkg.meta.imageUrl || '',
      is_active: pkg.is_active !== false
    });
    setPkgError('');
  };

  const togglePackageServiceChip = (srvName) => {
    setPkgForm((prev) => {
      const exists = prev.selectedServiceNames.includes(srvName);
      return {
        ...prev,
        selectedServiceNames: exists
          ? prev.selectedServiceNames.filter((n) => n !== srvName)
          : [...prev.selectedServiceNames, srvName]
      };
    });
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    if (saving) return;
    setPkgError('');

    const cleanName = pkgForm.name.trim();
    const cleanPrice = parseFloat(pkgForm.price);
    if (!cleanName) return setPkgError('Package Name is required.');
    if (Number.isNaN(cleanPrice) || cleanPrice < 0) {
      return setPkgError('Please enter a valid non-negative Package Price.');
    }

    const dup = packages.find(
      (p) =>
        p.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        (pkgModalMode === 'add' || p.package_id !== editingPkgId)
    );
    if (dup) {
      return setPkgError(`A package named "${dup.name}" already exists.`);
    }

    const combinedServices = [
      ...pkgForm.selectedServiceNames,
      ...pkgForm.includedText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    ].join(', ');

    const payload = {
      name: cleanName,
      category: pkgForm.category.trim() || 'Wedding',
      price: cleanPrice,
      description: pkgForm.description.trim() || null,
      included_services: combinedServices || 'Custom Studio Coverage',
      is_active: Boolean(pkgForm.is_active)
    };

    setSaving(true);
    try {
      let savedPkg;
      if (pkgModalMode === 'add') {
        const res = await api.post('/packages', payload);
        savedPkg = res.data;
        notify(`Package "${cleanName}" created!`);
      } else {
        const res = await api.put(`/packages/${editingPkgId}`, payload);
        savedPkg = res.data;
        notify(`Package "${cleanName}" updated!`);
      }

      if (savedPkg?.package_id) {
        const nextMeta = {
          ...pkgMetaMap,
          [savedPkg.package_id]: {
            duration: pkgForm.duration.trim() || 'Full Day (12 hrs)',
            photographers: Math.max(0, parseInt(pkgForm.photographers, 10) || 0),
            videographers: Math.max(0, parseInt(pkgForm.videographers, 10) || 0),
            deliverables: pkgForm.deliverables.trim(),
            specialFeatures: pkgForm.specialFeatures.trim(),
            imageUrl: pkgForm.imageUrl
          }
        };
        setPkgMetaMap(nextMeta);
        saveStoredJson(PKG_META_STORAGE_KEY, nextMeta);
      }

      await loadAllData();
      setPkgModalMode(null);
      setEditingPkgId(null);
    } catch (err) {
      setPkgError(err.response?.data?.detail || 'Failed to save package.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePackageStatus = async (pkg) => {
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
      notify('Failed to update package status.');
    }
  };

  // ---------------- SERVICE / ADD-ON HANDLERS ----------------
  const openAddService = (defaultKind = 'service') => {
    setSrvModalMode('add');
    setEditingSrvId(null);
    setSrvForm({
      name: '',
      category: defaultKind === 'addon' ? 'Add-on' : 'Photography',
      description: '',
      kind: defaultKind,
      pricingType: 'Fixed Price',
      unit_price: 25000,
      duration: defaultKind === 'addon' ? 'Per Event' : 'Full Day',
      imageUrl: '',
      is_active: true
    });
    setSrvError('');
  };

  const openEditService = (srv) => {
    setSrvModalMode('edit');
    setEditingSrvId(srv.addon_id);
    setSrvForm({
      name: srv.name || '',
      category: srv.category || 'Photography',
      description: srv.description || '',
      kind: srv.meta.kind || 'service',
      pricingType: srv.meta.pricingType || 'Fixed Price',
      unit_price: Number(srv.unit_price) || 0,
      duration: srv.meta.duration || 'Per Event',
      imageUrl: srv.meta.imageUrl || '',
      is_active: srv.is_active !== false
    });
    setSrvError('');
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSrvError('');

    const cleanName = srvForm.name.trim();
    const cleanPrice = parseFloat(srvForm.unit_price);
    if (!cleanName) return setSrvError('Service Name is required.');
    if (Number.isNaN(cleanPrice) || cleanPrice < 0) {
      return setSrvError('Please enter a valid non-negative Price (LKR).');
    }

    const dup = services.find(
      (s) =>
        s.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        (srvModalMode === 'add' || s.addon_id !== editingSrvId)
    );
    if (dup) {
      return setSrvError(`A service or add-on named "${dup.name}" already exists.`);
    }

    const payload = {
      name: cleanName,
      category: srvForm.category.trim() || 'Photography',
      unit_price: cleanPrice,
      description: srvForm.description.trim() || null,
      is_active: Boolean(srvForm.is_active)
    };

    setSaving(true);
    try {
      let savedSrv;
      if (srvModalMode === 'add') {
        const res = await api.post('/services', payload);
        savedSrv = res.data;
        notify(`${srvForm.kind === 'addon' ? 'Add-on' : 'Service'} "${cleanName}" created!`);
      } else {
        const res = await api.put(`/services/${editingSrvId}`, payload);
        savedSrv = res.data;
        notify(`${srvForm.kind === 'addon' ? 'Add-on' : 'Service'} "${cleanName}" updated!`);
      }

      if (savedSrv?.addon_id) {
        const nextMeta = {
          ...srvMetaMap,
          [savedSrv.addon_id]: {
            kind: srvForm.kind,
            pricingType: srvForm.pricingType,
            duration: srvForm.duration.trim() || 'Per Event',
            imageUrl: srvForm.imageUrl
          }
        };
        setSrvMetaMap(nextMeta);
        saveStoredJson(SRV_META_STORAGE_KEY, nextMeta);
      }

      await loadAllData();
      setSrvModalMode(null);
      setEditingSrvId(null);
    } catch (err) {
      setSrvError(err.response?.data?.detail || 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleServiceStatus = async (srv) => {
    try {
      await api.put(`/services/${srv.addon_id}`, {
        name: srv.name,
        category: srv.category || 'Photography',
        unit_price: Number(srv.unit_price) || 0,
        description: srv.description || null,
        is_active: !(srv.is_active !== false)
      });
      await loadAllData();
      notify(`"${srv.name}" ${srv.is_active !== false ? 'deactivated' : 'activated'}.`);
    } catch {
      notify('Failed to update service status.');
    }
  };

  // ---------------- DELETE HANDLER ----------------
  const handleConfirmDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      if (deleteTarget.type === 'package') {
        await api.delete(`/packages/${deleteTarget.id}`);
        if (pkgDetailItem?.package_id === deleteTarget.id) setPkgDetailItem(null);
      } else {
        await api.delete(`/services/${deleteTarget.id}`);
      }
      await loadAllData();
      notify(`Deleted "${deleteTarget.name}" successfully.`);
      setDeleteTarget(null);
    } catch (err) {
      notify(err.response?.data?.detail || 'Cannot delete item because it may be referenced by existing quotes.');
    } finally {
      setSaving(false);
    }
  };

  // ---------------- CATEGORY MANAGER ----------------
  const handleAddCategory = (e) => {
    e.preventDefault();
    const clean = newCategoryInput.trim();
    if (!clean) return;
    if (allCategories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      notify('Category already exists.');
      return;
    }
    const next = [...customCategories, clean];
    setCustomCategories(next);
    saveStoredJson(CAT_STORAGE_KEY, next);
    setNewCategoryInput('');
    notify(`Category "${clean}" added.`);
  };

  const handleRemoveCategory = (cat) => {
    const next = customCategories.filter((c) => c !== cat);
    setCustomCategories(next);
    saveStoredJson(CAT_STORAGE_KEY, next);
  };

  // Helper to render Service Card/Row actions cleanly
  const renderServiceSection = (items, title, subtitle, kindType) => (
    <div className="sp-surface-white sp-card-shadow rounded-3xl border p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] flex items-center justify-center">
            {kindType === 'addon' ? <Sparkles size={18} /> : <Layers size={18} />}
          </div>
          <div>
            <h3 className="text-sm font-black sp-text-main">{title}</h3>
            <p className="text-[11px] bp-text-muted sp-text-muted">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openAddService(kindType)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F1EDFF] hover:bg-[#E4DBFF] text-[#6C3BFF] text-xs font-bold transition cursor-pointer"
        >
          <Plus size={14} />
          <span>{kindType === 'addon' ? 'Add Add-on' : 'Add Service'}</span>
        </button>
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <Layers size={26} className="mx-auto text-[#C4B5FD]" />
          <p className="text-xs font-bold sp-text-main">No matching items found</p>
          <p className="text-[11px] sp-text-muted">Adjust your filters or add a new item above.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[780px]">
            <thead className="sp-surface-lavender border-b border-[#EAE8FB]">
              <tr>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted">
                  {kindType === 'addon' ? 'Add-on Name' : 'Service Name'}
                </th>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted">
                  Category
                </th>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted">
                  Description
                </th>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted">
                  Pricing Type
                </th>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted">
                  Price (LKR)
                </th>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted">
                  Status
                </th>
                <th className="py-3 px-3.5 text-[11px] font-bold uppercase tracking-wide sp-text-muted text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EFFB]">
              {items.map((srv) => {
                const isActive = srv.is_active !== false;
                return (
                  <tr key={srv.addon_id} className="hover:bg-[#F8F7FF] transition">
                    <td className="py-3.5 px-3.5">
                      <div className="flex items-center gap-2.5">
                        {srv.meta.imageUrl ? (
                          <img
                            src={srv.meta.imageUrl}
                            alt={srv.name}
                            className="w-9 h-9 rounded-xl object-cover border border-[#EAE8FB] shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] flex items-center justify-center shrink-0">
                            <Camera size={15} />
                          </div>
                        )}
                        <div>
                          <div className="font-bold sp-text-main">{srv.name}</div>
                          {srv.meta.duration && (
                            <div className="text-[10px] sp-text-muted">{srv.meta.duration}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-[#F1EDFF] text-[#6C3BFF] text-[10px] font-bold">
                        {srv.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 max-w-[260px]">
                      <p className="sp-text-muted truncate" title={srv.description || ''}>
                        {srv.description || 'Studio coverage service'}
                      </p>
                    </td>
                    <td className="py-3.5 px-3.5">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-semibold">
                        {srv.meta.pricingType}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 font-extrabold text-[#172044] whitespace-nowrap">
                      {formatLKR(srv.unit_price)}
                    </td>
                    <td className="py-3.5 px-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleServiceStatus(srv)}
                        title="Click to toggle status"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer transition ${
                          isActive
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-100 border-slate-200 text-slate-600'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditService(srv)}
                          title="Edit"
                          className="p-1.5 rounded-lg sp-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] transition cursor-pointer"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'service', id: srv.addon_id, name: srv.name })
                          }
                          title="Delete"
                          className="p-1.5 rounded-lg sp-text-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="sp-page-scope space-y-5 sp-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="sp-surface-white sp-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <Package size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black sp-text-main tracking-tight">Services & Packages</h2>
            <p className="text-xs sp-text-muted mt-0.5">
              Manage photography services, packages, pricing, and additional services.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setCategoriesModalOpen(true)}
            className="sp-surface-lavender border px-3.5 py-2.5 rounded-xl text-xs font-bold sp-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 transition cursor-pointer"
          >
            <Tag size={14} className="text-[#6C3BFF]" />
            <span>Manage Categories</span>
          </button>

          <button
            type="button"
            onClick={() => openAddService('service')}
            className="sp-surface-tint border border-[#DDD6FE] px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-[#E4DBFF] flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus size={14} />
            <span>Add New Service</span>
          </button>

          <button
            type="button"
            onClick={openAddPackage}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Add New Package</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Total Packages',
            value: summaryStats.totalPackages,
            sub: 'Configured wedding & shoot bundles',
            icon: Package,
            iconBg: 'bg-[#F1EDFF] text-[#6C3BFF]',
            numColor: 'text-[#172044]',
            tab: 'packages'
          },
          {
            label: 'Active Packages',
            value: summaryStats.activePackages,
            sub: 'Live in quotation engine',
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50 text-emerald-600',
            numColor: 'text-emerald-600',
            tab: 'packages'
          },
          {
            label: 'Total Services',
            value: summaryStats.totalServices,
            sub: 'Core photography & video',
            icon: Layers,
            iconBg: 'bg-blue-50 text-blue-600',
            numColor: 'text-blue-600',
            tab: 'services'
          },
          {
            label: 'Add-on Services',
            value: summaryStats.addonServices,
            sub: 'Optional extras & deliverables',
            icon: Sparkles,
            iconBg: 'bg-amber-50 text-amber-600',
            numColor: 'text-amber-600',
            tab: 'addons'
          }
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveSection(card.tab)}
              className="sp-surface-white sp-card-shadow rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold sp-text-muted">{card.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black mt-2.5 ${card.numColor}`}>{card.value}</div>
              <div className="text-[10px] sp-text-muted mt-0.5">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* ================= 11. SEARCH, FILTERS & SECTION TABS ================= */}
      <div className="sp-surface-white sp-card-shadow rounded-3xl border p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Section Switcher Tabs */}
          <div className="inline-flex items-center bg-[#F1EDFF] p-1 rounded-2xl w-fit">
            {[
              { id: 'all', label: 'All Overview' },
              { id: 'packages', label: `Packages (${filteredPackages.length})` },
              { id: 'services', label: `Services (${filteredCoreServices.length})` },
              { id: 'addons', label: `Add-ons (${filteredAddonServices.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSection(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeSection === t.id
                    ? 'bg-[#6C3BFF] text-white shadow-sm'
                    : 'text-[#6C3BFF] hover:bg-white/60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] hover:bg-[#E4DBFF] px-3 py-1.5 rounded-xl cursor-pointer w-fit"
            >
              <RotateCcw size={12} />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <input
              type="text"
              placeholder="Search Package / Service..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="sp-input w-full border rounded-xl pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <div className="relative">
            <Filter size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="sp-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs font-medium cursor-pointer"
            >
              <option value="All">All Categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sp-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>

          <div className="relative">
            <SlidersHorizontal
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]"
            />
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="sp-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs font-medium cursor-pointer"
            >
              <option value="All">All Pricing Ranges</option>
              <option value="under_50k">Under Rs. 50,000</option>
              <option value="50k_150k">Rs. 50,000 – Rs. 150,000</option>
              <option value="150k_350k">Rs. 150,000 – Rs. 350,000</option>
              <option value="above_350k">Above Rs. 350,000</option>
            </select>
          </div>
        </div>
      </div>

      {/* ================= 5. PACKAGE MANAGEMENT (CARD GRID) ================= */}
      {(activeSection === 'all' || activeSection === 'packages') && (
        <div className="sp-surface-white sp-card-shadow rounded-3xl border p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F1EDFF] text-[#6C3BFF] flex items-center justify-center">
                <Package size={18} />
              </div>
              <div>
                <h3 className="text-sm font-black sp-text-main">Photography & Videography Packages</h3>
                <p className="text-[11px] sp-text-muted">
                  All-in-one studio packages synced with PostgreSQL & Quotation Engine
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openAddPackage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6C3BFF] hover:bg-[#5826ea] text-white text-xs font-bold transition cursor-pointer w-fit"
            >
              <Plus size={14} />
              <span>Add Package</span>
            </button>
          </div>

          {filteredPackages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Package size={30} className="mx-auto text-[#C4B5FD]" />
              <p className="text-sm font-bold sp-text-main">No packages match your current filters</p>
              <p className="text-xs sp-text-muted">
                Clear filters or click &quot;Add New Package&quot; to create a package.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredPackages.map((pkg) => {
                const isActive = pkg.is_active !== false;
                const totalCrew =
                  (Number(pkg.meta.photographers) || 0) + (Number(pkg.meta.videographers) || 0);
                const serviceChips = String(pkg.included_services || '')
                  .split(/[,|]+/)
                  .map((s) => s.trim())
                  .filter(Boolean);

                return (
                  <div
                    key={pkg.package_id}
                    className="sp-surface-lavender rounded-3xl border border-[#EAE8FB] overflow-hidden flex flex-col justify-between hover:border-[#6C3BFF]/45 transition shadow-xs"
                  >
                    <div>
                      {/* Package Image Cover */}
                      <div className="relative h-40 bg-gradient-to-br from-[#6C3BFF] via-[#7C4DFF] to-[#A78BFA] overflow-hidden">
                        {pkg.meta.imageUrl ? (
                          <img
                            src={pkg.meta.imageUrl}
                            alt={pkg.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-white/85 px-4 text-center">
                            <Camera size={32} className="mb-1.5 opacity-90" />
                            <span className="text-[11px] font-bold tracking-wider uppercase opacity-90">
                              Smart Studio Package
                            </span>
                          </div>
                        )}

                        <div className="absolute top-3 left-3">
                          <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#6C3BFF] text-[10px] font-extrabold shadow-xs">
                            {pkg.category || 'Wedding'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleTogglePackageStatus(pkg)}
                          title="Toggle Active / Inactive"
                          className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 shadow-xs cursor-pointer transition ${
                            isActive
                              ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                              : 'bg-slate-600 text-white hover:bg-slate-700'
                          }`}
                        >
                          {isActive ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                          <span>{isActive ? 'Active' : 'Inactive'}</span>
                        </button>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 space-y-3">
                        <div>
                          <h4 className="text-sm font-black sp-text-main leading-snug">{pkg.name}</h4>
                          <p className="text-xs sp-text-muted mt-1 line-clamp-2">
                            {pkg.description || 'Complete professional photography & production coverage.'}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="sp-surface-white rounded-xl border p-2.5 flex items-center gap-2">
                            <Clock size={14} className="text-[#6C3BFF] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[9px] uppercase font-bold sp-text-muted">Duration</div>
                              <div className="text-[11px] font-bold sp-text-main truncate">
                                {pkg.meta.duration}
                              </div>
                            </div>
                          </div>
                          <div className="sp-surface-white rounded-xl border p-2.5 flex items-center gap-2">
                            <Users2 size={14} className="text-[#6C3BFF] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[9px] uppercase font-bold sp-text-muted">Crew</div>
                              <div className="text-[11px] font-bold sp-text-main truncate">
                                {totalCrew} Crew ({pkg.meta.photographers}P / {pkg.meta.videographers}V)
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Included Services */}
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wide sp-text-muted mb-1.5">
                            Included Services
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {serviceChips.slice(0, 4).map((srv, idx) => (
                              <span
                                key={`${srv}-${idx}`}
                                className="sp-surface-white border px-2 py-0.5 rounded-lg text-[10px] font-semibold sp-text-main"
                              >
                                {srv}
                              </span>
                            ))}
                            {serviceChips.length > 4 && (
                              <span className="px-2 py-0.5 rounded-lg bg-[#F1EDFF] text-[#6C3BFF] text-[10px] font-bold">
                                +{serviceChips.length - 4} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Footer Price & Actions */}
                    <div className="px-5 py-3.5 sp-surface-white border-t border-[#EAE8FB] flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold sp-text-muted">Package Price</div>
                        <div className="text-base font-black text-[#6C3BFF]">{formatLKR(pkg.price)}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPkgDetailItem(pkg)}
                          title="View Details"
                          className="px-2.5 py-1.5 rounded-xl bg-[#F1EDFF] hover:bg-[#E4DBFF] text-[#6C3BFF] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
                        >
                          <Eye size={13} />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPackage(pkg)}
                          title="Edit Package"
                          className="p-2 rounded-xl sp-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] transition cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ type: 'package', id: pkg.package_id, name: pkg.name })
                          }
                          title="Delete Package"
                          className="p-2 rounded-xl sp-text-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= 8. SERVICES SECTION ================= */}
      {(activeSection === 'all' || activeSection === 'services') &&
        renderServiceSection(
          filteredCoreServices,
          'Core Studio Services',
          'Individual photography, videography & event coverage services',
          'service'
        )}

      {/* ================= 10. ADD-ON SERVICES SECTION ================= */}
      {(activeSection === 'all' || activeSection === 'addons') &&
        renderServiceSection(
          filteredAddonServices,
          'Add-on Services',
          'Optional upgrades like drone coverage, extra hours, luxury albums & same-day reels',
          'addon'
        )}

      {/* ================= 6. PACKAGE DETAILS MODAL ================= */}
      {pkgDetailItem && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPkgDetailItem(null)}
        >
          <div
            className="sp-surface-white border rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cover Banner */}
            <div className="relative h-44 bg-gradient-to-br from-[#6C3BFF] to-[#8B5CF6] rounded-t-3xl overflow-hidden">
              {pkgDetailItem.meta.imageUrl ? (
                <img
                  src={pkgDetailItem.meta.imageUrl}
                  alt={pkgDetailItem.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/90">
                  <Package size={36} className="mb-1" />
                  <span className="text-xs font-bold uppercase tracking-wider">Package Showcase</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setPkgDetailItem(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-white/90 text-[#172044] hover:text-[#6C3BFF] cursor-pointer shadow-sm"
              >
                <X size={16} />
              </button>
              <div className="absolute bottom-3 left-5 flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-white text-[#6C3BFF] text-[11px] font-black shadow-xs">
                  {pkgDetailItem.category}
                </span>
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-black shadow-xs ${
                    pkgDetailItem.is_active !== false
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-600 text-white'
                  }`}
                >
                  {pkgDetailItem.is_active !== false ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black sp-text-main">{pkgDetailItem.name}</h3>
                  <p className="text-xs sp-text-muted mt-1">{pkgDetailItem.description || '—'}</p>
                </div>
                <div className="sm:text-right shrink-0">
                  <div className="text-[10px] font-bold uppercase sp-text-muted">Package Price</div>
                  <div className="text-xl font-black text-[#6C3BFF]">
                    {formatLKR(pkgDetailItem.price)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sp-surface-lavender border rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase sp-text-muted">Duration</div>
                  <div className="text-xs font-black sp-text-main mt-1">
                    {pkgDetailItem.meta.duration}
                  </div>
                </div>
                <div className="sp-surface-lavender border rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase sp-text-muted">Photographers</div>
                  <div className="text-xs font-black sp-text-main mt-1">
                    {pkgDetailItem.meta.photographers} Photographer(s)
                  </div>
                </div>
                <div className="sp-surface-lavender border rounded-2xl p-3.5">
                  <div className="text-[10px] font-bold uppercase sp-text-muted">Videographers</div>
                  <div className="text-xs font-black sp-text-main mt-1">
                    {pkgDetailItem.meta.videographers} Videographer(s)
                  </div>
                </div>
              </div>

              {/* Included Photography & Videography Services */}
              {(() => {
                const { photography, videography } = splitPhotographyVideoServices(
                  pkgDetailItem.included_services
                );
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sp-surface-lavender border rounded-2xl p-4 space-y-2">
                      <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                        Included Photography Services
                      </h4>
                      {photography.length > 0 ? (
                        <ul className="space-y-1 text-xs sp-text-main list-disc list-inside">
                          {photography.map((p, idx) => (
                            <li key={idx}>{p}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs sp-text-muted">Included per standard shoot brief</p>
                      )}
                    </div>

                    <div className="sp-surface-lavender border rounded-2xl p-4 space-y-2">
                      <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                        Included Videography Services
                      </h4>
                      {videography.length > 0 ? (
                        <ul className="space-y-1 text-xs sp-text-main list-disc list-inside">
                          {videography.map((v, idx) => (
                            <li key={idx}>{v}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs sp-text-muted">None listed (photo-focused package)</p>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sp-surface-lavender border rounded-2xl p-4 space-y-1.5">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Deliverables</h4>
                  <p className="text-xs sp-text-main">{pkgDetailItem.meta.deliverables || '—'}</p>
                </div>
                <div className="sp-surface-lavender border rounded-2xl p-4 space-y-1.5">
                  <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Special Features</h4>
                  <p className="text-xs sp-text-main">{pkgDetailItem.meta.specialFeatures || '—'}</p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => {
                    const target = pkgDetailItem;
                    setPkgDetailItem(null);
                    openEditPackage(target);
                  }}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Edit Package
                </button>
                <button
                  type="button"
                  onClick={() => setPkgDetailItem(null)}
                  className="sp-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold sp-text-muted cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 7. ADD / EDIT PACKAGE MODAL ================= */}
      {pkgModalMode && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPkgModalMode(null)}
        >
          <div
            className="sp-surface-white border rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 sp-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <div>
                <h3 className="text-base font-black sp-text-main">
                  {pkgModalMode === 'add' ? 'Add New Studio Package' : 'Edit Studio Package'}
                </h3>
                <p className="text-[11px] sp-text-muted">
                  Core fields save directly to PostgreSQL; extended display metadata persists locally.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPkgModalMode(null)}
                className="p-1.5 rounded-xl sp-text-muted hover:bg-[#F1EDFF] hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePackage} className="p-6 space-y-4">
              {pkgError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} />
                  <span>{pkgError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Package Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wedding Photography & Videography"
                    value={pkgForm.name}
                    onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">Category *</label>
                  <select
                    value={pkgForm.category}
                    onChange={(e) => setPkgForm({ ...pkgForm, category: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold sp-text-main mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe coverage scope, crew quality & key highlights..."
                  value={pkgForm.description}
                  onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                  className="sp-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Price (LKR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={pkgForm.price}
                    onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">Duration</label>
                  <input
                    type="text"
                    placeholder="Full Day (12 hrs)"
                    value={pkgForm.duration}
                    onChange={(e) => setPkgForm({ ...pkgForm, duration: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Photographers
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgForm.photographers}
                    onChange={(e) => setPkgForm({ ...pkgForm, photographers: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Videographers
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pkgForm.videographers}
                    onChange={(e) => setPkgForm({ ...pkgForm, videographers: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Select Included Services */}
              <div className="sp-surface-lavender border rounded-2xl p-4 space-y-2.5">
                <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6C3BFF]">
                  Select Included Services (from Database)
                </label>
                {services.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {services.map((srv) => {
                      const active = pkgForm.selectedServiceNames.includes(srv.name);
                      return (
                        <button
                          key={srv.addon_id}
                          type="button"
                          onClick={() => togglePackageServiceChip(srv.name)}
                          className={`px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                            active
                              ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]'
                              : 'sp-surface-white sp-text-main border-[#E2E0F5] hover:border-[#6C3BFF]'
                          }`}
                        >
                          {srv.name}
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  type="text"
                  placeholder="Additional included services (comma-separated, e.g. Poruwa Coverage, USB Box)"
                  value={pkgForm.includedText}
                  onChange={(e) => setPkgForm({ ...pkgForm, includedText: e.target.value })}
                  className="sp-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Deliverables
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 40-Sheet Karizma Album + 4K USB"
                    value={pkgForm.deliverables}
                    onChange={(e) => setPkgForm({ ...pkgForm, deliverables: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Special Features
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Same-day teaser + priority editing"
                    value={pkgForm.specialFeatures}
                    onChange={(e) => setPkgForm({ ...pkgForm, specialFeatures: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              {/* Upload Package Image & Active Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Upload Package Image
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="sp-surface-lavender border rounded-xl px-3 py-2 text-xs font-bold text-[#6C3BFF] hover:border-[#6C3BFF] cursor-pointer flex items-center gap-1.5">
                      <Upload size={13} />
                      <span>Choose Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e.target.files?.[0], (url) =>
                            setPkgForm((prev) => ({ ...prev, imageUrl: url }))
                          )
                        }
                      />
                    </label>
                    {pkgForm.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setPkgForm({ ...pkgForm, imageUrl: '' })}
                        className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sp-surface-lavender border rounded-xl px-4 py-2.5">
                  <div>
                    <div className="text-xs font-bold sp-text-main">Package Status</div>
                    <div className="text-[10px] sp-text-muted">
                      {pkgForm.is_active ? 'Active & visible for quotes' : 'Inactive / hidden'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPkgForm({ ...pkgForm, is_active: !pkgForm.is_active })}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      pkgForm.is_active ? 'bg-[#6C3BFF]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        pkgForm.is_active ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => setPkgModalMode(null)}
                  className="sp-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold sp-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= 9. ADD / EDIT SERVICE / ADD-ON MODAL ================= */}
      {srvModalMode && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSrvModalMode(null)}
        >
          <div
            className="sp-surface-white border rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 sp-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between z-10 rounded-t-3xl">
              <div>
                <h3 className="text-base font-black sp-text-main">
                  {srvModalMode === 'add' ? 'Add New Service / Add-on' : 'Edit Service / Add-on'}
                </h3>
                <p className="text-[11px] sp-text-muted">
                  Stored in PostgreSQL & synced automatically with the Quotation Engine.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSrvModalMode(null)}
                className="p-1.5 rounded-xl sp-text-muted hover:bg-[#F1EDFF] hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="p-6 space-y-4">
              {srvError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} />
                  <span>{srvError}</span>
                </div>
              )}

              {/* Section Type Switch */}
              <div className="grid grid-cols-2 gap-2 sp-surface-lavender p-1.5 rounded-2xl border">
                {[
                  { id: 'service', label: 'Core Studio Service' },
                  { id: 'addon', label: 'Add-on Service' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSrvForm({ ...srvForm, kind: opt.id })}
                    className={`py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                      srvForm.kind === opt.id
                        ? 'bg-[#6C3BFF] text-white shadow-xs'
                        : 'sp-text-muted hover:text-[#6C3BFF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Service Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Drone Photography"
                    value={srvForm.name}
                    onChange={(e) => setSrvForm({ ...srvForm, name: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">Category *</label>
                  <select
                    value={srvForm.category}
                    onChange={(e) => setSrvForm({ ...srvForm, category: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {allCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold sp-text-main mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Describe equipment, deliverables & coverage..."
                  value={srvForm.description}
                  onChange={(e) => setSrvForm({ ...srvForm, description: e.target.value })}
                  className="sp-input w-full border rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Pricing Type
                  </label>
                  <select
                    value={srvForm.pricingType}
                    onChange={(e) => setSrvForm({ ...srvForm, pricingType: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  >
                    {PRICING_TYPES.map((pt) => (
                      <option key={pt} value={pt}>
                        {pt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Price (LKR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={srvForm.unit_price}
                    onChange={(e) => setSrvForm({ ...srvForm, unit_price: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Duration (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 4 Hours / Per Event"
                    value={srvForm.duration}
                    onChange={(e) => setSrvForm({ ...srvForm, duration: e.target.value })}
                    className="sp-input w-full border rounded-xl p-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-[11px] font-bold sp-text-main mb-1">
                    Service Image
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="sp-surface-lavender border rounded-xl px-3 py-2 text-xs font-bold text-[#6C3BFF] hover:border-[#6C3BFF] cursor-pointer flex items-center gap-1.5">
                      <Upload size={13} />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e.target.files?.[0], (url) =>
                            setSrvForm((prev) => ({ ...prev, imageUrl: url }))
                          )
                        }
                      />
                    </label>
                    {srvForm.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setSrvForm({ ...srvForm, imageUrl: '' })}
                        className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sp-surface-lavender border rounded-xl px-4 py-2.5">
                  <div>
                    <div className="text-xs font-bold sp-text-main">Status</div>
                    <div className="text-[10px] sp-text-muted">
                      {srvForm.is_active ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSrvForm({ ...srvForm, is_active: !srvForm.is_active })}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      srvForm.is_active ? 'bg-[#6C3BFF]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        srvForm.is_active ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EAE8FB]">
                <button
                  type="button"
                  onClick={() => setSrvModalMode(null)}
                  className="sp-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold sp-text-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MANAGE CATEGORIES MODAL ================= */}
      {categoriesModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCategoriesModalOpen(false)}
        >
          <div
            className="sp-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <div>
                <h3 className="text-sm font-black sp-text-main">Manage Service & Package Categories</h3>
                <p className="text-[11px] sp-text-muted">Organize offerings by ceremony or production type</p>
              </div>
              <button
                type="button"
                onClick={() => setCategoriesModalOpen(false)}
                className="p-1.5 rounded-xl sp-text-muted hover:text-[#6C3BFF] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                type="text"
                placeholder="New category name (e.g. Pre-Wedding)"
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                className="sp-input flex-1 border rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Add
              </button>
            </form>

            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {allCategories.map((cat) => {
                const count =
                  packages.filter((p) => p.category === cat).length +
                  services.filter((s) => s.category === cat).length;
                const canRemove = customCategories.includes(cat) && count === 0;
                return (
                  <div
                    key={cat}
                    className="sp-surface-lavender border rounded-xl px-3.5 py-2 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Tag size={12} className="text-[#6C3BFF]" />
                      <span className="font-bold sp-text-main">{cat}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] sp-text-muted font-mono">{count} item(s)</span>
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCategory(cat)}
                          className="text-rose-500 hover:text-rose-700 cursor-pointer"
                          title="Remove unused category"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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
            className="sp-surface-white border rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle size={20} />
              <h3 className="text-sm font-black">Delete {deleteTarget.type}?</h3>
            </div>
            <p className="text-xs sp-text-muted">
              Are you sure you want to permanently remove{' '}
              <strong className="sp-text-main">{deleteTarget.name}</strong> from the database?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="sp-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold sp-text-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDelete}
                className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
