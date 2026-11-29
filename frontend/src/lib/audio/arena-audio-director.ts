import {
  arenaAudio,
  type ArenaSound,
} from './arena-audio-engine';

import {
  arenaVoice,
  type ArenaLanguage,
} from './arena-voice-engine';

import {
  getAnnouncement,
  resetAnnouncements,
  type AnnouncementEvent,
  type AnnouncementContext,
} from './arena-announcements';

export type ArenaAudioEvent =
  | AnnouncementEvent
  | 'COUNTDOWN'
  | 'QUESTION'
  | 'SUSPENSE_START'
  | 'SUSPENSE_STOP';

interface ArenaAudioEventContext
  extends AnnouncementContext {
  eventId?: string;
}

class ArenaAudioDirector {
  private language: ArenaLanguage = 'fr';

  private enabled = true;
  private voiceEnabled = true;
  private initialized = false;

  private volume = 0.65;
  private voiceVolume = 0.8;

  private processedEvents = new Set<string>();

  async initialize(): Promise<boolean> {
    arenaVoice.initialize();

    this.initialized =
      await arenaAudio.initialize();

    return this.initialized;
  }

  setLanguage(
    language: ArenaLanguage,
  ): void {
    this.language = language;
  }

  activatePresenter(): void {
    const messages: Record<ArenaLanguage, string> = {
      fr: 'Le présentateur est prêt.',
      en: 'Your host is ready.',
      de: 'Dein Moderator ist bereit.',
    };

    arenaVoice.setEnabled(this.voiceEnabled);

    if (this.voiceEnabled) {
      arenaVoice.speak(
        messages[this.language],
        this.language,
        true,
      );
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    arenaAudio.setMuted(!enabled);

    arenaVoice.setEnabled(
      enabled && this.voiceEnabled,
    );

    if (!enabled) {
      arenaAudio.stopSuspense();
      arenaVoice.stop();
    }
  }

  setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled;

    arenaVoice.setEnabled(
      this.enabled && enabled,
    );
  }

  setVolume(value: number): void {
    if (!Number.isFinite(value)) return;

    this.volume = Math.max(
      0,
      Math.min(1, value),
    );

    arenaAudio.setVolume(this.volume);

    arenaVoice.setVolume(
      this.voiceVolume * this.volume,
    );
  }

  setVoiceVolume(value: number): void {
    if (!Number.isFinite(value)) return;

    this.voiceVolume = Math.max(
      0,
      Math.min(1, value),
    );

    arenaVoice.setVolume(
      this.voiceVolume * this.volume,
    );
  }

  private playSound(sound: ArenaSound): void {
    if (
      !this.enabled ||
      !this.initialized
    ) return;

    arenaAudio.play(sound);
  }

  private announce(
    event: AnnouncementEvent,
    context: AnnouncementContext,
  ): void {
    if (
      !this.enabled ||
      !this.voiceEnabled ||
      !this.initialized
    ) return;

    const text = getAnnouncement(
      event,
      this.language,
      context,
    );

    if (text) {
      arenaVoice.speak(
        text,
        this.language,
        false,
      );
    }
  }

  handleEvent(
    event: ArenaAudioEvent,
    context: ArenaAudioEventContext = {},
  ): void {
    if (
      !this.enabled ||
      !this.initialized
    ) return;

    if (context.eventId) {
      if (
        this.processedEvents.has(
          context.eventId,
        )
      ) return;

      this.processedEvents.add(
        context.eventId,
      );
    }

    switch (event) {

      case 'WELCOME':
        this.playSound('INTRO');
        this.announce('WELCOME', context);
        break;

      case 'GAME_START':
        this.announce('GAME_START', context);
        break;

      case 'COUNTDOWN':
        this.playSound('COUNTDOWN');
        break;

      case 'QUESTION':
        if (
          context.question &&
          this.voiceEnabled
        ) {
          arenaVoice.speak(
            context.question,
            this.language,
            true,
          );
        }
        break;

      case 'BUZZ_OPEN':
        this.playSound('BUZZ_OPEN');
        this.announce('BUZZ_OPEN', context);
        break;

      case 'BUZZ_ACCEPTED':
        arenaAudio.stopSuspense();

        this.playSound('BUZZ_ACCEPTED');

        this.announce(
          'BUZZ_ACCEPTED',
          context,
        );

        break;

      case 'SUSPENSE_START':
        arenaAudio.startSuspense();
        break;

      case 'SUSPENSE_STOP':
        arenaAudio.stopSuspense();
        break;

      case 'CORRECT':
        arenaAudio.stopSuspense();
        this.playSound('CORRECT');
        this.announce('CORRECT', context);
        break;

      case 'INCORRECT':
        arenaAudio.stopSuspense();
        this.playSound('INCORRECT');
        this.announce('INCORRECT', context);
        break;

      case 'TIMEOUT':
        arenaAudio.stopSuspense();
        this.playSound('TIMEOUT');
        this.announce('TIMEOUT', context);
        break;

      case 'LAST_QUESTION':
        this.announce('LAST_QUESTION', context);
        break;

      case 'NEW_LEADER':
        this.announce('NEW_LEADER', context);
        break;

      case 'TIE_BREAK':
        arenaAudio.stopSuspense();
        this.playSound('BUZZ_OPEN');
        this.announce('TIE_BREAK', context);
        break;

      case 'TIE':
        this.announce('TIE', context);
        break;

      case 'TRAINING_FINISHED':
        arenaAudio.stopSuspense();
        this.announce('TRAINING_FINISHED', context);
        break;

      case 'VICTORY':
        arenaAudio.stopSuspense();
        this.playSound('VICTORY');
        this.announce('VICTORY', context);
        break;
    }
  }

  reset(): void {
    arenaAudio.stopSuspense();
    arenaVoice.stop();

    this.processedEvents.clear();

    resetAnnouncements();
  }
}

export const arenaAudioDirector =
  new ArenaAudioDirector();
