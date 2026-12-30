"use client";

import { useRef, useState } from "react";
import Icono from "@/components/Icono";
import { toast } from "@/components/ToastProvider";
import { comprimir } from "@/lib/imagen";
import { enCasilla } from "@/lib/formato";
import { leerTique } from "@/lib/tique";

/**
 * Hace una foto al tique, lee el texto en el propio móvil (no se manda a ningún servicio)
 * y rellena los campos vacíos del formulario en el que está. La foto se guarda con el gasto.
 */
export default function Tique() {
  const raiz = useRef<HTMLDivElement>(null);
  const [foto, setFoto] = useState<string | null>(null);
  const [estado, setEstado] = useState<string | null>(null);

  async function leer(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    const form = raiz.current?.closest("form");
    let grande: string;
    try {
      grande = await comprimir(archivo, 1800, 0.85);
      setFoto(await comprimir(archivo, 1100, 0.6));
    } catch { toast("No se ha podido abrir la foto", "error"); return; }

    setEstado("Leyendo el tique…");
    try {
      const { createWorker } = (await import("tesseract.js/dist/tesseract.min.js")).default;
      const w = await createWorker("spa", 1, { workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr" });
      let texto: string;
      try { texto = (await w.recognize(grande)).data.text; } finally { await w.terminate(); }
      const d = leerTique(texto);
      const pon = (n: string, v?: string | number) => {
        const c = form?.elements.namedItem(n);
        if (v !== undefined && c instanceof HTMLInputElement && (!c.value || n === "date")) { c.value = String(v); return 1; }
        return 0;
      };
      pon("concept", d.proveedor && `Compra en ${d.proveedor}`);
      pon("invoiceNumber", d.numero);
      pon("date", d.fecha);
      pon("supplier", d.proveedor);
      const hay = pon("amount", d.importe && enCasilla(d.importe));
      setEstado(hay ? "Revisa los datos antes de guardar." : "No se ve bien el total. Ponlo tú.");
    } catch {
      setEstado("No se ha podido leer. La foto se guarda igual; rellena los datos tú.");
    }
  }

  return (
    <div ref={raiz} className="tique">
      {foto && <img src={foto} alt="Foto del tique" />}
      <label className="btn-secondary">
        <Icono n="foto" />{foto ? "Repetir la foto" : "Foto del tique"}
        <input type="file" accept="image/*" capture="environment" onChange={leer} disabled={estado === "Leyendo el tique…"} aria-label="Foto del tique" />
      </label>
      <p role="status">{estado ?? "Lee el importe y el proveedor por ti."}</p>
      <input type="hidden" name="ticket" value={foto ?? ""} />
    </div>
  );
}
