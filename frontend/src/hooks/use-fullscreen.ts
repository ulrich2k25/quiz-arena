'use client';

import {
  useCallback,
  useEffect,
  useState,
} from 'react';

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void | Promise<void>;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => void | Promise<void>;
};

export function useFullscreen() {
  const [supported, setSupported] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const doc = document as FullscreenDocument;

    const root =
      document.documentElement as FullscreenElement;

    const synchronize = () => {
      setSupported(Boolean(
        (doc.fullscreenEnabled &&
          root.requestFullscreen) ||
        (doc.webkitFullscreenEnabled !== false &&
          root.webkitRequestFullscreen)
      ));

      setFullscreen(Boolean(
        doc.fullscreenElement ||
        doc.webkitFullscreenElement
      ));
    };

    synchronize();

    document.addEventListener(
      'fullscreenchange',
      synchronize,
    );

    document.addEventListener(
      'webkitfullscreenchange',
      synchronize,
    );

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        synchronize,
      );

      document.removeEventListener(
        'webkitfullscreenchange',
        synchronize,
      );
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDocument;

    const root =
      document.documentElement as FullscreenElement;

    setFailed(false);

    try {
      if (
        doc.fullscreenElement ||
        doc.webkitFullscreenElement
      ) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else {
        if (
          doc.fullscreenEnabled &&
          root.requestFullscreen
        ) {
          await root.requestFullscreen();
        } else if (root.webkitRequestFullscreen) {
          await root.webkitRequestFullscreen();
        } else {
          setFailed(true);
        }
      }
    } catch {
      setFailed(true);
    }

    setFullscreen(Boolean(
      doc.fullscreenElement ||
      doc.webkitFullscreenElement
    ));
  }, []);

  return {
    supported,
    fullscreen,
    failed,
    toggleFullscreen,
  };
}
