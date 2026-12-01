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

  private lobbyMusicToken = 0;
  private lobbyMusicPending = false;
  private lobbyMusicBuffer: AudioBuffer | null = null;

  private lobbyMusic: {
    source: AudioBufferSourceNode;
    gain: GainNode;
  } | null = null;


  private finalMusicBuffer: AudioBuffer | null = null;
  private finalMusicLoading: Promise<AudioBuffer | null> | null = null;
  private finalMusicToken = 0;
  private finalMusicMatch: string | null = null;

  private finalMusic: {
    source: AudioBufferSourceNode;
    gain: GainNode;
  } | null = null;

  private preloadFinalMusic(): Promise<AudioBuffer | null> {
    const ctx = this.context;

    if (!ctx) return Promise.resolve(null);

    if (this.finalMusicBuffer) {
      return Promise.resolve(this.finalMusicBuffer);
    }

    if (this.finalMusicLoading) {
      return this.finalMusicLoading;
    }

    this.finalMusicLoading = (async () => {
      try {
        const response = await fetch('/audio/hella-bumps.mp3');

        if (!response.ok) {
          throw new Error('Final music unavailable');
        }

        const buffer = await ctx.decodeAudioData(
          await response.arrayBuffer()
        );

        this.finalMusicBuffer = buffer;
        return buffer;

      } catch (error) {
        console.warn('[Quiz Arena] Final music:', error);
        return null;

      } finally {
        this.finalMusicLoading = null;
      }
    })();

    return this.finalMusicLoading;
  }

  async startFinalMusic(matchId: string): Promise<void> {
    const ctx = this.context;

    if (
      !ctx ||
      !this.masterGain ||
      this.muted ||
      ctx.state !== 'running' ||
      this.finalMusicMatch === matchId
    ) return;

    this.stopFinalMusic();

    this.finalMusicMatch = matchId;

    const token = ++this.finalMusicToken;
    const requestedAt = performance.now();

    this.stopLobbyMusic();
    this.stopBackgroundAmbience();
    this.stopSuspense();

    const buffer = await this.preloadFinalMusic();

    if (
      token !== this.finalMusicToken ||
      !buffer ||
      this.muted ||
      ctx !== this.context ||
      !this.masterGain ||
      ctx.state !== 'running'
    ) return;

    const offset = (performance.now() - requestedAt) / 1000;

    if (offset >= buffer.duration) return;

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.loop = false;

    const now = ctx.currentTime;
    const duration = buffer.duration - offset;
    const fade = Math.min(2, duration / 2);
    const end = now + duration;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.10, now + fade);
    gain.gain.setValueAtTime(0.10, end - fade);
    gain.gain.linearRampToValueAtTime(0, end);

    source.connect(gain);
    gain.connect(this.masterGain);

    this.finalMusic = { source, gain };

    source.onended = () => {
      source.disconnect();
      gain.disconnect();

      if (this.finalMusic?.source === source) {
        this.finalMusic = null;
      }
    };

    source.start(now, offset);
  }

  stopFinalMusic(): void {
    this.finalMusicToken++;

    if (!this.context || !this.finalMusic) return;

    const { source, gain } = this.finalMusic;
    const now = this.context.currentTime;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.15);

    source.stop(now + 0.9);

    this.finalMusic = null;
  }

  async startLobbyMusic(): Promise<void> {
    if (
      !this.context ||
      !this.masterGain ||
      this.context.state !== 'running' ||
      this.muted ||
      this.lobbyMusic ||
      this.lobbyMusicPending
    ) return;

    this.stopBackgroundAmbience();
    this.stopSuspense();

    const ctx = this.context;
    const token = ++this.lobbyMusicToken;
    this.lobbyMusicPending = true;

    try {
      if (!this.lobbyMusicBuffer) {
        const response = await fetch('/audio/exploration-theme.mp3');

        if (!response.ok) {
          throw new Error('Music unavailable');
        }

        this.lobbyMusicBuffer =
          await ctx.decodeAudioData(await response.arrayBuffer());
      }

      if (
        token !== this.lobbyMusicToken ||
        this.muted ||
        ctx !== this.context ||
        !this.masterGain
      ) return;

      const source = ctx.createBufferSource();
      const gain = ctx.createGain();

      source.buffer = this.lobbyMusicBuffer;
      source.loop = true;

      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(
        0.10,
        ctx.currentTime + 2.5
      );

      source.connect(gain);
      gain.connect(this.masterGain);
      source.start();

      this.lobbyMusic = { source, gain };

    } catch (error) {
      console.warn('[Quiz Arena] Lobby music:', error);

      if (token === this.lobbyMusicToken) {
        this.startBackgroundAmbience();
      }
    } finally {
      if (token === this.lobbyMusicToken) {
        this.lobbyMusicPending = false;
      }
    }
  }

  stopLobbyMusic(): void {
    this.lobbyMusicToken++;
    this.lobbyMusicPending = false;

    if (!this.context || !this.lobbyMusic) return;

    const { source, gain } = this.lobbyMusic;
    const now = this.context.currentTime;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.15);

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };

    source.stop(now + 0.9);
    this.lobbyMusic = null;
  }

  startBackgroundAmbience(): void {
    this.stopLobbyMusic();

    if (
      !this.context ||
      !this.masterGain ||
      this.context.state !== 'running' ||
      this.muted ||
      this.backgroundAudio
    ) return;

    const ctx = this.context;
    const duration = 48;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, rate * duration, rate);
    const data = buffer.getChannelData(0);

    const chords = [
      [130.81, 196.00, 261.63],
      [110.00, 164.81, 261.63],
      [87.31, 130.81, 220.00],
      [98.00, 146.83, 246.94],
    ];

    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const section = Math.floor(t / 12) % chords.length;
      const localTime = t % 12;

      const envelope =
        Math.pow(Math.sin(Math.PI * localTime / 12), 2);

      const chord = chords[section];

      data[i] = envelope * (
        Math.sin(2 * Math.PI * chord[0] * t) * 0.045 +
        Math.sin(2 * Math.PI * chord[1] * t) * 0.025 +
        Math.sin(2 * Math.PI * chord[2] * t) * 0.012
      );
    }

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.loop = true;

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      0.12, ctx.currentTime + 2.5,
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

      if (this.context.state === 'running') {
        void this.preloadSounds();
        void this.preloadFinalMusic();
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
        if (this.playBuzzer()) break;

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
        if (this.playIncorrect()) break;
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

  private soundBuffers = new Map<string, AudioBuffer>();
  private loadingSounds = new Set<string>();

  private heartbeat: {
    source: AudioBufferSourceNode;
    gain: GainNode;
    key: string;
  } | null = null;

  private async preloadSounds(): Promise<void> {
    const ctx = this.context;
    if (!ctx) return;

    await Promise.all(
      ['buzzer', 'heartbeat-slow', 'heartbeat-fast', 'incorrect'].map(
        async key => {
          if (
            this.soundBuffers.has(key) ||
            this.loadingSounds.has(key)
          ) return;

          this.loadingSounds.add(key);

          try {
            const response = await fetch(`/audio/${key}.wav`);
            if (!response.ok) throw new Error(key);

            const buffer = await ctx.decodeAudioData(
              await response.arrayBuffer()
            );

            this.soundBuffers.set(key, buffer);
          } catch (error) {
            console.warn('[Quiz Arena] Audio asset:', key, error);
          } finally {
            this.loadingSounds.delete(key);
          }
        }
      )
    );
  }


  private playIncorrect(): boolean {
    const ctx = this.context;
    const buffer = this.soundBuffers.get('incorrect');

    if (
      !ctx || !buffer || !this.masterGain ||
      this.muted || ctx.state !== 'running'
    ) return false;

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.loop = false;

    const now = ctx.currentTime;
    const duration = Math.min(buffer.duration, 0.835);
    const fade = Math.min(0.25, duration / 3);
    const volume = 0.18;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(
      volume, now + 0.025
    );

    gain.gain.setValueAtTime(
      volume, now + duration - fade
    );

    gain.gain.linearRampToValueAtTime(
      0, now + duration
    );

    source.connect(gain);
    gain.connect(this.masterGain);

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };

    source.start(now, 0, duration);

    return true;
  }

  private playBuzzer(): boolean {
    const ctx = this.context;
    const buffer = this.soundBuffers.get('buzzer');

    if (
      !ctx || !buffer || !this.masterGain ||
      this.muted || ctx.state !== 'running'
    ) return false;

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    gain.gain.value = 0.16;

    source.connect(gain);
    gain.connect(this.masterGain);

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };

    source.start();
    return true;
  }

  updateHeartbeat(progress: number): void {
    const ctx = this.context;

    if (
      !ctx || !this.masterGain ||
      this.muted || ctx.state !== 'running'
    ) {
      this.stopSuspense();
      return;
    }

    progress = Math.max(0, Math.min(1, progress));

    if (progress >= 1) {
      this.stopSuspense();
      return;
    }

    const slow = this.soundBuffers.get('heartbeat-slow');
    const fast = this.soundBuffers.get('heartbeat-fast');

    const useFast = progress >= 0.7 && !!fast;
    const key = useFast ? 'heartbeat-fast' : 'heartbeat-slow';
    const buffer = useFast ? fast : slow;

    if (!buffer) {
      this.startSuspense();
      return;
    }

    const slowDuration = slow?.duration ?? 1.8;
    const interval = slowDuration * (1 - 0.45 * Math.min(progress, 0.75));
    const rate = buffer.duration / interval;

    const intensity =
      0.40 + 0.24 * Math.pow(Math.min(progress / 0.75, 1), 1.2);


    if (this.heartbeat?.key === key) {
      this.heartbeat.gain.gain.setTargetAtTime(
        intensity, ctx.currentTime, 0.25
      );

      this.heartbeat.source.playbackRate.setTargetAtTime(
        rate, ctx.currentTime, 0.25
      );
      return;
    }

    this.stopSuspense();
    this.stopBackgroundAmbience();
    this.stopLobbyMusic();

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = rate;

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      intensity, ctx.currentTime + 0.35
    );

    source.connect(gain);
    gain.connect(this.masterGain);
    source.start();

    this.heartbeat = { source, gain, key };
  }

  private stopHeartbeat(): void {
    if (!this.context || !this.heartbeat) return;

    const { source, gain } = this.heartbeat;
    const now = this.context.currentTime;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.04);

    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };

    source.stop(now + 0.18);
    this.heartbeat = null;
  }

  startSuspense(): void {
    if (
      !this.context ||
      !this.masterGain ||
      this.context.state !== 'running' ||
      this.ambientNodes.length > 0
    ) return;

    const context = this.context;

    [110, 164.81, 220].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const modulation = context.createOscillator();
      const modulationGain = context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      gain.gain.value = 0.0001;
      gain.gain.linearRampToValueAtTime(
        0.009,
        context.currentTime + 2,
      );

      modulation.type = 'sine';
      modulation.frequency.value = 0.16 + index * 0.04;
      modulationGain.gain.value = 0.003;

      modulation.connect(modulationGain);
      modulationGain.connect(gain.gain);

      oscillator.connect(gain);
      gain.connect(this.masterGain!);

      oscillator.start();
      modulation.start();

      oscillator.addEventListener('ended', () => {
        modulation.stop();
        modulation.disconnect();
        modulationGain.disconnect();
      }, { once: true });

      this.ambientNodes.push({ oscillator, gain });
    });
  }

  stopSuspense(): void {
    this.stopHeartbeat();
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
    this.stopFinalMusic();
    this.stopLobbyMusic();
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
