'use client';

import { useRef } from 'react';

import { useFrame } from '@react-three/fiber';

export interface StudioPerformanceMetrics {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  pixelRatio: number;
}

interface StudioPerformanceMonitorProps {
  onUpdate: (
    metrics: StudioPerformanceMetrics,
  ) => void;
}

export function StudioPerformanceMonitor({
  onUpdate,
}: StudioPerformanceMonitorProps) {
  const frames = useRef(0);
  const elapsed = useRef(0);

  useFrame(({ gl }, delta) => {
    if (
      typeof document !== 'undefined' &&
      document.hidden
    ) {
      frames.current = 0;
      elapsed.current = 0;
      return;
    }

    if (!Number.isFinite(delta) || delta <= 0) {
      return;
    }

    frames.current += 1;
    elapsed.current += delta;

    if (elapsed.current < 1.5) return;

    const fps =
      frames.current / elapsed.current;

    onUpdate({
      fps: Math.round(fps),

      frameTimeMs:
        Number((1000 / fps).toFixed(1)),

      drawCalls:
        gl.info.render.calls,

      triangles:
        gl.info.render.triangles,

      geometries:
        gl.info.memory.geometries,

      textures:
        gl.info.memory.textures,

      pixelRatio:
        Number(gl.getPixelRatio().toFixed(2)),
    });

    frames.current = 0;
    elapsed.current = 0;
  });

  return null;
}
