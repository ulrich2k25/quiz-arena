'use client';

import { useState } from 'react';

import type {
  StudioCameraMode,
} from './camera/studio-camera-director';

import { ArenaScene } from './arena-scene';

import {
  ArenaAudioControls,
} from './audio/arena-audio-controls';

import {
  ArenaHostPreview,
} from './audio/arena-host-preview';

import {
  createPreviewPlayers,
} from './config/preview-players';

import type {
  StudioPerformanceMetrics,
} from './performance/studio-performance-monitor';

import {
  StudioPerformancePanel,
} from './performance/studio-performance-panel';

import {
  useStudioQuality,
} from './performance/use-studio-quality';

import type {
  StudioQuality,
} from './performance/studio-quality';

export function ArenaCanvas() {
  const [performanceMetrics, setPerformanceMetrics] =
    useState<StudioPerformanceMetrics | null>(null);

  const {
    quality,
    automatic,
    selectQuality,
  } = useStudioQuality(performanceMetrics);
  const [playerCount, setPlayerCount] =
    useState(5);

  const players =
    createPreviewPlayers(playerCount);
  const [cameraMode, setCameraMode] =
    useState<StudioCameraMode>('BROADCAST');

  const cameraModes = [
    { id: 'PLAYER', label: 'Player' },
    { id: 'BROADCAST', label: 'Broadcast' },
    { id: 'FOCUS', label: 'Focus' },
    { id: 'INTRO', label: 'Cinematic' },
  ] as const;
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#070B18]">

      <ArenaScene
        players={players}
        activePlayerId={
          players[Math.floor(playerCount / 2)].id
        }
        currentPlayerId={
          players[Math.floor(playerCount / 2)].id
        }
        cameraMode={cameraMode}
        quality={quality}
        onPerformanceUpdate={setPerformanceMetrics}
      />

      <StudioPerformancePanel
        metrics={performanceMetrics}
      />

      <ArenaAudioControls />
      <ArenaHostPreview />

      <div className="absolute left-3 top-60 z-20 w-28 rounded-xl border border-white/10 bg-[#070B18]/90 p-2 sm:left-5 sm:top-72 sm:w-36">
        <label
          htmlFor="studio-quality"
          className="mb-1 block text-xs font-bold text-cyan-300"
        >
          QUALITY
        </label>

        <select
          id="studio-quality"
          value={automatic ? 'AUTO' : quality}
          onChange={event =>
            selectQuality(
              event.target.value as StudioQuality | 'AUTO',
            )
          }
          className="min-h-11 w-full rounded-lg bg-[#141A30] px-2 text-base text-white"
        >
          <option value="AUTO">AUTO</option>
          <option value="ULTRA">ULTRA</option>
          <option value="CINEMA">CINEMA</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>

        <p className="mt-1 text-xs text-slate-400">
          {quality}
        </p>
      </div>

      <div className="absolute left-3 top-36 z-20 w-28 touch-manipulation rounded-xl border border-violet-500/30 bg-[#070B18]/90 p-2 backdrop-blur-md sm:left-5 sm:top-40 sm:w-36 sm:p-3">

        <label
          htmlFor="preview-player-count"
          className="mb-2 block text-xs font-bold tracking-wider text-cyan-300"
        >
          PARTICIPANTS
        </label>

        <select
          id="preview-player-count"
          value={playerCount}
          onChange={event => {
            setPlayerCount(
              Number(event.target.value),
            );
            setCameraMode('BROADCAST');
          }}
          className="min-h-12 w-full touch-manipulation rounded-lg border border-white/15 bg-[#141A30] px-3 text-base font-bold text-white"
        >
          {Array.from(
            { length: 8 },
            (_, index) => index + 1,
          ).map(count => (
            <option key={count} value={count}>
              {count}
            </option>
          ))}
        </select>

      </div>

      <div className="pointer-events-none absolute left-5 top-5 rounded-2xl border border-violet-500/30 bg-[#070B18]/80 p-4 backdrop-blur-md">
        <p className="text-xs font-bold tracking-[0.3em] text-cyan-300">
          QUIZ ARENA
        </p>

        <h1 className="mt-2 text-xl font-black text-white">
          VIRTUAL STUDIO
        </h1>

        <p className="mt-1 text-xs text-slate-400">
          3D Environment Test
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-5 z-20 flex justify-center px-3">
        <div className="grid w-full max-w-xl grid-cols-2 gap-2 rounded-2xl border border-violet-500/30 bg-[#070B18]/85 p-3 backdrop-blur-md sm:grid-cols-4">

          {cameraModes.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCameraMode(item.id)}
              aria-pressed={cameraMode === item.id}
              className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors ${
                cameraMode === item.id
                  ? 'border-cyan-400 bg-cyan-400/15 text-cyan-300'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:border-violet-400'
              }`}
            >
              {item.label}
            </button>
          ))}

        </div>
      </div>
    </div>
  );
}
