'use client';

import {
  EffectComposer,
  Bloom,
} from '@react-three/postprocessing';

import {
  BlendFunction,
} from 'postprocessing';

export function StudioCinemaEffects() {
  return (
    <EffectComposer
      multisampling={0}
    >
      <Bloom
        blendFunction={BlendFunction.ADD}
        intensity={0.45}
        luminanceThreshold={1.1}
        luminanceSmoothing={0.25}
        mipmapBlur
        radius={0.65}
      />
    </EffectComposer>
  );
}
