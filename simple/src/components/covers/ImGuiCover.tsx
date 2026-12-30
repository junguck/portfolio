type Props = { project: "raycast" | "sdlui" }

function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`border border-[#5c5c5c] bg-[#262626] ${className}`}>
      <div className="flex items-center gap-1 border-b border-[#5c5c5c] bg-[#3a3a3a] px-1.5 py-[3px]">
        <span className="h-1.5 w-1.5 border border-[#8a8a8a] bg-[#2a2a2a]" />
        <p className="text-[6px] leading-none text-[#e6e6e6]">{title}</p>
      </div>
      <div className="p-1.5">{children}</div>
    </div>
  )
}

function Slider({ label, value }: { label: string; value: number }) {
  return (
    <div className="mb-1">
      <div className="flex items-center justify-between text-[5.5px] text-[#d0d0d0]">
        <span>{label}</span>
        <span className="border border-[#5c5c5c] bg-[#1c1c1c] px-1 text-[#e8c07a]">{value}</span>
      </div>
      <div className="mt-[2px] h-[5px] border border-[#4c4c4c] bg-[#313131]">
        <div className="h-full bg-[#5b7fa6]" style={{ width: `${value}%` }}>
          <div className="ml-auto h-full w-[3px] bg-[#8fb4d8]" />
        </div>
      </div>
    </div>
  )
}

