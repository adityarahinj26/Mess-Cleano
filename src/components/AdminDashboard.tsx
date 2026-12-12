import React from 'react';
import {
  AlertOctagon,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { ActiveTab, ComplaintRecord } from '../types/cleancanteen';
import { SmartImage } from './SmartImage';
import { formatRelativeTime, SeverityLabel, StatusLabel } from './StatusBadges';

interface AdminDashboardProps {
  complaints: ComplaintRecord[];
  loading: boolean;
  onNavigate: (tab: ActiveTab) => void;
  onSelectComplaint: (complaint: ComplaintRecord) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  complaints,
  loading,
  onNavigate,
  onSelectComplaint,
}) => {
  const total = complaints.length;
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const openCritical = complaints.filter(
    (c) => c.severity === 'Critical' && c.status !== 'Resolved'
  ).length;
  const totalCritical = complaints.filter((c) => c.severity === 'Critical').length;

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const resolvedWithTime = complaints.filter(
    (c) => c.status === 'Resolved' && c.resolvedAtMs && c.resolvedAtMs >= c.createdAtMs
  );
  const avgMinutes =
    resolvedWithTime.length > 0
      ? Math.round(
          resolvedWithTime.reduce(
            (sum, c) => sum + ((c.resolvedAtMs || c.createdAtMs) - c.createdAtMs) / 60000,
            0
          ) / resolvedWithTime.length
        )
      : null;

  const recent = complaints.slice(0, 5);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            Canteen Operations Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Real-time hygiene complaints, staff dispatch, and SLA tracking
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('admin-manage')}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-semibold shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Open Complaint Queue</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </header>

      {/* Critical Alert Banner */}
      {openCritical > 0 && (
        <section className="rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#DC2626] text-white flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#DC2626] dark:text-red-300 tabular-nums">
                {openCritical} Open Critical {openCritical === 1 ? 'Complaint' : 'Complaints'}
              </h2>
              <p className="text-xs text-red-700 dark:text-red-300/90">
                Immediate sanitation staff dispatch is required.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin-manage')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Triage Critical
          </button>
        </section>
      )}

      {/* 5-KPI Grid */}
      <section aria-label="Admin KPI summary" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total</span>
            <ClipboardList className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
          </div>
          <span className="font-display text-2xl font-bold text-[#1E293B] dark:text-white tabular-nums">
            {total}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">All reports</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Pending</span>
            <Clock className="w-4 h-4 text-[#F59E0B]" />
          </div>
          <span className="font-display text-2xl font-bold text-[#B45309] dark:text-[#F59E0B] tabular-nums">
            {pending}
          </span>
          <span className="text-xs text-[#B45309] dark:text-[#F59E0B]">Awaiting action</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">In Progress</span>
            <Wrench className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
          </div>
          <span className="font-display text-2xl font-bold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
            {inProgress}
          </span>
          <span className="text-xs text-[#0F766E] dark:text-[#14B8A6]">Staff assigned</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          </div>
          <span className="font-display text-2xl font-bold text-[#16A34A] dark:text-green-400 tabular-nums">
            {resolved}
          </span>
          <span className="text-xs text-[#16A34A] dark:text-green-400 tabular-nums">
            {resolutionRate}% cleared
          </span>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Critical</span>
            <AlertOctagon className="w-4 h-4 text-[#DC2626]" />
          </div>
          <span className="font-display text-2xl font-bold text-[#DC2626] dark:text-red-400 tabular-nums">
            {totalCritical}
          </span>
          <span className="text-xs text-[#DC2626] dark:text-red-400 tabular-nums">
            {openCritical} open now
          </span>
        </div>
      </section>

      {/* Resolution Snapshot + Recent Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Analytics Snapshot */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
              <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
                Resolution Performance
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-analytics')}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline cursor-pointer"
            >
              Analytics
            </button>
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-display text-3xl font-bold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
                {resolutionRate}%
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {avgMinutes !== null ? `Avg resolution: ${avgMinutes} mins` : 'Waiting for resolved tickets'}
              </p>
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-[#16A34A] rounded-full transition-all duration-300"
              style={{ width: `${resolutionRate}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <div>
              <p className="font-mono text-sm font-bold text-[#B45309] dark:text-[#F59E0B] tabular-nums">
                {pending}
              </p>
              <p className="text-[11px] text-slate-500">Pending</p>
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
                {inProgress}
              </p>
              <p className="text-[11px] text-slate-500">Active</p>
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-[#16A34A] dark:text-green-400 tabular-nums">
                {resolved}
              </p>
              <p className="text-[11px] text-slate-500">Done</p>
            </div>
          </div>
        </div>

        {/* Recent Incoming Complaints */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
              Live Student Submissions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('admin-manage')}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline cursor-pointer"
            >
              Manage All
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No student complaints have been submitted yet. Live complaints appear here automatically.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {recent.map((c) => (
                <button
                  key={c.complaintId}
                  type="button"
                  onClick={() => onSelectComplaint(c)}
                  className="w-full text-left p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-[#0F766E] transition-colors flex items-center gap-3.5 cursor-pointer"
                >
                  <SmartImage
                    src={c.photoURL}
                    alt={`${c.category} at ${c.location}`}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                    fallbackLabel={c.category}
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                        #{c.complaintId}
                      </span>
                      <StatusLabel status={c.status} />
                    </div>
                    <p className="text-sm font-bold text-[#1E293B] dark:text-white truncate">
                      {c.category} · {c.location}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">
                        {c.studentName} ({c.studentId})
                      </span>
                      <span aria-hidden="true">·</span>
                      <SeverityLabel severity={c.severity} />
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums shrink-0">{formatRelativeTime(c.createdAtMs)}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
