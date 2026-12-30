'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Gift,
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

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { href: '/', label: 'Analytics & Stats', icon: LayoutDashboard },
      { href: '/users', label: 'Users & KYC', icon: Users },
    ],
  },
  {
    title: 'Community & Safety',
    items: [
      { href: '/matches', label: 'Matchmaking', icon: HeartHandshake },
      { href: '/reports', label: 'Safety Reports', icon: ShieldAlert },
      { href: '/support', label: 'Support Desk', icon: LifeBuoy },
    ],
  },
  {
    title: 'Engagement',
    items: [
      { href: '/referrals', label: 'Referrals & Rewards', icon: Gift },
      { href: '/notifications', label: 'Broadcast Alerts', icon: Bell },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Executive Analytics',
  '/users': 'Users & Verification',
  '/matches': 'Matchmaking Activity',
  '/reports': 'Safety & Moderation',
  '/support': 'Support Tickets',
  '/referrals': 'Referrals & Rewards',
  '/notifications': 'Broadcast Alerts',
};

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

  const currentPageTitle =
    Object.entries(ROUTE_TITLES).find(([route]) =>
      route === '/' ? pathname === '/' : pathname.startsWith(route)
    )?.[1] || 'ManMilan Console';

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B0F19] flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 shrink-0 transform bg-white dark:bg-[#14131A] border-r border-slate-200/80 dark:border-white/10 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#FD4C82] to-[#C92558] text-white flex items-center justify-center font-extrabold shadow-md shadow-[#FD4C82]/25">
              M
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white leading-tight tracking-tight">
                ManMilan
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FD4C82]">
                Admin Suite
              </p>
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

        <nav className="flex-1 min-h-0 px-4 py-5 space-y-6 overflow-y-auto">
          {NAV_GROUPS.map(group => (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.title}
              </p>
              {group.items.map(item => {
                const Icon = item.icon;
                const active =
                  item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#FD4C82] to-[#E8396E] text-white shadow-sm shadow-[#FD4C82]/25'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 p-4 border-t border-slate-100 dark:border-white/10 space-y-3 bg-white dark:bg-[#14131A]">
          <div className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {adminName}
              </p>
              <p className="text-[11px] text-[#FD4C82] font-semibold">Super Admin</p>
            </div>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-white dark:bg-[#1F1E24] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-amber-400 hover:scale-105 transition"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/85 dark:bg-[#14131A]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                {currentPageTitle}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                ManMilan Marathi Matrimony • Operations & Trust Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Telemetry
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
