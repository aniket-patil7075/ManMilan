'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { AdminShell } from '@/components/AdminShell';
import { FullScreenLoader } from '@/components/PageLoaders';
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
    return <FullScreenLoader />;
  }

  return <AdminShell>{children}</AdminShell>;
}
