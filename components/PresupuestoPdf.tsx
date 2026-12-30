"use client";

import Icono from "@/components/Icono";
import type { PresupuestoVista } from "@/components/PresupuestoHoja";
import type { Empresa } from "@/lib/servidor";
import { toast } from "@/components/ToastProvider";

export default function PresupuestoPdf({ q, empresa, isPro }: { q: PresupuestoVista; empresa: Empresa; isPro: boolean }) {
  return (
    <button type="button" className="btn-secondary" onClick={async () => {
      try { (await import("@/lib/generatePdf")).exportQuotePDF(q, empresa, isPro); }
      catch { toast("No se ha podido crear el PDF", "error"); }
    }}><Icono n="descargar" />Descargar en PDF</button>
  );
}
