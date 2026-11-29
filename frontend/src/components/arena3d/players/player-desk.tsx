'use client';

import type {} from '@react-three/fiber';

import {
  RoundedBox,
  Text,
} from '@react-three/drei';

interface PlayerDeskProps {
  nickname: string;
  score: number;
  color: string;
  position: [number, number, number];
  rotation?: number;
  isActive?: boolean;
}

export function PlayerDesk({
  nickname,
  score,
  color,
  position,
  rotation = 0,
  isActive = false,
}: PlayerDeskProps) {
  const glow = isActive ? 4 : 1.3;

  return (
    <group
      position={position}
      rotation={[0, rotation, 0]}
    >

      {/* Floor support */}

      <RoundedBox
        args={[2.25, 0.15, 1.35]}
        radius={0.06}
        smoothness={3}
        position={[0, 0.075, 0]}
      >
        <meshStandardMaterial
          color="#111827"
          metalness={0.8}
          roughness={0.3}
        />
      </RoundedBox>

      {/* Illuminated base */}

      <RoundedBox
        args={[2.1, 0.045, 1.2]}
        radius={0.02}
        smoothness={2}
        position={[0, 0.17, 0]}
      >
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={glow}
        />
      </RoundedBox>

      {/* Main desk body */}

      <RoundedBox
        args={[1.85, 1.05, 0.85]}
        radius={0.1}
        smoothness={4}
        position={[0, 0.73, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#20283C"
          metalness={0.8}
          roughness={0.28}
        />
      </RoundedBox>

      {/* Front metallic panel */}

      <RoundedBox
        args={[1.65, 0.88, 0.07]}
        radius={0.05}
        smoothness={3}
        position={[0, 0.76, 0.44]}
      >
        <meshStandardMaterial
          color="#080D19"
          metalness={0.6}
          roughness={0.3}
        />
      </RoundedBox>

      {/* Side illuminated borders */}

      {[-0.78, 0.78].map(x => (
        <mesh
          key={x}
          position={[x, 0.76, 0.49]}
        >
          <boxGeometry args={[0.035, 0.8, 0.025]} />

          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={glow}
          />
        </mesh>
      ))}

      {/* Electronic score display */}

      <RoundedBox
        args={[1.42, 0.62, 0.045]}
        radius={0.04}
        smoothness={3}
        position={[0, 0.85, 0.49]}
      >
        <meshBasicMaterial color="#050914" />
      </RoundedBox>

      <Text
        position={[0, 1.01, 0.525]}
        fontSize={0.12}
        maxWidth={1.3}
        textAlign="center"
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {nickname.toUpperCase()}
      </Text>

      <Text
        position={[0, 0.76, 0.525]}
        fontSize={0.28}
        color="#FBBF24"
        anchorX="center"
        anchorY="middle"
      >
        {String(score).padStart(4, '0')}
      </Text>

      <Text
        position={[0, 0.55, 0.525]}
        fontSize={0.08}
        letterSpacing={0.15}
        color="#94A3B8"
      >
        PTS
      </Text>

      {/* Upper control surface */}

      <RoundedBox
        args={[2.15, 0.16, 1.15]}
        radius={0.07}
        smoothness={4}
        position={[0, 1.31, 0]}
        castShadow
      >
        <meshStandardMaterial
          color="#343D54"
          metalness={0.85}
          roughness={0.25}
        />
      </RoundedBox>

      {/* Illuminated upper trim */}

      <RoundedBox
        args={[2.05, 0.025, 1.05]}
        radius={0.012}
        smoothness={2}
        position={[0, 1.405, 0]}
      >
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={glow}
        />
      </RoundedBox>

      {/* Dark control panel */}

      <RoundedBox
        args={[1.9, 0.035, 0.9]}
        radius={0.015}
        smoothness={2}
        position={[0, 1.435, 0]}
      >
        <meshStandardMaterial
          color="#080D19"
          metalness={0.55}
          roughness={0.3}
        />
      </RoundedBox>

      {/* Physical buzzer socket */}

      <mesh position={[0, 1.48, 0.12]}>
        <cylinderGeometry args={[0.29, 0.32, 0.09, 48]} />

        <meshStandardMaterial
          color="#343D54"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>

      {/* Physical buzzer */}

      <mesh position={[0, 1.55, 0.12]}>
        <cylinderGeometry args={[0.23, 0.26, 0.12, 48]} />

        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={glow}
          metalness={0.3}
          roughness={0.24}
        />
      </mesh>

      {/* Buzzer upper surface */}

      <mesh position={[0, 1.615, 0.12]}>
        <cylinderGeometry args={[0.2, 0.22, 0.025, 48]} />

        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={glow * 1.2}
        />
      </mesh>

      {/* Active participant illumination */}

      {isActive && (
        <pointLight
          position={[0, 2.1, 0.3]}
          color={color}
          intensity={12}
          distance={4}
        />
      )}

    </group>
  );
}
