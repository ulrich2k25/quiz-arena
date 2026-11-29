'use client';

import {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  QUALITY_SETTINGS,
  lowerQuality,
  type StudioQuality,
} from './studio-quality';

import type {
  StudioPerformanceMetrics,
} from './studio-performance-monitor';

export function useStudioQuality(
  metrics: StudioPerformanceMetrics | null,
) {
  const [quality, setQuality] =
    useState<StudioQuality>('HIGH');

  const [automatic, setAutomatic] =
    useState(true);

  const slowSamples = useRef(0);
  const lastAdjustment = useRef(0);

  useEffect(() => {
    if (!automatic || !metrics) return;

    const now = Date.now();

    if (metrics.fps < 35) {
      slowSamples.current += 1;
    } else {
      slowSamples.current = 0;
    }

    if (
      slowSamples.current >= 3 &&
      now - lastAdjustment.current > 8000
    ) {
      setQuality(previous =>
        lowerQuality(previous),
      );

      lastAdjustment.current = now;
      slowSamples.current = 0;
    }
  }, [metrics, automatic]);

  const selectQuality = (
    value: StudioQuality | 'AUTO',
  ) => {
    slowSamples.current = 0;
    lastAdjustment.current = Date.now();

    if (value === 'AUTO') {
      setAutomatic(true);
      setQuality('HIGH');
    } else {
      setAutomatic(false);
      setQuality(value);
    }
  };

  return {
    quality,
    automatic,
    settings: QUALITY_SETTINGS[quality],
    selectQuality,
  };
}
