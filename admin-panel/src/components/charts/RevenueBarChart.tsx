'use client';

import React, { useMemo, useState } from 'react';
import type { DashboardActivityPoint } from '@/lib/api';

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const RevenueBarChart: React.FC<{ data: DashboardActivityPoint[] }> = ({ data }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const maxRev = useMemo(() => {
    const peak = data.reduce((max, item) => Math.max(max, item.revenue), 0);
    return peak > 0 ? peak : 1000;
  }, [data]);

  const totalRev = useMemo(() => data.reduce((sum, pt) => sum + pt.revenue, 0), [data]);
  const hovered = hoverIdx !== null ? data[hoverIdx] : null;
  const labelStep = data.length > 10 ? 2 : 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white">
            {formatInr(totalRev)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Subscription collections in selected window
          </p>
        </div>
        {hovered ? (
          <div className="px-3 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white/15 text-xs font-semibold">
            {hovered.label}: <span className="text-rose-300">{formatInr(hovered.revenue)}</span>
          </div>
        ) : null}
      </div>

      <div className="h-44 flex items-end gap-1.5 pt-4">
        {data.map((pt, idx) => {
          const pct = Math.max(6, Math.round((pt.revenue / maxRev) * 100));
          const hasRevenue = pt.revenue > 0;
          const isHovered = hoverIdx === idx;
          return (
            <div
              key={pt.isoDate}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex-1 h-full flex flex-col items-center justify-end gap-2 group cursor-pointer"
            >
              <div className="w-full flex-1 flex items-end">
                <div
                  className={`w-full rounded-t-lg transition-all duration-200 ${
                    hasRevenue
                      ? isHovered
                        ? 'bg-gradient-to-t from-[#E8396E] to-[#FB7185] shadow-md shadow-[#FD4C82]/30'
                        : 'bg-gradient-to-t from-[#FD4C82] to-[#FDA4AF]'
                      : 'bg-slate-100 dark:bg-white/5'
                  }`}
                  style={{ height: hasRevenue ? `${pct}%` : '6px' }}
                />
              </div>
              <span
                className={`text-[10px] font-medium truncate max-w-full ${
                  isHovered
                    ? 'text-[#FD4C82] font-bold'
                    : idx % labelStep === 0 || idx === data.length - 1
                      ? 'text-slate-400 dark:text-slate-500'
                      : 'text-transparent'
                }`}
              >
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
