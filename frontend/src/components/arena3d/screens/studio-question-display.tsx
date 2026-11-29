'use client';

import type {} from '@react-three/fiber';
import { Text } from '@react-three/drei';

import type {
  PublicGameQuestion,
} from '@/lib/types';

interface StudioQuestionDisplayProps {
  question: PublicGameQuestion;
  accentColor: string;
  correctOptionId?: string | null;
}

export function StudioQuestionDisplay({
  question,
  accentColor,
  correctOptionId = null,
}: StudioQuestionDisplayProps) {
  const questionSize = Math.min(
    0.48,
    Math.max(
      0.18,
      26 / Math.max(1, question.text.length),
    ),
  );

  return (
    <group>

      <Text
        position={[0, 1.15, 0.39]}
        fontSize={questionSize}
        maxWidth={10.4}
        lineHeight={1.15}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#FFFFFF"
      >
        {question.text}
      </Text>

      {question.options.map((option, index) => {
        const isCorrect =
          correctOptionId === option.id;

        const color = isCorrect
          ? '#22C55E'
          : accentColor;

        const y = 0.15 - index * 0.66;

        const fontSize = Math.min(
          0.29,
          Math.max(
            0.14,
            19 / Math.max(1, option.text.length),
          ),
        );

        return (
          <group
            key={option.id}
            position={[0, y, 0.39]}
          >
            <mesh>
              <planeGeometry args={[10.6, 0.56]} />
              <meshBasicMaterial
                color={
                  isCorrect
                    ? '#14532D'
                    : '#1C2142'
                }
              />
            </mesh>

            <mesh position={[-4.95, 0, 0.015]}>
              <planeGeometry args={[0.42, 0.42]} />
              <meshBasicMaterial color={color} />
            </mesh>

            <Text
              position={[-4.95, 0, 0.03]}
              fontSize={0.25}
              anchorX="center"
              anchorY="middle"
              color="#070B18"
            >
              {String.fromCharCode(65 + index)}
            </Text>

            <Text
              position={[-4.5, 0, 0.03]}
              fontSize={fontSize}
              maxWidth={9.3}
              lineHeight={1.1}
              anchorX="left"
              anchorY="middle"
              color={
                isCorrect
                  ? '#BBF7D0'
                  : '#F8FAFC'
              }
            >
              {option.text}
            </Text>
          </group>
        );
      })}

    </group>
  );
}
