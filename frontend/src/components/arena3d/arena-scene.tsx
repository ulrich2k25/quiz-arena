'use client';

import { Canvas } from '@react-three/fiber';

import {
  StudioCinemaEffects,
} from './effects/studio-cinema-effects';


import {
  Environment,
  Lightformer,
} from '@react-three/drei';


import {
  useMemo,
} from 'react';

import {
  useReducedMotion,
} from 'motion/react';

import {
  StudioCameraDirector,
  type StudioCameraMode,
} from './camera/studio-camera-director';

import {
  StudioFloor,
} from './environment/studio-floor';

import {
  StudioWalls,
} from './environment/studio-walls';

import {
  StudioCeiling,
} from './environment/studio-ceiling';

import {
  StudioSpotlights,
} from './lighting/studio-spotlights';

import {
  StudioMainScreen,
} from './screens/studio-main-screen';

import {
  StudioPlayerDesks,
  type StudioPlayer,
} from './players/studio-player-desks';

import {
  StudioPerformanceMonitor,
  type StudioPerformanceMetrics,
} from './performance/studio-performance-monitor';

import {
  QUALITY_SETTINGS,
  type StudioQuality,
} from './performance/studio-quality';

import {
  StudioVictoryPodium,
} from './players/studio-victory-podium';

import type {
  LeaderboardPlayer,
  PublicGameQuestion,
} from '@/lib/types';

interface ArenaSceneProps {
  question?: PublicGameQuestion | null;
  correctOptionId?: string | null;
  paused?: boolean;
  finalistIds?: string[];
  finalLeaderboard?: LeaderboardPlayer[];
  pointsLabel?: string;
  players: StudioPlayer[];

  activePlayerId?: string | null;
  currentPlayerId?: string | null;

  cameraMode: StudioCameraMode;

  quality?: StudioQuality;

  title?: string;
  subtitle?: string;

  accentColor?: string;

  onPerformanceUpdate?: (
    metrics: StudioPerformanceMetrics,
  ) => void;
}

export function ArenaScene({
  question,
  correctOptionId,
  paused = false,
  finalistIds,
  finalLeaderboard,
  pointsLabel = 'PTS',
  players,

  activePlayerId = null,
  currentPlayerId = null,

  cameraMode,

  quality = 'HIGH',

  title = 'QUIZ ARENA',
  subtitle = 'ENTER THE ARENA',

  accentColor = '#22D3EE',

  onPerformanceUpdate,
}: ArenaSceneProps) {
  const reducedMotion = useReducedMotion();

  const settings = QUALITY_SETTINGS[quality];

  const cinematic = quality === 'CINEMA';


  const playerIndex = Math.max(
    0,
    players.findIndex(
      player => player.id === currentPlayerId,
    ),
  );

  const focusIndex = Math.max(
    0,
    players.findIndex(
      player => player.id === activePlayerId,
    ),
  );

  const camera = useMemo(
    () => ({
      position: [
        0,
        2.1,
        9.5,
      ] as [number, number, number],
      fov: 65,
      near: 0.1,
      far: 100,
    }),
    [],
  );

  const rendererOptions = useMemo(
    () => ({
      antialias: true,
      powerPreference: 'high-performance' as const,
    }),
    [],
  );

  const playerCount = Math.max(
    1,
    players.length,
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070B18]">

      <Canvas
        shadows={settings.shadows}
        dpr={settings.dpr}
        camera={camera}
        gl={rendererOptions}
        fallback={
          <div className="h-full w-full bg-[#070B18]" />
        }
      >
        <color
          attach="background"
          args={['#070B18']}
        />

        <fog
          attach="fog"
          args={['#070B18', 25, 65]}
        />

        {cinematic && (
          <Environment
            resolution={256}
            frames={1}
          >
            <Lightformer
              intensity={2}
              color="#E0E7FF"
              position={[0, 8, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[12, 6, 1]}
            />

            <Lightformer
              intensity={3}
              color="#8B5CF6"
              position={[-10, 4, 0]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[8, 5, 1]}
            />

            <Lightformer
              intensity={3}
              color="#22D3EE"
              position={[10, 4, 0]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[8, 5, 1]}
            />
          </Environment>
        )}

        <ambientLight
          intensity={cinematic ? 0.45 : 0.7}
        />

        <hemisphereLight
          args={['#C4B5FD', '#080B16', 1.5]}
        />

        <spotLight
          position={[0, 12, 2]}
          color="#E0E7FF"
          intensity={180}
          angle={0.65}
          penumbra={0.8}
          castShadow={settings.shadows}
          shadow-mapSize-width={cinematic ? 2048 : 512}
          shadow-mapSize-height={cinematic ? 2048 : 512}
        />

        <pointLight
          position={[-8, 4, -4]}
          color="#7C3AED"
          intensity={100}
          distance={30}
        />

        <pointLight
          position={[8, 4, -4]}
          color={accentColor}
          intensity={100}
          distance={30}
        />

        <StudioFloor cinematic={cinematic} />

        <StudioWalls />

        <StudioCeiling />

        <StudioSpotlights
          count={settings.spotlights}
          color={accentColor}
        />

        <StudioMainScreen
          onlineWideScreen={cameraMode === 'ONLINE_DESKTOP'}
          question={question}
          correctOptionId={correctOptionId}
          title={title}
          subtitle={subtitle}
          accentColor={accentColor}
        />

        {finalLeaderboard ? (
          <StudioVictoryPodium
            leaderboard={finalLeaderboard}
            pointsLabel={pointsLabel}
          />
        ) : (
          <StudioPlayerDesks
            players={players}
            activePlayerId={activePlayerId}
            currentPlayerId={currentPlayerId}
            firstPerson={cameraMode === 'PLAYER'}
            finalistIds={finalistIds}
          />
        )}

        <StudioCameraDirector
          mode={cameraMode}
          playerCount={playerCount}
          playerIndex={playerIndex}
          focusIndex={focusIndex}
          reducedMotion={Boolean(reducedMotion)}
          paused={paused}
        />

        {cinematic && (
          <StudioCinemaEffects />
        )}

        {onPerformanceUpdate && (
          <StudioPerformanceMonitor
            onUpdate={onPerformanceUpdate}
          />
        )}

      </Canvas>
    </div>
  );
}
