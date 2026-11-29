import 'dotenv/config';
import { ConfigService } from '@nestjs/config';

import {
  PrismaService,
} from '../src/prisma/prisma.service.js';

import { randomInt } from 'node:crypto';

const questions = {

  fr: [
    [
      'Quelle planète est la plus proche du Soleil ?',
      'Mercure', 'Vénus', 'Terre', 'Mars',
      'Mercure possède la plus petite orbite autour du Soleil.',
    ],
    [
      'Combien de côtés possède un hexagone ?',
      'Six', 'Cinq', 'Sept', 'Huit',
      'Un hexagone est un polygone à six côtés.',
    ],
    [
      'Quel est le plus grand océan du monde ?',
      'Océan Pacifique', 'Océan Atlantique',
      'Océan Indien', 'Océan Arctique',
      'Le Pacifique est le plus grand océan par sa superficie.',
    ],
    [
      'Quel organe assure la circulation du sang ?',
      'Le cœur', 'Les poumons', 'Le foie', 'Les reins',
      'Le cœur propulse le sang dans le système circulatoire.',
    ],
    [
      'Quel est le symbole chimique de l’or ?',
      'Au', 'Ag', 'Fe', 'Cu',
      'Le symbole Au vient du mot latin aurum.',
    ],
    [
      'Dans quel pays se trouve la ville de Kyoto ?',
      'Japon', 'Chine', 'Corée du Sud', 'Thaïlande',
      'Kyoto se trouve sur l’île japonaise de Honshu.',
    ],
    [
      'Combien de joueurs par équipe sont normalement sur le terrain au basketball ?',
      'Cinq', 'Six', 'Sept', 'Quatre',
      'Le basketball traditionnel oppose deux équipes de cinq joueurs sur le terrain.',
    ],
    [
      'Quel instrument possède normalement 88 touches ?',
      'Piano', 'Violon', 'Trompette', 'Flûte',
      'Un piano moderne standard possède 88 touches.',
    ],
    [
      'Quel gaz est majoritaire dans l’atmosphère terrestre ?',
      'Azote', 'Oxygène', 'Dioxyde de carbone', 'Argon',
      'L’azote représente environ 78 % du volume de l’air sec.',
    ],
    [
      'Quelle est la racine carrée de 144 ?',
      '12', '14', '16', '18',
      'Douze multiplié par douze est égal à 144.',
    ],
  ],

  en: [
    [
      'Which planet is closest to the Sun?',
      'Mercury', 'Venus', 'Earth', 'Mars',
      'Mercury has the smallest orbital distance from the Sun.',
    ],
    [
      'How many sides does a hexagon have?',
      'Six', 'Five', 'Seven', 'Eight',
      'A hexagon is a polygon with six sides.',
    ],
    [
      'What is the largest ocean on Earth?',
      'Pacific Ocean', 'Atlantic Ocean',
      'Indian Ocean', 'Arctic Ocean',
      'The Pacific Ocean is the largest ocean by surface area.',
    ],
    [
      'Which organ pumps blood through the human body?',
      'Heart', 'Lungs', 'Liver', 'Kidneys',
      'The heart pumps blood through the circulatory system.',
    ],
    [
      'What is the chemical symbol for gold?',
      'Au', 'Ag', 'Fe', 'Cu',
      'Au comes from the Latin word aurum, meaning gold.',
    ],
    [
      'Which country is home to the city of Kyoto?',
      'Japan', 'China', 'South Korea', 'Thailand',
      'Kyoto is a Japanese city on the island of Honshu.',
    ],
    [
      'How many players from one basketball team are normally on the court?',
      'Five', 'Six', 'Seven', 'Four',
      'Standard five-on-five basketball uses five players per team on the court.',
    ],
    [
      'Which instrument normally has 88 keys?',
      'Piano', 'Violin', 'Trumpet', 'Flute',
      'A standard modern piano has 88 keys.',
    ],
    [
      'Which gas makes up most of Earth’s atmosphere?',
      'Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon',
      'Nitrogen makes up about 78 percent of dry air by volume.',
    ],
    [
      'What is the square root of 144?',
      '12', '14', '16', '18',
      'The principal square root is 12 because 12 multiplied by 12 equals 144.',
    ],
  ],

  de: [
    [
      'Welcher Planet ist der Sonne am nächsten?',
      'Merkur', 'Venus', 'Erde', 'Mars',
      'Merkur hat den geringsten mittleren Abstand zur Sonne.',
    ],
    [
      'Wie viele Seiten hat ein Sechseck?',
      'Sechs', 'Fünf', 'Sieben', 'Acht',
      'Ein Sechseck ist ein Vieleck mit sechs Seiten.',
    ],
    [
      'Welcher Ozean ist flächenmäßig der größte?',
      'Pazifik', 'Atlantik',
      'Indischer Ozean', 'Arktischer Ozean',
      'Der Pazifik ist der flächenmäßig größte Ozean der Erde.',
    ],
    [
      'Welches Organ pumpt Blut durch den menschlichen Körper?',
      'Herz', 'Lunge', 'Leber', 'Nieren',
      'Das Herz pumpt Blut durch den Blutkreislauf.',
    ],
    [
      'Wie lautet das chemische Symbol für Gold?',
      'Au', 'Ag', 'Fe', 'Cu',
      'Au leitet sich vom lateinischen Wort Aurum ab.',
    ],
    [
      'In welchem Land liegt die Stadt Kyoto?',
      'Japan', 'China', 'Südkorea', 'Thailand',
      'Kyoto liegt auf der japanischen Hauptinsel Honshu.',
    ],
    [
      'Wie viele Spieler einer Mannschaft stehen beim regulären Basketball gleichzeitig auf dem Spielfeld?',
      'Fünf', 'Sechs', 'Sieben', 'Vier',
      'Beim regulären Basketball stehen fünf Spieler pro Mannschaft auf dem Spielfeld.',
    ],
    [
      'Welches Instrument besitzt normalerweise 88 Tasten?',
      'Klavier', 'Violine', 'Trompete', 'Flöte',
      'Ein modernes Standardklavier besitzt 88 Tasten.',
    ],
    [
      'Welches Gas bildet den größten Anteil der Erdatmosphäre?',
      'Stickstoff', 'Sauerstoff',
      'Kohlenstoffdioxid', 'Argon',
      'Stickstoff macht etwa 78 Prozent des Volumens trockener Luft aus.',
    ],
    [
      'Wie groß ist die Quadratwurzel aus 144?',
      '12', '14', '16', '18',
      'Die Quadratwurzel ist 12, denn 12 mal 12 ergibt 144.',
    ],
  ],
} as const;

