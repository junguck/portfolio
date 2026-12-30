export default function SerreCover() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#12291c]">
      <img
        src="/simple/serre-plante.webp"
        alt="Plants de tomate cultivés sous serre"
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-[#0d2118]/40" />

      <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-3 sm:inset-x-5 sm:top-5">
        <div className="rounded-lg border border-white/25 bg-[#0f2318]/55 px-3 py-2 backdrop-blur-sm">
          <p className="font-mono text-[7px] uppercase tracking-[0.2em] text-white/60">Serre 01 — IoT</p>
          <p className="mt-1 text-[12px] font-medium leading-none text-white">Tomates · secteur A</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8fd6a1] px-2.5 py-1 font-mono text-[7px] uppercase tracking-[0.14em] text-[#0f2318]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0f2318]" />
          Arrosage actif
        </span>
      </div>

      <div className="absolute inset-x-4 bottom-4 grid grid-cols-[1.15fr_0.85fr] gap-2 sm:inset-x-5 sm:bottom-5 sm:gap-3">
        <div className="rounded-lg border border-white/25 bg-[#0f2318]/60 p-3 backdrop-blur-sm">
          <div className="flex items-end gap-4">
            <div>
              <p className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/55">Humidité</p>
              <p className="mt-1 text-[18px] font-semibold leading-none text-white">
                72<span className="ml-0.5 text-[9px] text-[#8fd6a1]">%</span>
              </p>
            </div>
            <div>
              <p className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/55">Température</p>
              <p className="mt-1 text-[18px] font-semibold leading-none text-white">
                24,2<span className="ml-0.5 text-[9px] text-[#8fd6a1]">°C</span>
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-end gap-1">
            {[38, 55, 42, 68, 61, 74, 58, 80, 66, 72, 60, 76].map((value, index) => (
              <span
                key={index}
                className="flex-1 rounded-sm bg-[#8fd6a1]"
                style={{ height: `${Math.round(value / 4)}px`, opacity: 0.35 + index * 0.05 }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-lg border border-white/25 bg-[#0f2318]/60 p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[7px] uppercase tracking-[0.16em] text-white/55">Sol</p>
            <span className="h-1.5 w-1.5 rounded-full bg-[#8fd6a1]" />
          </div>
          <p className="text-[16px] font-semibold leading-none text-white">
            38<span className="ml-0.5 text-[8px] text-[#8fd6a1]">%</span>
          </p>
          <p className="mt-2 font-mono text-[6.5px] uppercase leading-relaxed tracking-[0.12em] text-white/50">
            Arduino · capteur DHT22
          </p>
        </div>
      </div>
    </div>
  )
}