export default function ImGuiCover({ project }: Props) {
  const rays = project === "raycast"

  return (
    <div className="h-full w-full overflow-hidden bg-[#141414] p-2 font-mono text-[#e0e0e0]">
      <div className="flex h-full flex-col border border-[#6a6a6a] bg-[#202020]">
        <div className="flex items-center justify-between border-b border-[#6a6a6a] bg-[#3d3d3d] px-2 py-[3px]">
          <p className="text-[6.5px] leading-none">
            {rays ? "RayCast 2D — Debug" : "SDL-UI — Widget demo"}
          </p>
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 border border-[#8a8a8a] bg-[#2a2a2a]" />
            <span className="h-1.5 w-1.5 border border-[#8a8a8a] bg-[#2a2a2a]" />
            <span className="h-1.5 w-1.5 border border-[#8a8a8a] bg-[#2a2a2a]" />
          </div>
        </div>

        <div className="flex gap-1 border-b border-[#5c5c5c] bg-[#333] px-1 py-[2px] text-[5.5px] text-[#cfcfcf]">
          {["File", "Edit", "View", "Options", "Help"].map((item) => (
            <span key={item} className="px-1 hover:bg-[#4a4a4a]">{item}</span>
          ))}
          <span className="ml-auto text-[#8a8a8a]">{rays ? "SDL3 · 60 FPS" : "SDL3 · 24 widgets"}</span>
        </div>

        <div className={`grid flex-1 gap-1 p-1 ${rays ? "grid-cols-[1.55fr_1fr]" : "grid-cols-[1fr_1.1fr]"}`}>
          {rays ? (
            <Panel title="Viewport##ray" className="min-h-0">
              <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
                <rect width="200" height="120" fill="#151515" />
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((line) => (
                  <g key={line}>
                    <line x1={line * 22} y1="0" x2={line * 22} y2="120" stroke="#2b2b2b" strokeWidth="0.6" />
                    <line x1="0" y1={line * 13} x2="200" y2={line * 13} stroke="#2b2b2b" strokeWidth="0.6" />
                  </g>
                ))}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((ray) => {
                  const angle = (ray / 16) * Math.PI * 2
                  return (
                    <line key={ray} x1="52" y1="64" x2={52 + Math.cos(angle) * 120} y2={64 + Math.sin(angle) * 76} stroke="#5b7fa6" strokeWidth="0.8" opacity="0.85" />
                  )
                })}
                <rect x="118" y="30" width="8" height="42" fill="#8a8a8a" />
                <rect x="126" y="64" width="30" height="8" fill="#8a8a8a" />
                <rect x="96" y="88" width="46" height="8" fill="#8a8a8a" />
                <rect x="50" y="62" width="4" height="4" fill="#e8c07a" />
                <text x="6" y="12" fill="#7f7f7f" fontSize="5">240 rays · 1.8 ms</text>
              </svg>
            </Panel>
          ) : (
            <Panel title="Widgets##list" className="min-h-0">
              <div className="space-y-1">
                <div className="inline-block w-full border border-[#7c7c7c] bg-[#4a4a4a] px-2 py-[3px] text-center text-[5.5px] text-white shadow-[inset_1px_1px_0_#8a8a8a,inset_-1px_-1px_0_#2c2c2c]">
                  Créer une fenêtre
                </div>
                <Slider label="Opacité" value={72} />
                <Slider label="Arrondi" value={18} />
                <div className="flex items-center gap-1 text-[5.5px]">
                  <span className="flex h-2.5 w-2.5 items-center justify-center border border-[#7c7c7c] bg-[#1c1c1c] text-[#8fd6a1]">✓</span>
                  <span>Activer le thème sombre</span>
                </div>
                <div className="flex items-center justify-between border border-[#5c5c5c] bg-[#1c1c1c] px-1.5 py-[2px] text-[5.5px] text-[#cfcfcf]">
                  <span>Police — sans-serif</span>
                  <span className="text-[#8a8a8a]">▾</span>
                </div>
              </div>
            </Panel>
          )}

          <div className="grid min-h-0 grid-rows-2 gap-1">
            <Panel title={rays ? "Inspector" : "Propriétés"}>
              {rays ? (
                <>
                  <Slider label="FOV" value={66} />
                  <Slider label="Portée" value={84} />
                  <div className="mt-1 flex items-center gap-1 text-[5.5px]">
                    <span className="flex h-2.5 w-2.5 items-center justify-center border border-[#7c7c7c] bg-[#1c1c1c] text-[#8fd6a1]">✓</span>
                    <span>Afficher les rayons</span>
                  </div>
                </>
              ) : (
                <div className="space-y-[3px] text-[5.5px] text-[#cfcfcf]">
                  <div className="flex justify-between"><span>Position</span><span className="text-[#e8c07a]">24, 128</span></div>
                  <div className="flex justify-between"><span>Taille</span><span className="text-[#e8c07a]">320 × 180</span></div>
                  <div className="flex justify-between"><span>Ancrage</span><span className="text-[#8fb4d8]">gauche</span></div>
                  <div className="flex justify-between"><span>Visibilité</span><span className="text-[#8fd6a1]">visible</span></div>
                  <div className="mt-1 h-[4px] border border-[#4c4c4c] bg-[#313131]">
                    <div className="h-full w-[68%] bg-[#5b7fa6]" />
                  </div>
                </div>
              )}
            </Panel>

            <Panel title={rays ? "Performance" : "Hiérarchie"}>
              {rays ? (
                <div>
                  <svg viewBox="0 0 100 34" preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
                    <polyline points="0,28 10,22 20,25 30,14 40,18 50,9 60,16 70,11 80,15 90,7 100,12" fill="none" stroke="#8fd6a1" strokeWidth="1" />
                  </svg>
                  <div className="flex justify-between text-[5px] text-[#9a9a9a]">
                    <span>16.6 ms</span>
                    <span>60.2 FPS</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-[2px] text-[5.5px] text-[#cfcfcf]">
                  {["Fenêtre principale", "  Panneau widgets", "  Panneau propriétés", "  Curseur", "  Bouton créer"].map((node, index) => (
                    <div key={node} className={`${index === 0 ? "text-[#8fb4d8]" : ""} whitespace-pre`}>{node}</div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#5c5c5c] bg-[#2c2c2c] px-2 py-[2px] text-[5px] text-[#9a9a9a]">
          <span>{rays ? "renderer: SDL3 · raycaster" : "sdl-ui v0.4.2"}</span>
          <span>{rays ? "tile 32 px" : "16 composants"}</span>
        </div>
      </div>
    </div>
  )
}
