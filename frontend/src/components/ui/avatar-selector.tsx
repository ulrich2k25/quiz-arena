'use client';

import { useTranslations } from 'next-intl';

export type HumanAvatar = 'male' | 'female';

interface AvatarSelectorProps {
  value: HumanAvatar;
  onChange: (value: HumanAvatar) => void;
  disabled?: boolean;
}

export function AvatarSelector({
  value,
  onChange,
  disabled = false,
}: AvatarSelectorProps) {
  const t = useTranslations('Avatar');

  return (
    <fieldset disabled={disabled} className="mt-4">
      <legend className="mb-3 text-sm font-semibold text-slate-300">
        {t('title')}
      </legend>

      <div className="grid grid-cols-2 gap-3">
        {(['male', 'female'] as const).map(option => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition-colors ${
              value === option
                ? 'border-cyan-400 bg-cyan-400/10 text-cyan-200'
                : 'border-white/10 bg-slate-950/80 text-slate-300'
            }`}
          >
            <span aria-hidden="true">
              {option === 'male' ? '👨' : '👩'}
            </span>
            {t(option)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
