import React, { useState, useEffect, useMemo } from 'react';
import {
  UserCheck,
  Users2,
  CalendarDays,
  CalendarCheck2,
  Plus,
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
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Upload,
  ChevronLeft,
  ChevronRight,
  Lock,
  Briefcase,
  Award,
  MessageSquare
} from 'lucide-react';
import api from '../services/api';
import './CrewPage.css';

const STORAGE_KEYS = {
  crewMeta: 'studio_crew_meta_v1',
  hiddenAssignments: 'studio_crew_hidden_assign_v1'
};

const CREW_ROLES = [
  'Photographer',
  'Videographer',
  'Drone Operator',
  'Photo Editor',
  'Video Editor',
  'Assistant Photographer',
  'Lighting Assistant',
  'Event Coordinator'
];

const SKILL_SUGGESTIONS = [
  'Poruwa Coverage',
  'Candid Portraits',
  '4K Cinematography',
  'DJI Drone Aerial',
  'Color Grading',
  'Lightroom Retouching',
  'Multi-Cam Live',
  'Studio Lighting',
  'Same-Day Reel'
];

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DEFAULT_WEEKLY_SCHEDULE = () =>
  WEEKDAYS.reduce((acc, day) => {
    acc[day] = { available: true, start: '06:30', end: '22:00' };
    return acc;
  }, {});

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

const getCrewStatusBadge = (status) => {
  switch (status) {
    case 'Available':
      return { bg: 'bg-emerald-50 border-emerald-200 text-emerald-700', dot: 'bg-emerald-500' };
    case 'Assigned':
      return { bg: 'bg-blue-50 border-blue-200 text-blue-700', dot: 'bg-blue-500' };
    case 'Unavailable':
      return { bg: 'bg-rose-50 border-rose-200 text-rose-700', dot: 'bg-rose-500' };
    case 'On Leave':
      return { bg: 'bg-orange-50 border-orange-200 text-orange-700', dot: 'bg-orange-500' };
    default:
      return { bg: 'bg-slate-100 border-slate-200 text-slate-600', dot: 'bg-slate-400' };
  }
};

const timesOverlap = (s1, e1, s2, e2) => {
  if (!s1 || !e1 || !s2 || !e2) return true;
  return s1 < e2 && s2 < e1;
};

const getWeekdayName = (dateStr) => {
  if (!dateStr) return 'Monday';
  const d = new Date(`${dateStr}T00:00:00`);
  const idx = d.getDay(); // 0=Sun..6=Sat
  const map = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return map[idx] || 'Monday';
};

