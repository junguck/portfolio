export default function LembaCover() {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#f4efe5] px-4 py-3 text-[#20241f] sm:px-5 sm:py-4">
      <span className="pointer-events-none absolute -right-6 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full border border-[#9a8046]/25" />

      <div className="flex items-start justify-between border-b border-[#20241f]/20 pb-2">
        <div>
          <p className="font-mono text-[5.5px] uppercase tracking-[0.24em] text-[#9a8046]">Restaurant — Yaoundé</p>
          <p className="mt-1 font-serif text-[24px] leading-none tracking-[0.06em] sm:text-[28px]">LEMBA</p>
        </div>
        <div className="text-right">
          <p className="font-serif text-[8px] italic text-[#20241f]/60">Cuisine camerounaise</p>
          <p className="mt-1 font-mono text-[5px] uppercase tracking-[0.18em] text-[#20241f]/40">Depuis 2019</p>
        </div>
      </div>

      <div className="grid flex-1 grid-cols-[1.15fr_0.85fr] items-center gap-3">
        <ul className="space-y-2">
          {[
            ["Ndolé aux crevettes", "4 500"],
            ["Poulet DG", "5 000"],
            ["Poisson braisé", "4 000"],
            ["Jus de bissap", "1 500"],
          ].map(([dish, price], index) => (
            <li key={dish} className="flex items-baseline gap-1.5">
              <span className={`font-serif leading-none ${index === 0 ? "text-[11px] italic" : "text-[9.5px]"}`}>{dish}</span>
              <span className="h-px flex-1 border-b border-dotted border-[#20241f]/25" />
              <span className="font-mono text-[6px] text-[#9a8046]">{price} F</span>
            </li>
          ))}
        </ul>

        <div className="relative flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="h-[72px] w-[72px] sm:h-[84px] sm:w-[84px]" aria-hidden="true">
            <circle cx="60" cy="60" r="56" fill="#e8dfcf" />
            <circle cx="60" cy="60" r="44" fill="#f4efe5" stroke="#9a8046" strokeOpacity="0.35" />
            <circle cx="60" cy="60" r="31" fill="#fbf7ef" />
            <path d="M42 66c8-18 20-26 36-24-4 14-16 24-36 24Z" fill="#4b6b4f" />
            <path d="M46 70c10-8 20-10 30-6" stroke="#9a8046" strokeWidth="1.2" fill="none" />
            <circle cx="56" cy="52" r="3" fill="#b8623c" />
            <circle cx="68" cy="58" r="2.4" fill="#b8623c" />
            <path d="M84 44v-8M88 44v-8" stroke="#20241f" strokeOpacity="0.35" strokeWidth="1" />
          </svg>
          <span className="absolute -bottom-1 right-0 rounded-full bg-[#20241f] px-2 py-1 font-mono text-[5px] uppercase tracking-[0.14em] text-[#f4efe5]">
            Réserver
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#20241f]/20 pt-2 font-mono text-[5px] uppercase tracking-[0.16em] text-[#20241f]/45">
        <span>Mardi — Dimanche · 12 h — 23 h</span>
        <span className="text-[#9a8046]">lemba.cm</span>
      </div>
    </div>
  )
}
