'use client';

import type {} from '@react-three/fiber';

export function StudioWalls() {
  const radius = 14;
  const segments = 24;

  return (
    <group>

      {/* Main circular studio enclosure */}

      <mesh position={[0, 5, 0]}>
        <cylinderGeometry
          args={[14.5, 14.5, 10.5, 96, 1, true]}
        />

        <meshStandardMaterial
          color="#101426"
          metalness={0.45}
          roughness={0.5}
          side={2}
        />
      </mesh>

      {/* Architectural wall panels */}

      {Array.from({ length: segments }).map(
        (_, index) => {
          const angle =
            index * Math.PI * 2 / segments;

          const color =
            index % 2 === 0
              ? '#7C3AED'
              : '#22D3EE';

          return (
            <group
              key={index}
              position={[
                Math.sin(angle) * radius,
                0,
                Math.cos(angle) * radius,
              ]}
              rotation={[0, angle, 0]}
            >

              {/* Structural column */}

              <mesh position={[0, 5, 0]}>
                <boxGeometry
                  args={[0.42, 10, 0.5]}
                />

                <meshStandardMaterial
                  color="#252B40"
                  metalness={0.8}
                  roughness={0.32}
                />
              </mesh>

              {/* Vertical architectural light */}

              <mesh position={[0, 5, -0.27]}>
                <boxGeometry
                  args={[0.065, 8.5, 0.04]}
                />

                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={2}
                />
              </mesh>

              {/* Wall section */}

              <mesh position={[1.8, 4.5, 0]}>
                <boxGeometry
                  args={[3, 7.5, 0.18]}
                />

                <meshStandardMaterial
                  color="#11182B"
                  metalness={0.55}
                  roughness={0.4}
                />
              </mesh>

              {/* Horizontal LED strips */}

              {[1.5, 3, 6, 7.5].map(height => (
                <mesh
                  key={height}
                  position={[1.8, height, -0.12]}
                >
                  <boxGeometry
                    args={[2.7, 0.035, 0.04]}
                  />

                  <meshStandardMaterial
                    color={color}
                    emissive={color}
                    emissiveIntensity={1.5}
                  />
                </mesh>
              ))}

            </group>
          );
        },
      )}

      {/* Continuous architectural rings */}

      {[0.5, 3.5, 6.5, 9.5].map(
        (height, index) => (
          <mesh
            key={height}
            position={[0, height, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <torusGeometry
              args={[13.7, 0.07, 8, 128]}
            />

            <meshStandardMaterial
              color={
                index % 2 === 0
                  ? '#7C3AED'
                  : '#22D3EE'
              }
              emissive={
                index % 2 === 0
                  ? '#7C3AED'
                  : '#22D3EE'
              }
              emissiveIntensity={2}
            />
          </mesh>
        ),
      )}

    </group>
  );
}
