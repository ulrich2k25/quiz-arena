export type ArenaSound =
  | 'INTRO'
  | 'COUNTDOWN'
  | 'BUZZ_OPEN'
  | 'BUZZ_ACCEPTED'
  | 'CORRECT'
  | 'INCORRECT'
  | 'TIMEOUT'
  | 'VICTORY';

interface Tone {
  frequency: number;
  duration: number;
  delay?: number;
  volume?: number;
  type?: OscillatorType;
  endFrequency?: number;
}

class ArenaAudioEngine {
  private context: AudioContext | null = null;

  private masterGain: GainNode | null = null;

  private volume = 0.65;

  private muted = false;

  private ambientNodes: {
    oscillator: OscillatorNode;
    gain: GainNode;
  }[] = [];

  private backgroundAudio: {
    source: AudioBufferSourceNode;
    gain: GainNode;
  } | null = null;

  startBackgroundAmbience(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.context.state !== 'running' ||
      this.muted ||
      this.backgroundAudio
    ) return;

    const ctx = this.context;
    const duration = 16;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, rate * duration, rate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      const t = i / rate;

      const pulse = Math.pow(
        (1 + Math.cos(2 * Math.PI * 0.75 * t)) / 2,
        2,
      );

      const movement =
        0.75 + 0.25 * Math.sin(2 * Math.PI * 0.125 * t);

      const bass = Math.sin(2 * Math.PI * 130.8125 * t);
      const harmony = Math.sin(2 * Math.PI * 196 * t);
      const texture = Math.sin(2 * Math.PI * 261.625 * t);

