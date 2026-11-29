export function ArenaLogo() {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-3">
      <img
        src="/branding/arena-icon.svg"
        alt=""
        width={48}
        height={48}
        className="h-9 w-9 shrink-0 sm:h-12 sm:w-12"
      />

      <div className="text-lg font-black tracking-tight sm:text-2xl">
        <span className="text-white">QUIZ</span>
        <span className="text-amber-400">ARENA</span>
      </div>
    </div>
  );
}
