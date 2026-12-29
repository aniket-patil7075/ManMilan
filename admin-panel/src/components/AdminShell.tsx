'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  ShieldAlert,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { clearAdminSession, getStoredAdmin } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/users', label: 'Users & Verification', icon: Users },
  { href: '/matches', label: 'Matchmaking Activity', icon: HeartHandshake },
  { href: '/reports', label: 'Safety & Reports', icon: ShieldAlert },
  { href: '/support', label: 'Support Tickets', icon: LifeBuoy },
  { href: '/notifications', label: 'Broadcast Alerts', icon: Bell },
];

const emptySubscribe = () => () => {};

export const AdminShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const storedTheme = useSyncExternalStore(
    emptySubscribe,
    () => localStorage.getItem('manmilan_admin_theme') === 'dark',
    () => false
  );
  const [themeOverride, setThemeOverride] = useState<boolean | null>(null);
  const isDark = themeOverride ?? storedTheme;

  const adminName = useSyncExternalStore(
    emptySubscribe,
    () => getStoredAdmin()?.displayName || 'ManMilan Admin',
    () => 'ManMilan Admin'
  );

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => {
    const next = !isDark;
    setThemeOverride(next);
    localStorage.setItem('manmilan_admin_theme', next ? 'dark' : 'light');
  };

  const handleLogout = () => {
    clearAdminSession();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 transform bg-white dark:bg-[#16151A] border-r border-slate-200 dark:border-white/10 transition-transform duration-200 lg:static lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#FD4C82] text-white flex items-center justify-center font-bold shadow-md shadow-[#FD4C82]/25">
              M
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white leading-tight">
                ManMilan Admin
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Matrimony Console</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-500 hover:text-slate-700 dark:text-slate-400"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#FD4C82] text-white shadow-sm shadow-[#FD4C82]/25'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-white/10 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">{adminName}</p>
              <p className="text-[11px] text-[#FD4C82] font-medium">Super Admin</p>
            </div>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-white dark:bg-[#1F1E24] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-amber-400"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/80 dark:bg-[#16151A]/80 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              ManMilan Matrimony • Operations & Trust Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Supabase + Prisma Ready
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
