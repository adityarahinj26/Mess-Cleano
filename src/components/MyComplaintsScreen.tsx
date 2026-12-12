import React, { useMemo, useState } from 'react';
import { Camera, Plus, Search, SearchX } from 'lucide-react';
import type { ActiveTab, ComplaintRecord, ComplaintStatus } from '../types/cleancanteen';
import { SmartImage } from './SmartImage';
import { formatRelativeTime, SeverityLabel, StatusLabel } from './StatusBadges';

interface MyComplaintsScreenProps {
  complaints: ComplaintRecord[];
  loading: boolean;
  onNavigate: (tab: ActiveTab) => void;
  onSelectComplaint: (complaint: ComplaintRecord) => void;
}

export const MyComplaintsScreen: React.FC<MyComplaintsScreenProps> = ({
  complaints,
  loading,
  onNavigate,
  onSelectComplaint,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return complaints.filter((c) => {
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesSearch =
        !q ||
        c.complaintId.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        (c.zoneDetail || '').toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [complaints, searchQuery, statusFilter]);

  const counts = useMemo(
    () => ({
      All: complaints.length,
      Pending: complaints.filter((c) => c.status === 'Pending').length,
      'In Progress': complaints.filter((c) => c.status === 'In Progress').length,
      Resolved: complaints.filter((c) => c.status === 'Resolved').length,
    }),
    [complaints]
  );

  const filterTabs: Array<'All' | ComplaintStatus> = ['All', 'Pending', 'In Progress', 'Resolved'];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            My Complaints
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track live cleanup progress and supervisor remarks
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('raise')}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Report</span>
        </button>
      </header>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by #CC ID, category, or location..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#1E293B] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[#0F766E]'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
            {complaints.length === 0 ? <Camera className="w-6 h-6" /> : <SearchX className="w-6 h-6" />}
          </div>
          <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
            {complaints.length === 0 ? 'No complaints submitted yet' : 'No matching complaints'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
            {complaints.length === 0
              ? 'When you submit hygiene reports, they will appear here with real-time updates.'
              : 'Try clearing your search term or switching the status filter.'}
          </p>
          {complaints.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('All');
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] cursor-pointer"
            >
              Clear Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('raise')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
            >
              Report an Issue
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c) => (
            <button
              key={c.complaintId}
              type="button"
              onClick={() => onSelectComplaint(c)}
              className="w-full text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#0F766E] p-4 shadow-xs transition-all flex items-center gap-4 cursor-pointer"
            >
              <SmartImage
                src={c.photoURL}
                alt={`${c.category} at ${c.location}`}
                className="w-20 h-20 rounded-xl object-cover shrink-0"
                fallbackLabel={c.category}
              />
              <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    #{c.complaintId}
                  </span>
                  <StatusLabel status={c.status} />
                </div>
                <h2 className="text-sm font-bold text-[#1E293B] dark:text-white truncate">
                  {c.category} · {c.location}
                  {c.zoneDetail ? ` (${c.zoneDetail})` : ''}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {c.description}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <SeverityLabel severity={c.severity} />
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums truncate">{formatRelativeTime(c.createdAtMs)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
