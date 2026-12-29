'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle, Clock, LifeBuoy, Lock, MessageSquare } from 'lucide-react';
import { adminApi, AdminSupportTicketItem } from '@/lib/api';
import { QueueListSkeleton } from '@/components/PageLoaders';

const STATUS_TABS = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
const CATEGORY_FILTERS = ['ALL', 'SAFETY', 'GENERAL', 'ACCOUNT', 'BILLING', 'BUG'] as const;

const STATUS_STYLES: Record<AdminSupportTicketItem['status'], string> = {
  OPEN: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  RESOLVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  CLOSED: 'bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-300',
};

const CATEGORY_STYLES: Record<AdminSupportTicketItem['category'], string> = {
  SAFETY: 'bg-rose-600 text-white',
  GENERAL: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300',
  ACCOUNT: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  BILLING: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300',
  BUG: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
};

export default function SupportTicketsPage() {
  const [tickets, setTickets] = useState<AdminSupportTicketItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const currentKey = `${statusFilter}:${categoryFilter}:${refreshTick}`;
  const loading = loadedKey !== currentKey;

  useEffect(() => {
    let cancelled = false;
    adminApi
      .getSupportTickets(statusFilter, categoryFilter)
      .then(list => {
        if (cancelled) return;
        setTickets(list);
      })
      .catch(() => {
        if (!cancelled) setTickets([]);
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(currentKey);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter, categoryFilter, currentKey]);

  const handleUpdate = async (
    ticket: AdminSupportTicketItem,
    status: AdminSupportTicketItem['status']
  ) => {
    setBusyId(ticket.id);
    try {
      const noteText =
        notesById[ticket.id] !== undefined ? notesById[ticket.id] : ticket.adminNote || '';
      await adminApi.updateSupportTicket(ticket.id, {
        status,
        ...(noteText.trim() ? { adminNote: noteText.trim() } : {}),
      });
      setRefreshTick(t => t + 1);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Help Desk & Support Tickets
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Respond to member support requests and emergency safety concerns.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_FILTERS.map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              categoryFilter === cat
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {loading ? (
          <QueueListSkeleton cards={4} />
        ) : tickets.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 text-slate-400 text-sm">
            No support tickets match the selected filters.
          </div>
        ) : (
          tickets.map(ticket => {
            const memberName =
              ticket.user.profile?.displayName || ticket.user.email || ticket.user.phone || 'Member';
            const memberCode = ticket.user.profile?.profileCode || ticket.userId.slice(0, 8);
            const noteDraft =
              notesById[ticket.id] !== undefined ? notesById[ticket.id] : ticket.adminNote || '';

            return (
              <div
                key={ticket.id}
                className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <LifeBuoy size={16} className="text-[#FD4C82]" />
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        {ticket.subject}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CATEGORY_STYLES[ticket.category]}`}
                      >
                        {ticket.category}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${STATUS_STYLES[ticket.status]}`}
                      >
                        {ticket.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Member:{' '}
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {memberName} ({memberCode})
                      </span>
                      {ticket.user.email ? ` • ${ticket.user.email}` : ''}
                      {ticket.user.phone ? ` • ${ticket.user.phone}` : ''}
                      {' • '}
                      {new Date(ticket.createdAt).toLocaleString()}
                    </p>

                    <p className="text-sm text-slate-700 dark:text-slate-200 pt-1 whitespace-pre-wrap">
                      {ticket.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ticket.status !== 'IN_PROGRESS' ? (
                      <button
                        disabled={busyId === ticket.id}
                        onClick={() => handleUpdate(ticket, 'IN_PROGRESS')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold disabled:opacity-60"
                      >
                        <Clock size={14} />
                        <span>In Progress</span>
                      </button>
                    ) : null}
                    {ticket.status !== 'RESOLVED' ? (
                      <button
                        disabled={busyId === ticket.id}
                        onClick={() => handleUpdate(ticket, 'RESOLVED')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                      >
                        <CheckCircle size={14} />
                        <span>Resolve</span>
                      </button>
                    ) : null}
                    {ticket.status !== 'CLOSED' ? (
                      <button
                        disabled={busyId === ticket.id}
                        onClick={() => handleUpdate(ticket, 'CLOSED')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-semibold disabled:opacity-60"
                      >
                        <Lock size={14} />
                        <span>Close</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Admin Note / Reply */}
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                  <div className="relative flex-1">
                    <MessageSquare
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={e =>
                        setNotesById(prev => ({ ...prev, [ticket.id]: e.target.value }))
                      }
                      placeholder="Write admin response or internal note (notifies user on save)..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#FD4C82]"
                    />
                  </div>
                  <button
                    disabled={busyId === ticket.id || !noteDraft.trim()}
                    onClick={() => handleUpdate(ticket, ticket.status)}
                    className="px-4 py-2 rounded-xl bg-[#FD4C82] hover:bg-[#e13b6f] text-white text-xs font-semibold disabled:opacity-50"
                  >
                    Save Reply
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
