import React from 'react';
import { AlertOctagon, CheckCircle2, Clock, Wrench } from 'lucide-react';
import type { ComplaintSeverity, ComplaintStatus } from '../types/cleancanteen';

export const StatusLabel: React.FC<{ status: ComplaintStatus }> = ({ status }) => {
  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-50 dark:bg-green-950/60 text-[#16A34A] dark:text-green-400 text-xs font-semibold border border-green-200 dark:border-green-800/60 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
        Resolved
      </span>
    );
  }
  if (status === 'In Progress') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-[#14B8A6] text-xs font-semibold border border-teal-200 dark:border-teal-800/60 whitespace-nowrap shrink-0">
        <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-[#F59E0B] text-xs font-semibold border border-amber-200 dark:border-amber-800/60 whitespace-nowrap shrink-0">
      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
      Pending
    </span>
  );
};

export const SeverityLabel: React.FC<{ severity: ComplaintSeverity }> = ({ severity }) => {
  if (severity === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] dark:text-red-400 whitespace-nowrap shrink-0">
        <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
        Critical
      </span>
    );
  }
  if (severity === 'High') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 dark:text-orange-400 whitespace-nowrap shrink-0">
        High Priority
      </span>
    );
  }
  if (severity === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] dark:text-[#F59E0B] whitespace-nowrap shrink-0">
        Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
      Low
    </span>
  );
};

export function formatRelativeTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ms).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
