'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import {
  getPlayerSlots,
} from '../config/studio-layout';

export type StudioCameraMode =
  | 'PLAYER'
  | 'BROADCAST'
  | 'FOCUS'
  | 'INTRO'
  | 'SCREEN'
  | 'PROJECTION'
  | 'ONLINE_DESKTOP'
  | 'RESULT'
  | 'FINALISTS'
  | 'VICTORY';

interface StudioCameraDirectorProps {
  mode: StudioCameraMode;
  playerCount?: number;
  playerIndex?: number;
  focusIndex?: number;
  reducedMotion?: boolean;
  paused?: boolean;
}

export function StudioCameraDirector({
  mode,
  playerCount = 5,
  playerIndex = 0,
  focusIndex = 0,
  reducedMotion = false,
  paused = false,
}: StudioCameraDirectorProps) {
  const elapsed = useRef(0);
  const previousMode = useRef(mode);

  const slots = useMemo(
    () => getPlayerSlots(playerCount),
    [playerCount],
  );

  const targetPosition = useMemo(
    () => new THREE.Vector3(),
    [],
  );

  const targetLookAt = useMemo(
    () => new THREE.Vector3(),
    [],
  );

  const currentLookAt = useMemo(
    () => new THREE.Vector3(0, 2, -5),
    [],
  );

  useFrame(({ camera, size }, delta) => {
    if (mode === 'ONLINE_DESKTOP' && size.width >= 1920) {
      const onlineTV = camera instanceof THREE.PerspectiveCamera;

      if (onlineTV) {
        camera.position.set(0, 3.8, 10.5);
        currentLookAt.set(
          size.width >= 2560 ? 0.8 : 0,
          2.8,
          -5.2
        );
        camera.lookAt(currentLookAt);
        camera.fov = playerCount <= 4 ? 46 : 56;
        camera.updateProjectionMatrix();
        return;
      }

      mode = 'BROADCAST';
    }

    if (mode === 'PROJECTION' || mode === 'ONLINE_DESKTOP') {
      const onlineDesktop = mode === 'ONLINE_DESKTOP';
      const aspect = size.width / Math.max(1, size.height);
      const isTV = size.width >= 1920 && size.height >= 1000;
      const scale = isTV ? 1.55 : 1.25;

      const boardWidth = 12.4 * scale;
      const boardHeight = 6.4 * scale;
      const fov = 45;

      const boardHeightRatio = isTV
        ? playerCount <= 4 ? 0.68 : 0.60
        : 0.58;

      const heightRatio = onlineDesktop
        ? (playerCount <= 4 ? 0.46 : 0.40)
        : boardHeightRatio;

      const widthRatio = onlineDesktop ? 0.55 : 0.80;

      const distance = Math.max(
        boardHeight / heightRatio,
        boardWidth / (aspect * widthRatio),
      ) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));

      camera.position.set(0, 4.2, -11.5 + distance + 0.5);
      currentLookAt.set(0, 4.2, -11.5);
      camera.lookAt(currentLookAt);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }

      previousMode.current = mode;
      return;
    }

    if (paused) return;
    if (previousMode.current !== mode) {
      elapsed.current = 0;
      previousMode.current = mode;
    }

    elapsed.current += delta;

    const portrait =
      size.height > size.width;

    const playerSlot =
      slots[playerIndex] ?? slots[0];

    const focusSlot =
      slots[focusIndex] ?? playerSlot;

    switch (mode) {

      case 'PLAYER':
        targetPosition.set(
          ...playerSlot.cameraPosition,
        );

        targetLookAt.set(
          ...playerSlot.cameraTarget,
        );

        break;

      case 'BROADCAST':
        targetPosition.set(
          0,
          portrait ? 6.5 : 3.8,
          portrait ? 12 : 10.5,
        );

        targetLookAt.set(
          0,
          2.8,
          -5.2,
        );

        break;

      case 'FOCUS':
        targetPosition.set(
          ...focusSlot.focusPosition,
        );

        targetLookAt.set(
          ...focusSlot.focusTarget,
        );

        break;

      case 'SCREEN':
        targetPosition.set(
          0,
          portrait ? 5.6 : 4.8,
          portrait ? 9.5 : 7.5,
        );

        targetLookAt.set(
          0,
          4.8,
          -11.5,
        );
        break;

      case 'RESULT':
        targetPosition.set(
          ...focusSlot.focusPosition,
        );

        targetLookAt.set(
          ...focusSlot.focusTarget,
        );
        break;

      case 'FINALISTS':
        targetPosition.set(
          0,
          portrait ? 6.8 : 4.5,
          portrait ? 12 : 10.5,
        );

        targetLookAt.set(
          0,
          2.5,
          -5.5,
        );
        break;

      case 'VICTORY': {
        const angle = reducedMotion
          ? 0
          : Math.sin(
              elapsed.current * 0.18,
            ) * 0.22;

        const distance = portrait ? 11.5 : 9;

        targetPosition.set(
          Math.sin(angle) * distance,
          portrait ? 5 : 3.7,
          Math.cos(angle) * distance,
        );

        targetLookAt.set(
          0,
          2.2,
          -1.5,
        );

        break;
      }

      case 'INTRO': {
        const progress = reducedMotion
          ? 1
          : THREE.MathUtils.clamp(
              elapsed.current / 3,
              0,
              1,
            );

        const eased =
          progress * progress * (3 - 2 * progress);

        const angle = reducedMotion
          ? 0
          : THREE.MathUtils.lerp(
              -0.45,
              0,
              eased,
            );

        const distance = THREE.MathUtils.lerp(
          portrait ? 12.5 : 13,
          portrait ? 12 : 10.5,
          eased,
        );

        targetPosition.set(
          Math.sin(angle) * distance,
          THREE.MathUtils.lerp(
            portrait ? 7.5 : 6,
            portrait ? 6.5 : 3.8,
            eased,
          ),
          Math.cos(angle) * distance,
        );

        targetLookAt.set(
          0,
          2.8,
          -5.2,
        );

        break;
      }
    }

    const smoothing = reducedMotion
      ? 1
      : 1 - Math.exp(-3 * delta);

    camera.position.lerp(
      targetPosition,
      smoothing,
    );

    currentLookAt.lerp(
      targetLookAt,
      smoothing,
    );

    camera.lookAt(currentLookAt);

    if (
      camera instanceof THREE.PerspectiveCamera
    ) {
      const targetFov =
        mode === 'PLAYER'
          ? portrait ? 85 : 65
          : mode === 'FOCUS' || mode === 'RESULT'
            ? portrait ? 76 : 48
            : mode === 'SCREEN'
              ? portrait ? 85 : 52
              : mode === 'VICTORY'
                ? portrait ? 85 : 55
                : portrait ? 90 : 60;

      const aspect = Math.max(
        0.1,
        size.width / Math.max(1, size.height),
      );

      // Preserve horizontal framing on portrait displays.
      const horizontalFov =
        mode === 'VICTORY' ? 55 :
        mode === 'FINALISTS' ? 60 :
        mode === 'BROADCAST' ? 60 :
        mode === 'SCREEN' ? 50 :
        mode === 'FOCUS' || mode === 'RESULT' ? 40 :
        mode === 'PLAYER' ? 45 :
        60;

      const requiredVerticalFov =
        THREE.MathUtils.radToDeg(
          2 * Math.atan(
            Math.tan(
              THREE.MathUtils.degToRad(horizontalFov / 2),
            ) / aspect,
          ),
        );

      const adaptiveFov = THREE.MathUtils.clamp(
        Math.max(targetFov, requiredVerticalFov),
        40,
        110,
      );

      const nextFov = THREE.MathUtils.lerp(
        camera.fov,
        adaptiveFov,
        smoothing,
      );

      if (
        Math.abs(camera.fov - nextFov) > 0.01
      ) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
