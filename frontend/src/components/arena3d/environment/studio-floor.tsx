'use client';

import type {} from '@react-three/fiber';

import {
  MeshReflectorMaterial,
} from '@react-three/drei';

interface StudioFloorProps {
  cinematic?: boolean;
}

export function StudioFloor({
  cinematic = false,
}: StudioFloorProps) {
  return (
    <group>

      {/* Main studio floor */}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.12, 0]}
        receiveShadow
      >
        <planeGeometry args={[100, 100]} />

        <meshStandardMaterial
          color="#080B16"
          metalness={0.65}
          roughness={0.28}
        />
      </mesh>

      {/* Main circular stage */}

      <mesh
        position={[0, 0, 0]}
        receiveShadow
        castShadow
      >
        <cylinderGeometry
          args={[11, 11.3, 0.35, 128]}
        />

        <meshStandardMaterial
          color="#14182C"
          metalness={0.7}
          roughness={0.24}
        />
      </mesh>

      {/* Central raised platform */}

      <mesh
        position={[0, 0.23, 0]}
        receiveShadow
        castShadow
      >
        <cylinderGeometry
          args={[6.6, 6.9, 0.22, 128]}
        />

        <meshStandardMaterial
          color="#101525"
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>

      {cinematic && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.344, 0]}
          receiveShadow
        >
          <circleGeometry args={[6.59, 128]} />

          <MeshReflectorMaterial
            color="#14182C"
            metalness={0.5}
            roughness={0.35}
            resolution={512}
            blur={[300, 100]}
            mixBlur={1}
            mixStrength={1.2}
            mirror={0.5}
            reflectorOffset={0.01}
          />
        </mesh>
      )}

      {/* Main illuminated stage rings */}

      {[3.2, 6.5, 8.8, 10.8].map(
        (radius, index) => (
          <mesh
            key={radius}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[
              0,
              radius <= 6.6 ? 0.35 : 0.185,
              0,
            ]}
          >
            <torusGeometry
              args={[radius, 0.035, 12, 160]}
            />

            <meshStandardMaterial
              color={
                index % 2 === 0
                  ? '#22D3EE'
                  : '#8B5CF6'
              }
              emissive={
                index % 2 === 0
                  ? '#22D3EE'
                  : '#8B5CF6'
              }
              emissiveIntensity={3}
              metalness={0.4}
              roughness={0.3}
            />
          </mesh>
        ),
      )}

      {/* Outer platform LED segments */}

      {Array.from({ length: 64 }).map(
        (_, index) => {
          const angle =
            index * Math.PI * 2 / 64;

          return (
            <mesh
              key={index}
              position={[
                Math.sin(angle) * 11.05,
                0.02,
                Math.cos(angle) * 11.05,
              ]}
              rotation={[0, angle, 0]}
            >
              <boxGeometry
                args={[0.62, 0.08, 0.06]}
              />

              <meshStandardMaterial
                color="#7C3AED"
                emissive="#7C3AED"
                emissiveIntensity={2.5}
              />
            </mesh>
          );
        },
      )}

      {/* Central arena emblem */}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.355, 0]}
      >
        <ringGeometry
          args={[1.45, 1.49, 96]}
        />

        <meshStandardMaterial
          color="#FBBF24"
          emissive="#FBBF24"
          emissiveIntensity={1.8}
        />
      </mesh>

    </group>
  );
}