export default function CrewPage({
  crew = [],
  bookings = [],
  user,
  notify,
  loadAllData
}) {
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [crewMetaMap, setCrewMetaMap] = useState(() => loadJson(STORAGE_KEYS.crewMeta, {}));
  const [hiddenAssignIds, setHiddenAssignIds] = useState(() => loadJson(STORAGE_KEYS.hiddenAssignments, []));
  const [assignments, setAssignments] = useState([]);

  // Primary View Switcher: directory | availability | assign | schedule
  const [pageView, setPageView] = useState('directory');
  const [listMode, setListMode] = useState('cards'); // cards | table

  // Search & Filter states
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [searchEmail, setSearchEmail] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Add / Edit Crew Modal
  const [formMode, setFormMode] = useState(null); // null | 'add' | 'edit'
  const [editingCrewId, setEditingCrewId] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const emptyCrewForm = () => ({
    name: '',
    phone: '',
    email: '',
    address: '',
    avatarUrl: '',
    role: 'Photographer',
    additionalRoles: [],
    skills: ['Poruwa Coverage', 'Candid Portraits'],
    experience: '3+ Years',
    specializations: 'Sri Lankan Weddings & Events',
    notes: '',
    employmentType: 'Full-Time',
    is_active: true,
    weeklySchedule: DEFAULT_WEEKLY_SCHEDULE(),
    unavailableDates: []
  });
  const [crewForm, setCrewForm] = useState(emptyCrewForm);

  // Profile Drawer & Internal Notes
  const [profileCrewId, setProfileCrewId] = useState(null);
  const [newNoteText, setNewNoteText] = useState('');

  // Manage Availability Modal (can target any crew member)
  const [availTargetId, setAvailTargetId] = useState(null);
  const [unavailDateInput, setUnavailDateInput] = useState('');
  const [leaveFrom, setLeaveFrom] = useState('');
  const [leaveTo, setLeaveTo] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  // Assign Event Modal / View
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignPreselectCrewId, setAssignPreselectCrewId] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState(() =>
    bookings[0]?.booking_id ? String(bookings[0].booking_id) : ''
  );
  const [assignRoleOverride, setAssignRoleOverride] = useState('');
  const [requiredRoles, setRequiredRoles] = useState(['Photographer', 'Videographer']);

  // Crew Schedule Calendar states
  const [schedView, setSchedView] = useState('month'); // month | week | day
  const [schedDate, setSchedDate] = useState(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), 1);
  });
  const [schedSearch, setSchedSearch] = useState('');
  const [schedRoleFilter, setSchedRoleFilter] = useState('All');

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  const refreshAssignments = async () => {
    try {
      const res = await api.get('/crew/assignments');
      setAssignments(Array.isArray(res.data) ? res.data : []);
    } catch {
      // Keep current state
    }
  };

  useEffect(() => {
    let active = true;
    api
      .get('/crew/assignments')
      .then((res) => {
        if (active) setAssignments(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [crew.length, bookings.length]);

  const visibleAssignments = useMemo(
    () => assignments.filter((a) => !hiddenAssignIds.includes(a.assignment_id)),
    [assignments, hiddenAssignIds]
  );

  // Enrich each Crew member with metadata, assignments, availability on todayStr & status
  const enrichedCrew = useMemo(() => {
    return crew.map((c) => {
      const saved = crewMetaMap[c.crew_id] || {};
      const weeklySchedule = saved.weeklySchedule || DEFAULT_WEEKLY_SCHEDULE();
      const unavailableDates = saved.unavailableDates || [];
      const leavePeriods = saved.leavePeriods || [];
      const additionalRoles = saved.additionalRoles || [];
      const skills =
        saved.skills ||
        (c.role?.toLowerCase().includes('drone')
          ? ['DJI Drone Aerial', '4K Cinematography']
          : c.role?.toLowerCase().includes('video') || c.role?.toLowerCase().includes('cinema')
          ? ['4K Cinematography', 'Same-Day Reel']
          : c.role?.toLowerCase().includes('editor')
          ? ['Lightroom Retouching', 'Color Grading']
          : ['Poruwa Coverage', 'Candid Portraits']);

      const myAssignments = visibleAssignments
        .filter((a) => a.crew_id === c.crew_id)
        .map((a) => {
          const b = bookings.find((bk) => bk.booking_id === a.booking_id);
          return { ...a, booking: b || null };
        })
        .sort((a, b) => String(b.assignment_date || '').localeCompare(String(a.assignment_date || '')));

      const isOnLeaveToday = leavePeriods.some((lp) => todayStr >= lp.from && todayStr <= lp.to);
      const isMarkedUnavailToday = unavailableDates.includes(todayStr);
      const todayDayName = getWeekdayName(todayStr);
      const isWorkingToday = weeklySchedule[todayDayName]?.available !== false;
      const hasAssignmentToday = myAssignments.some(
        (a) => String(a.assignment_date || '').slice(0, 10) === todayStr && a.booking?.status !== 'Cancelled'
      );

      let availabilityStatus = 'Available';
      if (c.is_active === false) availabilityStatus = 'Inactive';
      else if (isOnLeaveToday) availabilityStatus = 'On Leave';
      else if (isMarkedUnavailToday || !isWorkingToday) availabilityStatus = 'Unavailable';
      else if (hasAssignmentToday || myAssignments.some((a) => String(a.assignment_date || '').slice(0, 10) >= todayStr)) {
        availabilityStatus = 'Assigned';
      }

      const completedCount = myAssignments.filter((a) => a.booking?.status === 'Completed').length;
      const upcomingCount = myAssignments.filter(
        (a) => String(a.assignment_date || '').slice(0, 10) >= todayStr && a.booking?.status !== 'Cancelled'
      ).length;
      const cancelledCount = myAssignments.filter((a) => a.booking?.status === 'Cancelled').length;

      return {
        ...c,
        meta: {
          address: saved.address || 'Colombo, Sri Lanka',
          avatarUrl: saved.avatarUrl || '',
          additionalRoles,
          skills,
          experience: saved.experience || '4+ Years',
          specializations: saved.specializations || 'Sri Lankan Weddings & Commercial',
          notes: saved.notes || '',
          employmentType: saved.employmentType || 'Full-Time',
          weeklySchedule,
          unavailableDates,
          leavePeriods,
          internalNotes: saved.internalNotes || []
        },
        myAssignments,
        availabilityStatus,
        completedCount,
        upcomingCount,
        cancelledCount
      };
    });
  }, [crew, crewMetaMap, visibleAssignments, bookings, todayStr]);

  // Helper to check availability of a crew member on a specific date + time window
  const checkCrewAvailabilityForSlot = (crewObj, dateStr, startTime, endTime, excludeBookingId = null) => {
    if (crewObj.is_active === false) {
      return { ok: false, reason: 'Crew member is Inactive' };
    }
    const dayName = getWeekdayName(dateStr);
    if (crewObj.meta.weeklySchedule[dayName]?.available === false) {
      return { ok: false, reason: `Not working on ${dayName}s` };
    }
    if (crewObj.meta.unavailableDates.includes(dateStr)) {
      return { ok: false, reason: `Marked Unavailable on ${dateStr}` };
    }
    const onLeave = crewObj.meta.leavePeriods.find((lp) => dateStr >= lp.from && dateStr <= lp.to);
    if (onLeave) {
      return { ok: false, reason: `On Leave (${onLeave.from} – ${onLeave.to})` };
    }
    const conflictAssign = crewObj.myAssignments.find((a) => {
      if (excludeBookingId && a.booking_id === Number(excludeBookingId)) return false;
      if (a.booking?.status === 'Cancelled') return false;
      if (String(a.assignment_date || '').slice(0, 10) !== dateStr) return false;
      return timesOverlap(startTime, endTime, a.start_time, a.end_time);
    });
    if (conflictAssign) {
      return {
        ok: false,
        reason: `Conflict: Assigned to #BKG-${conflictAssign.booking_id} (${conflictAssign.start_time}–${conflictAssign.end_time})`
      };
    }
    return { ok: true, reason: 'Available' };
  };

  // Summary Cards Metrics
  const summaryStats = useMemo(() => {
    const total = enrichedCrew.length;
    const available = enrichedCrew.filter((c) => c.availabilityStatus === 'Available').length;
    const assigned = enrichedCrew.filter((c) => c.availabilityStatus === 'Assigned').length;
    const unavailable = enrichedCrew.filter((c) =>
      ['Unavailable', 'On Leave', 'Inactive'].includes(c.availabilityStatus)
    ).length;
    return { total, available, assigned, unavailable };
  }, [enrichedCrew]);

  // Filtered Crew List
  const filteredCrew = useMemo(() => {
    const qName = searchName.trim().toLowerCase();
    const qPhone = searchPhone.trim().replace(/\s+/g, '');
    const qEmail = searchEmail.trim().toLowerCase();

    return enrichedCrew.filter((c) => {
      if (qName && !(c.name || '').toLowerCase().includes(qName)) return false;
      if (qPhone && !(c.phone || '').replace(/\s+/g, '').includes(qPhone)) return false;
      if (qEmail && !(c.email || '').toLowerCase().includes(qEmail)) return false;
      if (roleFilter !== 'All') {
        const allR = [c.role, ...(c.meta.additionalRoles || [])].join(' ').toLowerCase();
        if (!allR.includes(roleFilter.toLowerCase())) return false;
      }
      if (availFilter !== 'All' && c.availabilityStatus !== availFilter) return false;
      if (statusFilter === 'Active' && c.is_active === false) return false;
      if (statusFilter === 'Inactive' && c.is_active !== false) return false;
      return true;
    });
  }, [enrichedCrew, searchName, searchPhone, searchEmail, roleFilter, availFilter, statusFilter]);

  const hasFilters = Boolean(
    searchName || searchPhone || searchEmail || roleFilter !== 'All' || availFilter !== 'All' || statusFilter !== 'All'
  );

  const clearFilters = () => {
    setSearchName('');
    setSearchPhone('');
    setSearchEmail('');
    setRoleFilter('All');
    setAvailFilter('All');
    setStatusFilter('All');
  };

  // ---------------- ADD / EDIT CREW ----------------
  const openAddCrew = () => {
    setFormMode('add');
    setEditingCrewId(null);
    setCrewForm(emptyCrewForm());
    setFormError('');
  };

  const openEditCrew = (c) => {
    setFormMode('edit');
    setEditingCrewId(c.crew_id);
    setCrewForm({
      name: c.name || '',
      phone: (c.phone || '').replace(/\D/g, '').slice(-10),
      email: c.email || '',
      address: c.meta.address || '',
      avatarUrl: c.meta.avatarUrl || '',
      role: c.role || 'Photographer',
      additionalRoles: c.meta.additionalRoles || [],
      skills: c.meta.skills || [],
      experience: c.meta.experience || '3+ Years',
      specializations: c.meta.specializations || '',
      notes: c.meta.notes || '',
      employmentType: c.meta.employmentType || 'Full-Time',
      is_active: c.is_active !== false,
      weeklySchedule: c.meta.weeklySchedule || DEFAULT_WEEKLY_SCHEDULE(),
      unavailableDates: c.meta.unavailableDates || []
    });
    setFormError('');
  };

  const handleSaveCrew = async (e) => {
    e.preventDefault();
    if (saving) return;
    setFormError('');

    const cleanName = crewForm.name.trim();
    const cleanPhone = crewForm.phone.replace(/\D/g, '');
    if (!cleanName) return setFormError('Full Name is required.');
    if (cleanPhone.length < 9 || cleanPhone.length > 10) {
      return setFormError('Please enter a valid 10-digit Phone Number.');
    }

    const dup = crew.find(
      (c) =>
        String(c.phone || '').replace(/\D/g, '').slice(-9) === cleanPhone.slice(-9) &&
        (formMode === 'add' || c.crew_id !== editingCrewId)
    );
    if (dup) {
      return setFormError(`Duplicate crew phone: ${dup.name} already uses ${dup.phone}.`);
    }

    const payload = {
      name: cleanName,
      role: crewForm.role,
      phone: cleanPhone,
      email: crewForm.email.trim() || null,
      is_active: Boolean(crewForm.is_active)
    };

    setSaving(true);
    try {
      let saved;
      if (formMode === 'add') {
        const res = await api.post('/crew', payload);
        saved = res.data;
        notify(`Crew member "${cleanName}" added!`);
      } else {
        const res = await api.put(`/crew/${editingCrewId}`, payload);
        saved = res.data;
        notify(`Crew member "${cleanName}" updated!`);
      }

      if (saved?.crew_id) {
        const prev = crewMetaMap[saved.crew_id] || {};
        const nextMeta = {
          ...crewMetaMap,
          [saved.crew_id]: {
            ...prev,
            address: crewForm.address.trim(),
            avatarUrl: crewForm.avatarUrl,
            additionalRoles: crewForm.additionalRoles,
            skills: crewForm.skills,
            experience: crewForm.experience,
            specializations: crewForm.specializations,
            notes: crewForm.notes,
            employmentType: crewForm.employmentType,
            weeklySchedule: crewForm.weeklySchedule,
            unavailableDates: crewForm.unavailableDates
          }
        };
        setCrewMetaMap(nextMeta);
        saveJson(STORAGE_KEYS.crewMeta, nextMeta);
      }

      await loadAllData();
      setFormMode(null);
      setEditingCrewId(null);
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save crew member.');
    } finally {
      setSaving(false);
    }
  };

  // ---------------- AVAILABILITY UPDATES ----------------
  const activeAvailCrew = useMemo(() => {
    const id = availTargetId || enrichedCrew[0]?.crew_id;
    return enrichedCrew.find((c) => c.crew_id === id) || null;
  }, [availTargetId, enrichedCrew]);

  const updateCrewMetaField = (crewId, patch) => {
    const prev = crewMetaMap[crewId] || {};
    const nextMeta = { ...crewMetaMap, [crewId]: { ...prev, ...patch } };
    setCrewMetaMap(nextMeta);
    saveJson(STORAGE_KEYS.crewMeta, nextMeta);
  };

  // ---------------- ASSIGN EVENT TO CREW ----------------
  const selectedAssignBooking = useMemo(
    () => bookings.find((b) => String(b.booking_id) === String(selectedBookingId)) || bookings[0] || null,
    [bookings, selectedBookingId]
  );

  const handleAssignCrewMember = async (crewObj) => {
    if (!selectedAssignBooking) return notify('Select a booking first.');
    const evDate = String(selectedAssignBooking.event_date || '').slice(0, 10);
    const check = checkCrewAvailabilityForSlot(
      crewObj,
      evDate,
      selectedAssignBooking.start_time,
      selectedAssignBooking.end_time,
      selectedAssignBooking.booking_id
    );
    if (!check.ok) {
      notify(check.reason);
      return;
    }

    try {
      await api.post('/crew/assign', {
        booking_id: selectedAssignBooking.booking_id,
        crew_id: crewObj.crew_id,
        assigned_role: assignRoleOverride.trim() || crewObj.role,
        assignment_date: evDate,
        start_time: selectedAssignBooking.start_time || '09:00',
        end_time: selectedAssignBooking.end_time || '21:00'
      });
      await refreshAssignments();
      notify(`${crewObj.name} assigned to #BKG-${selectedAssignBooking.booking_id}!`);
    } catch (err) {
      notify(err.response?.data?.detail || 'Crew assignment conflict detected.');
    }
  };

  const handleHideAssignment = (assignmentId) => {
    const next = [...hiddenAssignIds, assignmentId];
    setHiddenAssignIds(next);
    saveJson(STORAGE_KEYS.hiddenAssignments, next);
    notify('Assignment removed from active view (backend lacks DELETE /api/crew/assignments/{id}).');
  };

  // ---------------- DELETE CREW ----------------
  const handleConfirmDelete = async () => {
    if (!deleteTarget || saving) return;
    if (deleteTarget.myAssignments.length > 0) {
      notify(
        `Cannot delete ${deleteTarget.name} while ${deleteTarget.myAssignments.length} event assignment(s) exist. Set status to Inactive instead.`
      );
      setDeleteTarget(null);
      return;
    }
    setSaving(true);
    try {
      await api.delete(`/crew/${deleteTarget.crew_id}`);
      if (profileCrewId === deleteTarget.crew_id) setProfileCrewId(null);
      await loadAllData();
      notify(`Crew member "${deleteTarget.name}" removed.`);
      setDeleteTarget(null);
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to delete crew member.');
    } finally {
      setSaving(false);
    }
  };

  const profileCrew = useMemo(
    () => (profileCrewId ? enrichedCrew.find((c) => c.crew_id === profileCrewId) || null : null),
    [profileCrewId, enrichedCrew]
  );

  // ---------------- SCHEDULE CALENDAR DATA ----------------
  const filteredScheduleAssignments = useMemo(() => {
    const q = schedSearch.trim().toLowerCase();
    return visibleAssignments
      .map((a) => {
        const b = bookings.find((bk) => bk.booking_id === a.booking_id);
        const c = enrichedCrew.find((cr) => cr.crew_id === a.crew_id);
        return { ...a, booking: b || null, crewObj: c || null };
      })
      .filter((a) => {
        if (q && !(a.crew_name || '').toLowerCase().includes(q) && !String(a.booking_id).includes(q)) {
          return false;
        }
        if (schedRoleFilter !== 'All') {
          const r = (a.assigned_role || a.crewObj?.role || '').toLowerCase();
          if (!r.includes(schedRoleFilter.toLowerCase())) return false;
        }
        return true;
      });
  }, [visibleAssignments, bookings, enrichedCrew, schedSearch, schedRoleFilter]);

  return (
    <div className="crew-page-scope space-y-5 crw-animate-in">
      {/* ================= 3. PAGE HEADER ================= */}
      <div className="crw-surface-white crw-card-shadow rounded-3xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#6C3BFF] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
            <UserCheck size={22} />
          </div>
          <div>
            <h2 className="text-lg font-black crw-text-main tracking-tight">Crew Management</h2>
            <p className="text-xs crw-text-muted mt-0.5">
              Manage photographers, videographers, editors, staff availability, and event assignments.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setPageView(pageView === 'schedule' ? 'directory' : 'schedule')}
            className="crw-surface-lavender border px-4 py-2.5 rounded-xl text-xs font-bold crw-text-main hover:border-[#6C3BFF] flex items-center gap-1.5 transition cursor-pointer"
          >
            <CalendarDays size={14} className="text-[#6C3BFF]" />
            <span>{pageView === 'schedule' ? 'Back to Crew List' : 'Crew Schedule'}</span>
          </button>

          <button
            type="button"
            onClick={openAddCrew}
            className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md shadow-purple-500/25 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
          >
            <Plus size={15} />
            <span>Add Crew Member</span>
          </button>
        </div>
      </div>

      {/* ================= 4. SUMMARY CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Crew Members', val: summaryStats.total, sub: 'Studio photographers & staff', icon: Users2, bg: 'bg-[#F1EDFF] text-[#6C3BFF]', cls: 'text-[#172044]', filter: 'All' },
          { label: 'Available Crew', val: summaryStats.available, sub: 'Ready for upcoming shoots', icon: CheckCircle2, bg: 'bg-emerald-50 text-emerald-600', cls: 'text-emerald-600', filter: 'Available' },
          { label: 'Assigned Crew', val: summaryStats.assigned, sub: 'Booked on active events', icon: CalendarCheck2, bg: 'bg-blue-50 text-blue-600', cls: 'text-blue-600', filter: 'Assigned' },
          { label: 'Unavailable Crew', val: summaryStats.unavailable, sub: 'On leave, off-duty or inactive', icon: XCircle, bg: 'bg-rose-50 text-rose-600', cls: 'text-rose-600', filter: 'Unavailable' }
        ].map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => { setPageView('directory'); setAvailFilter(c.filter); }}
              className="crw-surface-white crw-card-shadow rounded-2xl border p-4 text-left hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold crw-text-muted">{c.label}</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${c.bg}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div className={`text-2xl font-black mt-2.5 ${c.cls}`}>{c.val}</div>
              <div className="text-[10px] crw-text-muted mt-0.5">{c.sub}</div>
            </button>
          );
        })}
      </div>

      {/* ================= VIEW NAVIGATION TABS ================= */}
      <div className="crw-surface-white crw-card-shadow rounded-2xl border p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'directory', label: 'Crew Members', icon: Users2 },
            { id: 'availability', label: 'Crew Availability', icon: Clock },
            { id: 'assign', label: 'Event Assignments', icon: Briefcase },
            { id: 'schedule', label: 'Crew Schedule', icon: CalendarDays }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = pageView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPageView(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                  active ? 'bg-[#6C3BFF] text-white shadow-xs' : 'crw-text-muted hover:bg-[#F1EDFF] hover:text-[#6C3BFF]'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {pageView === 'directory' && (
          <div className="inline-flex bg-[#F1EDFF] p-1 rounded-xl">
            {['cards', 'table'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setListMode(m)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize cursor-pointer ${
                  listMode === m ? 'bg-[#6C3BFF] text-white' : 'text-[#6C3BFF]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ================= 5 & 6. CREW DIRECTORY VIEW ================= */}
      {pageView === 'directory' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="crw-surface-white crw-card-shadow rounded-3xl border p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold crw-text-main">
                <Filter size={14} className="text-[#6C3BFF]" />
                <span>Search &amp; Filter Crew</span>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-[11px] font-bold text-[#6C3BFF] bg-[#F1EDFF] px-3 py-1 rounded-lg cursor-pointer"
                >
                  <RotateCcw size={12} /> Clear Filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
                <input
                  type="text"
                  placeholder="Crew Name"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className="crw-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
                />
              </div>
              <div className="relative">
                <Phone size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  className="crw-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="relative">
                <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68738D]" />
                <input
                  type="text"
                  placeholder="Email"
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  className="crw-input w-full border rounded-xl pl-8 pr-3 py-2 text-xs"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="crw-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
              >
                <option value="All">All Roles</option>
                {CREW_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                value={availFilter}
                onChange={(e) => setAvailFilter(e.target.value)}
                className="crw-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
              >
                <option value="All">All Availability</option>
                {['Available', 'Assigned', 'Unavailable', 'On Leave', 'Inactive'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="crw-input w-full border rounded-xl px-3 py-2 text-xs font-medium cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Card View or Table View */}
          {listMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCrew.map((c) => {
                const st = getCrewStatusBadge(c.availabilityStatus);
                return (
                  <div
                    key={c.crew_id}
                    onClick={() => setProfileCrewId(c.crew_id)}
                    className="crw-surface-white crw-card-shadow rounded-3xl border p-5 flex flex-col justify-between gap-4 hover:border-[#6C3BFF]/45 transition cursor-pointer"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          {c.meta.avatarUrl ? (
                            <img
                              src={c.meta.avatarUrl}
                              alt={c.name}
                              className="w-12 h-12 rounded-2xl object-cover border border-[#EAE8FB]"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-2xl bg-[#F1EDFF] text-[#6C3BFF] font-black text-base flex items-center justify-center">
                              {(c.name || 'C').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-black crw-text-main">{c.name}</span>
                              <span className="text-[10px] font-mono text-[#6C3BFF] font-bold">#CRW-{c.crew_id}</span>
                            </div>
                            <div className="text-xs font-bold text-[#6C3BFF]">{c.role}</div>
                            <div className="text-[10px] crw-text-muted">{c.meta.employmentType}</div>
                          </div>
                        </div>

                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold ${st.bg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {c.availabilityStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1 text-xs crw-text-muted">
                        <div className="flex items-center gap-1.5 font-mono">
                          <Phone size={12} className="text-[#6C3BFF]" /> {c.phone}
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Mail size={12} className="text-[#6C3BFF]" /> {c.email || '—'}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {c.meta.skills.slice(0, 3).map((sk) => (
                          <span key={sk} className="crw-surface-lavender border px-2 py-0.5 rounded-lg text-[10px] font-semibold crw-text-main">
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div
                      className="pt-3 border-t border-[#EAE8FB] flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[11px] font-bold crw-text-muted">
                        Assigned: <strong className="crw-text-main">{c.myAssignments.length}</strong> event(s)
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setProfileCrewId(c.crew_id)}
                          title="View Profile"
                          className="p-1.5 rounded-lg crw-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCrew(c)}
                          title="Edit"
                          className="p-1.5 rounded-lg crw-text-muted hover:text-[#6C3BFF] hover:bg-[#F1EDFF] cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => { setAssignPreselectCrewId(String(c.crew_id)); setAssignModalOpen(true); }}
                          title="Assign Event"
                          className="p-1.5 rounded-lg crw-text-muted hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                        >
                          <CalendarCheck2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => { setAvailTargetId(c.crew_id); setPageView('availability'); }}
                          title="Manage Availability"
                          className="p-1.5 rounded-lg crw-text-muted hover:text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Clock size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          title="Delete"
                          className="p-1.5 rounded-lg crw-text-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="crw-surface-white crw-card-shadow rounded-3xl border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[960px]">
                  <thead className="crw-surface-lavender border-b border-[#EAE8FB] text-[11px] uppercase crw-text-muted">
                    <tr>
                      <th className="py-3 px-3.5">Crew ID</th>
                      <th className="py-3 px-3.5">Full Name</th>
                      <th className="py-3 px-3.5">Contact</th>
                      <th className="py-3 px-3.5">Role &amp; Skills</th>
                      <th className="py-3 px-3.5">Assigned</th>
                      <th className="py-3 px-3.5">Availability</th>
                      <th className="py-3 px-3.5">Status</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EFFB]">
                    {filteredCrew.map((c) => {
                      const st = getCrewStatusBadge(c.availabilityStatus);
                      return (
                        <tr key={c.crew_id} onClick={() => setProfileCrewId(c.crew_id)} className="hover:bg-[#F8F7FF] cursor-pointer">
                          <td className="py-3 px-3.5 font-mono font-bold text-[#6C3BFF]">#CRW-{c.crew_id}</td>
                          <td className="py-3 px-3.5 font-bold crw-text-main">{c.name}</td>
                          <td className="py-3 px-3.5">
                            <div className="font-mono crw-text-main">{c.phone}</div>
                            <div className="text-[10px] crw-text-muted">{c.email || '—'}</div>
                          </td>
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-[#6C3BFF]">{c.role}</div>
                            <div className="text-[10px] crw-text-muted truncate max-w-[190px]">{c.meta.skills.join(', ')}</div>
                          </td>
                          <td className="py-3 px-3.5 font-bold">{c.myAssignments.length}</td>
                          <td className="py-3 px-3.5">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${st.bg}`}>
                              {c.availabilityStatus}
                            </span>
                          </td>
                          <td className="py-3 px-3.5">
                            <span className={`text-[10px] font-bold ${c.is_active !== false ? 'text-emerald-600' : 'text-slate-500'}`}>
                              {c.is_active !== false ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-3 px-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                            <button type="button" onClick={() => openEditCrew(c)} className="p-1.5 hover:text-[#6C3BFF] cursor-pointer"><Edit3 size={14} /></button>
                            <button type="button" onClick={() => setDeleteTarget(c)} className="p-1.5 hover:text-rose-600 cursor-pointer"><Trash2 size={14} /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= 10. CREW AVAILABILITY VIEW ================= */}
      {pageView === 'availability' && activeAvailCrew && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 crw-surface-white crw-card-shadow rounded-3xl border p-5 space-y-3">
            <h3 className="text-sm font-black crw-text-main">Select Crew Member</h3>
            <div className="space-y-2">
              {enrichedCrew.map((c) => {
                const st = getCrewStatusBadge(c.availabilityStatus);
                const selected = c.crew_id === activeAvailCrew.crew_id;
                return (
                  <button
                    key={c.crew_id}
                    type="button"
                    onClick={() => setAvailTargetId(c.crew_id)}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition cursor-pointer ${
                      selected ? 'border-[#6C3BFF] bg-[#F1EDFF]' : 'crw-surface-lavender hover:border-[#6C3BFF]/40'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold crw-text-main">{c.name}</div>
                      <div className="text-[10px] text-[#6C3BFF] font-semibold">{c.role}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${st.bg}`}>
                      {c.availabilityStatus}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 crw-surface-white crw-card-shadow rounded-3xl border p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <div>
                <h3 className="text-sm font-black crw-text-main">
                  Weekly Availability — {activeAvailCrew.name}
                </h3>
                <p className="text-[11px] crw-text-muted">
                  Configure Monday–Sunday working hours, unavailable dates &amp; leave periods
                </p>
              </div>
            </div>

            {/* Mon–Sun Schedule */}
            <div className="space-y-2">
              {WEEKDAYS.map((day) => {
                const slot = activeAvailCrew.meta.weeklySchedule[day] || { available: true, start: '06:30', end: '22:00' };
                return (
                  <div
                    key={day}
                    className={`flex flex-wrap items-center gap-3 p-3 rounded-2xl border ${
                      slot.available ? 'crw-surface-lavender' : 'bg-slate-50 border-slate-200 opacity-70'
                    }`}
                  >
                    <span className="w-24 text-xs font-bold crw-text-main">{day}</span>
                    {slot.available ? (
                      <>
                        <input
                          type="time"
                          value={slot.start}
                          onChange={(e) => {
                            const nextSched = {
                              ...activeAvailCrew.meta.weeklySchedule,
                              [day]: { ...slot, start: e.target.value }
                            };
                            updateCrewMetaField(activeAvailCrew.crew_id, { weeklySchedule: nextSched });
                          }}
                          className="crw-input border rounded-xl px-2.5 py-1 text-xs font-mono"
                        />
                        <span className="text-xs crw-text-muted">→</span>
                        <input
                          type="time"
                          value={slot.end}
                          onChange={(e) => {
                            const nextSched = {
                              ...activeAvailCrew.meta.weeklySchedule,
                              [day]: { ...slot, end: e.target.value }
                            };
                            updateCrewMetaField(activeAvailCrew.crew_id, { weeklySchedule: nextSched });
                          }}
                          className="crw-input border rounded-xl px-2.5 py-1 text-xs font-mono"
                        />
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold ml-auto">
                          Available
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-rose-600 flex-1">Unavailable / Off Day</span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const nextSched = {
                          ...activeAvailCrew.meta.weeklySchedule,
                          [day]: { ...slot, available: !slot.available }
                        };
                        updateCrewMetaField(activeAvailCrew.crew_id, { weeklySchedule: nextSched });
                        notify(`Updated ${day} availability for ${activeAvailCrew.name}.`);
                      }}
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                        slot.available ? 'bg-[#6C3BFF]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                          slot.available ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Unavailable Dates & Leave Periods */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="crw-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Mark Unavailable Date</h4>
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={unavailDateInput}
                    onChange={(e) => setUnavailDateInput(e.target.value)}
                    className="crw-input flex-1 border rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!unavailDateInput) return;
                      if (activeAvailCrew.meta.unavailableDates.includes(unavailDateInput)) return;
                      updateCrewMetaField(activeAvailCrew.crew_id, {
                        unavailableDates: [...activeAvailCrew.meta.unavailableDates, unavailDateInput]
                      });
                      setUnavailDateInput('');
                      notify(`Marked ${unavailDateInput} unavailable.`);
                    }}
                    className="bg-rose-500 hover:bg-rose-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Mark
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeAvailCrew.meta.unavailableDates.map((d) => (
                    <span key={d} className="bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1.5">
                      {d}
                      <button
                        type="button"
                        onClick={() =>
                          updateCrewMetaField(activeAvailCrew.crew_id, {
                            unavailableDates: activeAvailCrew.meta.unavailableDates.filter((x) => x !== d)
                          })
                        }
                        className="cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="crw-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Add Leave Period</h4>
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} className="crw-input border rounded-xl px-2.5 py-1.5 text-xs" />
                  <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} className="crw-input border rounded-xl px-2.5 py-1.5 text-xs" />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Reason (e.g. Annual Leave)"
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    className="crw-input flex-1 border rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!leaveFrom || !leaveTo) return;
                      updateCrewMetaField(activeAvailCrew.crew_id, {
                        leavePeriods: [
                          ...activeAvailCrew.meta.leavePeriods,
                          { id: Date.now(), from: leaveFrom, to: leaveTo, reason: leaveReason || 'Leave' }
                        ]
                      });
                      setLeaveFrom('');
                      setLeaveTo('');
                      setLeaveReason('');
                      notify('Leave period added.');
                    }}
                    className="bg-orange-500 hover:bg-orange-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="space-y-1">
                  {activeAvailCrew.meta.leavePeriods.map((lp) => (
                    <div key={lp.id} className="bg-orange-50 border border-orange-200 text-orange-800 px-3 py-1.5 rounded-xl text-[10px] flex justify-between items-center">
                      <span><strong>{lp.from} → {lp.to}</strong> ({lp.reason})</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCrewMetaField(activeAvailCrew.crew_id, {
                            leavePeriods: activeAvailCrew.meta.leavePeriods.filter((x) => x.id !== lp.id)
                          })
                        }
                        className="font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 11. EVENT ASSIGNMENTS WORKSPACE ================= */}
      {pageView === 'assign' && (
        <div className="crw-surface-white crw-card-shadow rounded-3xl border p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE8FB] pb-4">
            <div>
              <h3 className="text-sm font-black crw-text-main">Booking Crew Assignment Engine</h3>
              <p className="text-[11px] crw-text-muted">
                Assign multiple crew members per booking with automatic overlap &amp; leave conflict detection
              </p>
            </div>
            <select
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
              className="crw-input border rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
            >
              {bookings.map((b) => (
                <option key={b.booking_id} value={b.booking_id}>
                  #BKG-{b.booking_id} — {b.customer_name} ({String(b.event_date).slice(0, 10)})
                </option>
              ))}
            </select>
          </div>

          {selectedAssignBooking ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 crw-surface-lavender border rounded-2xl p-4 text-xs">
                <div><div className="text-[10px] crw-text-muted uppercase font-bold">Booking ID</div><div className="font-mono font-black text-[#6C3BFF]">#BKG-{selectedAssignBooking.booking_id}</div></div>
                <div><div className="text-[10px] crw-text-muted uppercase font-bold">Customer</div><div className="font-bold">{selectedAssignBooking.customer_name}</div></div>
                <div><div className="text-[10px] crw-text-muted uppercase font-bold">Event Category</div><div className="font-semibold truncate">{selectedAssignBooking.event_type}</div></div>
                <div><div className="text-[10px] crw-text-muted uppercase font-bold">Date &amp; Time</div><div className="font-mono">{String(selectedAssignBooking.event_date).slice(0, 10)} · {selectedAssignBooking.start_time}–{selectedAssignBooking.end_time}</div></div>
                <div className="sm:col-span-2"><div className="text-[10px] crw-text-muted uppercase font-bold">Event Location</div><div className="truncate">{selectedAssignBooking.venue_address}</div></div>
              </div>

              {/* Required Roles */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold crw-text-main">Required Roles:</span>
                {CREW_ROLES.map((r) => {
                  const active = requiredRoles.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() =>
                        setRequiredRoles((prev) =>
                          active ? prev.filter((x) => x !== r) : [...prev, r]
                        )
                      }
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                        active ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]' : 'crw-surface-lavender crw-text-muted'
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>

              {/* Currently Assigned to Selected Booking */}
              <div className="crw-surface-lavender border rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">
                  Assigned Crew for #BKG-{selectedAssignBooking.booking_id}
                </h4>
                {visibleAssignments.filter((a) => a.booking_id === selectedAssignBooking.booking_id).length === 0 ? (
                  <p className="text-xs crw-text-muted">No crew assigned yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {visibleAssignments
                      .filter((a) => a.booking_id === selectedAssignBooking.booking_id)
                      .map((a) => (
                        <div key={a.assignment_id} className="crw-surface-white border rounded-xl px-3 py-2 text-xs flex items-center gap-2">
                          <span className="font-bold crw-text-main">{a.crew_name}</span>
                          <span className="text-[10px] text-[#6C3BFF] font-semibold">({a.assigned_role})</span>
                          <button
                            type="button"
                            onClick={() => handleHideAssignment(a.assignment_id)}
                            className="text-rose-500 font-bold ml-1 cursor-pointer"
                            title="Remove assignment"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Available / Conflict Check List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {enrichedCrew.map((c) => {
                  const check = checkCrewAvailabilityForSlot(
                    c,
                    String(selectedAssignBooking.event_date).slice(0, 10),
                    selectedAssignBooking.start_time,
                    selectedAssignBooking.end_time,
                    selectedAssignBooking.booking_id
                  );
                  const alreadyHere = visibleAssignments.some(
                    (a) => a.booking_id === selectedAssignBooking.booking_id && a.crew_id === c.crew_id
                  );
                  return (
                    <div key={c.crew_id} className="crw-surface-lavender border rounded-2xl p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-black crw-text-main">{c.name}</div>
                        <div className="text-[11px] font-semibold text-[#6C3BFF]">{c.role}</div>
                        <div className="text-[10px] crw-text-muted truncate">{c.meta.skills.join(', ')}</div>
                        <div className={`text-[10px] font-bold mt-1 ${check.ok ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {alreadyHere ? 'Already Assigned to this Booking' : check.reason}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!check.ok || alreadyHere}
                        onClick={() => handleAssignCrewMember(c)}
                        className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-3.5 py-2 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer shrink-0"
                      >
                        {alreadyHere ? 'Assigned' : 'Assign'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-xs crw-text-muted">No bookings found to assign crew.</p>
          )}
        </div>
      )}

      {/* ================= 12. CREW SCHEDULE CALENDAR VIEW ================= */}
      {pageView === 'schedule' && (
        <div className="crw-surface-white crw-card-shadow rounded-3xl border overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#EAE8FB] crw-surface-lavender flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSchedDate(new Date(schedDate.getFullYear(), schedDate.getMonth() - 1, 1))}
                className="w-8 h-8 rounded-xl crw-surface-white border flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                onClick={() => setSchedDate(new Date(schedDate.getFullYear(), schedDate.getMonth() + 1, 1))}
                className="w-8 h-8 rounded-xl crw-surface-white border flex items-center justify-center cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
              <h3 className="text-sm font-black crw-text-main ml-1">
                {MONTH_NAMES[schedDate.getMonth()]} {schedDate.getFullYear()}
              </h3>
              <button
                type="button"
                onClick={() => {
                  const t = new Date();
                  setSchedDate(new Date(t.getFullYear(), t.getMonth(), 1));
                }}
                className="ml-2 text-[10px] px-2.5 py-1 border border-[#6C3BFF] text-[#6C3BFF] rounded-lg font-bold cursor-pointer"
              >
                Today
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Search Crew / Booking ID"
                value={schedSearch}
                onChange={(e) => setSchedSearch(e.target.value)}
                className="crw-input border rounded-xl px-3 py-1.5 text-xs"
              />
              <select
                value={schedRoleFilter}
                onChange={(e) => setSchedRoleFilter(e.target.value)}
                className="crw-input border rounded-xl px-3 py-1.5 text-xs cursor-pointer"
              >
                <option value="All">All Roles</option>
                {CREW_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <div className="flex bg-[#F1EDFF] p-0.5 rounded-xl">
                {['month', 'week', 'day'].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSchedView(v)}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg capitalize cursor-pointer ${
                      schedView === v ? 'bg-[#6C3BFF] text-white' : 'text-[#6C3BFF]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4">
            {schedView === 'month' && (() => {
              const y = schedDate.getFullYear();
              const m = schedDate.getMonth();
              const first = new Date(y, m, 1).getDay();
              const dim = new Date(y, m + 1, 0).getDate();
              const cells = [];
              for (let i = 0; i < first; i++) cells.push(null);
              for (let d = 1; d <= dim; d++) cells.push(d);
              return (
                <div>
                  <div className="grid grid-cols-7 mb-1">
                    {DAY_SHORT.map((d) => (
                      <div key={d} className="text-center text-[11px] font-bold crw-text-muted py-1.5">{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {cells.map((day, idx) => {
                      if (!day) return <div key={`e-${idx}`} className="min-h-[84px]" />;
                      const ds = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const dayItems = filteredScheduleAssignments.filter(
                        (a) => String(a.assignment_date || '').slice(0, 10) === ds
                      );
                      const isToday = ds === todayStr;
                      return (
                        <div
                          key={day}
                          className={`min-h-[84px] rounded-xl border p-1.5 ${
                            isToday ? 'border-[#6C3BFF] bg-[#F1EDFF]/50' : 'border-[#EAE8FB] bg-white'
                          }`}
                        >
                          <div className={`text-[11px] font-bold mb-1 ${isToday ? 'text-[#6C3BFF]' : 'crw-text-main'}`}>
                            {day}
                          </div>
                          <div className="space-y-1">
                            {dayItems.map((it) => (
                              <div
                                key={it.assignment_id}
                                className="text-[9px] rounded px-1.5 py-0.5 bg-blue-50 border border-blue-200 text-blue-700 font-semibold truncate"
                                title={`#BKG-${it.booking_id} | ${it.crew_name} (${it.assigned_role}) | ${it.start_time}-${it.end_time} | ${it.booking?.venue_address || ''}`}
                              >
                                {it.crew_name} · #{it.booking_id}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {schedView !== 'month' && (
              <div className="space-y-2">
                {filteredScheduleAssignments.length === 0 ? (
                  <p className="text-xs crw-text-muted text-center py-8">No crew assignments match the current filter.</p>
                ) : (
                  filteredScheduleAssignments
                    .filter((a) => schedView === 'week' || String(a.assignment_date).slice(0, 10) === todayStr)
                    .map((a) => (
                      <div key={a.assignment_id} className="crw-surface-lavender border rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-bold crw-text-main">
                            <span className="font-mono text-[#6C3BFF] mr-2">#BKG-{a.booking_id}</span>
                            {a.booking?.event_type || 'Studio Event'} — {a.crew_name} ({a.assigned_role})
                          </div>
                          <div className="text-[11px] crw-text-muted flex items-center gap-3 mt-0.5">
                            <span className="font-mono">{a.assignment_date} ({a.start_time} – {a.end_time})</span>
                            <span className="flex items-center gap-1"><MapPin size={11} /> {a.booking?.venue_address || 'Studio Venue'}</span>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 9. CREW PROFILE DETAILS DRAWER ================= */}
      {profileCrew && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex justify-end"
          onClick={() => setProfileCrewId(null)}
        >
          <div
            className="crw-surface-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl border-l border-[#EAE8FB] p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-4">
              <div className="flex items-center gap-3">
                {profileCrew.meta.avatarUrl ? (
                  <img src={profileCrew.meta.avatarUrl} alt={profileCrew.name} className="w-12 h-12 rounded-2xl object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-[#F1EDFF] text-[#6C3BFF] font-black text-lg flex items-center justify-center">
                    {profileCrew.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-black crw-text-main">{profileCrew.name}</h3>
                  <p className="text-xs text-[#6C3BFF] font-bold">
                    #CRW-{profileCrew.crew_id} · {profileCrew.role}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setProfileCrewId(null)} className="crw-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Performance Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                ['Assigned Events', profileCrew.myAssignments.length],
                ['Completed', profileCrew.completedCount],
                ['Upcoming', profileCrew.upcomingCount],
                ['Cancelled', profileCrew.cancelledCount]
              ].map(([lbl, val]) => (
                <div key={lbl} className="crw-surface-lavender border rounded-2xl p-3">
                  <div className="text-[10px] font-bold uppercase crw-text-muted">{lbl}</div>
                  <div className="text-lg font-black text-[#6C3BFF] mt-0.5">{val}</div>
                </div>
              ))}
            </div>

            {/* Profile Info */}
            <div className="crw-surface-lavender border rounded-2xl p-4 space-y-2 text-xs">
              <div className="font-black uppercase text-[#6C3BFF] flex items-center gap-1.5"><Award size={13} /> Profile Details</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div><span className="crw-text-muted">Phone:</span> <strong className="font-mono">{profileCrew.phone}</strong></div>
                <div><span className="crw-text-muted">Email:</span> <strong>{profileCrew.email || '—'}</strong></div>
                <div><span className="crw-text-muted">Experience:</span> <strong>{profileCrew.meta.experience}</strong></div>
                <div><span className="crw-text-muted">Status:</span> <strong>{profileCrew.availabilityStatus}</strong></div>
              </div>
              <div><span className="crw-text-muted">Skills:</span> <strong>{profileCrew.meta.skills.join(', ')}</strong></div>
            </div>

            {/* Assignment History */}
            <div className="crw-surface-lavender border rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="font-black uppercase text-[#6C3BFF]">Assignment History</div>
              {profileCrew.myAssignments.length === 0 ? (
                <p className="crw-text-muted">No assignments yet.</p>
              ) : (
                <div className="space-y-2">
                  {profileCrew.myAssignments.map((a) => (
                    <div key={a.assignment_id} className="crw-surface-white border rounded-xl p-3 flex justify-between items-center">
                      <div>
                        <div className="font-bold crw-text-main">
                          #BKG-{a.booking_id} — {a.booking?.customer_name || 'Client'}
                        </div>
                        <div className="text-[11px] crw-text-muted">
                          {a.booking?.event_type || 'Event'} · {a.assigned_role}
                        </div>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <div>{a.assignment_date}</div>
                        <div className="crw-text-muted">{a.start_time}–{a.end_time}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Internal Notes */}
            <div className="crw-surface-lavender border rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black uppercase text-[#6C3BFF] flex items-center gap-1.5">
                  <MessageSquare size={13} /> Internal Admin Notes
                </span>
                <span className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                  <Lock size={10} /> Internal Only
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newNoteText.trim()) return;
                  const entry = {
                    id: Date.now(),
                    text: newNoteText.trim(),
                    author: user?.full_name || 'Super Admin',
                    date: new Date().toISOString()
                  };
                  updateCrewMetaField(profileCrew.crew_id, {
                    internalNotes: [entry, ...(profileCrew.meta.internalNotes || [])]
                  });
                  setNewNoteText('');
                  notify('Crew note added.');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  placeholder="Add internal note about crew member..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="crw-input flex-1 border rounded-xl px-3 py-2 text-xs"
                />
                <button type="submit" className="bg-[#6C3BFF] text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
                  Save
                </button>
              </form>
              {(profileCrew.meta.internalNotes || []).map((n) => (
                <div key={n.id} className="crw-surface-white border rounded-xl p-2.5">
                  <p className="crw-text-main">{n.text}</p>
                  <div className="text-[10px] crw-text-muted mt-1 flex justify-between">
                    <span>{n.author}</span>
                    <span>{new Date(n.date).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= 8. ADD / EDIT CREW MODAL ================= */}
      {formMode && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setFormMode(null)}
        >
          <div
            className="crw-surface-white border rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 crw-surface-white border-b border-[#EAE8FB] px-6 py-4 flex items-center justify-between rounded-t-3xl z-10">
              <h3 className="text-base font-black crw-text-main">
                {formMode === 'add' ? 'Add Crew Member' : `Edit Crew Member #CRW-${editingCrewId}`}
              </h3>
              <button type="button" onClick={() => setFormMode(null)} className="crw-text-muted cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCrew} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} /> {formError}
                </div>
              )}

              {/* Personal Info */}
              <div className="crw-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Personal Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="text" required placeholder="Full Name *" value={crewForm.name} onChange={(e) => setCrewForm({ ...crewForm, name: e.target.value })} className="crw-input border rounded-xl p-2.5 text-xs" />
                  <input type="tel" maxLength={10} required placeholder="Phone (0771234567) *" value={crewForm.phone} onChange={(e) => setCrewForm({ ...crewForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="crw-input border rounded-xl p-2.5 text-xs font-mono" />
                  <input type="email" placeholder="Email" value={crewForm.email} onChange={(e) => setCrewForm({ ...crewForm, email: e.target.value })} className="crw-input border rounded-xl p-2.5 text-xs" />
                  <input type="text" placeholder="Address" value={crewForm.address} onChange={(e) => setCrewForm({ ...crewForm, address: e.target.value })} className="crw-input border rounded-xl p-2.5 text-xs" />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6C3BFF] cursor-pointer">
                  <Upload size={13} /> Upload Profile Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => setCrewForm((prev) => ({ ...prev, avatarUrl: String(r.result || '') }));
                      r.readAsDataURL(f);
                    }}
                  />
                </label>
              </div>

              {/* Professional Info */}
              <div className="crw-surface-lavender border rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-[#6C3BFF]">Professional Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select value={crewForm.role} onChange={(e) => setCrewForm({ ...crewForm, role: e.target.value })} className="crw-input border rounded-xl p-2.5 text-xs font-semibold">
                    {CREW_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <input type="text" placeholder="Experience (e.g. 5 Years)" value={crewForm.experience} onChange={(e) => setCrewForm({ ...crewForm, experience: e.target.value })} className="crw-input border rounded-xl p-2.5 text-xs" />
                  <input type="text" placeholder="Specializations" value={crewForm.specializations} onChange={(e) => setCrewForm({ ...crewForm, specializations: e.target.value })} className="crw-input border rounded-xl p-2.5 text-xs" />
                </div>

                <div>
                  <label className="block text-[11px] font-bold crw-text-main mb-1.5">Skills (Multi-Select)</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SKILL_SUGGESTIONS.map((sk) => {
                      const active = crewForm.skills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() =>
                            setCrewForm((prev) => ({
                              ...prev,
                              skills: active ? prev.skills.filter((x) => x !== sk) : [...prev.skills, sk]
                            }))
                          }
                          className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer ${
                            active ? 'bg-[#6C3BFF] text-white border-[#6C3BFF]' : 'crw-surface-white crw-text-muted'
                          }`}
                        >
                          {sk}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Employment Info */}
              <div className="crw-surface-lavender border rounded-2xl p-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold crw-text-main mb-1">Crew Type</label>
                  <select value={crewForm.employmentType} onChange={(e) => setCrewForm({ ...crewForm, employmentType: e.target.value })} className="crw-input w-full border rounded-xl p-2.5 text-xs">
                    {['Full-Time', 'Part-Time', 'Freelance'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold crw-text-main mb-1">Status</label>
                  <select value={crewForm.is_active ? 'Active' : 'Inactive'} onChange={(e) => setCrewForm({ ...crewForm, is_active: e.target.value === 'Active' })} className="crw-input w-full border rounded-xl p-2.5 text-xs">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFormMode(null)} className="crw-surface-lavender border px-5 py-2.5 rounded-xl text-xs font-bold crw-text-muted cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="bg-[#6C3BFF] hover:bg-[#5826ea] text-white px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer">
                  {saving ? 'Saving...' : 'Save Crew Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= QUICK ASSIGN EVENT MODAL ================= */}
      {assignModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAssignModalOpen(false)}
        >
          <div className="crw-surface-white border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#EAE8FB] pb-3">
              <h3 className="text-sm font-black crw-text-main">Assign Crew Member to Event</h3>
              <button type="button" onClick={() => setAssignModalOpen(false)} className="crw-text-muted cursor-pointer"><X size={18} /></button>
            </div>
            <div className="space-y-3 text-xs">
              <select value={selectedBookingId} onChange={(e) => setSelectedBookingId(e.target.value)} className="crw-input w-full border rounded-xl p-2.5 text-xs font-semibold">
                {bookings.map((b) => (
                  <option key={b.booking_id} value={b.booking_id}>
                    #BKG-{b.booking_id} — {b.customer_name} ({String(b.event_date).slice(0, 10)})
                  </option>
                ))}
              </select>
              <select value={assignPreselectCrewId} onChange={(e) => setAssignPreselectCrewId(e.target.value)} className="crw-input w-full border rounded-xl p-2.5 text-xs font-semibold">
                <option value="">Select Crew Member...</option>
                {enrichedCrew.map((c) => (
                  <option key={c.crew_id} value={c.crew_id}>{c.name} ({c.role})</option>
                ))}
              </select>
              <input type="text" placeholder="Assigned Role (optional)" value={assignRoleOverride} onChange={(e) => setAssignRoleOverride(e.target.value)} className="crw-input w-full border rounded-xl p-2.5 text-xs" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAssignModalOpen(false)} className="crw-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold crw-text-muted cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const cr = enrichedCrew.find((x) => String(x.crew_id) === String(assignPreselectCrewId));
                  if (!cr) return notify('Select a crew member.');
                  await handleAssignCrewMember(cr);
                  setAssignModalOpen(false);
                }}
                className="bg-[#6C3BFF] text-white px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                Confirm Assign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= DELETE CONFIRMATION ================= */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="crw-surface-white border rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle size={20} />
              <h3 className="text-sm font-black">Delete Crew Member?</h3>
            </div>
            <p className="text-xs crw-text-muted">
              {deleteTarget.myAssignments.length > 0 ? (
                <>
                  <strong>{deleteTarget.name}</strong> has {deleteTarget.myAssignments.length} active assignment(s). Set status to Inactive instead.
                </>
              ) : (
                <>Permanently remove <strong>{deleteTarget.name}</strong> from studio crew?</>
              )}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="crw-surface-lavender border px-4 py-2 rounded-xl text-xs font-bold crw-text-muted cursor-pointer">Cancel</button>
              {deleteTarget.myAssignments.length === 0 && (
                <button type="button" onClick={handleConfirmDelete} className="bg-rose-600 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">Delete</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
