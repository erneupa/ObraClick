"use client";

import Icono from "@/components/Icono";
import type { PresupuestoVista } from "@/components/PresupuestoHoja";
import type { Empresa } from "@/lib/servidor";
import { toast } from "@/components/ToastProvider";

export default function PresupuestoPdf({ q, empresa, isPro, token }: { q: PresupuestoVista; empresa: Empresa; isPro: boolean; token?: string }) {
  return (
    <button type="button" className="btn-secondary" onClick={async () => {
      try {
        // La marca de agua puede pesar: se pide solo al hacer el PDF. Sin ella, el PDF sale igual
        const [{ exportQuotePDF }, fondo] = await Promise.all([
          import("@/lib/generatePdf"),
          fetch(`/api/fondo${token ? `?t=${encodeURIComponent(token)}` : ""}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        ]);
        exportQuotePDF(q, empresa, isPro, fondo);
      }
      catch { toast("No se ha podido crear el PDF", "error"); }
    }}><Icono n="descargar" />Descargar en PDF</button>
  );
}
