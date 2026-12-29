'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Lock, Mail } from 'lucide-react';
import { adminApi } from '@/lib/api';
import { BrandSpinner } from '@/components/PageLoaders';

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('admin@manmilan.app');
  const [password, setPassword] = useState('Admin@123');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await adminApi.login(identifier, password);
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-rose-50 via-white to-slate-100 dark:from-[#0B0F19] dark:via-[#12121A] dark:to-[#1C1624]">
      <div className="w-full max-w-md bg-white dark:bg-[#16151A] border border-slate-200 dark:border-white/10 rounded-3xl p-8 shadow-xl">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-14 w-14 rounded-2xl bg-[#FD4C82] text-white flex items-center justify-center shadow-lg shadow-[#FD4C82]/30 mb-4">
            <Heart size={26} fill="currentColor" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            ManMilan Admin Console
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Sign in with your administrator credentials
          </p>
        </div>

        {error ? (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">
              Admin Email
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="email"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                required
                placeholder="admin@manmilan.app"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1F1E24] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#1F1E24] text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FD4C82]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#FD4C82] hover:bg-[#E8396E] text-white font-semibold text-sm shadow-lg shadow-[#FD4C82]/25 transition disabled:opacity-75 inline-flex items-center justify-center gap-2"
          >
            {loading ? <BrandSpinner size="sm" tone="white" /> : null}
            <span>Sign In to Dashboard</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-white/10 text-center text-xs text-slate-500 dark:text-slate-400">
          Default seed admin: <span className="font-semibold">admin@manmilan.app</span> /{' '}
          <span className="font-semibold">Admin@123</span>
        </div>
      </div>
    </div>
  );
}
