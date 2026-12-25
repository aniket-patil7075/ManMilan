'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, HeartHandshake } from 'lucide-react';
import { adminApi, AdminMatchItem } from '@/lib/api';

const STATUS_TABS = ['ALL', 'PENDING', 'ACCEPTED', 'DECLINED'] as const;

export default function MatchesActivityPage() {
  const [matches, setMatches] = useState<AdminMatchItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [loadedFilter, setLoadedFilter] = useState<string | null>(null);

  const loading = loadedFilter !== statusFilter;

  useEffect(() => {
    let cancelled = false;
    adminApi
      .getMatches(statusFilter)
      .then(list => {
        if (!cancelled) setMatches(list);
      })
      .catch(() => {
        if (!cancelled) setMatches([]);
      })
      .finally(() => {
        if (!cancelled) setLoadedFilter(statusFilter);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Matchmaking Activity
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Inspect sent interests and accepted mutual matches across the platform.
          </p>
        </div>

        <div className="flex gap-2">
          {STATUS_TABS.map(tab => (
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-slate-400 text-sm">
            Loading matchmaking activity...
          </div>
        ) : matches.length === 0 ? (
          <div className="col-span-full py-12 text-center rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 text-slate-400 text-sm">
            No interest requests found for this filter.
          </div>
        ) : (
          matches.map(item => (
            <div
              key={item.id}
              className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <HeartHandshake size={15} className="text-[#FD4C82]" />
                  Interest Request
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    item.status === 'ACCEPTED'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : item.status === 'PENDING'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {item.sender.profile?.displayName || 'Sender'}
                    </p>
                    {item.sender.isVerified ? (
                      <BadgeCheck size={14} className="text-blue-500 shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.sender.profile?.profileCode} • {item.sender.profile?.currentCity || 'IN'}
                  </p>
                </div>

                <ArrowRight size={16} className="text-slate-400 shrink-0" />

                <div className="min-w-0 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                      {item.receiver.profile?.displayName || 'Receiver'}
                    </p>
                    {item.receiver.isVerified ? (
                      <BadgeCheck size={14} className="text-blue-500 shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.receiver.profile?.profileCode} •{' '}
                    {item.receiver.profile?.currentCity || 'IN'}
                  </p>
                </div>
              </div>

              {item.message ? (
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/5 p-3 rounded-xl">
                  &ldquo;{item.message}&rdquo;
                </p>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
