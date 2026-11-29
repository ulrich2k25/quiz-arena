import type {
  ArenaLanguage,
} from './arena-voice-engine';

export type AnnouncementEvent =
  | 'WELCOME'
  | 'GAME_START'
  | 'BUZZ_OPEN'
  | 'BUZZ_ACCEPTED'
  | 'CORRECT'
  | 'INCORRECT'
  | 'TIMEOUT'
  | 'LAST_QUESTION'
  | 'NEW_LEADER'
  | 'TIE'
  | 'VICTORY'
  | 'TRAINING_FINISHED'
  | 'TIE_BREAK';

export interface AnnouncementContext {
  player?: string;
  points?: number;
  score?: number;
  question?: string;
  winners?: string[];
  correctAnswers?: number;
  totalQuestions?: number;
}

type AnnouncementCatalog = Record<
  AnnouncementEvent,
  string[]
>;

const catalogs: Record<
  ArenaLanguage,
  AnnouncementCatalog
> = {
  fr: {
    TIE_BREAK: [
      "Égalité au classement ! Place à la question décisive.",
      "Les finalistes sont au coude à coude. À vos buzzers !",
    ],
    TRAINING_FINISHED: [
      "Entraînement terminé ! {correctAnswers} bonnes réponses sur {totalQuestions}, pour un total de {score} points.",
      "Voici votre résultat : {correctAnswers} bonnes réponses sur {totalQuestions}. Continuez à progresser !",
    ],
    WELCOME: [
      "Bienvenue dans Quiz Arena !",
      "Bienvenue à tous dans notre arène !",
      "Bienvenue dans la grande compétition de culture générale !",
    ],
    GAME_START: [
      "Chers candidats, êtes-vous prêts ?",
      "La compétition commence. Que le meilleur gagne !",
      "Concentration, rapidité et connaissances. C'est parti !",
    ],
    BUZZ_OPEN: [
      "À vos buzzers !",
      "Les buzzers sont ouverts !",
      "Qui sera le plus rapide ?",
    ],
    BUZZ_ACCEPTED: [
      "{player}, vous avez la main !",
      "C'est à vous, {player} !",
      "{player}, nous vous écoutons !",
    ],
    CORRECT: [
      "Excellente réponse, {player} ! {points} points supplémentaires !",
      "Bravo {player} ! Vous remportez {points} points !",
      "C'est la bonne réponse ! {points} points pour {player} !",
    ],
    INCORRECT: [
      "Dommage, {player}. Ce n'est pas la bonne réponse.",
      "Mauvaise réponse. La compétition continue !",
      "Ce n'est malheureusement pas la bonne réponse.",
    ],
    TIMEOUT: [
      "Le temps est écoulé !",
      "Trop tard !",
      "Fin du temps réglementaire !",
    ],
    LAST_QUESTION: [
      "Voici la dernière question. Restez concentrés !",
      "Nous arrivons au dernier défi de cette partie !",
      "Dernière question. Donnez le meilleur de vous-mêmes !",
    ],
    NEW_LEADER: [
      "{player} prend la tête avec {score} points !",
      "Nous avons un nouveau leader : {player} !",
    ],
    TIE: [
      "Égalité au classement !",
      "Les candidats sont au coude à coude !",
    ],
    VICTORY: [
      "Avec {score} points, {player} remporte cette édition de Quiz Arena !",
      "Félicitations à notre champion, {player} !",
      "La victoire revient à {player} ! Bravo !",
    ],
  },

  en: {
    TIE_BREAK: [
      "The scores are tied! It's time for a tie-break question.",
      "The finalists are neck and neck. Get ready to buzz!",
    ],
    TRAINING_FINISHED: [
      "Training complete! {correctAnswers} correct out of {totalQuestions}, with a total of {score} points.",
      "Here are your results: {correctAnswers} out of {totalQuestions}. Keep improving!",
    ],
    WELCOME: [
      "Welcome to Quiz Arena!",
      "Welcome, everyone, to the arena!",
      "Welcome to the ultimate knowledge competition!",
    ],
    GAME_START: [
      "Contestants, are you ready?",
      "Let the competition begin!",
      "Speed, focus and knowledge. Let's go!",
    ],
    BUZZ_OPEN: [
      "Get ready to buzz!",
      "The buzzers are open!",
      "Who will be the fastest?",
    ],
    BUZZ_ACCEPTED: [
      "{player}, it's your turn!",
      "The floor is yours, {player}!",
      "{player}, we're listening!",
    ],
    CORRECT: [
      "Excellent answer, {player}! {points} more points!",
      "Well done, {player}! You earn {points} points!",
      "Correct! {points} points for {player}!",
    ],
    INCORRECT: [
      "Sorry, {player}. That's not correct.",
      "Incorrect answer. The competition continues!",
      "Unfortunately, that's not the right answer.",
    ],
    TIMEOUT: [
      "Time is up!",
      "Too late!",
      "The clock has run out!",
    ],
    LAST_QUESTION: [
      "Here comes the final question!",
      "It's time for our final challenge!",
      "Last question. Give it your best!",
    ],
    NEW_LEADER: [
      "{player} takes the lead with {score} points!",
      "We have a new leader: {player}!",
    ],
    TIE: [
      "We have a tie!",
      "The contestants are neck and neck!",
    ],
    VICTORY: [
      "With {score} points, {player} wins Quiz Arena!",
      "Congratulations to our champion, {player}!",
      "Victory goes to {player}! Well done!",
    ],
  },

  de: {
    TIE_BREAK: [
      "Punktgleichstand! Jetzt kommt die Entscheidungsfrage.",
      "Die Finalisten liegen gleichauf. An die Buzzer!",
    ],
    TRAINING_FINISHED: [
      "Training abgeschlossen! {correctAnswers} von {totalQuestions} Fragen richtig beantwortet. Insgesamt {score} Punkte.",
      "Dein Ergebnis: {correctAnswers} von {totalQuestions} Fragen richtig. Mach weiter so!",
    ],
    WELCOME: [
      "Willkommen in der Quiz Arena!",
      "Herzlich willkommen in unserer Arena!",
      "Willkommen zum großen Wissenswettbewerb!",
    ],
    GAME_START: [
      "Liebe Kandidaten, seid ihr bereit?",
      "Der Wettbewerb beginnt!",
      "Konzentration, Schnelligkeit und Wissen. Los geht's!",
    ],
    BUZZ_OPEN: [
      "An die Buzzer!",
      "Die Buzzer sind freigegeben!",
      "Wer reagiert am schnellsten?",
    ],
    BUZZ_ACCEPTED: [
      "{player}, du bist dran!",
      "{player}, du hast das Wort!",
      "Wir hören dir zu, {player}!",
    ],
    CORRECT: [
      "Ausgezeichnet, {player}! {points} zusätzliche Punkte!",
      "Sehr gut, {player}! Du erhältst {points} Punkte!",
      "Richtige Antwort! {points} Punkte für {player}!",
    ],
    INCORRECT: [
      "Schade, {player}. Das ist leider nicht richtig.",
      "Falsche Antwort. Der Wettbewerb geht weiter!",
      "Das ist leider nicht die richtige Antwort.",
    ],
    TIMEOUT: [
      "Die Zeit ist abgelaufen!",
      "Zu spät!",
      "Die Antwortzeit ist vorbei!",
    ],
    LAST_QUESTION: [
      "Jetzt kommt die letzte Frage!",
      "Zeit für unsere letzte Herausforderung!",
      "Letzte Frage. Gebt euer Bestes!",
    ],
    NEW_LEADER: [
      "{player} übernimmt die Führung mit {score} Punkten!",
      "Wir haben einen neuen Spitzenreiter: {player}!",
    ],
    TIE: [
      "Gleichstand!",
      "Die Kandidaten liefern sich ein Kopf-an-Kopf-Rennen!",
    ],
    VICTORY: [
      "Mit {score} Punkten gewinnt {player} die Quiz Arena!",
      "Herzlichen Glückwunsch an unseren Champion {player}!",
      "Der Sieg geht an {player}!",
    ],
  },
};

