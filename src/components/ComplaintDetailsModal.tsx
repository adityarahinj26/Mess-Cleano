import React from 'react';
import { Check, Clock, Sparkles, Upload, UserCheck, Wrench, X } from 'lucide-react';
import type { ComplaintRecord } from '../types/cleancanteen';
import { SmartImage } from './SmartImage';
import { SeverityLabel, StatusLabel } from './StatusBadges';

interface ComplaintDetailsModalProps {
  complaint: ComplaintRecord | null;
  onClose: () => void;
}

export const ComplaintDetailsModal: React.FC<ComplaintDetailsModalProps> = ({
  complaint,
  onClose,
}) => {
  if (!complaint) return null;

  const createdStr = new Date(complaint.createdAtMs).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const resolvedStr = complaint.resolvedAtMs
    ? new Date(complaint.resolvedAtMs).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-heading"
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-2xl max-h-[92vh] bg-[#F8FAFC] dark:bg-slate-950 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Sticky Modal Header */}
        <header className="px-5 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 id="detail-heading" className="font-display text-lg font-bold text-[#1E293B] dark:text-white">
                Complaint Details
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                #{complaint.complaintId}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {complaint.studentName} ({complaint.studentId}) · {createdStr}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <StatusLabel status={complaint.status} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {/* Reported Photo & Description */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Original Evidence Photo</span>
              <SeverityLabel severity={complaint.severity} />
            </div>

            <SmartImage
              src={complaint.photoURL}
              alt={`Reported ${complaint.category} at ${complaint.location}`}
              className="w-full h-56 sm:h-64 object-cover rounded-xl"
              fallbackLabel={complaint.category}
            />

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0F766E] dark:text-[#14B8A6]">
              <span>{complaint.category}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                {complaint.location}
                {complaint.zoneDetail ? ` (${complaint.zoneDetail})` : ''}
              </span>
            </div>

            <p className="text-sm text-[#1E293B] dark:text-slate-200 leading-relaxed">
              {complaint.description}
            </p>

            {complaint.aiSummary && (
              <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-800/50 flex items-start gap-2 text-xs text-[#0F766E] dark:text-[#14B8A6]">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                <span>AI Inspection Note: {complaint.aiSummary}</span>
              </div>
            )}
          </section>

          {/* Manager Remarks & After-Cleaning Verification Photo */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3.5">
            <div className="flex items-center gap-3">
              <SmartImage
                src="/src/assets/images/avatar_admin_1796991230662.jpg"
                alt="Canteen Manager"
                className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                fallbackLabel="Admin"
              />
              <div>
                <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">
                  Manager Remarks & Verification
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {complaint.assignedTo
                    ? `Assigned Staff: ${complaint.assignedTo}`
                    : 'Awaiting cleaning staff assignment'}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {complaint.managerRemarks
                  ? `"${complaint.managerRemarks}"`
                  : 'No supervisor remarks added yet. You will receive an alert once cleaning starts.'}
              </p>
            </div>

            {complaint.resolutionPhotoURL && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-[#16A34A] dark:text-green-400">
                  After-Cleaning Verification Photo
                </span>
                <SmartImage
                  src={complaint.resolutionPhotoURL}
                  alt="After cleaning verification photo"
                  className="w-full h-48 object-cover rounded-xl border border-green-200 dark:border-green-900"
                  fallbackLabel="Resolved Photo"
                />
              </div>
            )}
          </section>

          {/* Progress Timeline */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-4">
            <h3 className="text-sm font-bold text-[#1E293B] dark:text-white">
              Cleanup Timeline
            </h3>
            <ol className="flex flex-col gap-4">
              {complaint.status === 'Resolved' && (
                <li className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                      Resolved & Verified Clean
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {resolvedStr || 'Verified by Canteen Manager'}
                    </p>
                  </div>
                </li>
              )}

              {(complaint.status === 'In Progress' || complaint.status === 'Resolved') && (
                <li className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                    {complaint.assignedTo ? (
                      <UserCheck className="w-4 h-4" />
                    ) : (
                      <Wrench className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                      Assigned to Cleaning Staff
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {complaint.assignedTo || 'Housekeeping Team'}
                    </p>
                  </div>
                </li>
              )}

              {complaint.status === 'Pending' && (
                <li className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-950 text-[#B45309] dark:text-[#F59E0B] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                      Queued for Canteen Supervisor Review
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Waiting for staff dispatch
                    </p>
                  </div>
                </li>
              )}

              <li className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#1E293B] dark:text-white">
                    Complaint Submitted
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {createdStr} · {complaint.studentName}
                  </p>
                </div>
              </li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
};
