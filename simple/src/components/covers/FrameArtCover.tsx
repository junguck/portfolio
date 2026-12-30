export default function FrameArtCover() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f0eae0] p-4 text-[#241f19] sm:p-5">
      <div className="pointer-events-none absolute inset-3 border border-[#a8823f]/40" />
      <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full border border-[#a8823f]/20" />

      <div className="relative grid h-full grid-cols-[0.86fr_1.14fr] gap-4">
        <div className="flex flex-col">
          <div className="relative flex-1 overflow-hidden rounded-t-full border border-[#a8823f]/50 bg-[#e3d8c6]">
            <svg viewBox="0 0 140 170" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
              <rect width="140" height="170" fill="#e6dbc9" />
              <circle cx="70" cy="66" r="34" fill="#cdb894" />
              <path d="M0 170V116c24-16 44 6 68-4s56-22 72-6v64Z" fill="#3a332a" />
              <path d="M70 32c18 14 28 30 28 47 0 20-14 33-28 33S42 99 42 79c0-17 10-33 28-47Z" fill="#8a6f4c" opacity="0.55" />
              <circle cx="70" cy="74" r="11" fill="#f0eae0" opacity="0.8" />
            </svg>
          </div>
          <p className="mt-2 font-serif text-[9px] italic leading-none">Portrait de la nuit</p>
          <p className="mt-1 font-mono text-[5.5px] uppercase tracking-[0.16em] text-[#241f19]/50">
            Huile — collection privée
          </p>
        </div>

        <div className="flex min-w-0 flex-col justify-between py-1">
          <div>
            <p className="font-mono text-[5.5px] uppercase tracking-[0.24em] text-[#a8823f]">Maison d'art — 2026</p>
            <p className="mt-1.5 font-serif text-[24px] leading-none sm:text-[27px]">Frame'Art</p>
            <p className="mt-1 font-serif text-[8px] italic leading-relaxed text-[#241f19]/60">
              Là où les artistes rencontrent ceux qui les regardent.
            </p>
          </div>

          <ul className="mt-2 space-y-1.5">
            {[
              ["Exposition « Silences »", "12.03"],
              ["Collection privée", "24 pièces"],
              ["Artistes représentés", "18"],
            ].map(([label, value]) => (
              <li key={label} className="flex items-baseline gap-1.5 text-[6.5px]">
                <span className="truncate font-serif">{label}</span>
                <span className="h-px flex-1 bg-[#241f19]/20" />
                <span className="font-mono text-[5.5px] uppercase tracking-[0.1em] text-[#241f19]/55">{value}</span>
              </li>
            ))}
          </ul>

          <div className="mt-2 flex items-center justify-between border-t border-[#241f19]/15 pt-2">
            <span className="font-mono text-[5.5px] uppercase tracking-[0.18em] text-[#241f19]/50">Galerie en ligne</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#a8823f] px-2 py-0.5 font-mono text-[5.5px] uppercase tracking-[0.12em] text-[#a8823f]">
              Découvrir ↗
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
