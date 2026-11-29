'use client';

import {
  useEffect,
  useRef,
  type ReactNode,
} from 'react';

interface WebGLGuardProps {
  children: ReactNode;
  onFailure: () => void;
}

export function WebGLGuard({
  children,
  onFailure,
}: WebGLGuardProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = container.current;

    if (!element) return;

    const handleContextLoss = (event: Event) => {
      event.preventDefault();
      onFailure();
    };

    element.addEventListener(
      'webglcontextlost',
      handleContextLoss,
      true,
    );

    return () => {
      element.removeEventListener(
        'webglcontextlost',
        handleContextLoss,
        true,
      );
    };
  }, [onFailure]);

  return (
    <div ref={container} className="h-full w-full">
      {children}
    </div>
  );
}
