'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Crown,
  HeartHandshake,
  LifeBuoy,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { adminApi, DashboardMetricsResponse, DashboardRange } from '@/lib/api';
import { ActivityTrendChart } from '@/components/charts/ActivityTrendChart';
import { RevenueBarChart } from '@/components/charts/RevenueBarChart';
import { DonutBreakdownChart } from '@/components/charts/DonutBreakdownChart';

const RANGE_OPTIONS: Array<{ id: DashboardRange; label: string }> = [
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: '90d', label: '90D' },
];

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function DashboardOverviewPage() {
  const [range, setRange] = useState<DashboardRange>('30d');
  const [data, setData] = useState<DashboardMetricsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (selectedRange: DashboardRange, isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await adminApi.getDashboard(selectedRange);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(range);
  }, [range, loadDashboard]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-9 w-64 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
          <div className="h-9 w-40 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 animate-pulse" />
          <div className="h-80 rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300">
        <p className="font-semibold">Unable to reach ManMilan Backend</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          onClick={() => void loadDashboard(range)}
          className="mt-4 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { metrics } = data;
  const verificationRate =
    metrics.totalUsers > 0 ? Math.round((metrics.verifiedUsers / metrics.totalUsers) * 100) : 0;

  const kpiCards = [
    {
      label: 'Total Members',
      value: metrics.totalUsers.toLocaleString(),
      badge: `+${metrics.newUsersInPeriod} new`,
      sub: `${metrics.pendingVerification} pending KYC review`,
      progress: verificationRate,
      icon: Users,
      iconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
      badgeTone: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
      barColor: 'bg-blue-500',
    },
    {
      label: 'Verified Trust',
      value: `${verificationRate}%`,
      badge: `${metrics.verifiedUsers} verified`,
      sub: `Avg profile completeness ${metrics.avgCompletenessScore}%`,
      progress: metrics.avgCompletenessScore,
      icon: BadgeCheck,
      iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
      badgeTone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      barColor: 'bg-emerald-500',
    },
    {
      label: 'Accepted Matches',
      value: metrics.acceptedMatches.toLocaleString(),
      badge: `${metrics.matchAcceptanceRate}% rate`,
      sub: `+${metrics.newMatchesInPeriod} matches • ${metrics.totalInterests} interests sent`,
      progress: metrics.matchAcceptanceRate,
      icon: HeartHandshake,
      iconBg: 'bg-rose-50 text-[#FD4C82] dark:bg-[#FD4C82]/15 dark:text-[#FD4C82]',
      badgeTone: 'bg-rose-50 text-[#FD4C82] dark:bg-[#FD4C82]/15 dark:text-rose-300',
      barColor: 'bg-[#FD4C82]',
    },
    {
      label: 'Total Revenue',
      value: formatInr(metrics.totalRevenue),
      badge: `${metrics.paidSubscribers} paid`,
      sub: `${formatInr(metrics.periodRevenue)} collected in ${range.toUpperCase()}`,
      progress:
        metrics.totalUsers > 0
          ? Math.min(100, Math.round((metrics.paidSubscribers / metrics.totalUsers) * 100))
          : 0,
      icon: Crown,
      iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
      badgeTone: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
      barColor: 'bg-amber-500',
    },
  ];

  const planSlices = [
    {
      label: 'VIP',
      value: data.planBreakdown.find(p => p.tier === 'VIP')?.count ?? 0,
      color: '#F59E0B',
    },
    {
      label: 'Premium',
      value: data.planBreakdown.find(p => p.tier === 'Premium')?.count ?? 0,
      color: '#FD4C82',
    },
    {
      label: 'Free',
      value: data.planBreakdown.find(p => p.tier === 'Free')?.count ?? 0,
      color: '#64748B',
    },
  ];

  const genderColors = ['#3B82F6', '#FD4C82', '#8B5CF6'];
  const genderTotal = data.profilesByGender.reduce((sum, g) => sum + g.count, 0);

  const funnelTotal = Math.max(1, data.matchFunnel.sent);
  const funnelRows = [
    { label: 'Interests Sent', count: data.matchFunnel.sent, color: 'bg-slate-400 dark:bg-slate-500' },
    { label: 'Awaiting Response', count: data.matchFunnel.pending, color: 'bg-amber-500' },
    { label: 'Matches Accepted', count: data.matchFunnel.accepted, color: 'bg-emerald-500' },
    { label: 'Declined / Withdrawn', count: data.matchFunnel.closed, color: 'bg-rose-400' },
  ];

  const maxCityCount = Math.max(1, ...data.topCities.map(c => c.count));

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Platform Performance & Insights
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {metrics.onlineNow} online now
            </span>
            <span>•</span>
            <span>{metrics.activeLast24h} active in last 24h</span>
            <span>•</span>
            <span>{metrics.bannedUsers} suspended accounts</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-1">
            {RANGE_OPTIONS.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  range === opt.id
                    ? 'bg-[#FD4C82] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard(range, true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition disabled:opacity-60"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <Link
            href="/users"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FD4C82] to-[#E8396E] text-white text-xs font-bold shadow-sm shadow-[#FD4C82]/25 hover:opacity-95 transition"
          >
            <span>Verify Queue</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map(card => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {card.label}
                  </span>
                  <div className={`p-2 rounded-xl ${card.iconBg}`}>
                    <Icon size={17} />
                  </div>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {card.value}
                  </p>
                  <span
                    className={`inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full ${card.badgeTone}`}
                  >
                    <ArrowUpRight size={12} />
                    {card.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{card.sub}</p>
              </div>

              <div className="mt-4 h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full ${card.barColor}`}
                  style={{ width: `${Math.max(4, Math.min(100, card.progress))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Operations Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white dark:bg-[#14131A] border border-slate-200/80 dark:border-white/10 px-4 py-3 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Activity size={16} />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Active Today</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {metrics.activeLast24h} members
            </p>
          </div>
        </div>

        <Link
          href="/matches"
          className="rounded-xl bg-white dark:bg-[#14131A] border border-slate-200/80 dark:border-white/10 px-4 py-3 flex items-center gap-3 hover:border-[#FD4C82]/50 transition"
        >
          <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400">
            <MessageSquare size={16} />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Chat Messages</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {metrics.totalMessages.toLocaleString()} (+{metrics.newMessagesInPeriod})
            </p>
          </div>
        </Link>

        <Link
          href="/reports"
          className="rounded-xl bg-white dark:bg-[#14131A] border border-slate-200/80 dark:border-white/10 px-4 py-3 flex items-center gap-3 hover:border-[#FD4C82]/50 transition"
        >
          <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
            <ShieldAlert size={16} />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Safety Queue</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {metrics.openReports} open reports
            </p>
          </div>
        </Link>

        <Link
          href="/support"
          className="rounded-xl bg-white dark:bg-[#14131A] border border-slate-200/80 dark:border-white/10 px-4 py-3 flex items-center gap-3 hover:border-[#FD4C82]/50 transition"
        >
          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <LifeBuoy size={16} />
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Help Desk</p>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {metrics.openSupportTickets} open tickets
            </p>
          </div>
        </Link>
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Growth & Engagement Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Member registrations, accepted matches, and messages over last {range.toUpperCase()}
              </p>
            </div>
          </div>
          <ActivityTrendChart data={data.activitySeries} />
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Subscription Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-6">
              Active member tier breakdown
            </p>
            <DonutBreakdownChart slices={planSlices} centerLabel="Members" />
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Paid Conversion</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {metrics.totalUsers > 0
                ? `${((metrics.paidSubscribers / metrics.totalUsers) * 100).toFixed(1)}%`
                : '0.0%'}
            </span>
          </div>
        </div>
      </div>

      {/* Secondary Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Bar Graph */}
        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Subscription Revenue
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Plan purchase flow ({range.toUpperCase()})
          </p>
          <RevenueBarChart data={data.activitySeries} />
        </div>

        {/* Matchmaking Conversion Funnel */}
        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              Matchmaking Funnel
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Interest-to-match conversion health
            </p>

            <div className="space-y-4">
              {funnelRows.map(row => {
                const pct = Math.round((row.count / funnelTotal) * 100);
                return (
                  <div key={row.label}>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-700 dark:text-slate-300">{row.label}</span>
                      <span className="text-slate-900 dark:text-white">
                        {row.count.toLocaleString()}{' '}
                        <span className="text-slate-400 dark:text-slate-500">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.color}`}
                        style={{ width: `${Math.max(row.count > 0 ? 4 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gender Mix Pill Bar */}
          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-white/10">
            <div className="flex items-center justify-between text-xs font-semibold mb-2">
              <span className="text-slate-500 dark:text-slate-400">Gender Balance</span>
              <span className="text-slate-700 dark:text-slate-300">
                {data.profilesByGender
                  .map(g => {
                    const pct = genderTotal > 0 ? Math.round((g.count / genderTotal) * 100) : 0;
                    return `${g.gender} ${pct}%`;
                  })
                  .join(' • ')}
              </span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-white/10">
              {data.profilesByGender.map((g, idx) => {
                const pct = genderTotal > 0 ? (g.count / genderTotal) * 100 : 0;
                return (
                  <div
                    key={g.gender}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: genderColors[idx % genderColors.length],
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Top Member Cities */}
        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Top Member Cities
            </h2>
            <MapPin size={16} className="text-[#FD4C82]" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Geographic concentration across profiles
          </p>

          {data.topCities.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No city data recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {data.topCities.map((cityRow, idx) => {
                const widthPct = Math.round((cityRow.count / maxCityCount) * 100);
                return (
                  <div key={cityRow.city}>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-700 dark:text-slate-200 truncate">
                        {idx + 1}. {cityRow.city}
                      </span>
                      <span className="text-slate-900 dark:text-white font-bold">
                        {cityRow.count}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FD4C82] to-[#FB7185]"
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Recent Signups + Operations & Broadcast */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Member Registrations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Latest profiles joined on ManMilan
              </p>
            </div>
            <Link href="/users" className="text-xs font-bold text-[#FD4C82] hover:underline">
              Manage all users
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
                    <div className="h-10.5 w-10.5 rounded-full bg-[#FD4C82]/15 text-[#FD4C82] flex items-center justify-center font-bold text-sm shrink-0">
                      {(user.profile?.displayName || 'M')[0]}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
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

                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden sm:block w-24">
                    <div className="flex justify-between text-[10px] font-semibold text-slate-400 mb-1">
                      <span>Profile</span>
                      <span>{user.profile?.completenessScore ?? 0}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FD4C82]"
                        style={{ width: `${user.profile?.completenessScore ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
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
              </div>
            ))}
          </div>
        </div>

        {/* Operations Queue & Broadcast */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
              Moderation & Desk Queue
            </h2>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Reports (Open / Review)
                </span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {data.moderationStats.openReports} / {data.moderationStats.reviewingReports}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Reports Resolved
                </span>
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                  {data.moderationStats.resolvedReports}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Support (Open / Active)
                </span>
                <span className="font-extrabold text-slate-900 dark:text-white">
                  {data.moderationStats.openSupportTickets} /{' '}
                  {data.moderationStats.inProgressSupportTickets}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/[0.04]">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Tickets Closed
                </span>
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                  {data.moderationStats.resolvedSupportTickets}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#FD4C82] to-[#B81D4E] text-white p-6 shadow-lg shadow-[#FD4C82]/20">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare size={18} />
              <h3 className="font-bold">Engage Members</h3>
            </div>
            <p className="text-xs text-rose-100 leading-relaxed mb-4">
              Send targeted announcements, KYC verification reminders, or festival greetings to all
              active mobile app members.
            </p>
            <Link
              href="/notifications"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#FD4C82] text-xs font-bold hover:bg-rose-50 transition"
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
