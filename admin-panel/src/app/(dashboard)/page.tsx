'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  BadgeCheck,
  HeartHandshake,
  MessageSquare,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { adminApi, DashboardMetricsResponse } from '@/lib/api';

export default function DashboardOverviewPage() {
  const [data, setData] = useState<DashboardMetricsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .getDashboard()
      .then(setData)
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load metrics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-white/10 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
        <p className="font-semibold">Unable to reach ManMilan Backend</p>
        <p className="text-sm mt-1">{error || 'Ensure backend is running on port 4000.'}</p>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Members',
      value: data.metrics.totalUsers,
      sub: `${data.metrics.pendingVerification} awaiting verification`,
      icon: Users,
      accent: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    },
    {
      label: 'Verified Profiles',
      value: data.metrics.verifiedUsers,
      sub: `${
        data.metrics.totalUsers > 0
          ? Math.round((data.metrics.verifiedUsers / data.metrics.totalUsers) * 100)
          : 0
      }% verification rate`,
      icon: BadgeCheck,
      accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    },
    {
      label: 'Accepted Matches',
      value: data.metrics.acceptedMatches,
      sub: `${data.metrics.totalInterests} total interests sent`,
      icon: HeartHandshake,
      accent: 'bg-rose-50 text-[#FD4C82] dark:bg-[#FD4C82]/15 dark:text-[#FD4C82]',
    },
    {
      label: 'Open Safety Reports',
      value: data.metrics.openReports,
      sub: `${data.metrics.totalMessages} messages exchanged`,
      icon: ShieldAlert,
      accent: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    },
  ];

  const totalProfilesCount = data.profilesByGender.reduce((acc, g) => acc + g.count, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Platform Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor member growth, verification queue, and matchmaking activity.
          </p>
        </div>

        <Link
          href="/users"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FD4C82] hover:bg-[#E8396E] text-white text-sm font-semibold shadow-sm shadow-[#FD4C82]/25 transition"
        >
          <span>Review Verification Queue</span>
          <ArrowRight size={16} />
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`p-2.5 rounded-xl ${card.accent}`}>
                  <Icon size={18} />
                </div>
              </div>
              <p className="text-3xl font-bold text-slate-900 dark:text-white mt-3">
                {card.value}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Signups */}
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Member Registrations
            </h2>
            <Link href="/users" className="text-xs font-semibold text-[#FD4C82] hover:underline">
              View all
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {data.recentUsers.map(user => (
              <div key={user.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {user.profile?.avatarUrl ? (
                    <Image
                      src={user.profile.avatarUrl}
                      alt={user.profile.displayName}
                      width={42}
                      height={42}
                      unoptimized
                      className="h-10.5 w-10.5 rounded-full object-cover bg-slate-100"
                    />
                  ) : (
                    <div className="h-10.5 w-10.5 rounded-full bg-[#FD4C82]/15 text-[#FD4C82] flex items-center justify-center font-bold text-sm">
                      {(user.profile?.displayName || 'M')[0]}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {user.profile?.displayName || user.email || 'Member'}
                      </p>
                      {user.isVerified ? (
                        <BadgeCheck size={15} className="text-blue-500 shrink-0" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.profile?.profileCode} • {user.profile?.occupation || 'Member'} •{' '}
                      {user.profile?.currentCity || 'India'}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                    user.isBanned
                      ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                      : user.isVerified
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
                  }`}
                >
                  {user.isBanned ? 'Suspended' : user.isVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Community Breakdown & Quick Actions */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Member Demographics
            </h2>
            <div className="space-y-4">
              {data.profilesByGender.map(item => {
                const pct =
                  totalProfilesCount > 0 ? Math.round((item.count / totalProfilesCount) * 100) : 0;
                return (
                  <div key={item.gender}>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-700 dark:text-slate-300">{item.gender}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FD4C82]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#FD4C82] to-[#C92558] text-white p-6 shadow-lg shadow-[#FD4C82]/20">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare size={18} />
              <h3 className="font-bold">Engage Members</h3>
            </div>
            <p className="text-xs text-rose-100 leading-relaxed mb-4">
              Send an announcement or verification reminder directly to all active mobile app users.
            </p>
            <Link
              href="/notifications"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#FD4C82] text-xs font-bold"
            >
              <span>Create Broadcast</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
