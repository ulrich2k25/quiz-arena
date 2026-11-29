'use client';

import { motion, useReducedMotion } from 'motion/react';

export function ArenaBackground() {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[#070b18]" />

      <motion.div
        className="absolute -left-40 -top-40 h-[600px] w-[600px] rounded-full bg-violet-700/25 blur-[140px]"
        animate={reducedMotion ? undefined : {
          x: [0, 100, 0],
          y: [0, 70, 0],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="absolute -bottom-40 -right-40 h-[600px] w-[600px] rounded-full bg-cyan-600/15 blur-[140px]"
        animate={reducedMotion ? undefined : {
          x: [0, -100, 0],
          y: [0, -80, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      {Array.from({ length: 24 }, (_, index) => (
        <motion.span
          key={index}
          className="absolute h-1 w-1 rounded-full bg-cyan-300"
          style={{
            left: `${(index * 37 + 11) % 100}%`,
            top: `${(index * 23 + 7) % 100}%`,
          }}
          animate={reducedMotion ? undefined : {
            opacity: [0.1, 0.8, 0.1],
            y: [0, -20, 0],
          }}
          transition={{
            duration: 3 + (index % 5),
            delay: index * 0.2,
            repeat: Infinity,
          }}
        />
      ))}
    </div>
  );
}