      data[i] = movement * (
        bass * (0.08 + 0.12 * pulse) +
        harmony * 0.06 +
        texture * 0.025
      );
    }

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.loop = true;

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      0.18, ctx.currentTime + 1.2,
    );

    source.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.backgroundAudio = { source, gain };
  }

  stopBackgroundAmbience(): void {
    if (!this.context || !this.backgroundAudio) return;

    const { source, gain } = this.backgroundAudio;
    const now = this.context.currentTime;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.08);

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };

    source.stop(now + 0.5);
    this.backgroundAudio = null;
  }

  async initialize(): Promise<boolean> {
    if (typeof window === 'undefined') {
      return false;
    }

    try {
      if (!this.context) {
        this.context = new AudioContext();

        this.masterGain =
          this.context.createGain();

        this.masterGain.gain.value =
          this.muted ? 0 : this.volume;

        this.masterGain.connect(
          this.context.destination,
        );
      }

      if (this.context.state !== 'running') {
        await this.context.resume();
      }

      return this.context.state === 'running';

    } catch {
      return false;
    }
  }

  setVolume(value: number): void {
    if (!Number.isFinite(value)) return;

    this.volume = Math.max(
      0,
      Math.min(1, value),
    );

    this.updateVolume();
  }

  getVolume(): number {
    return this.volume;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.updateVolume();
  }

  isMuted(): boolean {
    return this.muted;
  }

  private updateVolume(): void {
    if (!this.context || !this.masterGain) {
      return;
    }

    this.masterGain.gain.setTargetAtTime(
      this.muted ? 0 : this.volume,
      this.context.currentTime,
      0.05,
    );
  }

  private tone({
    frequency,
    duration,
    delay = 0,
    volume = 0.12,
    type = 'sine',
    endFrequency,
  }: Tone): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.context.state !== 'running' ||
      this.muted
    ) return;

    const context = this.context;

    const oscillator =
      context.createOscillator();

    const gain = context.createGain();

    const start =
      context.currentTime + delay;

    const end =
      start + duration;

    oscillator.type = type;

    oscillator.frequency.setValueAtTime(
      frequency,
      start,
    );

    if (endFrequency && endFrequency > 0) {
      oscillator.frequency
        .exponentialRampToValueAtTime(
          endFrequency,
          end,
        );
    }

    gain.gain.setValueAtTime(0.0001, start);

    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, volume),
      start + Math.min(0.025, duration / 4),
    );

    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      end,
    );

    oscillator.connect(gain);
    gain.connect(this.masterGain);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };

    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }

  play(sound: ArenaSound): void {
    switch (sound) {

      case 'INTRO': {
        [130.81, 196, 261.63, 392].forEach(
          (frequency, index) => {
            this.tone({
              frequency,
              duration: 1.5,
              delay: index * 0.18,
              volume: 0.09,
              type: 'triangle',
            });
          },
        );

        break;
      }

      case 'COUNTDOWN': {
        this.tone({
          frequency: 440,
          duration: 0.15,
          volume: 0.16,
          type: 'triangle',
        });

        break;
      }

      case 'BUZZ_OPEN': {
        this.tone({
          frequency: 440,
          endFrequency: 880,
          duration: 0.25,
          volume: 0.15,
          type: 'triangle',
        });

        break;
      }

      case 'BUZZ_ACCEPTED': {
        this.tone({
          frequency: 110,
          endFrequency: 220,
          duration: 0.22,
          volume: 0.19,
          type: 'triangle',
        });

        this.tone({
          frequency: 880,
          duration: 0.18,
          delay: 0.08,
          volume: 0.12,
        });

        break;
      }

      case 'CORRECT': {
        [523.25, 659.25, 783.99, 1046.5]
          .forEach((frequency, index) => {
            this.tone({
              frequency,
              duration: 0.55,
              delay: index * 0.095,
              volume: 0.1,
              type: 'triangle',
            });
          });

        break;
      }

      case 'INCORRECT': {
        this.tone({
          frequency: 220,
          endFrequency: 110,
          duration: 0.4,
          volume: 0.16,
          type: 'triangle',
        });

        break;
      }

      case 'TIMEOUT': {
        [330, 247, 165].forEach(
          (frequency, index) => {
            this.tone({
              frequency,
              duration: 0.22,
              delay: index * 0.16,
              volume: 0.12,
              type: 'triangle',
            });
          },
        );

        break;
      }

      case 'VICTORY': {
        const notes = [
          261.63,
          329.63,
          392,
          523.25,
          659.25,
          783.99,
          1046.5,
        ];

        notes.forEach((frequency, index) => {
          this.tone({
            frequency,
            duration: 1.1,
            delay: index * 0.13,
            volume: 0.075,
            type: 'triangle',
          });
        });

        break;
      }
    }
  }

  startSuspense(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.context.state !== 'running' ||
      this.ambientNodes.length > 0
    ) return;

    const context = this.context;

    [55, 82.41].forEach(frequency => {
      const oscillator =
        context.createOscillator();

      const gain =
        context.createGain();

      oscillator.type = 'sine';

      oscillator.frequency.value =
        frequency;

      gain.gain.value = 0.0001;

      gain.gain.exponentialRampToValueAtTime(
        0.035,
        context.currentTime + 0.8,
      );

      oscillator.connect(gain);
      gain.connect(this.masterGain!);

      oscillator.start();

      this.ambientNodes.push({
        oscillator,
        gain,
      });
    });
  }

  stopSuspense(): void {
    if (!this.context) return;

    const end =
      this.context.currentTime + 0.35;

    this.ambientNodes.forEach(
      ({ oscillator, gain }) => {
        gain.gain.cancelScheduledValues(
          this.context!.currentTime,
        );

        gain.gain.setTargetAtTime(
          0.0001,
          this.context!.currentTime,
          0.06,
        );

        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };

        oscillator.stop(end);
      },
    );

    this.ambientNodes = [];
  }

  async dispose(): Promise<void> {
    this.stopBackgroundAmbience();
    this.stopSuspense();

    if (
      this.context &&
      this.context.state !== 'closed'
    ) {
      await this.context.close();
    }

    this.context = null;
    this.masterGain = null;
  }
}

export const arenaAudio =
  new ArenaAudioEngine();
