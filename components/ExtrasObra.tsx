"use client";

import { useState } from "react";
import Icono from "@/components/Icono";
import { toast } from "@/components/ToastProvider";
import { borrarExtra, crearExtra } from "@/lib/acciones-presupuestos";
import { euros, fecha } from "@/lib/formato";

export type ExtraVista = { id: string; concept: string; description: string | null; amount: number; status: string; decidedAt: Date | string | null; decidedName: string | null };
export const ESTADO_EXTRA: Record<string, { texto: string; clase: string }> = {
  PENDIENTE: { texto: "Sin contestar", clase: "aviso" }, APROBADO: { texto: "Aprobado", clase: "ok" }, RECHAZADO: { texto: "Rechazado", clase: "mal" },
};

export default function ExtrasObra({ projectId, extras, hayEnlace, alCompartir, alCaducar }: { projectId: string; extras: ExtraVista[]; hayEnlace: boolean; alCompartir: () => void; alCaducar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const pendientes = extras.some((e) => e.status === "PENDIENTE");

  async function crear(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    d.set("projectId", projectId);
    setOcupado(true);
    try {
      const r = await crearExtra(d);
      if (r.ok) { form.reset(); toast("Extra guardado", "success"); }
      else if (r.code === "TRIAL_EXPIRED") alCaducar();
      else toast(r.error, "error");
    } catch { toast("No se ha podido guardar", "error"); }
    setOcupado(false);
  }

  return (
    <div className="dashboard-two-column-grid">
      <div>
        <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Extras</h2>
        {pendientes && (
          <div className="aviso-prueba" style={{ marginBottom: "14px" }}>
            <p>{hayEnlace ? "Tu cliente los aprueba desde su enlace de la obra." : "Para que tu cliente los apruebe, mándale el enlace de la obra."}</p>
            <button type="button" className="btn-secondary" onClick={alCompartir}><Icono n="enlace" />{hayEnlace ? "Copiar enlace" : "Crear enlace"}</button>
          </div>
        )}
        {extras.length === 0 ? (
          <div className="glass-panel" style={{ padding: "28px" }}><p className="text-secondary" style={{ margin: 0, lineHeight: 1.5 }}>Apunta aquí lo que el cliente pide fuera del presupuesto. Lo aprueba con su nombre desde el móvil y se suma al presupuesto de la obra.</p></div>
        ) : extras.map((x) => (
          <article key={x.id} className="glass-panel apunte">
            <div className="arriba">
              <div><h3>{x.concept}</h3><small>{euros(x.amount)} más IVA</small></div>
              {x.status !== "APROBADO" && <span className="botones"><button type="button" className="icono-btn mal" aria-label={`Eliminar ${x.concept}`} onClick={async () => { if (!confirm("¿Eliminar este extra?")) return; try { await borrarExtra(x.id, projectId); toast("Extra eliminado", "info"); } catch { toast("No se ha podido eliminar", "error"); } }}><Icono n="borrar" /></button></span>}
            </div>
            {x.description && <p>{x.description}</p>}
            <div className="abajo"><span className={`etq ${ESTADO_EXTRA[x.status]?.clase}`}>{ESTADO_EXTRA[x.status]?.texto}</span>{x.decidedAt && <small>{x.decidedName}, {fecha(x.decidedAt)}</small>}</div>
          </article>
        ))}
      </div>
      <div>
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 className="mini-tit">Nuevo extra</h3>
          <form onSubmit={crear} className="forma-col">
            <div><label className="campo" htmlFor="x-c">Trabajo *</label><input id="x-c" name="concept" type="text" required maxLength={150} placeholder="Ej.: Mover un enchufe" /></div>
            <div><label className="campo" htmlFor="x-i">Importe sin IVA (€) *</label><input id="x-i" name="amount" type="number" required min={0.01} step={0.01} inputMode="decimal" placeholder="80" /></div>
            <div><label className="campo" htmlFor="x-d">Detalle</label><textarea id="x-d" name="description" rows={3} maxLength={1000} placeholder="Qué incluye" /></div>
            <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar extra"}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
