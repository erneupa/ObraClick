import s from "./landing.module.css";

// Un edificio a medio hacer: cada planta es uno de los hitos que la app crea en cada obra.
const plantas = [
  { y: 92, nombre: "Acabados", estado: "falta" },
  { y: 176, nombre: "Instalaciones", estado: "falta" },
  { y: 260, nombre: "Cerramientos", estado: "curso" },
  { y: 344, nombre: "Estructura", estado: "hecho" },
  { y: 428, nombre: "Cimentación", estado: "hecho" },
];

export default function Edificio() {
  const ladrillos = Array.from({ length: 5 }, (_, f) => Array.from({ length: 5 - (f > 2 ? f - 2 : 0) }, (_, c) => (
    <rect key={`${f}-${c}`} x={248 + c * 30 + (f % 2) * 8} y={328 - f * 13} width="27" height="10" />
  )));
  return (
    <svg className={s.edificio} viewBox="0 0 640 540" role="img" aria-label="Edificio en construcción. Cimentación y estructura terminadas, cerramientos en curso, instalaciones y acabados pendientes.">
      <circle cx="96" cy="112" r="44" fill="#ffc91f" />
      <path d="M-2000 428h4640v112H-2000z" fill="#b5532c" /><path d="M-2000 428h4640v14H-2000z" fill="#e4814f" />
      {/* Grúa */}
      <g fill="none" stroke="#ffc91f" strokeWidth="6" strokeLinejoin="round">
        <path d="M560 428V40M588 428V40M560 40h28M560 40L574 8l14 32M226 40h392v18H226zM574 8L300 40M574 8l44 32" />
        <path strokeWidth="3.5" d={Array.from({ length: 13 }, (_, i) => `M560 ${428 - i * 29}l28-29`).join("") + Array.from({ length: 17 }, (_, i) => `M${226 + i * 20} 58l10-18 10 18`).join("")} />
      </g>
      <path d="M596 58h26v32h-26z" fill="#0b1c5c" />
      <g className={s.carga}><path d="M300 58v42" stroke="#fff" strokeWidth="3" /><path d="M300 100l-34 22h68z" fill="none" stroke="#fff" strokeWidth="3" /><path d="M260 122h80v12h-80z" fill="#e4572e" /></g>
      {/* Cimentación */}
      <path d="M222 428h286v44H222z" fill="#c9ced8" /><path d="M240 472h40v38h-40zM345 472h40v38h-40zM450 472h40v38h-40z" fill="#9aa2b3" />
      {/* Estructura terminada */}
      <path d="M232 344h266v84H232z" fill="#fff" /><path d="M430 344h68v84h-68z" fill="#d5ddf8" />
      <g fill="#1747e0"><path d="M252 364h44v36h-44zM316 364h44v36h-44z" /><path d="M448 364h34v36h-34z" /></g><path d="M378 368h36v60h-36z" fill="#0b1c5c" />
      {/* Planta en curso */}
      <path d="M222 332h286v12H222z" fill="#c9ced8" /><path d="M232 260h12v72h-12zM360 260h12v72h-12zM486 260h12v72h-12z" fill="#dfe3ec" /><g fill="#e4572e">{ladrillos}</g>
      <g stroke="#ffc91f" strokeWidth="4"><path d="M392 344v-98M446 344v-98M512 428V246M384 300h134M384 256h134" /></g>
      {/* Albañil */}
      <g><circle cx="420" cy="268" r="9" fill="#e9b48c" /><path d="M409 266a11 11 0 0 1 22 0z" fill="#fff" /><path d="M409 279h22l3 25h-28z" fill="#ff7a1a" /><path d="M407 290h26v4h-26z" fill="#fff" /><path d="M409 283l-22 10" stroke="#ff7a1a" strokeWidth="7" strokeLinecap="round" /><path d="M376 288h14v9h-14z" fill="#e4572e" /></g>
      {/* Lo que falta */}
      <path d="M222 248h286v12H222z" fill="#c9ced8" /><g fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="9 8" opacity=".75"><path d="M232 248V166h266v82M232 166L365 92l133 74M365 166v82" /></g>
      {plantas.map((p) => (
        <g key={p.nombre} className={s.rotulo}>
          <path d={`M194 ${p.y + 36}h30`} stroke="#fff" strokeWidth="2.5" />
          <rect x="14" y={p.y + 16} width="180" height="40" rx="5" fill={p.estado === "hecho" ? "#fff" : p.estado === "curso" ? "#ffc91f" : "#0b1c5c"} />
          <text x="50" y={p.y + 43} style={{ fill: p.estado === "falta" ? "#fff" : "#0b1c5c" }}>{p.nombre}</text>
          {p.estado === "hecho" ? <path d={`M24 ${p.y + 36}l6 7 11-14`} fill="none" stroke="#1747e0" strokeWidth="4" /> : <circle cx="33" cy={p.y + 36} r="7" fill={p.estado === "curso" ? "#0b1c5c" : "none"} stroke={p.estado === "curso" ? "#0b1c5c" : "#fff"} strokeWidth="2.5" />}
        </g>
      ))}
    </svg>
  );
}
