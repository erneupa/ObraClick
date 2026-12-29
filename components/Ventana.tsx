"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Icono from "@/components/Icono";

export default function Ventana({ titulo, cerrar, children }: { titulo: string; cerrar: () => void; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);

  // Al abrir, el foco entra en la ventana; al cerrar, vuelve a donde estaba
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caja.current?.focus();
    return () => antes?.focus?.();
  }, []);

  return (
    <div className="velo" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); cerrar(); } }}>
      <div ref={caja} className="ventana" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1}>
        <div className="ventana-cab">
          <h2>{titulo}</h2>
          <button type="button" className="icono-btn" aria-label="Cerrar" onClick={cerrar}><Icono n="cerrar" t={22} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
