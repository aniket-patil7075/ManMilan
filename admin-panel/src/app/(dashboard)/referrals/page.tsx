'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Gift,
  IndianRupee,
  Save,
  Users,
} from 'lucide-react';
import { adminApi, AdminReferralItem, AdminReferralsResponse } from '@/lib/api';
import { BrandSpinner, QueueListSkeleton } from '@/components/PageLoaders';

const STATUS_TABS = ['ALL', 'PENDING', 'QUALIFIED', 'REWARDED', 'REJECTED'] as const;

const STATUS_STYLES: Record<
  AdminReferralItem['status'],
  { label: string; classes: string }
> = {
  PENDING: {
    label: 'PENDING',
    classes: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  QUALIFIED: {
    label: 'QUALIFIED',
    classes: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
  },
  REWARDED: {
    label: 'REWARDED',
    classes: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  REJECTED: {
    label: 'REJECTED',
    classes: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
};

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ReferralsManagementPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [data, setData] = useState<AdminReferralsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isEnabled, setIsEnabled] = useState(true);
  const [referrerRewardInput, setReferrerRewardInput] = useState('50');
  const [referredRewardInput, setReferredRewardInput] = useState('30');

  const [selectedDetail, setSelectedDetail] = useState<AdminReferralItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReferrals = useCallback(async (filter: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getReferrals(filter);
      setData(res);
      setIsEnabled(res.config.isEnabled);
      setReferrerRewardInput(String(res.config.referrerRewardAmount));
      setReferredRewardInput(String(res.config.referredRewardAmount));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load referrals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReferrals(statusFilter);
  }, [statusFilter, loadReferrals]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const parsedReferrer = Math.max(0, Math.round(Number(referrerRewardInput) || 0));
    const parsedReferred = Math.max(0, Math.round(Number(referredRewardInput) || 0));

    setSavingSettings(true);
    try {
      const updated = await adminApi.updateReferralSettings({
        isEnabled,
        referrerRewardAmount: parsedReferrer,
        referredRewardAmount: parsedReferred,
      });
      setIsEnabled(updated.isEnabled);
      setReferrerRewardInput(String(updated.referrerRewardAmount));
      setReferredRewardInput(String(updated.referredRewardAmount));
      setFeedback(
        'Referral settings saved. Updated amounts apply only to referrals that have not yet qualified.'
      );
      await loadReferrals(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleInspectDetail = async (id: string) => {
    setLoadingDetail(true);
    try {
      const detail = await adminApi.getReferralDetail(id);
      setSelectedDetail(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch referral details');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleRejectReferral = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      await adminApi.rejectReferral(id, 'Flagged by admin review');
      if (selectedDetail?.id === id) {
        setSelectedDetail(null);
      }
      await loadReferrals(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reject referral');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Referral & Earn Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure referrer and referred user rewards, inspect referral status, and audit wallet payouts.
        </p>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Referrals
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Users size={17} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-3">
            {data?.stats.totalReferrals ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Successful (Rewarded)
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <CheckCircle2 size={17} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-3">
            {data?.stats.successfulReferrals ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Pending Qualification
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <Clock size={17} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-3">
            {data?.stats.pendingReferrals ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Rewards Distributed
            </span>
            <div className="p-2 rounded-xl bg-rose-50 text-[#FD4C82] dark:bg-[#FD4C82]/15">
              <IndianRupee size={17} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#FD4C82] mt-3">
            ₹{(data?.stats.totalRewardsDistributed ?? 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Referral Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-[#FD4C82]/15 text-[#FD4C82]">
              <Gift size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Referral Program Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Changes apply only to not-yet-qualified referrals. Credited rewards stay locked.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-3 cursor-pointer select-none">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {isEnabled ? 'Program Enabled' : 'Program Disabled'}
            </span>
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={e => setIsEnabled(e.target.checked)}
              className="h-5 w-5 accent-[#FD4C82] rounded cursor-pointer"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">
              Referrer Reward Amount (User A) — INR (₹)
            </label>
            <input
              type="number"
              min={0}
              max={50000}
              value={referrerRewardInput}
              onChange={e => setReferrerRewardInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1F1E24] text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">
              Referred User Reward Amount (User B) — INR (₹)
            </label>
            <input
              type="number"
              min={0}
              max={50000}
              value={referredRewardInput}
              onChange={e => setReferredRewardInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1F1E24] text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
            />
          </div>
        </div>

        {feedback ? (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            {feedback}
          </div>
        ) : null}

        {error ? (
          <div className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={savingSettings}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FD4C82] hover:bg-[#E8396E] text-white text-sm font-semibold shadow-sm shadow-[#FD4C82]/25 transition disabled:opacity-75"
        >
          {savingSettings ? <BrandSpinner size="sm" tone="white" /> : <Save size={16} />}
          <span>Save Referral Settings</span>
        </button>
      </form>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Referral History</h2>
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-[#FD4C82] text-white'
                  : 'bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Referrals List */}
      <div className="space-y-3">
        {loading ? (
          <QueueListSkeleton cards={4} />
        ) : !data || data.referrals.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 text-slate-400 text-sm">
            No referrals found for this status filter.
          </div>
        ) : (
          data.referrals.map(item => {
            const st = STATUS_STYLES[item.status];
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200">
                      {item.referralCodeUsed}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${st.classes}`}>
                      {st.label}
                    </span>
                    <span className="text-xs text-slate-400">
                      Registered {formatDate(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200">
                    <span className="font-bold">
                      {item.referrer.profile?.displayName || item.referrer.email || 'Referrer'}
                    </span>{' '}
                    <span className="text-slate-400">referred</span>{' '}
                    <span className="font-bold">
                      {item.referredUser.profile?.displayName ||
                        item.referredUser.email ||
                        'New Member'}
                    </span>
                  </p>

                  {item.status === 'REWARDED' ? (
                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Wallet Credited: Referrer ₹{item.referrerReward} • Referred ₹
                      {item.referredReward}
                    </p>
                  ) : item.rejectionReason ? (
                    <p className="text-xs text-rose-500">{item.rejectionReason}</p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={loadingDetail}
                    onClick={() => void handleInspectDetail(item.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 transition"
                  >
                    <Eye size={14} />
                    <span>Details</span>
                  </button>

                  {item.status === 'PENDING' ? (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleRejectReferral(item.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition"
                    >
                      <Ban size={14} />
                      <span>Reject</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Individual Referral Detail Modal */}
      {selectedDetail ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#14131A] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Referral Audit Detail
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Code used: {selectedDetail.referralCodeUsed}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 space-y-1">
                <span className="text-slate-400 uppercase font-bold text-[10px]">
                  Referrer (User A)
                </span>
                <p className="font-bold text-slate-900 dark:text-white">
                  {selectedDetail.referrer.profile?.displayName || 'Member'}
                </p>
                <p className="text-slate-500">
                  {selectedDetail.referrer.email || selectedDetail.referrer.phone}
                </p>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Wallet: ₹{selectedDetail.referrer.wallet?.availableBalance ?? 0}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 space-y-1">
                <span className="text-slate-400 uppercase font-bold text-[10px]">
                  Referred (User B)
                </span>
                <p className="font-bold text-slate-900 dark:text-white">
                  {selectedDetail.referredUser.profile?.displayName || 'Member'}
                </p>
                <p className="text-slate-500">
                  {selectedDetail.referredUser.email || selectedDetail.referredUser.phone}
                </p>
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Wallet: ₹{selectedDetail.referredUser.wallet?.availableBalance ?? 0}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Registered On</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatDate(selectedDetail.createdAt)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Status</span>
                <span className="font-bold text-[#FD4C82]">{selectedDetail.status}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Referrer Reward</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  ₹{selectedDetail.referrerReward}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Referred Reward</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  ₹{selectedDetail.referredReward}
                </span>
              </div>
            </div>

            {selectedDetail.qualifyingSubscription ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-xs space-y-1">
                <span className="font-bold text-emerald-700 dark:text-emerald-300 block">
                  Qualifying Package Activation
                </span>
                <p className="text-slate-700 dark:text-slate-200">
                  {selectedDetail.qualifyingSubscription.planTier} (
                  {selectedDetail.qualifyingSubscription.billingCycle}) • ₹
                  {selectedDetail.qualifyingSubscription.amountPaid} • Activated{' '}
                  {formatDate(selectedDetail.qualifyingSubscription.startsAt)}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
