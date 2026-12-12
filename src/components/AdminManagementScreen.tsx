import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  Search,
  UploadCloud,
  UserCheck,
  X,
} from 'lucide-react';
import type { AdminUpdateComplaintInput } from '../hooks/useCleanCanteenData';
import {
  compressImageFromSource,
  uploadPhotoWithProgress,
  type CompressedPhotoResult,
} from '../lib/imageUtils';
import {
  CLEANING_STAFF,
  COMPLAINT_LOCATIONS,
  COMPLAINT_SEVERITIES,
  COMPLAINT_STATUSES,
  type ComplaintRecord,
  type ComplaintStatus,
} from '../types/cleancanteen';
import { SmartImage } from './SmartImage';
import { formatRelativeTime, SeverityLabel, StatusLabel } from './StatusBadges';

interface AdminManagementScreenProps {
  complaints: ComplaintRecord[];
  loading: boolean;
  onUpdateComplaint: (input: AdminUpdateComplaintInput) => Promise<void>;
  onSelectComplaint: (complaint: ComplaintRecord) => void;
}

export const AdminManagementScreen: React.FC<AdminManagementScreenProps> = ({
  complaints,
  loading,
  onUpdateComplaint,
  onSelectComplaint,
}) => {
  const [searchId, setSearchId] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [locationFilter, setLocationFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');

  // Active complaint being edited
  const [editing, setEditing] = useState<ComplaintRecord | null>(null);
  const [staff, setStaff] = useState<string>(CLEANING_STAFF[0]);
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('In Progress');
  const [remarks, setRemarks] = useState('');
  const [resolutionPhoto, setResolutionPhoto] = useState<CompressedPhotoResult | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const resolutionInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = searchId.toLowerCase().trim();
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (severityFilter !== 'All' && c.severity !== severityFilter) return false;
      if (locationFilter !== 'All' && c.location !== locationFilter) return false;

      if (dateFilter === 'today' && c.createdAtMs < startOfToday.getTime()) return false;
      if (dateFilter === '7d' && c.createdAtMs < now - 7 * 86400000) return false;
      if (dateFilter === '30d' && c.createdAtMs < now - 30 * 86400000) return false;

      if (
        q &&
        !c.complaintId.toLowerCase().includes(q) &&
        !c.studentName.toLowerCase().includes(q) &&
        !c.studentId.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, searchId, statusFilter, severityFilter, locationFilter, dateFilter]);

  const openModal = (c: ComplaintRecord) => {
    setEditing(c);
    setStaff(c.assignedTo || CLEANING_STAFF[0]);
    setNextStatus(c.status === 'Pending' ? 'In Progress' : c.status);
    setRemarks(c.managerRemarks || '');
    setResolutionPhoto(null);
    setUploadPct(0);
    setModalError(null);
  };

  const handleResolutionPhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setModalError(null);
    try {
      const compressed = await compressImageFromSource(file, 1080, 0.78);
      setResolutionPhoto(compressed);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Could not process resolution image.');
    }
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setModalError(null);
    setSaving(true);
    setUploadPct(0);

    try {
      let resolutionURL = editing.resolutionPhotoURL || '';
      if (resolutionPhoto) {
        resolutionURL = await uploadPhotoWithProgress(
          resolutionPhoto.blob,
          'resolution-photos',
          `${editing.complaintId}-resolved-${Date.now()}.jpg`,
          (pct) => setUploadPct(pct)
        );
      }

      await onUpdateComplaint({
        complaint: editing,
        status: nextStatus,
        assignedTo: staff,
        managerRemarks: remarks,
        resolutionPhotoURL: resolutionURL,
      });

      const updatedId = editing.complaintId;
      setEditing(null);
      setToast(`Complaint #${updatedId} updated (${nextStatus}) and student notified.`);
      window.setTimeout(() => setToast(null), 5000);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to update complaint.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            Manage Complaints
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Assign cleaning staff, update statuses, and upload after-cleaning verification photos
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
          Showing {filtered.length} of {complaints.length}
        </span>
      </header>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2.5 p-3.5 rounded-xl bg-green-50 dark:bg-green-950/60 border border-green-200 dark:border-green-800 text-[#16A34A] dark:text-green-300 text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Search ID or student..."
            className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ComplaintStatus)}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:outline-none"
        >
          <option value="All">All Severities</option>
          {COMPLAINT_SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by location"
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:outline-none"
        >
          <option value="All">All Locations</option>
          {COMPLAINT_LOCATIONS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as 'all' | 'today' | '7d' | '30d')}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs focus:border-[#0F766E] focus:outline-none"
        >
          <option value="all">All Dates</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
        </select>
      </section>

      {/* Complaint Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No complaints match the current search or filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c) => (
            <article
              key={c.complaintId}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <SmartImage
                  src={c.photoURL}
                  alt={`${c.category} at ${c.location}`}
                  className="w-20 h-20 rounded-xl object-cover shrink-0"
                  fallbackLabel={c.category}
                />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                      #{c.complaintId}
                    </span>
                    <SeverityLabel severity={c.severity} />
                  </div>
                  <h2 className="text-sm font-bold text-[#1E293B] dark:text-white truncate">
                    {c.category} · {c.location}
                    {c.zoneDetail ? ` (${c.zoneDetail})` : ''}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {c.studentName} ({c.studentId}) · {formatRelativeTime(c.createdAtMs)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                    {c.description}
                  </p>
                </div>
              </div>

              <footer className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <StatusLabel status={c.status} />
                  {c.assignedTo && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{c.assignedTo.split('(')[0].trim()}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectComplaint(c)}
                    aria-label={`View details for ${c.complaintId}`}
                    className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal(c)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {c.status === 'Pending'
                      ? 'Assign & Update'
                      : c.status === 'In Progress'
                        ? 'Mark Resolved'
                        : 'Update'}
                  </button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}

      {/* Triage / Assign / Resolve Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="triage-title"
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveUpdate}
            className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="triage-title" className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
                  Update #{editing.complaintId}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {editing.category} · {editing.location} ({editing.studentName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 text-[#DC2626] text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                Assign Cleaning Staff
              </span>
              <select
                value={staff}
                onChange={(e) => setStaff(e.target.value)}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:outline-none"
              >
                {CLEANING_STAFF.map((member) => (
                  <option key={member} value={member}>
                    {member}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                Complaint Status
              </span>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:outline-none"
              >
                {COMPLAINT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                Manager Remarks
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Describe action taken (e.g. Dispatched housekeeping staff with sanitizer and cleared waste trays)..."
                className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm focus:border-[#0F766E] focus:outline-none"
              />
            </label>

            {/* After-Cleaning Verification Photo */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                After-Cleaning Verification Photo (optional)
              </span>
              <input
                ref={resolutionInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleResolutionPhotoPick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => resolutionInputRef.current?.click()}
                className="p-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 hover:border-[#0F766E] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[#1E293B] dark:text-slate-200">
                  <Camera className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
                  <span>
                    {resolutionPhoto
                      ? `New photo ready (${resolutionPhoto.sizeKB} KB)`
                      : editing.resolutionPhotoURL
                        ? 'Replace existing verification photo'
                        : 'Capture / Upload After-Cleaning Photo'}
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                  {resolutionPhoto ? 'Change' : 'Select'}
                </span>
              </button>

              {(resolutionPhoto?.dataUrl || editing.resolutionPhotoURL) && (
                <SmartImage
                  src={resolutionPhoto?.dataUrl || editing.resolutionPhotoURL}
                  alt="After cleaning verification preview"
                  className="w-full h-36 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
                  fallbackLabel="Verification Photo"
                />
              )}
            </div>

            {saving && uploadPct > 0 && (
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]">
                  <span className="inline-flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4" />
                    Uploading verification photo...
                  </span>
                  <span className="font-mono tabular-nums">{uploadPct}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-teal-200 dark:bg-teal-900 overflow-hidden">
                  <div className="h-full bg-[#0F766E]" style={{ width: `${uploadPct}%` }} />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
            >
              {saving ? 'Saving Update...' : 'Save & Notify Student'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
