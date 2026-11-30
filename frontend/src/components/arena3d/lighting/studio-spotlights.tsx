'use client';

import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface MovingSpotlightProps {
  angle: number;
  index: number;
  color: string;
}

function MovingSpotlight({
  angle,
  index,
  color,
}: MovingSpotlightProps) {
  const width = useThree(state => state.size.width);
  const height = useThree(state => state.size.height);
  const isTV = width >= 1920 && height >= 1000;

  const beamRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.SpotLight>(null);

  const target = useMemo(
    () => new THREE.Object3D(),
    [],
  );

  const direction = useMemo(
    () => new THREE.Vector3(),
    [],
  );

  const origin = useMemo(
    () => new THREE.Vector3(
      Math.sin(angle) * 8.5,
      8.6,
      Math.cos(angle) * 8.5,
    ),
    [angle],
  );

  const downward = useMemo(
    () => new THREE.Vector3(0, -1, 0),
    [],
  );

  useFrame(({ clock }) => {
    const time =
      clock.getElapsedTime();

    const movement =
      angle +
      Math.sin(time * 0.35 + index) * 0.65;

    target.position.set(
      Math.sin(movement) * 4.5,
      0.36,
      Math.cos(movement) * 4.5,
    );

    target.updateMatrixWorld();

    if (lightRef.current) {
      lightRef.current.target = target;
    }

    if (beamRef.current) {
      direction
        .copy(target.position)
        .sub(origin);

      const length = direction.length();

      beamRef.current.quaternion
        .setFromUnitVectors(
          downward,
          direction.normalize(),
        );

      beamRef.current.scale.y = length / 10;
    }
  });

  return (
    <group>

      <primitive object={target} />

      <spotLight
        ref={lightRef}
        position={origin}
        color={color}
        intensity={65}
        distance={25}
        angle={0.22}
        penumbra={0.9}
        decay={2}
      />

      <group
        ref={beamRef}
        position={origin}
      >
        {/* Outer atmospheric beam */}

        <mesh position={[0, -5, 0]}>
          <coneGeometry
            args={[2.1, 10, 32, 1, true]}
          />

          <meshBasicMaterial
            color={color}
            transparent
            opacity={isTV ? 0.015 : 0.045}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Inner concentrated beam */}

        <mesh position={[0, -5, 0]}>
          <coneGeometry
            args={[0.95, 10, 24, 1, true]}
          />

          <meshBasicMaterial
            color={color}
            transparent
            opacity={isTV ? 0.012 : 0.035}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
}

interface StudioSpotlightsProps {
  color?: string;
  count?: number;
}

export function StudioSpotlights({
  color,
  count = 6,
}: StudioSpotlightsProps) {
  return (
    <group>
      {Array.from({ length: count }).map(
        (_, index) => (
          <MovingSpotlight
            key={index}
            index={index}
            angle={
              index * Math.PI * 2 / count
            }
            color={
              color ??
              (
                index % 2 === 0
                  ? '#A78BFA'
                  : '#22D3EE'
              )
            }
          />
        ),
      )}
    </group>
  );
}