const lastVariants = new Map<string, number>();

export function getAnnouncement(
  event: AnnouncementEvent,
  language: ArenaLanguage,
  context: AnnouncementContext = {},
): string {
  if (
    event === 'VICTORY' &&
    context.winners &&
    context.winners.length > 1
  ) {
    const names = new Intl.ListFormat(language, {
      style: 'long',
      type: 'conjunction',
    }).format(context.winners);

    switch (language) {
      case 'fr':
        return `Égalité ! Félicitations à nos champions : ${names} !`;

      case 'en':
        return `It's a tie! Congratulations to our champions: ${names}!`;

      case 'de':
        return `Gleichstand! Herzlichen Glückwunsch an unsere Gewinner: ${names}!`;
    }
  }

  const variants = catalogs[language][event];

  const eligible = variants
    .map((text, index) => ({ text, index }))
    .filter(({ text }) => {
      const keys = [
        ...text.matchAll(/\{(\w+)\}/g),
      ];

      return keys.every(match => {
        const key =
          match[1] as keyof AnnouncementContext;

        const value = context[key];

        return value !== undefined &&
          value !== null;
      });
    });

  if (!eligible.length) return '';

  const cacheKey = `${language}:${event}`;
  const previous = lastVariants.get(cacheKey);

  const alternatives = eligible.filter(
    item => item.index !== previous,
  );

  const available =
    alternatives.length > 0
      ? alternatives
      : eligible;

  const selected = available[
    Math.floor(Math.random() * available.length)
  ];

  lastVariants.set(
    cacheKey,
    selected.index,
  );

  return selected.text.replace(
    /\{(\w+)\}/g,
    (_, key: string) => {
      const value =
        context[key as keyof AnnouncementContext];

      return String(value ?? '');
    },
  );
}

export function resetAnnouncements(): void {
  lastVariants.clear();
}
