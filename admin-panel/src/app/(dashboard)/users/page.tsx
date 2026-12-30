'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { adminApi, AdminUserSummary } from '@/lib/api';
import { UsersTableSkeleton } from '@/components/PageLoaders';

const FILTERS = [
  { id: 'all', label: 'All Members' },
  { id: 'unverified', label: 'Pending Verification' },
  { id: 'verified', label: 'Verified' },
  { id: 'spotlight', label: 'Spotlight' },
  { id: 'banned', label: 'Suspended' },
];

export default function UsersManagementPage() {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUserSummary | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminApi.getUsers(search, filter);
      setUsers(list);
    } catch {
      // handled in empty view
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 220);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleToggleVerify = async (user: AdminUserSummary) => {
    setBusyId(user.id);
    try {
      await adminApi.verifyUser(user.id, !user.isVerified);
      await loadUsers();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBan = async (user: AdminUserSummary) => {
    setBusyId(user.id);
    try {
      await adminApi.updateUserStatus(user.id, {
        isBanned: !user.isBanned,
        isActive: user.isBanned,
      });
      await loadUsers();
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSpotlight = async (user: AdminUserSummary) => {
    setBusyId(user.id);
    try {
      await adminApi.updateUserStatus(user.id, {
        isSpotlight: !user.profile?.isSpotlight,
      });
      await loadUsers();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Users & Verification
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Verify member identities, feature Spotlight profiles, and manage account status.
        </p>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative w-full md:max-w-sm">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, code, city, email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#16151A] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-[#FD4C82] text-white'
                  : 'bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Members Table */}
      <div className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-white/5">
                <th className="py-3.5 px-5 font-semibold">Member</th>
                <th className="py-3.5 px-4 font-semibold">Profile Code</th>
                <th className="py-3.5 px-4 font-semibold">Career & City</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10 text-sm">
              {loading ? (
                <UsersTableSkeleton rows={6} />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No matching members found.
                  </td>
                </tr>
              ) : (
                users.map(user => (
                  <tr
                    key={user.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <button
                        onClick={() => setSelectedUser(user)}
                        className="flex items-center gap-3 text-left"
                      >
                        {user.profile?.avatarUrl ? (
                          <Image
                            src={user.profile.avatarUrl}
                            alt={user.profile.displayName}
                            width={40}
                            height={40}
                            unoptimized
                            className="h-10 w-10 rounded-full object-cover bg-slate-100"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-[#FD4C82]/15 text-[#FD4C82] flex items-center justify-center font-bold">
                            {(user.profile?.displayName || 'M')[0]}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {user.profile?.displayName || 'Unnamed'}
                            </span>
                            {user.isVerified ? (
                              <BadgeCheck size={15} className="text-blue-500" />
                            ) : null}
                            {user.profile?.isSpotlight ? (
                              <Sparkles size={14} className="text-amber-500" />
                            ) : null}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {user.email || user.phone}
                          </p>
                        </div>
                      </button>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {user.profile?.profileCode || '—'}
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="text-slate-800 dark:text-slate-200 font-medium">
                        {user.profile?.occupation || 'Not specified'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {user.profile?.currentCity || 'India'}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                          user.isBanned
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'
                            : user.isVerified
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
                        }`}
                      >
                        {user.isBanned
                          ? 'Suspended'
                          : user.isVerified
                            ? 'Verified'
                            : 'Unverified'}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          disabled={busyId === user.id}
                          onClick={() => handleToggleVerify(user)}
                          title={user.isVerified ? 'Revoke verification' : 'Verify profile'}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition ${
                            user.isVerified
                              ? 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {user.isVerified ? (
                            <>
                              <CheckCircle2 size={14} />
                              <span>Verified</span>
                            </>
                          ) : (
                            <>
                              <UserCheck size={14} />
                              <span>Verify</span>
                            </>
                          )}
                        </button>

                        <button
                          disabled={busyId === user.id}
                          onClick={() => handleToggleSpotlight(user)}
                          title="Toggle Spotlight"
                          className={`p-1.5 rounded-lg border transition ${
                            user.profile?.isSpotlight
                              ? 'bg-amber-50 border-amber-300 text-amber-600 dark:bg-amber-500/20 dark:border-amber-500/40'
                              : 'border-slate-200 dark:border-white/10 text-slate-500'
                          }`}
                        >
                          <Sparkles size={15} />
                        </button>

                        <button
                          disabled={busyId === user.id}
                          onClick={() => handleToggleBan(user)}
                          title={user.isBanned ? 'Restore account' : 'Suspend account'}
                          className={`p-1.5 rounded-lg border transition ${
                            user.isBanned
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'border-slate-200 dark:border-white/10 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                          }`}
                        >
                          <Ban size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Member Detail Modal */}
      {selectedUser ? (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {selectedUser.profile?.displayName} ({selectedUser.profile?.profileCode})
              </h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Religion & Caste</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {[
                    selectedUser.profile?.religion,
                    selectedUser.profile?.caste,
                    selectedUser.profile?.subCaste,
                  ]
                    .filter(Boolean)
                    .join(' • ') || 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Mother Tongue & Origin</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {[selectedUser.profile?.motherTongue, selectedUser.profile?.nativeDistrict]
                    .filter(Boolean)
                    .join(' • ') || 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Education</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedUser.profile?.highestDegree || 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Annual Income</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedUser.profile?.annualIncome || 'N/A'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Patrika (Rashi / Manglik)</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {[selectedUser.profile?.rashi, selectedUser.profile?.manglikStatus]
                    .filter(Boolean)
                    .join(' • ') || 'Not shared'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="text-slate-400 block">Completeness</span>
                <span className="font-semibold text-[#FD4C82]">
                  {selectedUser.profile?.completenessScore ?? 0}%
                </span>
              </div>
            </div>
            {selectedUser.profile?.bio ? (
              <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-white/5 p-3.5 rounded-xl">
                {selectedUser.profile.bio}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
