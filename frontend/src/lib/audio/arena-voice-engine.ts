export type ArenaLanguage = 'fr' | 'en' | 'de';

const locales: Record<ArenaLanguage, string> = {
  fr: 'fr-FR',
  en: 'en-US',
  de: 'de-DE',
};

class ArenaVoiceEngine {
  private enabled = true;
  private volume = 0.8;
  private rate = 0.95;
  private pitch = 0.95;

  private activeUtterance:
    SpeechSynthesisUtterance | null = null;

  private iPhoneVoiceUnlocked = false;
  private iPhoneUnlockUtterance: SpeechSynthesisUtterance | null = null;

  unlockIPhoneVoice(): void {
    if (
      !this.isSupported() ||
      !/iPhone/i.test(navigator.userAgent) ||
      this.iPhoneVoiceUnlocked ||
      this.iPhoneUnlockUtterance
    ) return;

    const synthesis = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(' ');

    utterance.volume = 0;
    this.iPhoneUnlockUtterance = utterance;

    utterance.onstart = () => {
      this.iPhoneVoiceUnlocked = true;
    };

    utterance.onend = () => {
      this.iPhoneUnlockUtterance = null;
    };

    utterance.onerror = () => {
      this.iPhoneVoiceUnlocked = false;
      this.iPhoneUnlockUtterance = null;
    };

    try {
      synthesis.speak(utterance);
    } catch {
      this.iPhoneUnlockUtterance = null;
    }
  }

  initialize(): void {
    if (!this.isSupported()) return;

    const synthesis = window.speechSynthesis;

    synthesis.getVoices();

    if (synthesis.paused) {
      synthesis.resume();
    }
  }

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      'SpeechSynthesisUtterance' in window
    );
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (!enabled) {
      this.stop();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setVolume(value: number): void {
    if (!Number.isFinite(value)) return;

    this.volume = Math.max(
      0,
      Math.min(1, value),
    );

    if (this.volume === 0) {
      this.stop();
    }
  }

  getVoices(
    language: ArenaLanguage,
  ): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];

    return window.speechSynthesis
      .getVoices()
      .filter(voice =>
        voice.lang
          .toLowerCase()
          .startsWith(language),
      );
  }

  private selectVoice(
    language: ArenaLanguage,
  ): SpeechSynthesisVoice | null {
    const voices = this.getVoices(language);

    if (language === 'en') {
      const karen = voices.find(voice =>
        /\bkaren\b/i.test(voice.name)
      );

      return karen ?? null;
    }


    const preferred = voices.find(voice =>
      /premium|enhanced|natural/i.test(
        voice.name,
      ) && voice.localService,
    );

    return (
      preferred ??
      voices.find(voice =>
        voice.localService &&
        voice.lang === locales[language],
      ) ??
      voices.find(voice =>
        voice.localService,
      ) ??
      voices.find(voice =>
        voice.lang.toLowerCase() ===
          locales[language].toLowerCase(),
      ) ??
      voices.find(voice => voice.default) ??
      voices[0] ??
      null
    );
  }

  speak(
    text: string,
    language: ArenaLanguage = 'fr',
    interrupt = true,
  ): boolean {
    if (
      !this.enabled ||
      !this.isSupported() ||
      this.volume === 0 ||
      !text.trim()
    ) {
      return false;
    }

    const voice = this.selectVoice(language);

    if (language === 'en' && !voice) return false;

    const synthesis = window.speechSynthesis;

    if (synthesis.paused) {
      synthesis.resume();
    }

    if (interrupt) {
      synthesis.cancel();
    }

    const utterance =
      new SpeechSynthesisUtterance(text);

    utterance.lang = locales[language];
    utterance.volume = this.volume;
    utterance.rate = this.rate;
    utterance.pitch = this.pitch;
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }

    this.activeUtterance = utterance;

    utterance.onend = () => {
      if (this.activeUtterance === utterance) {
        this.activeUtterance = null;
      }
    };

    utterance.onerror = event => {
      if (
        event.error !== 'interrupted' &&
        event.error !== 'canceled'
      ) {
        console.warn(
          '[Quiz Arena] Speech synthesis:',
          event.error,
          language,
        );
      }

      if (this.activeUtterance === utterance) {
        this.activeUtterance = null;
      }
    };

    try {
      synthesis.speak(utterance);
      return true;
    } catch (error) {
      this.activeUtterance = null;

      console.warn(
        '[Quiz Arena] Voice unavailable:',
        error,
      );

      return false;
    }
  }

  stop(): void {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }

    this.activeUtterance = null;
  }
}

export const arenaVoice =
  new ArenaVoiceEngine();
