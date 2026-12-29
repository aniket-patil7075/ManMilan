'use client';

import React from 'react';

export const BrandSpinner: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  tone?: 'brand' | 'white';
}> = ({ size = 'md', tone = 'brand' }) => {
  const dims =
    size === 'sm' ? 'h-4 w-4 border-2' : size === 'lg' ? 'h-10 w-10 border-[3px]' : 'h-6 w-6 border-2';
  const colorClasses =
    tone === 'white'
      ? 'border-white/30 border-t-white'
      : 'border-[#FD4C82]/25 border-t-[#FD4C82]';

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full animate-spin ${colorClasses} ${dims}`}
    />
  );
};

export const FullScreenLoader: React.FC = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F7F8FC] dark:bg-[#0B0F19]">
    <div className="relative flex items-center justify-center h-16 w-16">
      <div className="absolute inset-0 rounded-2xl bg-[#FD4C82]/15 animate-ping" />
      <div className="relative h-12 w-12 rounded-2xl bg-gradient-to-br from-[#FD4C82] to-[#C92558] text-white flex items-center justify-center font-extrabold text-lg shadow-lg shadow-[#FD4C82]/25">
        M
      </div>
    </div>
    <BrandSpinner size="md" />
  </div>
);

export const UsersTableSkeleton: React.FC<{ rows?: number }> = ({ rows = 6 }) => (
  <>
    {Array.from({ length: rows }).map((_, idx) => (
      <tr key={idx} className="animate-pulse">
        <td className="py-3.5 px-5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-white/10 shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-32 rounded-md bg-slate-200 dark:bg-white/10" />
              <div className="h-2.5 w-40 rounded-md bg-slate-100 dark:bg-white/5" />
            </div>
          </div>
        </td>
        <td className="py-3.5 px-4">
          <div className="h-6 w-20 rounded-lg bg-slate-100 dark:bg-white/10" />
        </td>
        <td className="py-3.5 px-4 space-y-2">
          <div className="h-3.5 w-28 rounded-md bg-slate-200 dark:bg-white/10" />
          <div className="h-2.5 w-20 rounded-md bg-slate-100 dark:bg-white/5" />
        </td>
        <td className="py-3.5 px-4">
          <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-white/10" />
        </td>
        <td className="py-3.5 px-5">
          <div className="flex items-center justify-end gap-2">
            <div className="h-7 w-16 rounded-lg bg-slate-200 dark:bg-white/10" />
            <div className="h-7 w-16 rounded-lg bg-slate-100 dark:bg-white/5" />
            <div className="h-7 w-14 rounded-lg bg-slate-100 dark:bg-white/5" />
          </div>
        </td>
      </tr>
    ))}
  </>
);

export const MatchesGridSkeleton: React.FC<{ cards?: number }> = ({ cards = 6 }) => (
  <>
    {Array.from({ length: cards }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-5 space-y-4 animate-pulse"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-28 rounded-md bg-slate-200 dark:bg-white/10" />
          <div className="h-5 w-18 rounded-full bg-slate-200 dark:bg-white/10" />
        </div>
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="space-y-2 flex-1">
            <div className="h-4 w-28 rounded-md bg-slate-200 dark:bg-white/10" />
            <div className="h-3 w-20 rounded-md bg-slate-100 dark:bg-white/5" />
          </div>
          <div className="h-5 w-6 rounded-md bg-slate-100 dark:bg-white/10" />
          <div className="space-y-2 flex-1 flex flex-col items-end">
            <div className="h-4 w-28 rounded-md bg-slate-200 dark:bg-white/10" />
            <div className="h-3 w-20 rounded-md bg-slate-100 dark:bg-white/5" />
          </div>
        </div>
        <div className="h-3 w-24 rounded-md bg-slate-100 dark:bg-white/5" />
      </div>
    ))}
  </>
);

export const QueueListSkeleton: React.FC<{ cards?: number }> = ({ cards = 4 }) => (
  <>
    {Array.from({ length: cards }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-2xl bg-white dark:bg-[#14131A] border border-slate-200/90 dark:border-white/10 p-5 space-y-3 animate-pulse"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-5 w-5 rounded-md bg-slate-200 dark:bg-white/10" />
            <div className="h-4 w-44 rounded-md bg-slate-200 dark:bg-white/10" />
            <div className="h-5 w-16 rounded-full bg-slate-100 dark:bg-white/10" />
          </div>
          <div className="h-7 w-28 rounded-xl bg-slate-100 dark:bg-white/10" />
        </div>
        <div className="h-3 w-72 max-w-full rounded-md bg-slate-100 dark:bg-white/5" />
        <div className="h-12 w-full rounded-xl bg-slate-100/80 dark:bg-white/[0.04]" />
      </div>
    ))}
  </>
);
