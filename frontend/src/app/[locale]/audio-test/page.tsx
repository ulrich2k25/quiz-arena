'use client';

import { useState, useRef } from 'react';

export default function AudioTestPage() {
  const [status, setStatus] =
    useState('Ready');

  const [voices, setVoices] =
    useState(0);

  const utteranceRef =
    useRef<SpeechSynthesisUtterance | null>(null);

  const audioRef =
    useRef<AudioContext | null>(null);

  const testVoice = () => {
    setStatus('Voice button clicked');

    if (!('speechSynthesis' in window)) {
      setStatus('Speech synthesis unavailable');
      return;
    }

    try {
      const synthesis = window.speechSynthesis;

      setVoices(synthesis.getVoices().length);

      synthesis.cancel();

      const utterance =
        new SpeechSynthesisUtterance(
          'Bienvenue dans Quiz Arena. Le test vocal fonctionne.'
        );

      utterance.lang = 'fr-FR';
      utterance.volume = 1;
      utterance.rate = 0.95;

      utterance.onstart = () => {
        setStatus('VOICE STARTED');
      };

      utterance.onend = () => {
        setStatus('VOICE COMPLETED');
      };

      utterance.onerror = event => {
        setStatus('VOICE ERROR: ' + event.error);
      };

      utteranceRef.current = utterance;

      synthesis.speak(utterance);

    } catch (error) {
      setStatus(String(error));
    }
  };

  const testSound = async () => {
    setStatus('Sound button clicked');

    try {
      const context =
        audioRef.current ?? new AudioContext();

      audioRef.current = context;

      if (context.state !== 'running') {
        await context.resume();
      }

      setStatus('AUDIO STATE: ' + context.state);

      const oscillator =
        context.createOscillator();

      const gain =
        context.createGain();

      oscillator.frequency.value = 660;

      gain.gain.value = 0.12;

      oscillator.connect(gain);

      gain.connect(context.destination);

      oscillator.start();

      oscillator.stop(context.currentTime + 0.5);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
        setStatus('SOUND COMPLETED');
      };

    } catch (error) {
      setStatus('AUDIO ERROR: ' + String(error));
    }
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#070B18] p-6 text-white">

      <h1 className="text-2xl font-black">
        QUIZ ARENA AUDIO TEST
      </h1>

      <button
        type="button"
        onClick={testVoice}
        className="min-h-16 w-full max-w-sm rounded-xl bg-violet-600 p-4 font-bold"
      >
        TEST VOICE
      </button>

      <button
        type="button"
        onClick={testSound}
        className="min-h-16 w-full max-w-sm rounded-xl bg-cyan-700 p-4 font-bold"
      >
        TEST SOUND
      </button>

      <div
        role="status"
        className="w-full max-w-sm rounded-xl border border-white/20 p-5"
      >
        <p>STATUS: {status}</p>
        <p className="mt-3">
          AVAILABLE VOICES: {voices}
        </p>
      </div>

    </main>
  );
}
