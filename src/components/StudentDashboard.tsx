import React from 'react';
import {
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ActiveTab, AppNotification, ComplaintRecord } from '../types/cleancanteen';
import { SmartImage } from './SmartImage';
import { formatRelativeTime, SeverityLabel, StatusLabel } from './StatusBadges';

interface StudentDashboardProps {
  complaints: ComplaintRecord[];
  notifications: AppNotification[];
  loading: boolean;
  onNavigate: (tab: ActiveTab) => void;
  onSelectComplaint: (complaint: ComplaintRecord) => void;
  onOpenNotifications: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  complaints,
  notifications,
  loading,
  onNavigate,
  onSelectComplaint,
  onOpenNotifications,
}) => {
  const { userProfile } = useAuth();

  const totalCount = complaints.length;
  const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const recentComplaints = complaints.slice(0, 4);
  const unreadNotifications = notifications.filter((n) => !n.isRead).slice(0, 2);

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome & Hero CTA */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#115E59] text-white p-6 shadow-sm flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-teal-100">
                Welcome back, {userProfile?.fullName || 'Student'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Spot an unhygienic area in the canteen?
              </h1>
              <p className="text-sm text-teal-50/90 max-w-lg leading-relaxed">
                Capture a live photograph and notify the mess supervisor immediately. Average cleanup response is under 40 minutes.
              </p>
            </div>
            <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-white/15 text-white items-center justify-center shrink-0">
              <Camera className="w-6 h-6" aria-hidden="true" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('raise')}
            className="w-full sm:w-auto sm:self-start min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-white text-[#0F766E] hover:bg-teal-50 font-bold text-sm shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <Camera className="w-5 h-5" aria-hidden="true" />
            <span>RAISE COMPLAINT</span>
          </button>
        </div>

        {/* Notifications Preview Card */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
                Recent Alerts
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenNotifications}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          {unreadNotifications.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-4 gap-2">
              <ShieldCheck className="w-6 h-6 text-[#14B8A6]" aria-hidden="true" />
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                No unread alerts right now.
              </p>
              <p className="text-[11px] text-slate-400">
                You will be notified immediately when staff updates your reports.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {unreadNotifications.map((n) => (
                <button
                  key={n.notificationId}
                  type="button"
                  onClick={onOpenNotifications}
                  className="w-full text-left p-3 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 hover:border-[#0F766E] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1E293B] dark:text-slate-100 truncate">
                      {n.title}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                      {formatRelativeTime(n.createdAtMs)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                    {n.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4-KPI Summary Grid */}
      <section aria-label="My complaint statistics" className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Submitted</span>
            <ClipboardList className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
          </div>
          <span className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] dark:text-white tabular-nums">
            {totalCount}
          </span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">All reports</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Pending</span>
            <Clock className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <span className="font-display text-2xl sm:text-3xl font-bold text-[#B45309] dark:text-[#F59E0B] tabular-nums">
            {pendingCount}
          </span>
          <span className="text-xs font-medium text-[#B45309] dark:text-[#F59E0B]">In queue</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">In Progress</span>
            <Wrench className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
          </div>
          <span className="font-display text-2xl sm:text-3xl font-bold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
            {inProgressCount}
          </span>
          <span className="text-xs font-medium text-[#0F766E] dark:text-[#14B8A6]">Staff assigned</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <span className="font-display text-2xl sm:text-3xl font-bold text-[#16A34A] dark:text-green-400 tabular-nums">
            {resolvedCount}
          </span>
          <span className="text-xs font-medium text-[#16A34A] dark:text-green-400">Verified clean</span>
        </div>
      </section>

      {/* Recent Complaints */}
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
            Recent Complaints
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('my-complaints')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6] hover:underline cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : recentComplaints.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-[#14B8A6] flex items-center justify-center">
              <Camera className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
              No hygiene complaints submitted yet
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              Keep our campus canteen clean. Tap the button below to snap a live photo and submit your first report.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('raise')}
              className="mt-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
            >
              Report First Issue
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {recentComplaints.map((c) => (
              <button
                key={c.complaintId}
                type="button"
                onClick={() => onSelectComplaint(c)}
                className="w-full text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#0F766E] p-4 shadow-xs transition-all flex items-center gap-3.5 cursor-pointer"
              >
                <SmartImage
                  src={c.photoURL}
                  alt={`${c.category} at ${c.location}`}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                  fallbackLabel={c.category}
                />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                      #{c.complaintId}
                    </span>
                    <StatusLabel status={c.status} />
                  </div>
                  <h3 className="text-sm font-bold text-[#1E293B] dark:text-white truncate">
                    {c.category} · {c.location}
                  </h3>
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
      </section>
    </div>
  );
};
