'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';

import { NextIntlClientProvider } from 'next-intl';

import fr from '../../../messages/fr.json';
import en from '../../../messages/en.json';
import de from '../../../messages/de.json';

export type InterfaceLocale = 'fr' | 'en' | 'de';

const messages = { fr, en, de };

const LocaleContext = createContext<{
  locale: InterfaceLocale;
  changeLocale: (locale: InterfaceLocale) => void;
} | null>(null);

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: InterfaceLocale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const changeLocale = useCallback(
    (nextLocale: InterfaceLocale) => {
      setLocale(nextLocale);

      const url = new URL(window.location.href);

      url.pathname = url.pathname.replace(
        /^\/(fr|en|de)(?=\/|$)/,
        `/${nextLocale}`,
      );

      window.history.replaceState(
        null,
        '',
        url.pathname + url.search + url.hash,
      );

      document.cookie =
        `NEXT_LOCALE=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    },
    [],
  );

  return (
    <LocaleContext.Provider value={{ locale, changeLocale }}>
      <NextIntlClientProvider
        locale={locale}
        messages={messages[locale]}
        timeZone="Europe/Berlin"
      >
        {children}
      </NextIntlClientProvider>
    </LocaleContext.Provider>
  );
}

export function useInterfaceLocale() {
  const context = useContext(LocaleContext);

  if (!context) {
    throw new Error('LocaleProvider is missing');
  }

  return context;
}
