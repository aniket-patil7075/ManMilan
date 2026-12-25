'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import { getStoredToken } from '@/lib/api';

const emptySubscribe = () => () => {};

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const hasToken = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getStoredToken()),
    () => null
  );

  useEffect(() => {
    if (hasToken === false) {
      router.replace('/login');
    }
  }, [hasToken, router]);

  if (!hasToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19]">
        <div className="h-8 w-8 rounded-full border-4 border-[#FD4C82] border-t-transparent animate-spin" />
      </div>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