async function main() {
  const prisma = new PrismaService(
    new ConfigService(),
  );

  let inserted = 0;
  let skipped = 0;

  try {
    await prisma.$connect();

    for (const language of ['fr', 'en', 'de'] as const) {
      const category =
        await prisma.category.findUniqueOrThrow({
          where: {
            slug_language: {
              slug: 'general-knowledge',
              language,
            },
          },
        });

      for (const item of questions[language]) {
        const [
          text,
          correct,
          wrong1,
          wrong2,
          wrong3,
          explanation,
        ] = item;

        const existing =
          await prisma.question.findFirst({
            where: {
              language,
              text,
            },
            select: { id: true },
          });

        if (existing) {
          skipped++;
          continue;
        }

        const options = [
          { text: correct, isCorrect: true },
          { text: wrong1, isCorrect: false },
          { text: wrong2, isCorrect: false },
          { text: wrong3, isCorrect: false },
        ];

        for (
          let i = options.length - 1;
          i > 0;
          i--
        ) {
          const j = randomInt(i + 1);

          [options[i], options[j]] =
            [options[j], options[i]];
        }

        await prisma.question.create({
          data: {
            text,
            explanation,
            language,
            difficulty: 'EASY',
            status: 'APPROVED',
            source: 'MANUAL',
            categoryId: category.id,
            options: {
              create: options.map(
                (option, position) => ({
                  ...option,
                  position,
                }),
              ),
            },
          },
        });

        inserted++;
      }
    }

    console.log({
      inserted,
      skipped,
    });

    console.log(
      'MULTILINGUAL TEST QUESTIONS READY',
    );

  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
