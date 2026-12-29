'use client';

import React, { useMemo, useState } from 'react';

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export const DonutBreakdownChart: React.FC<{
  slices: DonutSlice[];
  centerLabel: string;
}> = ({ slices, centerLabel }) => {
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const total = useMemo(() => slices.reduce((sum, s) => sum + s.value, 0), [slices]);

  const size = 148;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (total <= 0) return [];
    let accumulated = 0;
    return slices.map(slice => {
      const fraction = slice.value / total;
      const dashLength = fraction * circumference;
      const offset = -accumulated * circumference;
      accumulated += fraction;
      return {
        ...slice,
        pct: Math.round(fraction * 100),
        dashArray: `${dashLength} ${circumference}`,
        dashOffset: offset,
      };
    });
  }, [slices, total, circumference]);

  const highlighted = segments.find(s => s.label === activeLabel) || null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-37 w-37 shrink-0 flex items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-white/10"
          />
          {segments.map(seg => {
            const isActive = activeLabel === seg.label;
            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isActive ? strokeWidth + 3 : strokeWidth}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                onMouseEnter={() => setActiveLabel(seg.label)}
                onMouseLeave={() => setActiveLabel(null)}
                className="transition-all duration-150 cursor-pointer"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xl font-extrabold text-slate-900 dark:text-white">
            {highlighted ? highlighted.value.toLocaleString() : total.toLocaleString()}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {highlighted ? highlighted.label : centerLabel}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {slices.map(slice => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          const isActive = activeLabel === slice.label;
          return (
            <div
              key={slice.label}
              onMouseEnter={() => setActiveLabel(slice.label)}
              onMouseLeave={() => setActiveLabel(null)}
              className={`flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer ${
                isActive
                  ? 'bg-slate-100 dark:bg-white/10'
                  : 'bg-slate-50/70 dark:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {slice.label}
                </span>
              </div>
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {slice.value.toLocaleString()}{' '}
                <span className="text-slate-400 dark:text-slate-500 font-medium">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
