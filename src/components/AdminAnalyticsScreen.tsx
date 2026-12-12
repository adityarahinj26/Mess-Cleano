import React, { useMemo, useState } from 'react';
import { Award, BarChart3, CheckCircle2, Clock } from 'lucide-react';
import { CLEANING_STAFF, COMPLAINT_LOCATIONS, type ComplaintRecord } from '../types/cleancanteen';

interface AdminAnalyticsScreenProps {
  complaints: ComplaintRecord[];
}

export const AdminAnalyticsScreen: React.FC<AdminAnalyticsScreenProps> = ({ complaints }) => {
  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily');

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === 'Pending').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;

    const slaRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    const resolvedList = complaints.filter(
      (c) => c.status === 'Resolved' && c.resolvedAtMs && c.resolvedAtMs >= c.createdAtMs
    );
    const avgResolutionMins =
      resolvedList.length > 0
        ? Math.round(
            resolvedList.reduce(
              (acc, c) => acc + ((c.resolvedAtMs || c.createdAtMs) - c.createdAtMs) / 60000,
              0
            ) / resolvedList.length
          )
        : 0;

    // Daily buckets (Last 7 days)
    const dailyBuckets: Array<{ label: string; count: number; critical: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const start = d.getTime();
      const end = start + 86400000;
      const dayItems = complaints.filter((c) => c.createdAtMs >= start && c.createdAtMs < end);
      dailyBuckets.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        count: dayItems.length,
        critical: dayItems.filter((c) => c.severity === 'Critical').length,
      });
    }

    // Weekly buckets (Last 6 weeks)
    const weeklyBuckets: Array<{ label: string; count: number; critical: number }> = [];
    for (let w = 5; w >= 0; w--) {
      const end = Date.now() - w * 7 * 86400000;
      const start = end - 7 * 86400000;
      const weekItems = complaints.filter((c) => c.createdAtMs >= start && c.createdAtMs < end);
      weeklyBuckets.push({
        label: w === 0 ? 'This Wk' : `-${w}w`,
        count: weekItems.length,
        critical: weekItems.filter((c) => c.severity === 'Critical').length,
      });
    }

    // Top reported locations
    const locMap = new Map<string, number>();
    COMPLAINT_LOCATIONS.forEach((l) => locMap.set(l, 0));
    complaints.forEach((c) => {
      locMap.set(c.location, (locMap.get(c.location) || 0) + 1);
    });
    const topLocations = Array.from(locMap.entries())
      .map(([name, count]) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Cleaning staff performance
    const staffPerf = CLEANING_STAFF.map((member) => {
      const assigned = complaints.filter((c) => c.assignedTo === member);
      const done = assigned.filter((c) => c.status === 'Resolved');
      const avgM =
        done.length > 0
          ? Math.round(
              done.reduce(
                (sum, c) =>
                  sum + Math.max(1, ((c.resolvedAtMs || c.updatedAtMs) - c.createdAtMs) / 60000),
                0
              ) / done.length
            )
          : null;
      return {
        name: member,
        assignedCount: assigned.length,
        resolvedCount: done.length,
        avgMins: avgM,
      };
    });

    return {
      total,
      pending,
      inProgress,
      resolved,
      slaRate,
      avgResolutionMins,
      dailyBuckets,
      weeklyBuckets,
      topLocations,
      staffPerf,
    };
  }, [complaints]);

  const series = period === 'daily' ? stats.dailyBuckets : stats.weeklyBuckets;
  const maxBar = Math.max(1, ...series.map((s) => s.count));

  // SVG Donut ring math
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const resolvedRatio = stats.total > 0 ? stats.resolved / stats.total : 0;
  const progressRatio = stats.total > 0 ? stats.inProgress / stats.total : 0;
  const resolvedLen = resolvedRatio * circumference;
  const progressLen = progressRatio * circumference;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1E293B] dark:text-white">
            Hygiene Analytics
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Complaint trends, hotspot locations, and cleaning staff performance
          </p>
        </div>

        <div className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setPeriod('daily')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              period === 'daily'
                ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-[#14B8A6] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Daily
          </button>
          <button
            type="button"
            onClick={() => setPeriod('weekly')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              period === 'weekly'
                ? 'bg-white dark:bg-slate-900 text-[#0F766E] dark:text-[#14B8A6] shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Weekly
          </button>
        </div>
      </header>

      {/* Top Performance KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Avg Resolution Time</span>
            <Clock className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
          </div>
          <span className="font-display text-3xl font-bold text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
            {stats.resolved > 0 ? `${stats.avgResolutionMins} mins` : '—'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {stats.resolved > 0 ? `Across ${stats.resolved} resolved reports` : 'No resolved tickets yet'}
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Resolution Rate</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          </div>
          <span className="font-display text-3xl font-bold text-[#16A34A] dark:text-green-400 tabular-nums">
            {stats.slaRate}%
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.resolved} / {stats.total} completed
          </span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-1">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Logged</span>
            <BarChart3 className="w-4 h-4 text-[#14B8A6]" />
          </div>
          <span className="font-display text-3xl font-bold text-[#1E293B] dark:text-white tabular-nums">
            {stats.total}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.pending} pending triage
          </span>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Daily / Weekly Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
              {period === 'daily' ? 'Daily Complaints (Last 7 Days)' : 'Weekly Complaints (Last 6 Weeks)'}
            </h2>
            <span className="font-mono text-xs text-[#0F766E] dark:text-[#14B8A6] tabular-nums">
              Sum: {series.reduce((a, b) => a + b.count, 0)}
            </span>
          </div>

          <div
            className={`grid gap-3 items-end h-44 pt-4 ${
              period === 'daily' ? 'grid-cols-7' : 'grid-cols-6'
            }`}
          >
            {series.map((bar) => {
              const heightPct = bar.count > 0 ? Math.max(14, Math.round((bar.count / maxBar) * 100)) : 6;
              return (
                <div key={bar.label} className="h-full flex flex-col items-center justify-end gap-2">
                  <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {bar.count}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      title={`${bar.label}: ${bar.count} complaints (${bar.critical} critical)`}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        bar.critical > 0
                          ? 'bg-[#DC2626]'
                          : bar.count > 0
                            ? 'bg-[#0F766E] dark:bg-[#14B8A6]'
                            : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending vs Resolved Donut */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between gap-4">
          <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
            Pending vs Resolved Breakdown
          </h2>

          <div className="flex items-center justify-center gap-6 my-auto">
            <div className="relative w-32 h-32 shrink-0">
              <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-amber-200 dark:text-amber-950"
                  strokeWidth="12"
                />
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke="#16A34A"
                  strokeWidth="12"
                  strokeDasharray={`${resolvedLen} ${circumference}`}
                  strokeLinecap="round"
                />
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="12"
                  strokeDasharray={`${progressLen} ${circumference}`}
                  strokeDashoffset={-resolvedLen}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl font-bold text-[#1E293B] dark:text-white tabular-nums">
                  {stats.slaRate}%
                </span>
                <span className="text-[10px] text-slate-500">Resolved</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#16A34A]" />
                <span className="text-slate-600 dark:text-slate-300">Resolved:</span>
                <span className="font-mono font-bold tabular-nums">{stats.resolved}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#0F766E]" />
                <span className="text-slate-600 dark:text-slate-300">In Progress:</span>
                <span className="font-mono font-bold tabular-nums">{stats.inProgress}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-[#F59E0B]" />
                <span className="text-slate-600 dark:text-slate-300">Pending:</span>
                <span className="font-mono font-bold tabular-nums">{stats.pending}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Top Locations + Staff Performance */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-4">
          <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
            Most Frequently Reported Areas
          </h2>
          <div className="flex flex-col gap-3.5">
            {stats.topLocations.map((loc) => (
              <div key={loc.name} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1E293B] dark:text-slate-200">{loc.name}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {loc.count} ({loc.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#14B8A6] transition-all duration-300"
                    style={{ width: `${Math.max(loc.count > 0 ? 6 : 0, loc.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xs flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" />
            <h2 className="font-display text-base font-bold text-[#1E293B] dark:text-white">
              Cleaning Staff Performance
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {stats.staffPerf.map((s) => (
              <div key={s.name} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#1E293B] dark:text-slate-100">{s.name}</p>
                  <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {s.assignedCount} assigned
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="font-bold text-[#16A34A] dark:text-green-400">
                    {s.resolvedCount} resolved
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {s.avgMins !== null ? `${s.avgMins}m avg` : 'No completed yet'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
