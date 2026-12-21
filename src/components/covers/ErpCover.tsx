export default function ErpCover() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f4efe6]">
      <svg viewBox="0 0 480 260" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label="Interface ERP YK LOTRANS">
        <rect width="480" height="260" fill="#f4efe6" />
        <circle cx="430" cy="30" r="80" fill="#eadfd0" />
        <path d="M0 214c90-26 168 10 262 0s140-28 218-8v54H0Z" fill="#efe6d9" />
        <rect x="368" y="178" width="94" height="66" rx="6" fill="#e2d3c0" transform="rotate(-8 415 211)" />

        <g>
          <rect x="34" y="26" width="412" height="208" rx="12" fill="#fffdfa" stroke="#e0d6c7" />
          <rect x="34" y="26" width="412" height="34" rx="12" fill="#6b4a32" />
          <rect x="34" y="46" width="412" height="14" fill="#6b4a32" />
          <rect x="48" y="37" width="9" height="12" rx="2" fill="#f4efe6" />
          <text x="64" y="46" fill="#f8f3ea" fontSize="7" fontFamily="Arial, sans-serif" fontWeight="700" letterSpacing="1.6">YK LOTRANS</text>
          <text x="430" y="45" textAnchor="end" fill="#f8f3ea" fontSize="5" fontFamily="monospace" opacity="0.75">ERP · ADMINISTRATION</text>

          <rect x="34" y="60" width="74" height="174" fill="#faf4ea" />
          <g fontSize="5.4" fontFamily="Arial, sans-serif">
            {["Tableau de bord", "Factures", "Devis", "Bons de commande", "Clients", "Caméras"].map((item, index) => (
              <g key={item}>
                <rect x="42" y={74 + index * 22} width="58" height="15" rx="4" fill={index === 1 ? "#6b4a32" : "none"} />
                <circle cx="49" cy={81.5 + index * 22} r="1.8" fill={index === 1 ? "#f4efe6" : "#b9a690"} />
                <text x="56" y={84 + index * 22} fill={index === 1 ? "#f8f3ea" : "#8a715a"}>{item}</text>
              </g>
            ))}
          </g>

          <text x="120" y="80" fill="#6b4a32" fontSize="5" fontFamily="monospace" letterSpacing="1.2">FACTURATION — MARS 2026</text>
          <text x="120" y="98" fill="#2a211a" fontSize="15" fontFamily="Georgia, serif" fontWeight="700">Factures</text>
          <text x="120" y="111" fill="#a08b76" fontSize="5.4" fontFamily="Arial, sans-serif">Centralisation des documents de l'entreprise</text>

          <rect x="300" y="70" width="60" height="36" rx="6" fill="#f7f1e8" stroke="#e6dac9" />
          <text x="308" y="81" fill="#a08b76" fontSize="4.6" fontFamily="monospace">TOTAL TTC</text>
          <text x="308" y="97" fill="#6b4a32" fontSize="12" fontFamily="Arial, sans-serif" fontWeight="700">12,4 M</text>
          <rect x="368" y="70" width="66" height="36" rx="6" fill="#6b4a32" />
          <text x="376" y="81" fill="#e6d3bd" fontSize="4.6" fontFamily="monospace">EN ATTENTE</text>
          <text x="376" y="97" fill="#fffdfa" fontSize="12" fontFamily="Arial, sans-serif" fontWeight="700">04</text>

          <g fontFamily="Arial, sans-serif">
            <rect x="120" y="126" width="314" height="16" rx="4" fill="#f3ebdf" />
            {["N°", "CLIENT", "DATE", "MONTANT", "ÉTAT"].map((col, index) => (
              <text key={col} x={[128, 168, 268, 336, 392][index]} y="137" fill="#9d8872" fontSize="4.6" fontFamily="monospace">{col}</text>
            ))}
            {[
              ["FA-1024", "Transports Nkolbisson", "12 mars", "1 850 000", "Payée"],
              ["FA-1025", "BTP Mbalmayo", "14 mars", "3 200 000", "Envoyée"],
              ["FA-1026", "Agro Douala", "18 mars", "860 000", "Brouillon"],
              ["FA-1027", "Logistique Bertoua", "22 mars", "2 410 000", "Payée"],
            ].map((row, index) => (
              <g key={row[0]}>
                <rect x="120" y={148 + index * 17} width="314" height="17" fill={index % 2 === 0 ? "#fffdfa" : "#faf5ec"} />
                <text x="128" y={159 + index * 17} fill="#6b4a32" fontSize="5.4" fontFamily="monospace">{row[0]}</text>
                <text x="168" y={159 + index * 17} fill="#3a2e24" fontSize="5.4">{row[1]}</text>
                <text x="268" y={159 + index * 17} fill="#8a715a" fontSize="5.4">{row[2]}</text>
                <text x="336" y={159 + index * 17} fill="#3a2e24" fontSize="5.4">{row[3]} F</text>
                <rect x="392" y={152 + index * 17} width="34" height="9" rx="4.5" fill={index === 0 || index === 3 ? "#6b4a32" : "#efe3d3"} />
                <text x="409" y={159 + index * 17} textAnchor="middle" fill={index === 0 || index === 3 ? "#f8f3ea" : "#8a715a"} fontSize="4">{row[4]}</text>
              </g>
            ))}
          </g>

          <g>
            <rect x="120" y="222" width="314" height="1" fill="#eee3d5" />
            <text x="120" y="232" fill="#a08b76" fontSize="4.4" fontFamily="monospace">4 FACTURES · PAGE 1/3</text>
            <rect x="404" y="226" width="30" height="8" rx="4" fill="#f3ebdf" />
            <text x="419" y="232" textAnchor="middle" fill="#8a715a" fontSize="4" fontFamily="monospace">SUIVANT</text>
          </g>
        </g>
      </svg>
    </div>
  )
}
