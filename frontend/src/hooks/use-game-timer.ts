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

    let frameId: number;

    const tick = () => {
      const currentTime = Date.now();

      setNow(currentTime);

      if (
        currentTime + serverOffset < phaseEndsAt
      ) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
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
