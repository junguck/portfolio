/** Image de secours quand la carte graphique ne répond pas : une enfilade d'arches, sans calcul. */
export default function Secours() {
  const arches = Array.from({ length: 9 }, (_, i) => i)
  return (
    <svg className="labo-secours" viewBox="0 0 800 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="640" fill="#2a0903" />
      {arches.map((i) => {
        const f = 0.74 ** i
        const l = 330 * f
        const bas = 400 + 240 * f
        const haut = 400 - 170 * f
        const teinte = ["#5c1502", "#8a2103", "#b82f05", "#ea3b06", "#ff5416", "#fe7d3b", "#fe9e5e", "#fec791", "#fff0da"][i]
        return (
          <path
            key={i}
            fill={teinte}
            d={`M${400 - l} ${bas}V${haut}A${l} ${l} 0 0 1 ${400 + l} ${haut}V${bas}Z`}
          />
        )
      })}
    </svg>
  )
}
