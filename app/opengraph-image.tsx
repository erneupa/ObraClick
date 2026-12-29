import { ImageResponse } from "next/og";

export const alt = "CertiObra: controla tus obras desde el móvil";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const plantas = [
  ["Instalaciones", "#0b1c5c", "#fff"],
  ["Cerramientos", "#ffc91f", "#0b1330"],
  ["Estructura", "#fff", "#0b1330"],
  ["Cimentación", "#fff", "#0b1330"],
];

export default async function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#1747e0", color: "#fff", padding: "64px", alignItems: "center", justifyContent: "space-between", borderBottom: "28px solid #d9481f" }}>
        <div style={{ display: "flex", flexDirection: "column", width: "640px" }}>
          <div style={{ fontSize: 40, fontWeight: 700 }}>CertiObra</div>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, marginTop: 28 }}>Controla tus obras desde el móvil</div>
          <div style={{ fontSize: 32, lineHeight: 1.35, marginTop: 28 }}>Partes con foto y firma, hitos, gastos e incidencias.</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14, width: "360px" }}>
          {plantas.map(([t, fondo, tinta]) => (
            <div key={t} style={{ display: "flex", alignItems: "center", height: 92, padding: "0 28px", background: fondo, color: tinta, fontSize: 34, fontWeight: 700, borderRadius: 6 }}>{t}</div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
