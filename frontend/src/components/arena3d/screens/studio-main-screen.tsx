'use client';

import { useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';

import {
  StudioQuestionDisplay,
} from './studio-question-display';

import type {
  PublicGameQuestion,
} from '@/lib/types';

interface StudioMainScreenProps {
  onlineWideScreen?: boolean;
  question?: PublicGameQuestion | null;
  correctOptionId?: string | null;
  title?: string;
  subtitle?: string;
  accentColor?: string;
}

export function StudioMainScreen({
  onlineWideScreen = false,
  question,
  correctOptionId,
  title = 'QUIZ ARENA',
  subtitle = 'ENTER THE ARENA',
  accentColor = '#22D3EE',
}: StudioMainScreenProps) {
  const width = useThree(state => state.size.width);
  const height = useThree(state => state.size.height);

  const isTV = width >= 1920 && height >= 1000;
  const adjustOnline =
    onlineWideScreen && width >= 2560 && height >= 1440;

  const screenScale = (isTV ? 1.55 : 1.25) *
    (adjustOnline ? 0.95 : 1);

  const screenX = adjustOnline
    ? -0.5
    : onlineWideScreen && width >= 1370 && width < 1920
      ? -0.8
      : 0;

  return (
    <group position={[screenX, 5.6, width >= 1370 ? -10 : -11.5]} scale={width >= 1370
      ? [screenScale * 1.20, screenScale * 1.15, screenScale]
      : screenScale}>

      {/* Main structural support */}

      {[-4.6, 4.6].map(x => (
        <group key={x}>

          <mesh position={[x, -2.5, -0.3]}>
            <boxGeometry args={[0.45, 5, 0.65]} />
            <meshStandardMaterial
              color="#252B40"
              metalness={0.85}
              roughness={0.3}
            />
          </mesh>

          <mesh position={[x, -2.5, 0.04]}>
            <boxGeometry args={[0.055, 5, 0.04]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={2.5}
            />
          </mesh>

        </group>
      ))}

      {/* Main metallic screen housing */}

      <mesh>
        <boxGeometry args={[12.4, 6.4, 0.45]} />

        <meshStandardMaterial
          color="#252B40"
          metalness={0.85}
          roughness={0.24}
        />
      </mesh>

      {/* Illuminated exterior frame */}

      <mesh position={[0, 0, 0.24]}>
        <boxGeometry args={[12.1, 6.1, 0.06]} />

        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={2}
        />
      </mesh>

      {/* Inner dark frame */}

      <mesh position={[0, 0, 0.29]}>
        <boxGeometry args={[11.95, 5.95, 0.06]} />

        <meshStandardMaterial
          color="#080B16"
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>

      {/* LED display surface */}

      <mesh position={[0, 0, 0.34]}>
        <planeGeometry args={[11.65, 5.65]} />

        <meshBasicMaterial
          color="#10132D"
        />
      </mesh>

      {/* Graphic accent lines */}

      {[-2.55, 2.55].map(y => (
        <mesh
          key={y}
          position={[0, y, 0.36]}
        >
          <planeGeometry args={[10.8, 0.025]} />

          <meshBasicMaterial
            color={accentColor}
          />
        </mesh>
      ))}

      {/* Screen identity */}

      <Text
        position={[0, 1.85, 0.38]}
        fontSize={0.23}
        letterSpacing={0.22}
        color={accentColor}
        anchorX="center"
        anchorY="middle"
      >
        LIVE STUDIO
      </Text>

      {question ? (
        <StudioQuestionDisplay
          question={question}
          accentColor={accentColor}
          correctOptionId={correctOptionId}
        />
      ) : (
        <>
      <Text
        position={[0, 0.35, 0.38]}
        fontSize={1.1}
        maxWidth={10.6}
        textAlign="center"
        letterSpacing={0.05}
        color="#F8FAFC"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.012}
        outlineColor="#A78BFA"
      >
        {title}
      </Text>

      <Text
        position={[0, -1.25, 0.38]}
        fontSize={0.32}
        maxWidth={10.6}
        textAlign="center"
        letterSpacing={0.16}
        color={accentColor}
        anchorX="center"
        anchorY="middle"
      >
        {subtitle}
      </Text>

        </>
      )}

      {/* Decorative LED segments */}

      {Array.from({ length: 24 }).map(
        (_, index) => (
          <mesh
            key={index}
            position={[
              -5.25 + index * 0.455,
              question ? -2.4 : -2.15,
              0.38,
            ]}
          >
            <planeGeometry args={[0.32, 0.06]} />

            <meshBasicMaterial
              color={
                index % 3 === 0
                  ? '#8B5CF6'
                  : accentColor
              }
            />
          </mesh>
        ),
      )}

    </group>
  );
}
