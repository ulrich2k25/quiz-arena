'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

export type AvatarState =
  | 'IDLE'
  | 'ACTIVE'
  | 'CELEBRATING'
  | 'DISAPPOINTED';

interface PlayerAvatarProps {
  color: string;
  position: [number, number, number];
  rotation?: number;
  state?: AvatarState;
  isBot?: boolean;
  avatar?: string | null;
  reducedMotion?: boolean;
}

export function PlayerAvatar({
  color,
  position,
  rotation = 0,
  state = 'IDLE',
  isBot = false,
  avatar = null,
  reducedMotion = false,
}: PlayerAvatarProps) {
  const female = !isBot && avatar === 'female';

  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const time = reducedMotion
      ? 0
      : clock.getElapsedTime();

    const smooth = reducedMotion
      ? 1
      : 1 - Math.exp(-5 * delta);

    if (body.current) {
      body.current.position.y =
        Math.sin(time * 1.7) * 0.015;
    }

    if (head.current) {
      const targetX =
        state === 'DISAPPOINTED'
          ? 0.25
          : -0.04;

      head.current.rotation.x =
        THREE.MathUtils.lerp(
          head.current.rotation.x,
          targetX,
          smooth,
        );

      head.current.rotation.y =
        Math.sin(time * 0.65) * 0.08;
    }

    if (leftArm.current && rightArm.current) {
      const armRotation =
        state === 'CELEBRATING'
          ? -2.4
          : state === 'ACTIVE'
            ? -1.1
            : -0.2;

      leftArm.current.rotation.x =
        THREE.MathUtils.lerp(
          leftArm.current.rotation.x,
          armRotation,
          smooth,
        );

      rightArm.current.rotation.x =
        THREE.MathUtils.lerp(
          rightArm.current.rotation.x,
          armRotation,
          smooth,
        );
    }
  });

  return (
    <group
      position={position}
      rotation={[0, rotation, 0]}
    >
      <group ref={body}>

        {/* Legs */}

        {[-0.17, 0.17].map(x => (
          <group key={x} position={[x, 0, 0]}>

            <mesh position={[0, 0.46, 0]}>
              <capsuleGeometry
                args={[0.13, 0.62, 6, 12]}
              />
              <meshStandardMaterial
                color="#151B2C"
                roughness={0.65}
              />
            </mesh>

            <RoundedBox
              args={[0.29, 0.16, 0.42]}
              radius={0.05}
              smoothness={2}
              position={[0, 0.1, 0.08]}
            >
              <meshStandardMaterial
                color="#080C16"
                roughness={0.4}
              />
            </RoundedBox>

          </group>
        ))}

        {/* Main body */}

        <RoundedBox
          args={[0.64, 0.73, 0.36]}
          radius={0.12}
          smoothness={3}
          position={[0, 1.16, 0]}
          castShadow
        >
          <meshStandardMaterial
            color="#222B40"
            metalness={isBot ? 0.7 : 0.1}
            roughness={isBot ? 0.3 : 0.65}
          />
        </RoundedBox>

        {/* Personalized chest illumination */}

        <RoundedBox
          args={[0.38, 0.075, 0.035]}
          radius={0.015}
          smoothness={2}
          position={[0, 1.3, 0.19]}
        >
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={
              state === 'ACTIVE' ? 3 : 1
            }
          />
        </RoundedBox>

        {/* Neck */}

        <mesh position={[0, 1.57, 0]}>
          <cylinderGeometry
            args={[0.11, 0.13, 0.16, 16]}
          />

          <meshStandardMaterial
            color={isBot ? '#475569' : '#B98B72'}
            roughness={0.5}
          />
        </mesh>

        {/* Animated head */}

        <group
          ref={head}
          position={[0, 1.8, 0]}
        >
          <RoundedBox
            args={[0.39, 0.44, 0.36]}
            radius={0.13}
            smoothness={4}
            castShadow
          >
            <meshStandardMaterial
              color={isBot ? '#343E53' : '#C49A82'}
              metalness={isBot ? 0.75 : 0}
              roughness={isBot ? 0.25 : 0.75}
            />
          </RoundedBox>

          {!isBot && (
            <group>
              <mesh
                position={[0, 0.145, -0.025]}
                scale={[1, 0.65, 1]}
              >
                <sphereGeometry args={[0.205, 16, 12]} />
                <meshStandardMaterial
                  color="#30251F"
                  roughness={0.85}
                />
              </mesh>

              {female && (
                <mesh
                  position={[0, -0.035, -0.135]}
                >
                  <capsuleGeometry
                    args={[0.18, 0.32, 4, 12]}
                  />
                  <meshStandardMaterial
                    color="#30251F"
                    roughness={0.85}
                  />
                </mesh>
              )}
            </group>
          )}

          {isBot ? (
            <RoundedBox
              args={[0.31, 0.13, 0.035]}
              radius={0.045}
              smoothness={3}
              position={[0, 0.035, 0.19]}
            >
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={2.5}
              />
            </RoundedBox>
          ) : (
            <group>
              {[-0.085, 0.085].map(x => (
                <mesh
                  key={x}
                  position={[x, 0.045, 0.177]}
                >
                  <sphereGeometry
                    args={[0.025, 12, 8]}
                  />
                  <meshStandardMaterial
                    color="#172033"
                  />
                </mesh>
              ))}

              <mesh position={[0, -0.09, 0.181]}>
                <boxGeometry
                  args={[0.09, 0.018, 0.015]}
                />
                <meshStandardMaterial
                  color="#704C42"
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Animated arms */}

        <group
          ref={leftArm}
          position={[-0.43, 1.43, 0]}
        >
          <mesh position={[0, -0.24, 0]}>
            <capsuleGeometry
              args={[0.105, 0.43, 6, 12]}
            />
            <meshStandardMaterial
              color="#222B40"
              roughness={0.55}
            />
          </mesh>

          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry
              args={[0.105, 16, 12]}
            />
            <meshStandardMaterial
              color={isBot ? '#475569' : '#C49A82'}
            />
          </mesh>
        </group>

        <group
          ref={rightArm}
          position={[0.43, 1.43, 0]}
        >
          <mesh position={[0, -0.24, 0]}>
            <capsuleGeometry
              args={[0.105, 0.43, 6, 12]}
            />
            <meshStandardMaterial
              color="#222B40"
              roughness={0.55}
            />
          </mesh>

          <mesh position={[0, -0.55, 0]}>
            <sphereGeometry
              args={[0.105, 16, 12]}
            />
            <meshStandardMaterial
              color={isBot ? '#475569' : '#C49A82'}
            />
          </mesh>
        </group>

      </group>
    </group>
  );
}
