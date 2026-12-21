type Props = { variant: string; accent: string }

export default function ProjectVisual({ variant, accent }: Props) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#111820]">
      <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#173247]" />
      <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#173247]/60" />
      <div className="absolute inset-x-0 top-0 h-px bg-white/10" />
      <svg viewBox="0 0 400 250" className="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {variant === "erp" && (
          <g>
            <rect x="34" y="34" width="332" height="182" rx="12" fill="#101014" stroke="#ffffff14" />
            <rect x="34" y="34" width="332" height="26" rx="12" fill="#ffffff08" />
            <circle cx="50" cy="47" r="3" fill={accent} opacity=".8" />
            <circle cx="62" cy="47" r="3" fill="#ffffff22" />
            <circle cx="74" cy="47" r="3" fill="#ffffff22" />
            <rect x="50" y="76" width="62" height="126" rx="8" fill="#ffffff06" />
            <rect x="58" y="88" width="40" height="5" rx="2.5" fill={accent} opacity=".75" />
            <rect x="58" y="102" width="34" height="4" rx="2" fill="#ffffff22" />
            <rect x="58" y="114" width="42" height="4" rx="2" fill="#ffffff22" />
            <rect x="58" y="126" width="28" height="4" rx="2" fill="#ffffff22" />
            <rect x="126" y="76" width="66" height="40" rx="8" fill={accent} fillOpacity="0.1" stroke={accent} strokeOpacity="0.28" />
            <rect x="204" y="76" width="66" height="40" rx="8" fill="#ffffff07" stroke="#ffffff10" />
            <rect x="282" y="76" width="66" height="40" rx="8" fill="#ffffff07" stroke="#ffffff10" />
            <rect x="136" y="88" width="30" height="6" rx="3" fill={accent} />
            <rect x="136" y="100" width="44" height="4" rx="2" fill="#ffffff2e" />
            <rect x="126" y="130" width="222" height="9" rx="4" fill="#ffffff0d" />
            {[0, 1, 2, 3].map((row) => (
              <g key={row}>
                <rect x="126" y={150 + row * 14} width="120" height="6" rx="3" fill="#ffffff1f" />
                <rect x="300" y={150 + row * 14} width="46" height="6" rx="3" fill="#ffffff14" />
              </g>
            ))}
          </g>
        )}

        {variant === "serre" && (
          <g>
            <circle cx="200" cy="126" r="64" stroke="#ffffff12" strokeWidth="12" />
            <circle
              cx="200"
              cy="126"
              r="64"
              stroke={accent}
              strokeWidth="12"
              strokeDasharray="230 402"
              strokeLinecap="round"
              transform="rotate(-90 200 126)"
            />
            <text x="200" y="122" textAnchor="middle" fill="#f2eee6" fontSize="30" fontFamily="Sora, sans-serif" fontWeight="600">
              72%
            </text>
            <text x="200" y="142" textAnchor="middle" fill="#ffffff66" fontSize="10" fontFamily="Inter, sans-serif">
              humidité
            </text>
            {[0, 1, 2, 3, 4].map((bar) => (
              <rect
                key={bar}
                x={66 + bar * 18}
                y={168 - bar * 14}
                width="8"
                height={20 + bar * 14}
                rx="4"
                fill={accent}
                opacity={0.25 + bar * 0.15}
              />
            ))}
            <path d="M288 170c22-4 36-18 42-38" stroke={accent} strokeWidth="1.6" strokeDasharray="4 5" opacity=".7" />
            <circle cx="330" cy="132" r="4" fill={accent} />
            <path d="M52 196h60M280 52h52" stroke="#ffffff1a" strokeWidth="1" />
          </g>
        )}

        {variant === "portfolio" && (
          <g>
            <ellipse cx="200" cy="130" rx="96" ry="30" stroke={accent} strokeOpacity=".55" />
            <ellipse cx="200" cy="130" rx="66" ry="20" stroke="#ffffff20" />
            <circle cx="200" cy="118" r="34" stroke={accent} strokeOpacity=".8" />
            <circle cx="200" cy="118" r="34" fill={accent} fillOpacity=".09" />
            <path d="M200 84v68M166 118h68" stroke="#ffffff14" />
            <text x="200" y="123" textAnchor="middle" fill={accent} fontSize="13" fontFamily="Sora, sans-serif" letterSpacing="2">
              3D
            </text>
            {[0, 1, 2].map((line) => (
              <g key={line}>
                <rect x="54" y={72 + line * 22} width={44 + line * 12} height="5" rx="2.5" fill="#ffffff24" />
                <rect x={306 - line * 10} y={72 + line * 22} width={40 + line * 10} height="5" rx="2.5" fill="#ffffff14" />
              </g>
            ))}
            <rect x="54" y="184" width="76" height="22" rx="11" fill={accent} fillOpacity=".14" stroke={accent} strokeOpacity=".3" />
            <rect x="66" y="192" width="52" height="5" rx="2.5" fill={accent} opacity=".9" />
          </g>
        )}

        {variant === "rag" && (
          <g>
            <rect x="52" y="58" width="120" height="150" rx="10" fill="#111117" stroke="#ffffff12" />
            <rect x="66" y="74" width="60" height="6" rx="3" fill={accent} opacity=".8" />
            {[0, 1, 2, 3, 4, 5, 6].map((line) => (
              <rect key={line} x="66" y={92 + line * 13} width={line % 3 === 0 ? 86 : 68} height="4" rx="2" fill="#ffffff22" />
            ))}
            <path d="M172 118h38" stroke={accent} strokeWidth="1.4" strokeDasharray="4 4" />
            <path d="m204 113 6 5-6 5" stroke={accent} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="212" y="82" width="134" height="58" rx="12" fill="#ffffff08" stroke="#ffffff12" />
            <rect x="226" y="96" width="96" height="5" rx="2.5" fill="#ffffff2e" />
            <rect x="226" y="108" width="74" height="5" rx="2.5" fill="#ffffff1f" />
            <rect x="226" y="120" width="86" height="5" rx="2.5" fill="#ffffff1f" />
            <rect x="212" y="150" width="118" height="44" rx="12" fill={accent} fillOpacity=".12" stroke={accent} strokeOpacity=".24" />
            <rect x="226" y="164" width="82" height="5" rx="2.5" fill={accent} opacity=".8" />
            <rect x="226" y="176" width="56" height="5" rx="2.5" fill={accent} opacity=".35" />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((dot) => (
              <circle
                key={dot}
                cx={300 + Math.cos(dot) * 26}
                cy={216 + Math.sin(dot * 1.7) * 8}
                r="2.2"
                fill={accent}
                opacity={0.25 + (dot % 4) * 0.18}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  )
}
