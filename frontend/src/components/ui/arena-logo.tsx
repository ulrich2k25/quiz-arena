import { Zap } from 'lucide-react';

export function ArenaLogo() {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-3">
      <div className="relative flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-700 shadow-[0_0_30px_rgba(124,58,237,0.55)]">
        <Zap
          size={28}
          fill="currentColor"
          className="text-amber-300"
          aria-hidden="true"
        />
      </div>

      <div className="text-lg sm:text-2xl font-black tracking-tight">
        <span className="text-white">QUIZ</span>
        <span className="text-amber-400">ARENA</span>
      </div>
    </div>
  );
}
