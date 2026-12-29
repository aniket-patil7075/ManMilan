'use client';

import React, { useEffect, useState } from 'react';
import { Ban, CheckCircle, ShieldAlert, XCircle } from 'lucide-react';
import { adminApi, AdminReportItem } from '@/lib/api';
import { QueueListSkeleton } from '@/components/PageLoaders';

const REPORT_TABS = ['ALL', 'OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'] as const;

export default function SafetyReportsPage() {
  const [reports, setReports] = useState<AdminReportItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loadedFilter, setLoadedFilter] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loading = loadedFilter !== `${statusFilter}:${refreshTick}`;

  useEffect(() => {
    let cancelled = false;
    const key = `${statusFilter}:${refreshTick}`;
    adminApi
      .getReports(statusFilter)
      .then(list => {
        if (!cancelled) setReports(list);
      })
      .catch(() => {
        if (!cancelled) setReports([]);
      })
      .finally(() => {
        if (!cancelled) setLoadedFilter(key);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter, refreshTick]);

  const handleModerate = async (
    reportId: string,
    status: 'RESOLVED' | 'DISMISSED',
    banReportedUser = false
  ) => {
    setBusyId(reportId);
    try {
      await adminApi.updateReport(reportId, {
        status,
        banReportedUser,
        adminNote: banReportedUser
          ? 'User suspended after moderation review.'
          : `Marked ${status.toLowerCase()} by admin.`,
      });
      setRefreshTick(t => t + 1);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Trust & Safety Reports
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Review member safety reports and take moderation actions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {REPORT_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-[#FD4C82] text-white'
                  : 'bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <QueueListSkeleton cards={4} />
        ) : reports.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 text-slate-400 text-sm">
            No safety reports in this queue.
          </div>
        ) : (
          reports.map(report => (
            <div
              key={report.id}
              className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert size={16} className="text-amber-500" />
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {report.reason}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {report.status}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reported Member:{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {report.reportedUser.profile?.displayName || report.reportedUser.email} (
                    {report.reportedUser.profile?.profileCode})
                  </span>{' '}
                  • Reporter:{' '}
                  <span>{report.reporter.profile?.displayName || report.reporter.email}</span>
                </p>

                {report.details ? (
                  <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                    {report.details}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  disabled={busyId === report.id}
                  onClick={() => handleModerate(report.id, 'RESOLVED', false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <CheckCircle size={14} />
                  <span>Resolve</span>
                </button>
                <button
                  disabled={busyId === report.id}
                  onClick={() => handleModerate(report.id, 'DISMISSED', false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                >
                  <XCircle size={14} />
                  <span>Dismiss</span>
                </button>
                {!report.reportedUser.isBanned ? (
                  <button
                    disabled={busyId === report.id}
                    onClick={() => handleModerate(report.id, 'RESOLVED', true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                  >
                    <Ban size={14} />
                    <span>Suspend User</span>
                  </button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
