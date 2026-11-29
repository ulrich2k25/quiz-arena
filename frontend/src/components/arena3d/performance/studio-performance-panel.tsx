'use client';

import { useState } from 'react';
import { Activity, X } from 'lucide-react';

import type {
  StudioPerformanceMetrics,
} from './studio-performance-monitor';

interface StudioPerformancePanelProps {
  metrics: StudioPerformanceMetrics | null;
}

export function StudioPerformancePanel({
  metrics,
}: StudioPerformancePanelProps) {
  const [open, setOpen] = useState(false);

  const fps = metrics?.fps ?? 0;

  const color =
    fps >= 55
      ? '#22C55E'
      : fps >= 30
        ? '#FBBF24'
        : '#EF4444';

  const status =
    fps >= 55
      ? 'EXCELLENT'
      : fps >= 30
        ? 'PLAYABLE'
        : 'NEEDS OPTIMIZATION';

  const numberFormat =
    new Intl.NumberFormat('en-US');

  const rows = metrics
    ? [
        {
          label: 'Frame time',
          value: `${metrics.frameTimeMs} ms`,
        },
        {
          label: 'Draw calls',
          value: numberFormat.format(
            metrics.drawCalls,
          ),
        },
        {
          label: 'Triangles',
          value: numberFormat.format(
            metrics.triangles,
          ),
        },
        {
          label: 'Geometries',
          value: metrics.geometries,
        },
        {
          label: 'Textures',
          value: metrics.textures,
        },
        {
          label: 'Pixel ratio',
          value: metrics.pixelRatio,
        },
      ]
    : [];

  return (
    <div className="absolute right-3 top-31 z-30 sm:right-5 sm:top-35">

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(value => !value)}
          aria-label="Performance monitor"
          aria-expanded={open}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-500/30 bg-[#070B18]/90 text-green-300 backdrop-blur-md"
        >
          {open
            ? <X className="h-5 w-5" />
            : <Activity className="h-5 w-5" />
          }
        </button>
      </div>

      {open && (
        <section className="mt-3 max-h-[50dvh] w-[min(300px,calc(100vw-24px))] touch-pan-y overflow-y-auto rounded-2xl border border-white/10 bg-[#070B18]/95 p-4 shadow-2xl backdrop-blur-md">

          <p className="text-xs font-black tracking-widest text-slate-400">
            STUDIO PERFORMANCE
          </p>

          {metrics ? (
            <>
              <div className="my-5 text-center">
                <div
                  className="text-5xl font-black tabular-nums"
                  style={{ color }}
                >
                  {fps}
                </div>

                <p className="text-xs font-bold text-slate-400">
                  FRAMES PER SECOND
                </p>

                <p
                  className="mt-2 text-xs font-bold"
                  style={{ color }}
                >
                  {status}
                </p>
              </div>

              {rows.map(row => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 border-t border-white/10 py-3 text-xs"
                >
                  <span className="text-slate-400">
                    {row.label}
                  </span>

                  <span className="font-bold tabular-nums text-white">
                    {row.value}
                  </span>
                </div>
              ))}
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              Measuring performance...
            </p>
          )}

        </section>
      )}

    </div>
  );
}
