'use client';

import {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  QUALITY_SETTINGS,
  lowerQuality,
  higherQuality,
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

  const cinemaSlowSamples = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        'quiz-arena.graphics-quality'
      );

      if (
        saved &&
        Object.prototype.hasOwnProperty.call(
          QUALITY_SETTINGS,
          saved,
        )
      ) {
        setQuality(saved as StudioQuality);
        setAutomatic(false);
      }
    } catch {
      // Storage may be unavailable.
    }
  }, []);

  useEffect(() => {
    if (
      !metrics ||
      document.hidden ||
      quality !== 'CINEMA'
    ) {
      cinemaSlowSamples.current = 0;
      return;
    }

    if (metrics.fps < 25) {
      cinemaSlowSamples.current++;
    } else {
      cinemaSlowSamples.current = 0;
    }

    if (cinemaSlowSamples.current >= 5) {
      setQuality('HIGH');
      setAutomatic(true);
      cinemaSlowSamples.current = 0;

      try {
        localStorage.setItem(
          'quiz-arena.graphics-quality',
          'AUTO',
        );
      } catch {
        // Storage may be unavailable.
      }
    }
  }, [metrics, quality]);

  const slowSamples = useRef(0);
  const fastSamples = useRef(0);
  const lastAdjustment = useRef(0);

  useEffect(() => {
    if (!automatic || !metrics || document.hidden) {
      slowSamples.current = 0;
      fastSamples.current = 0;
      return;
    }

    const now = Date.now();

    if (metrics.fps < 35) {
      slowSamples.current++;
      fastSamples.current = 0;
    } else if (metrics.fps >= 55) {
      fastSamples.current++;
      slowSamples.current = 0;
    } else {
      slowSamples.current = 0;
      fastSamples.current = 0;
    }

    const elapsed =
      now - lastAdjustment.current;

    if (
      quality !== 'LOW' &&
      slowSamples.current >= 3 &&
      elapsed >= 8000
    ) {
      setQuality(previous =>
        lowerQuality(previous),
      );

      lastAdjustment.current = now;
      slowSamples.current = 0;
      fastSamples.current = 0;

    } else if (
      (quality === 'LOW' || quality === 'MEDIUM') &&
      fastSamples.current >= 12 &&
      elapsed >= 30000
    ) {
      setQuality(previous =>
        higherQuality(previous),
      );

      lastAdjustment.current = now;
      slowSamples.current = 0;
      fastSamples.current = 0;
    }
  }, [metrics, automatic, quality]);

  const selectQuality = (
    value: StudioQuality | 'AUTO',
  ) => {
    slowSamples.current = 0;
    fastSamples.current = 0;
    lastAdjustment.current = Date.now();
    cinemaSlowSamples.current = 0;

    try {
      localStorage.setItem(
        'quiz-arena.graphics-quality',
        value,
      );
    } catch {
      // Storage may be unavailable.
    }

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
