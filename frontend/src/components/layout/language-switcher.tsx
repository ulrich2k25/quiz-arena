'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ChevronDown, Check } from 'lucide-react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

const languageNames = {
  fr: '🇫🇷 Français',
  en: '🇬🇧 English',
  de: '🇩🇪 Deutsch',
};

const languageLabels = {
  fr: 'Changer de langue',
  en: 'Change language',
  de: 'Sprache ändern',
};

export function LanguageSwitcher() {
  const locale = useLocale() as keyof typeof languageNames;
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function handleOutside(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative z-50 shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-label={languageLabels[locale]}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-11 w-[72px] items-center justify-center gap-2 rounded-xl border border-violet-400/50 bg-violet-500/15 text-sm font-bold uppercase text-white transition-colors hover:bg-violet-500/30 focus-visible:outline-2 focus-visible:outline-violet-400 sm:w-20 2xl:h-12 2xl:w-24 2xl:text-base min-[120rem]:h-[60px] min-[120rem]:w-28 min-[120rem]:text-[22px] min-[160rem]:h-20 min-[160rem]:w-36 min-[160rem]:text-3xl"
      >
        {locale}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`text-violet-300 min-[120rem]:h-6 min-[120rem]:w-6 min-[160rem]:h-8 min-[160rem]:w-8 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-40 min-[120rem]:w-60 min-[160rem]:w-80 rounded-xl border border-violet-400/30 bg-[#10162A] p-1.5 shadow-2xl">
          {routing.locales.map((language) => (
            <button
              key={language}
              type="button"
              lang={language}
              aria-pressed={locale === language}
              onClick={() => {
                setOpen(false);
                buttonRef.current?.focus();
                if (locale !== language) {
                  router.replace(pathname, { locale: language });
                }
              }}
              className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm min-[120rem]:min-h-[60px] min-[120rem]:text-[22px] min-[160rem]:min-h-20 min-[160rem]:text-3xl font-semibold ${
                locale === language
                  ? 'bg-violet-500/20 text-violet-200'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {languageNames[language]}
              {locale === language && (
                <Check size={16} aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
