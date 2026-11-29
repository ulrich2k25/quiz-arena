'use client';

import type {} from '@react-three/fiber';

export function StudioCeiling() {
  return (
    <group>

      {/* Main ceiling */}

      <mesh position={[0, 10.3, 0]}>
        <cylinderGeometry
          args={[14.5, 14.5, 0.25, 96]}
        />

        <meshStandardMaterial
          color="#090D18"
          metalness={0.4}
          roughness={0.65}
        />
      </mesh>

      {/* Suspended circular structures */}

      {[4, 7, 10, 13].map((radius, index) => (
        <group key={radius}>

          <mesh
            position={[0, 9.5, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry
              args={[radius, 0.16, 12, 96]}
            />

            <meshStandardMaterial
              color="#282E42"
              metalness={0.85}
              roughness={0.3}
            />
          </mesh>

          <mesh
            position={[0, 9.3, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry
              args={[radius, 0.035, 8, 128]}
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
              emissiveIntensity={2.5}
            />
          </mesh>

        </group>
      ))}

      {/* Radial structural beams */}

      {Array.from({ length: 12 }).map(
        (_, index) => {
          const angle =
            index * Math.PI * 2 / 12;

          return (
            <group
              key={index}
              rotation={[0, angle, 0]}
            >

              <mesh position={[0, 9.65, 7]}>
                <boxGeometry
                  args={[0.18, 0.25, 14]}
                />

                <meshStandardMaterial
                  color="#242A3C"
                  metalness={0.8}
                  roughness={0.35}
                />
              </mesh>

              {/* Suspended projector body */}

              <group
                position={[0, 8.9, 8.5]}
                rotation={[0.25, 0, 0]}
              >

                <mesh>
                  <boxGeometry
                    args={[0.45, 0.5, 0.65]}
                  />

                  <meshStandardMaterial
                    color="#151A28"
                    metalness={0.75}
                    roughness={0.35}
                  />
                </mesh>

                <mesh position={[0, -0.27, 0]}>
                  <cylinderGeometry
                    args={[0.17, 0.17, 0.06, 24]}
                  />

                  <meshStandardMaterial
                    color="#C4B5FD"
                    emissive="#A78BFA"
                    emissiveIntensity={3}
                  />
                </mesh>

              </group>

            </group>
          );
        },
      )}

      {/* Central suspended lighting structure */}

      <mesh
        position={[0, 9.15, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry
          args={[2.1, 0.12, 12, 96]}
        />

        <meshStandardMaterial
          color="#22D3EE"
          emissive="#22D3EE"
          emissiveIntensity={3}
          metalness={0.5}
          roughness={0.25}
        />
      </mesh>

    </group>
  );
}
