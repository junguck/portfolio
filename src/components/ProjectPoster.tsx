import type { Project } from "../data"

type Props = Pick<Project, "variant" | "accent">

const frame = "relative h-full w-full overflow-hidden bg-[#0b121b]"

export default function ProjectPoster({ variant, accent }: Props) {
  return (
    <div className={frame}>
      <svg className="absolute inset-0 h-full w-full opacity-[0.14]" aria-hidden="true">
        <defs>
          <pattern id={`grid-${variant}`} width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M34 0H0V34" stroke="#ffffff" strokeWidth="0.6" fill="none" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${variant})`} />
      </svg>
      <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border border-white/10" />
      <div className="absolute -bottom-16 -left-12 h-44 w-44 rounded-full border border-white/10" />

      <svg viewBox="0 0 400 250" className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {variant === "convexa" && (
          <g>
            <rect x="38" y="40" width="128" height="182" rx="18" fill="#101a25" stroke="#ffffff1a" />
            <rect x="50" y="54" width="104" height="52" rx="10" fill={accent} fillOpacity="0.12" stroke={accent} strokeOpacity="0.3" />
            <circle cx="66" cy="72" r="8" fill={accent} opacity="0.7" />
            <rect x="82" y="66" width="54" height="4" rx="2" fill="#ffffff33" />
            <rect x="82" y="76" width="38" height="4" rx="2" fill="#ffffff1f" />
            {[0, 1, 2].map((row) => (
              <g key={row}>
                <rect x="50" y={118 + row * 30} width="104" height="22" rx="6" fill="#ffffff08" />
                <rect x="58" y={126 + row * 30} width={48 + row * 8} height="4" rx="2" fill="#ffffff2e" />
              </g>
            ))}
            <rect x="186" y="40" width="176" height="104" rx="14" fill="#101a25" stroke="#ffffff1a" />
            <rect x="200" y="56" width="66" height="5" rx="2.5" fill={accent} opacity="0.85" />
            <rect x="200" y="72" width="146" height="52" rx="8" fill="#ffffff06" />
            <path d="M212 112 236 88l18 14 22-24 20 22" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
            <rect x="186" y="156" width="82" height="66" rx="12" fill="#101a25" stroke="#ffffff14" />
            <rect x="280" y="156" width="82" height="66" rx="12" fill={accent} fillOpacity="0.12" stroke={accent} strokeOpacity="0.28" />
            <circle cx="227" cy="184" r="12" stroke={accent} strokeOpacity="0.7" />
            <rect x="196" y="204" width="48" height="4" rx="2" fill="#ffffff22" />
            <rect x="292" y="176" width="44" height="4" rx="2" fill="#ffffff33" />
            <rect x="292" y="188" width="58" height="4" rx="2" fill="#ffffff1f" />
            <rect x="292" y="200" width="34" height="4" rx="2" fill="#ffffff1f" />
            <text x="320" y="228" textAnchor="middle" fill="#ffffff55" fontSize="8" fontFamily="monospace" letterSpacing="2">
              CAMPUS OS
            </text>
          </g>
        )}

        {variant === "frameart" && (
          <g>
            <g>
              <rect x="48" y="58" width="94" height="120" rx="4" fill="#131d29" stroke="#ffffff1f" transform="rotate(-6 95 118)" />
              <circle cx="95" cy="104" r="24" fill={accent} fillOpacity="0.18" stroke={accent} strokeOpacity="0.5" transform="rotate(-6 95 118)" />
              <path d="M72 158c14-26 34-26 46 0" stroke={accent} strokeOpacity="0.45" transform="rotate(-6 95 118)" />
            </g>
            <rect x="152" y="44" width="112" height="150" rx="4" fill="#16202c" stroke="#ffffff26" />
            <rect x="162" y="54" width="92" height="96" fill={accent} fillOpacity="0.1" />
            <path d="M170 140c18-42 40-52 76-18M170 150h76" stroke={accent} strokeOpacity="0.65" strokeWidth="1.4" />
            <circle cx="236" cy="78" r="12" fill={accent} opacity="0.55" />
            <rect x="162" y="160" width="52" height="5" rx="2.5" fill="#ffffff40" />
            <rect x="162" y="171" width="34" height="4" rx="2" fill="#ffffff22" />
            <g transform="rotate(5 320 126)">
              <rect x="276" y="62" width="82" height="120" rx="4" fill="#111b26" stroke="#ffffff1f" />
              <path d="M286 164c6-38 26-62 62-48" stroke="#ffffff2e" strokeWidth="1.2" />
              <rect x="290" y="76" width="54" height="60" fill={accent} fillOpacity="0.06" />
              <circle cx="317" cy="106" r="17" stroke={accent} strokeOpacity="0.6" />
            </g>
            <path d="M40 206h320M40 200v12M360 200v12" stroke="#ffffff1a" />
            <text x="200" y="228" textAnchor="middle" fill="#ffffff55" fontSize="8" fontFamily="monospace" letterSpacing="3">
              GALERIE — 1 284 ŒUVRES
            </text>
            <g>
              <animateTransform attributeName="transform" type="rotate" from="0 200 125" to="360 200 125" dur="60s" repeatCount="indefinite" />
              <circle cx="200" cy="125" r="150" stroke={accent} strokeOpacity="0.14" strokeDasharray="1 12" />
            </g>
          </g>
        )}

        {variant === "projetm" && (
          <g>
            <rect x="46" y="38" width="308" height="122" rx="12" fill="#101a25" stroke="#ffffff1f" />
            <rect x="58" y="52" width="284" height="30" rx="8" fill="#ffffff08" stroke="#ffffff14" />
            <text x="70" y="72" fill="#f4f4f2" fontSize="12" fontFamily="monospace">
              le moteur propose
            </text>
            <rect x="186" y="61" width="1.5" height="13" fill={accent} />
            <text x="318" y="72" fill={accent} fontSize="9" fontFamily="monospace">
              ↵
            </text>
            {["moteur", "morceau", "modèle"].map((word, row) => (
              <g key={word}>
                <rect x="58" y={90 + row * 22} width="284" height="18" rx="5" fill={row === 0 ? accent : "#ffffff"} fillOpacity={row === 0 ? 0.16 : 0.03} />
                <text x="70" y={103 + row * 22} fill={row === 0 ? accent : "#ffffff70"} fontSize="10" fontFamily="monospace">
                  {word}
                </text>
                <text x="326" y={103 + row * 22} textAnchor="end" fill="#ffffff40" fontSize="7" fontFamily="monospace">
                  0.{92 - row * 17}
                </text>
              </g>
            ))}
            <g>
              <animateTransform attributeName="transform" type="translate" values="0 0; 0 -7; 0 0" dur="6s" repeatCount="indefinite" />
              <rect x="58" y="170" width="60" height="34" rx="7" fill="#ffffff08" stroke="#ffffff14" />
              <rect x="126" y="170" width="60" height="34" rx="7" fill="#ffffff08" stroke="#ffffff14" />
              <rect x="194" y="170" width="60" height="34" rx="7" fill="#ffffff08" stroke="#ffffff14" />
              <rect x="262" y="170" width="92" height="34" rx="7" fill={accent} fillOpacity="0.12" stroke={accent} strokeOpacity="0.3" />
              <text x="304" y="191" textAnchor="middle" fill={accent} fontSize="9" fontFamily="monospace" letterSpacing="1.5">
                GÉNÉRER
              </text>
            </g>
            {[0, 1, 2, 3, 4, 5, 6].map((dot) => (
              <circle key={dot} cx={70 + dot * 44} cy="222" r="1.8" fill={accent} opacity={0.2 + dot * 0.1} />
            ))}
          </g>
        )}

        {variant === "raycast" && (
          <g>
            <rect x="42" y="38" width="316" height="176" rx="8" fill="#0d1621" stroke="#ffffff14" />
            <g stroke={accent} strokeOpacity="0.35" strokeWidth="1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((ray) => {
                const angle = (ray / 12) * Math.PI * 2
                return (
                  <line
                    key={ray}
                    x1="94"
                    y1="126"
                    x2={94 + Math.cos(angle) * 150}
                    y2={126 + Math.sin(angle) * 92}
                  />
                )
              })}
            </g>
            <rect x="236" y="62" width="14" height="78" fill="#ffffff1f" />
            <rect x="262" y="104" width="62" height="14" fill="#ffffff1f" />
            <rect x="196" y="160" width="106" height="14" fill="#ffffff1f" />
            <circle cx="94" cy="126" r="10" fill="#0d1621" stroke={accent} />
            <circle cx="94" cy="126" r="4" fill={accent} />
            <g fill={accent} opacity="0.9">
              <circle cx="211" cy="78" r="2" />
              <circle cx="250" cy="98" r="2" />
              <circle cx="296" cy="140" r="2" />
              <circle cx="160" cy="172" r="2" />
            </g>
            <text x="200" y="234" textAnchor="middle" fill="#ffffff55" fontSize="8" fontFamily="monospace" letterSpacing="2">
              SDL3 — 2D RAY CASTING
            </text>
          </g>
        )}

        {variant === "sdlui" && (
          <g>
            <rect x="40" y="40" width="220" height="150" rx="8" fill="#101a25" stroke="#ffffff1f" />
            <rect x="40" y="40" width="220" height="20" rx="8" fill="#ffffff08" />
            <circle cx="53" cy="50" r="2.5" fill={accent} />
            <circle cx="62" cy="50" r="2.5" fill="#ffffff33" />
            <circle cx="71" cy="50" r="2.5" fill="#ffffff22" />
            <rect x="52" y="72" width="78" height="52" rx="6" fill="#ffffff06" stroke="#ffffff14" />
            <rect x="60" y="82" width="36" height="5" rx="2.5" fill="#ffffff40" />
            <rect x="60" y="94" width="58" height="4" rx="2" fill="#ffffff1f" />
            <rect x="60" y="104" width="44" height="4" rx="2" fill="#ffffff1f" />
            <rect x="60" y="114" width="26" height="4" rx="2" fill={accent} opacity="0.8" />
            <rect x="140" y="72" width="46" height="52" rx="6" fill={accent} fillOpacity="0.12" stroke={accent} strokeOpacity="0.3" />
            <rect x="194" y="72" width="54" height="52" rx="6" fill="#ffffff06" stroke="#ffffff14" />
            <rect x="52" y="134" width="230" height="6" rx="3" fill="#ffffff14" />
            <rect x="52" y="134" width="132" height="6" rx="3" fill={accent} fillOpacity="0.7" />
            <circle cx="184" cy="137" r="6" fill="#0b121b" stroke={accent} />
            <rect x="52" y="154" width="64" height="22" rx="4" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.28" />
            <text x="84" y="168" textAnchor="middle" fill={accent} fontSize="7.5" fontFamily="monospace" letterSpacing="1">
              WIDGET
            </text>
            <rect x="124" y="154" width="64" height="22" rx="4" fill="#ffffff08" stroke="#ffffff14" />
            <text x="156" y="168" textAnchor="middle" fill="#ffffff66" fontSize="7.5" fontFamily="monospace" letterSpacing="1">
              SIGNAL
            </text>
            <rect x="274" y="56" width="82" height="134" rx="8" fill="#101a25" stroke="#ffffff14" />
            {[0, 1, 2, 3, 4].map((row) => (
              <g key={row}>
                <rect x="286" y={70 + row * 22} width={row === 1 ? 58 : 42} height="4" rx="2" fill={row === 1 ? accent : "#ffffff2e"} />
                <rect x="286" y={79 + row * 22} width="18" height="6" rx="3" fill="#ffffff12" />
                <rect x="286" y={79 + row * 22} width={row === 1 ? 14 : 8} height="6" rx="3" fill={accent} opacity="0.7" />
              </g>
            ))}
          </g>
        )}

        {variant === "lemba" && (
          <g>
            <rect x="38" y="36" width="324" height="180" rx="6" fill="#0f1822" stroke="#ffffff14" />
            <text x="54" y="62" fill="#f4f4f2" fontSize="15" fontFamily="Georgia, serif" letterSpacing="3">
              LEMBA
            </text>
            <text x="346" y="62" textAnchor="end" fill="#ffffff55" fontSize="7" fontFamily="monospace" letterSpacing="2">
              MENU — RÉSERVATION
            </text>
            <line x1="54" y1="70" x2="346" y2="70" stroke="#ffffff1a" />
            <circle cx="112" cy="132" r="46" stroke={accent} strokeOpacity="0.45" />
            <circle cx="112" cy="132" r="33" fill={accent} fillOpacity="0.1" stroke={accent} strokeOpacity="0.3" />
            <circle cx="112" cy="132" r="16" fill={accent} fillOpacity="0.18" />
            <path d="M112 86v-12M112 190v-12M66 132H54M170 132h-12" stroke={accent} strokeOpacity="0.4" />
            {["Ndolé", "Poulet DG", "Poisson braisé", "Jus de bissap"].map((dish, row) => (
              <g key={dish}>
                <text x="184" y={92 + row * 24} fill={row === 0 ? accent : "#ffffffb0"} fontSize="10" fontFamily="Georgia, serif">
                  {dish}
                </text>
                <line x1="184" y1={98 + row * 24} x2="326" y2={98 + row * 24} stroke="#ffffff12" strokeDasharray="2 4" />
                <text x="326" y={92 + row * 24} textAnchor="end" fill="#ffffff55" fontSize="8" fontFamily="monospace">
                  {2500 + row * 500} F
                </text>
              </g>
            ))}
            <rect x="184" y="186" width="76" height="18" rx="9" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.3" />
            <text x="222" y="198" textAnchor="middle" fill={accent} fontSize="7" fontFamily="monospace" letterSpacing="1.4">
              RÉSERVER
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}
