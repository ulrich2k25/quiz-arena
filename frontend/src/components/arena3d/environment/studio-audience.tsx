'use client';

import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface StudioAudienceProps {
  rows?: number;
  seatsPerRow?: number;
  celebrating?: boolean;
  reducedMotion?: boolean;
}

export function StudioAudience({
  rows = 3,
  seatsPerRow = 48,
  celebrating = false,
  reducedMotion = false,
}: StudioAudienceProps) {
  const heads = useRef<THREE.InstancedMesh>(null);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const chairs = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(
    () => new THREE.Object3D(),
    [],
  );

  const spectators = useMemo(() => {
    const result = [];

    for (let row = 0; row < rows; row++) {
      const radius = 11.65 + row * 0.85;

      for (
        let seat = 0;
        seat < seatsPerRow;
        seat++
      ) {
        const angle =
          -Math.PI * 0.65 +
          seat / Math.max(seatsPerRow - 1, 1)
            * Math.PI * 1.3;

        const scale =
          0.87 +
          (Math.sin(seat * 17.13 + row) + 1)
            * 0.09;

        result.push({
          x: Math.sin(angle) * radius,
          z: Math.cos(angle) * radius,
          y: 0.25 + row * 0.45,
          angle,
          scale,
          color: new THREE.Color().setHSL(
            ((seat * 0.137 + row * 0.23) % 1),
            0.28,
            0.25 + (seat % 4) * 0.04,
          ),
          skinColor: new THREE.Color(
            [
              '#C49A82',
              '#93664B',
              '#694B39',
              '#E0BA9F',
              '#AD7958',
            ][(seat + row) % 5],
          ),
        });
      }
    }

    return result;
  }, [rows, seatsPerRow]);

  const count = spectators.length;

  useLayoutEffect(() => {
    if (
      !heads.current ||
      !bodies.current ||
      !chairs.current
    ) return;

    spectators.forEach((person, index) => {

      // Seat structure

      dummy.position.set(
        person.x,
        person.y + 0.28,
        person.z,
      );

      dummy.rotation.set(
        0,
        person.angle + Math.PI,
        0,
      );

      dummy.scale.set(0.55, 0.55, 0.55);
      dummy.updateMatrix();

      chairs.current!.setMatrixAt(
        index,
        dummy.matrix,
      );

      // Body

      dummy.position.set(
        person.x,
        person.y + 0.78,
        person.z,
      );

      dummy.scale.set(
        person.scale,
        person.scale,
        person.scale,
      );

      dummy.updateMatrix();

      bodies.current!.setMatrixAt(
        index,
        dummy.matrix,
      );

      bodies.current!.setColorAt(
        index,
        person.color,
      );

      // Head

      dummy.position.set(
        person.x,
        person.y + 1.24,
        person.z,
      );

      dummy.updateMatrix();

      heads.current!.setMatrixAt(
        index,
        dummy.matrix,
      );

      heads.current!.setColorAt(
        index,
        person.skinColor,
      );
    });

    heads.current.instanceMatrix.needsUpdate = true;
    bodies.current.instanceMatrix.needsUpdate = true;
    chairs.current.instanceMatrix.needsUpdate = true;

    if (heads.current.instanceColor) {
      heads.current.instanceColor.needsUpdate = true;
    }

    if (bodies.current.instanceColor) {
      bodies.current.instanceColor.needsUpdate = true;
    }

    heads.current.computeBoundingSphere();
    bodies.current.computeBoundingSphere();
    chairs.current.computeBoundingSphere();

  }, [spectators, dummy]);

  useFrame(({ clock }) => {
    if (
      !heads.current ||
      !bodies.current ||
      reducedMotion
    ) return;

    const time = clock.getElapsedTime();

    spectators.forEach((person, index) => {
      const movement = celebrating
        ? Math.abs(
            Math.sin(time * 5 + index * 0.7),
          ) * 0.16
        : Math.sin(time * 1.2 + index * 0.5)
            * 0.015;

      dummy.rotation.set(
        0,
        person.angle + Math.PI,
        0,
      );

      dummy.scale.setScalar(person.scale);

      // Body movement

      dummy.position.set(
        person.x,
        person.y + 0.78 + movement,
        person.z,
      );

      dummy.updateMatrix();

      bodies.current!.setMatrixAt(
        index,
        dummy.matrix,
      );

      // Head movement

      dummy.position.set(
        person.x,
        person.y + 1.24 + movement,
        person.z,
      );

      dummy.updateMatrix();

      heads.current!.setMatrixAt(
        index,
        dummy.matrix,
      );
    });

    heads.current.instanceMatrix.needsUpdate = true;
    bodies.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>

      {/* Tiered seating platforms */}

      {Array.from({ length: rows }).map(
        (_, row) => (
          <mesh
            key={row}
            position={[0, row * 0.225, 0]}
          >
            <cylinderGeometry
              args={[
                12.05 + row * 0.85,
                12.05 + row * 0.85,
                0.2 + row * 0.45,
                96,
                1,
                false,
                -Math.PI * 0.65,
                Math.PI * 1.3,
              ]}
            />

            <meshStandardMaterial
              color="#151A2A"
              metalness={0.35}
              roughness={0.7}
            />
          </mesh>
        ),
      )}

      {/* Instanced seats */}

      <instancedMesh
        key={`chairs-${count}`}
        ref={chairs}
        args={[undefined, undefined, count]}
      >
        <boxGeometry args={[1, 1, 1]} />

        <meshStandardMaterial
          color="#28233E"
          roughness={0.8}
        />
      </instancedMesh>

      {/* Instanced spectator bodies */}

      <instancedMesh
        key={`bodies-${count}`}
        ref={bodies}
        args={[undefined, undefined, count]}
      >
        <capsuleGeometry
          args={[0.21, 0.43, 4, 8]}
        />

        <meshStandardMaterial
          roughness={0.85}
        />
      </instancedMesh>

      {/* Instanced spectator heads */}

      <instancedMesh
        key={`heads-${count}`}
        ref={heads}
        args={[undefined, undefined, count]}
      >
        <sphereGeometry args={[0.17, 10, 8]} />

        <meshStandardMaterial
          roughness={0.8}
        />
      </instancedMesh>

    </group>
  );
}
