export default function RagCover() {
  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[#0e1117] text-[#fafafa]">
      <div className="flex w-[30%] shrink-0 flex-col border-r border-white/10 bg-[#161a22] p-3">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold">
          <span aria-hidden="true">🪶</span> Muse
        </p>
        <p className="mt-2 font-mono text-[6.5px] uppercase tracking-[0.16em] text-white/40">À propos</p>
        <p className="mt-1 text-[7px] leading-relaxed text-white/60">
          Chatbot RAG : recherche sémantique dans des PDF + LLM.
        </p>
        <p className="mt-2 text-[6.5px] text-white/40">Modèle :</p>
        <code className="mt-1 w-fit rounded bg-white/10 px-1.5 py-0.5 font-mono text-[6px] text-[#9db9d2]">
          gemini-3.5-flash-lite
        </code>
        <div className="mt-2 flex items-center justify-between text-[6.5px] text-white/40">
          <span>Extraits en base :</span>
          <strong className="text-white/80">4</strong>
        </div>
        <button className="mt-2 w-full rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 text-left text-[6.5px] text-white/70">
          🗑️ Nouvelle conversation
        </button>
        <div className="my-2 h-px bg-white/10" />
        <p className="font-mono text-[6.5px] uppercase tracking-[0.14em] text-white/40">Exemples</p>
        <p className="mt-1 text-[6.5px] leading-relaxed text-white/55">• Quels poèmes parlent de l'ennui ?</p>
        <p className="mt-0.5 text-[6.5px] leading-relaxed text-white/55">• Que dit le carnet sur le personnage principal ?</p>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-2 font-mono text-[6px] uppercase tracking-[0.18em] text-white/35">
          <span>Chat</span>
          <span>4 extraits · PDF</span>
        </div>

        <div className="flex flex-1 flex-col gap-2 px-3 py-3">
          <div>
            <p className="text-[13px] font-semibold leading-none">
              <span aria-hidden="true">🪶</span> Muse
            </p>
            <p className="mt-1 text-[6.5px] text-white/50">
              Pose des questions à mes documents. Je réponds uniquement à partir d'eux.
            </p>
          </div>

          <div className="ml-auto max-w-[82%] rounded-xl rounded-br-sm bg-[#262b36] px-2.5 py-1.5 text-[7px] leading-relaxed text-white/85">
            Quels poèmes parlent de l'ennui ?
          </div>

          <div className="max-w-[90%] rounded-xl rounded-bl-sm border border-white/10 bg-[#1a1f28] px-2.5 py-1.5">
            <p className="text-[7px] leading-relaxed text-white/80">
              Trois poèmes évoquent l'ennui : « Spleen », « Le guetteur » et « Nuit blanche ».
              Le premier le rattache à la pluie, les deux autres au silence de la ville.
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {["Spleen — p. 12", "Nuit blanche — p. 47"].map((source) => (
                <span key={source} className="rounded border border-[#9db9d2]/25 bg-[#9db9d2]/10 px-1.5 py-0.5 font-mono text-[5.5px] text-[#9db9d2]">
                  {source}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="m-3 mt-0 flex items-center gap-2 rounded-lg border border-white/15 bg-[#161a22] px-2.5 py-2">
          <p className="flex-1 text-[7px] text-white/45">Pose ta question…</p>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#9db9d2] text-[#0e1117]">
            <svg width="7" height="7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 12h15m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <p className="pb-1.5 text-center font-mono text-[5px] uppercase tracking-[0.2em] text-white/25">Streamlit · RAG · Gemini</p>
      </div>
    </div>
  )
}
