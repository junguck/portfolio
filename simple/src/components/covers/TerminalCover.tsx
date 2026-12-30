export default function TerminalCover() {
  return (
    <div className="h-full w-full overflow-hidden bg-[#0a0c0b] p-3 font-mono text-[#d8ded8] sm:p-4">
      <div className="flex h-full flex-col overflow-hidden rounded-md border border-white/15 bg-[#0d100e]">
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#151916] px-2.5 py-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e2635a]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#e0b45c]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#79b57f]" />
          <p className="ml-2 text-[6.5px] text-white/40">projet-m — zsh — 120×32</p>
          <p className="ml-auto text-[6px] text-white/25">python 3.12</p>
        </div>

        <div className="flex-1 space-y-1 px-2.5 py-2 text-[7px] leading-relaxed">
          <p>
            <span className="text-[#8fd6a1]">junguck@enspy</span>
            <span className="text-white/40">:</span>
            <span className="text-[#9db9d2]">~/projet-m</span>
            <span className="text-white/60">$</span> python autocomplete.py --corpus poesie.txt
          </p>
          <p className="text-white/35">chargement du corpus… 12 480 phrases indexées</p>
          <p className="text-[#c9b47a]">moteur &gt; le moteur propo<span className="text-white/50">|</span></p>

          <div className="mt-1 max-w-[62%] border border-[#8fd6a1]/30 bg-[#8fd6a1]/[0.06]">
            {[
              ["moteur propose", "0.92"],
              ["moteur parcourt", "0.87"],
              ["moteur comprend", "0.81"],
              ["moteur hésite", "0.64"],
            ].map(([word, score], index) => (
              <div
                key={word}
                className={`flex items-center justify-between px-1.5 py-[2px] ${index === 0 ? "bg-[#8fd6a1]/15 text-[#8fd6a1]" : "text-white/55"}`}
              >
                <span>
                  <span className="text-white/25">{index === 0 ? "›" : " "}</span> {word}
                </span>
                <span className="text-white/30">{score}</span>
              </div>
            ))}
          </div>

          <p className="pt-1">
            <span className="text-[#8fd6a1]">junguck@enspy</span>
            <span className="text-white/40">:</span>
            <span className="text-[#9db9d2]">~/projet-m</span>
            <span className="text-white/60">$</span> <span className="inline-block h-2.5 w-1.5 animate-pulse bg-[#8fd6a1] align-middle" />
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-[#111512] px-2.5 py-1 text-[5.5px] uppercase tracking-[0.16em] text-white/30">
          <span>NLP · n-grammes</span>
          <span>0.12 s / requête</span>
          <span>UTF-8</span>
        </div>
      </div>
    </div>
  )
}
