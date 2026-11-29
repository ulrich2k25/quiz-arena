'use client';

import {
  useEffect,
  useState,
} from 'react';

export function useGameTimer(
  phaseStartedAt: number | null,
  phaseEndsAt: number | null,
  serverOffset: number,
) {
  const [now, setNow] = useState(
    () => Date.now(),
  );

  useEffect(() => {
    if (phaseEndsAt === null) {
      return;
    }

    const updateIntervalMs = 50;

    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = () => {
      const currentTime = Date.now();

      setNow(currentTime);

      const remaining =
        phaseEndsAt - (currentTime + serverOffset);

      if (remaining > 0) {
        timer = setTimeout(
          tick,
          Math.min(updateIntervalMs, remaining),
        );
      }
    };

    const synchronize = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }

      tick();
    };

    synchronize();

    document.addEventListener(
      'visibilitychange',
      synchronize,
    );

    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }

      document.removeEventListener(
        'visibilitychange',
        synchronize,
      );
    };
  }, [
    phaseStartedAt,
    phaseEndsAt,
    serverOffset,
  ]);

  const serverNow = now + serverOffset;

  const durationMs =
    phaseStartedAt !== null &&
    phaseEndsAt !== null
      ? Math.max(0, phaseEndsAt - phaseStartedAt)
      : 0;

  const remainingMs =
    phaseEndsAt === null
      ? 0
      : Math.min(
          durationMs,
          Math.max(0, phaseEndsAt - serverNow),
        );

  const remainingSeconds = Math.ceil(
    remainingMs / 1000,
  );

  const progress =
    durationMs > 0
      ? remainingMs / durationMs
      : 0;

  const isExpired =
    phaseEndsAt !== null &&
    remainingMs === 0;

  const isCritical =
    phaseEndsAt !== null &&
    remainingMs > 0 &&
    remainingMs <= 3000;

  const isWarning =
    remainingMs > 3000 &&
    remainingMs <= 5000;

  return {
    remainingMs,
    remainingSeconds,
    durationMs,
    progress,
    isExpired,
    isCritical,
    isWarning,
  };
}
