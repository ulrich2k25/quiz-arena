'use client';

import { useLocale } from 'next-intl';
import { Globe2 } from 'lucide-react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

const languageNames = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
};

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-xl">
      <Globe2
        size={18}
        className="ml-2 hidden text-cyan-300 sm:block"
        aria-hidden="true"
      />

      {routing.locales.map((language) => (
        <button
          key={language}
          type="button"
          lang={language}
          aria-label={languageNames[language]}
          aria-pressed={locale === language}
          onClick={() =>
            router.replace(pathname, { locale: language })
          }
          className={`rounded-full px-2.5 py-2 text-xs font-bold uppercase transition-all sm:px-4 ${
            locale === language
              ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
              : 'text-slate-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          {language}
        </button>
      ))}
    </div>
  );
}
