"use client";

import { useState } from "react";
import Link from "next/link";
import Icono from "@/components/Icono";
import { toast } from "@/components/ToastProvider";
import { apuntarHoras, borrarHoras } from "@/lib/acciones-equipo";
import { euros, fecha } from "@/lib/formato";

export type Hora = { id: string; date: Date | string; hours: number; note: string | null; memberName: string; hourlyCost?: number | null };
const h = (n: number) => `${n.toLocaleString("es-ES", { maximumFractionDigits: 2 })} h`;
const hoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };

/** Formulario de horas. Sin `equipo`, son las horas de quien está usando la app. */
export function HorasForm({ projectId, equipo, alCaducar }: { projectId: string; equipo?: { id: string; name: string }[]; alCaducar?: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [dia] = useState(hoy);
  return (
    <form className="forma-col" onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const d = new FormData(form);
      d.set("projectId", projectId);
      setOcupado(true);
      try {
        const r = await apuntarHoras(d);
        if (r.ok) { toast("Horas apuntadas", "success"); form.reset(); }
        else if (r.code === "TRIAL_EXPIRED" && alCaducar) alCaducar();
        else toast(r.error, "error");
      } catch { toast("No se ha podido guardar. Mira si tienes cobertura.", "error"); }
      setOcupado(false);
    }}>
      {equipo && <div><label className="campo" htmlFor="h-quien">Quién *</label><select id="h-quien" name="memberId" required>{equipo.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>}
      <div className="dos-campos">
        <div><label className="campo" htmlFor="h-dia">Día *</label><input id="h-dia" type="date" name="date" required defaultValue={dia} max={dia} /></div>
        <div><label className="campo" htmlFor="h-horas">Horas *</label><input id="h-horas" type="number" name="hours" required min={0.25} max={24} step={0.25} inputMode="decimal" placeholder="8" /></div>
      </div>
      <div><label className="campo" htmlFor="h-nota">En qué</label><input id="h-nota" type="text" name="note" maxLength={300} placeholder="Ej.: Alicatado del baño" /></div>
      <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : "Apuntar horas"}</button>
    </form>
  );
}

export function HorasLista({ projectId, horas, conNombre = true }: { projectId: string; horas: Hora[]; conNombre?: boolean }) {
  return (
    <ul className="lista-lineas">
      {horas.map((x) => (
        <li key={x.id} className="gasto">
          <span><b>{conNombre ? x.memberName : fecha(x.date)}</b><br /><small>{[conNombre && fecha(x.date), x.note].filter(Boolean).join(" · ") || "Sin nota"}</small></span>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><b>{h(x.hours)}</b>
            <button type="button" className="icono-btn mal" aria-label={`Eliminar ${h(x.hours)} de ${x.memberName}, ${fecha(x.date)}`} onClick={async () => {
              if (!confirm("¿Eliminar estas horas?")) return;
              try { await borrarHoras(x.id, projectId); toast("Horas eliminadas", "info"); } catch { toast("No se han podido eliminar", "error"); }
            }}><Icono n="borrar" /></button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function HorasObra({ projectId, horas, equipo, alCaducar }: { projectId: string; horas: Hora[]; equipo: { id: string; name: string }[]; alCaducar: () => void }) {
  const porPersona = Object.values(horas.reduce<Record<string, { nombre: string; horas: number; coste: number }>>((a, x) => {
    const p = (a[x.memberName] ??= { nombre: x.memberName, horas: 0, coste: 0 });
    p.horas += x.hours;
    p.coste += x.hours * (x.hourlyCost ?? 0);
    return a;
  }, {})).sort((a, b) => b.horas - a.horas);
  const total = porPersona.reduce((s, p) => s + p.horas, 0);
  const coste = porPersona.reduce((s, p) => s + p.coste, 0);

  return (
    <div className="dashboard-two-column-grid">
      <div>
        <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Horas de la obra</h2>
        {horas.length === 0 ? (
          <div className="glass-panel" style={{ padding: "28px" }}><p className="text-secondary" style={{ margin: 0 }}>Aún no hay horas apuntadas.</p></div>
        ) : (
          <>
            <div className="glass-panel" style={{ padding: "20px 22px", marginBottom: "14px" }}>
              <div className="seccion-tit"><h3 className="mini-tit" style={{ margin: 0 }}>Total</h3><b>{h(total)}{coste > 0 && ` · ${euros(Math.round(coste * 100) / 100)}`}</b></div>
              <ul className="lista-lineas">
                {porPersona.map((p) => <li key={p.nombre} className="gasto"><span>{p.nombre}</span><b>{h(p.horas)}{p.coste > 0 && ` · ${euros(Math.round(p.coste * 100) / 100)}`}</b></li>)}
              </ul>
              <p className="text-secondary" style={{ margin: "12px 0 0", fontSize: "14px" }}>El coste es informativo y no se suma a los gastos.</p>
            </div>
            <div className="glass-panel" style={{ padding: "20px 22px" }}><HorasLista projectId={projectId} horas={horas} /></div>
          </>
        )}
      </div>
      <div>
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 className="mini-tit">Apuntar horas</h3>
          {equipo.length ? <HorasForm projectId={projectId} equipo={equipo} alCaducar={alCaducar} /> : <p style={{ margin: 0, lineHeight: 1.5 }}>Primero añade a tu gente en <Link className="enlace" href="/dashboard/equipo">Equipo</Link>.</p>}
        </div>
      </div>
    </div>
  );
}
