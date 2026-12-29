"use client";

import { useState } from "react";
import Icono from "@/components/Icono";

/** Fotos de un parte. Al tocar una se ve en grande. */
export default function Fotos({ fotos, titulo }: { fotos: string[]; titulo: string }) {
  const [ver, setVer] = useState<number | null>(null);
  if (!fotos.length) return null;
  const mover = (n: number) => setVer((v) => (v === null ? v : (v + n + fotos.length) % fotos.length));
  return (
    <>
      <div className="fotos" data-n={fotos.length}>
        {fotos.map((f, i) => (
          <button key={i} type="button" onClick={() => setVer(i)} aria-label={`Ver en grande la foto ${i + 1} de ${fotos.length}`}>
            <img src={f} alt={`${titulo}, foto ${i + 1}`} loading="lazy" />
          </button>
        ))}
      </div>
      {ver !== null && (
        <div className="visor" role="dialog" aria-modal="true" aria-label={titulo} onClick={() => setVer(null)}
          onKeyDown={(e) => { if (e.key === "Escape") setVer(null); if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); }}>
          <img src={fotos[ver]} alt={`${titulo}, foto ${ver + 1}`} />
          <button type="button" className="fin" aria-label="Cerrar" autoFocus><Icono n="cerrar" t={26} /></button>
          {fotos.length > 1 && (
            <p onClick={(e) => e.stopPropagation()}>
              <button type="button" onClick={() => mover(-1)}>Anterior</button>
              {ver + 1} de {fotos.length}
              <button type="button" onClick={() => mover(1)}>Siguiente</button>
            </p>
          )}
        </div>
      )}
    </>
  );
}
