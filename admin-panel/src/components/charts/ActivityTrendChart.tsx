'use client';

import React, { useMemo, useState } from 'react';
import type { DashboardActivityPoint } from '@/lib/api';

type SeriesKey = 'signups' | 'matches' | 'messages';

interface SeriesMeta {
  key: SeriesKey;
  label: string;
  color: string;
  softFill: string;
}

const SERIES_CONFIG: SeriesMeta[] = [
  {
    key: 'signups',
    label: 'Registrations',
    color: '#3B82F6',
    softFill: 'rgba(59, 130, 246, 0.16)',
  },
  {
    key: 'matches',
    label: 'Matches',
    color: '#FD4C82',
    softFill: 'rgba(253, 76, 130, 0.18)',
  },
  {
    key: 'messages',
    label: 'Messages',
    color: '#10B981',
    softFill: 'rgba(16, 185, 129, 0.14)',
  },
];

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(2);
    path += ` C ${midX} ${p0.y.toFixed(2)}, ${midX} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return path;
}

export const ActivityTrendChart: React.FC<{ data: DashboardActivityPoint[] }> = ({ data }) => {
  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    signups: true,
    matches: true,
    messages: true,
  });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 680;
  const height = 240;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const activeSeriesList = useMemo(
    () => SERIES_CONFIG.filter(s => visibleSeries[s.key]),
    [visibleSeries]
  );

  const maxVal = useMemo(() => {
    let peak = 1;
    for (const point of data) {
      for (const s of activeSeriesList) {
        if (point[s.key] > peak) peak = point[s.key];
      }
    }
    return Math.ceil(peak * 1.15);
  }, [data, activeSeriesList]);

  const seriesTotals = useMemo(() => {
    return SERIES_CONFIG.reduce<Record<SeriesKey, number>>(
      (acc, s) => {
        acc[s.key] = data.reduce((sum, pt) => sum + pt[s.key], 0);
        return acc;
      },
      { signups: 0, matches: 0, messages: 0 }
    );
  }, [data]);

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries(prev => {
      const enabledCount = Object.values(prev).filter(Boolean).length;
      if (prev[key] && enabledCount === 1) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  };

  const getCoord = (index: number, value: number) => {
    const x =
      data.length <= 1
        ? padLeft + innerW / 2
        : padLeft + (index / (data.length - 1)) * innerW;
    const y = padTop + innerH - (value / maxVal) * innerH;
    return { x, y };
  };

  const activeHoverIdx =
    hoverIndex !== null && hoverIndex >= 0 && hoverIndex < data.length ? hoverIndex : null;
  const hoveredPoint = activeHoverIdx !== null ? data[activeHoverIdx] : null;
  const labelStep = data.length > 10 ? 2 : 1;

  return (
    <div className="space-y-4">
      {/* Legend & Series Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SERIES_CONFIG.map(series => {
            const active = visibleSeries[series.key];
            return (
              <button
                key={series.key}
                type="button"
                onClick={() => toggleSeries(series.key)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  active
                    ? 'bg-slate-50 dark:bg-white/10 border-slate-200 dark:border-white/15 text-slate-900 dark:text-white'
                    : 'bg-transparent border-slate-200/70 dark:border-white/5 text-slate-400 dark:text-slate-500 opacity-60'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: series.color }}
                />
                <span>{series.label}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                  {seriesTotals[series.key].toLocaleString()}
                </span>
              </button>
            );
          })}
        </div>

        {hoveredPoint ? (
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900 text-white dark:bg-white/15 text-xs font-medium">
            <span className="font-bold text-rose-300">{hoveredPoint.label}</span>
            {activeSeriesList.map(s => (
              <span key={s.key} className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                <span>{hoveredPoint[s.key]}</span>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            Hover chart to inspect daily counts
          </span>
        )}
      </div>

      {/* SVG Area + Line Chart */}
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 select-none overflow-visible">
          <defs>
            {SERIES_CONFIG.map(series => (
              <linearGradient
                key={`grad-${series.key}`}
                id={`area-${series.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={series.color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={series.color} stopOpacity="0.01" />
              </linearGradient>
            ))}
          </defs>

          {/* Horizontal Y Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const y = padTop + innerH * (1 - ratio);
            const tickVal = Math.round(maxVal * ratio);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray={ratio === 0 ? undefined : '4 4'}
                  className="text-slate-200 dark:text-white/10"
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-medium"
                >
                  {tickVal}
                </text>
              </g>
            );
          })}

          {/* Hover Vertical Guide */}
          {activeHoverIdx !== null ? (
            <line
              x1={getCoord(activeHoverIdx, 0).x}
              y1={padTop}
              x2={getCoord(activeHoverIdx, 0).x}
              y2={padTop + innerH}
              stroke="#FD4C82"
              strokeWidth={1.25}
              strokeDasharray="3 3"
              opacity={0.7}
            />
          ) : null}

          {/* Series Area + Lines */}
          {activeSeriesList.map(series => {
            const coords = data.map((pt, idx) => getCoord(idx, pt[series.key]));
            const linePath = buildSmoothPath(coords);
            const baselineY = (padTop + innerH).toFixed(2);
            const areaPath =
              coords.length > 0
                ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baselineY} L ${coords[0].x.toFixed(2)} ${baselineY} Z`
                : '';

            return (
              <g key={series.key}>
                {areaPath ? (
                  <path d={areaPath} fill={`url(#area-${series.key})`} />
                ) : null}
                {linePath ? (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={series.color}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                  />
                ) : null}
                {coords.map((pt, idx) => {
                  const isHovered = activeHoverIdx === idx;
                  return (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5 : 2.5}
                      fill={isHovered ? '#FFFFFF' : series.color}
                      stroke={series.color}
                      strokeWidth={isHovered ? 2.5 : 0}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* X-axis Labels */}
          {data.map((pt, idx) => {
            if (idx % labelStep !== 0 && idx !== data.length - 1) return null;
            const x = getCoord(idx, 0).x;
            return (
              <text
                key={pt.isoDate}
                x={x}
                y={height - 6}
                textAnchor="middle"
                className={`text-[10px] font-medium ${
                  activeHoverIdx === idx
                    ? 'fill-[#FD4C82] font-bold'
                    : 'fill-slate-400 dark:fill-slate-500'
                }`}
              >
                {pt.label}
              </text>
            );
          })}

          {/* Invisible Hover Hit Targets */}
          {data.map((pt, idx) => {
            const bandW = data.length <= 1 ? innerW : innerW / Math.max(1, data.length - 1);
            const xCenter = getCoord(idx, 0).x;
            return (
              <rect
                key={`hit-${pt.isoDate}`}
                x={Math.max(padLeft, xCenter - bandW / 2)}
                y={padTop}
                width={bandW}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(idx)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
};
