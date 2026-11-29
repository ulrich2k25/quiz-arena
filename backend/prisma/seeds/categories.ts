import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is missing');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const categories = [
  {
    slug: 'general-knowledge',
    icon: 'Brain',
    color: '#8B5CF6',
    fr: 'Culture générale',
    en: 'General knowledge',
    de: 'Allgemeinwissen',
  },
  {
    slug: 'geography',
    icon: 'Earth',
    color: '#22D3EE',
    fr: 'Géographie',
    en: 'Geography',
    de: 'Geografie',
  },
  {
    slug: 'history',
    icon: 'Landmark',
    color: '#FB923C',
    fr: 'Histoire',
    en: 'History',
    de: 'Geschichte',
  },
  {
    slug: 'sports',
    icon: 'Trophy',
    color: '#FBBF24',
    fr: 'Sport',
    en: 'Sports',
    de: 'Sport',
  },
  {
    slug: 'science',
    icon: 'FlaskConical',
    color: '#34D399',
    fr: 'Sciences',
    en: 'Science',
    de: 'Naturwissenschaften',
  },
  {
    slug: 'technology',
    icon: 'Cpu',
    color: '#38BDF8',
    fr: 'Technologie',
    en: 'Technology',
    de: 'Technologie',
  },
  {
    slug: 'movies-tv',
    icon: 'Film',
    color: '#F472B6',
    fr: 'Cinéma et séries',
    en: 'Movies and TV',
    de: 'Film und Serien',
  },
  {
    slug: 'music',
    icon: 'Music',
    color: '#818CF8',
    fr: 'Musique',
    en: 'Music',
    de: 'Musik',
  },
  {
    slug: 'arts-literature',
    icon: 'BookOpen',
    color: '#C084FC',
    fr: 'Arts et littérature',
    en: 'Arts and literature',
    de: 'Kunst und Literatur',
  },
  {
    slug: 'economics',
    icon: 'ChartNoAxesCombined',
    color: '#10B981',
    fr: 'Économie',
    en: 'Economics',
    de: 'Wirtschaft',
  },
  {
    slug: 'animals-nature',
    icon: 'PawPrint',
    color: '#4ADE80',
    fr: 'Animaux et nature',
    en: 'Animals and nature',
    de: 'Tiere und Natur',
  },
  {
    slug: 'food-cuisine',
    icon: 'Utensils',
    color: '#FACC15',
    fr: 'Gastronomie',
    en: 'Food and cuisine',
    de: 'Essen und Küche',
  },
  {
    slug: 'mathematics',
    icon: 'Calculator',
    color: '#F87171',
    fr: 'Mathématiques',
    en: 'Mathematics',
    de: 'Mathematik',
  },
  {
    slug: 'logic',
    icon: 'Puzzle',
    color: '#2DD4BF',
    fr: 'Logique',
    en: 'Logic',
    de: 'Logik',
  },
  {
    slug: 'society-cultures',
    icon: 'Users',
    color: '#60A5FA',
    fr: 'Société et cultures',
    en: 'Society and cultures',
    de: 'Gesellschaft und Kulturen',
  },
  {
    slug: 'amazing-facts',
    icon: 'Lightbulb',
    color: '#F59E0B',
    fr: 'Faits insolites',
    en: 'Amazing facts',
    de: 'Kuriose Fakten',
  },
];

const languages = ['fr', 'en', 'de'] as const;

async function main() {
  console.log('Initializing Quiz Arena categories...');

  const operations = categories.flatMap(category =>
    languages.map(language =>
      prisma.category.upsert({
        where: {
          slug_language: {
            slug: category.slug,
            language,
          },
        },
        update: {
          name: category[language],
          icon: category.icon,
          color: category.color,
        },
        create: {
          slug: category.slug,
          name: category[language],
          language,
          icon: category.icon,
          color: category.color,
          isActive: true,
        },
      })
    )
  );

  const results = await prisma.$transaction(operations);

  console.log(`Categories initialized: ${results.length}`);

  for (const language of languages) {
    const count = await prisma.category.count({
      where: { language, isActive: true },
    });

    console.log(`${language.toUpperCase()}: ${count}`);
  }

  console.log('CATEGORY SEED COMPLETED');
}

try {
  await main();
} catch (error) {
  console.error('Category initialization failed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
