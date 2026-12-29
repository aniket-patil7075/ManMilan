'use client';

import React, { useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { BrandSpinner } from '@/components/PageLoaders';

export default function BroadcastNotificationsPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    setLoading(true);
    try {
      const res = await adminApi.broadcastNotification(title, body);
      setFeedback(`Alert delivered to ${res.recipients} active members.`);
      setTitle('');
      setBody('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send broadcast');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Broadcast Alerts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Push system updates or matchmaking announcements to all active ManMilan app users.
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-[#FD4C82]/15 text-[#FD4C82]">
            <Bell size={18} />
          </div>
          <h2 className="font-bold text-slate-900 dark:text-white">New System Announcement</h2>
        </div>

        {feedback ? (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
            {feedback}
          </div>
        ) : null}

        {error ? (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-sm font-medium">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">
              Notification Title
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              placeholder="E.g. Complete Your Profile Verification"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1F1E24] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">
              Message Body
            </label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              required
              rows={4}
              placeholder="Write a clear message for members..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1F1E24] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FD4C82] hover:bg-[#E8396E] text-white text-sm font-semibold shadow-sm shadow-[#FD4C82]/25 transition disabled:opacity-75"
          >
            {loading ? <BrandSpinner size="sm" tone="white" /> : <Send size={16} />}
            <span>Send Broadcast</span>
          </button>
        </form>
      </div>
    </div>
  );
}
