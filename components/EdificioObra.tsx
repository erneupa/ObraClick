type Hito = { completed: boolean };

/** Una planta por hito: blanca si está hecho, amarilla si toca ahora, en línea de puntos si falta. */
export default function EdificioObra({ hitos }: { hitos: Hito[] }) {
  const total = hitos.length;
  const hechos = hitos.filter((h) => h.completed).length;
  const plantas = Math.min(Math.max(total, 1), 8);
  const llenas = total ? Math.floor((hechos / total) * plantas) : 0;
  const alto = 96 / plantas;
  return (
    <svg viewBox="0 0 118 138" role="img" aria-label={`${hechos} de ${total} hitos terminados`}>
      <path d="M0 122h118v16H0z" fill="#b5532c" /><path d="M0 122h118v3H0z" fill="#e4814f" />
      {Array.from({ length: plantas }, (_, i) => {
        const y = 122 - (i + 1) * alto;
        const hecha = i < llenas, ahora = i === llenas && hechos < total;
        return (
          <g key={i}>
            <rect x="30" y={y + 1.5} width="58" height={alto - 3} rx="1" fill={hecha ? "#fff" : ahora ? "#ffc91f" : "none"} stroke={hecha || ahora ? "none" : "#fff"} strokeOpacity=".7" strokeWidth="1.3" strokeDasharray="4 3" />
            {hecha && [38, 54, 70].map((x) => <rect key={x} x={x} y={y + alto * 0.28} width="10" height={alto * 0.44} fill="#1747e0" />)}
          </g>
        );
      })}
      {total > 0 && hechos === total && <path d="M24 26l35-17 35 17z" fill="#ff6a48" />}
    </svg>
  );
}
