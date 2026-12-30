"use client";

import { useState } from "react";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";
import { toast } from "@/components/ToastProvider";
import { guardarAcceso, quitarAcceso } from "@/lib/acciones-equipo";
import { CASILLA_NUMERO } from "@/lib/formato";
import { compartirEnlace } from "@/lib/compartir";

type Miembro = { id: string; name: string; accountId: string | null; hourlyCost: number | null; assignments: { projectId: string }[] };

export default function AccesoEquipo({ miembro: m, obras, cerrar, alCaducar }: { miembro: Miembro; obras: { id: string; name: string }[]; cerrar: () => void; alCaducar: (motivo: string) => void }) {
  const dentro = !!m.accountId;
  const [elegidas, setElegidas] = useState<string[]>(() => m.assignments.length || dentro ? m.assignments.map((a) => a.projectId) : obras.map((o) => o.id));
  const [coste, setCoste] = useState(m.hourlyCost === null ? "" : String(m.hourlyCost).replace(".", ","));
  const [enlace, setEnlace] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const compartir = (t: string) => compartirEnlace(`/unirse/${t}`, `${m.name}, entra en CertiObra para apuntar tus partes y horas`);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      const r = await guardarAcceso(m.id, elegidas, coste, !dentro);
      if (!r.ok) { if (r.code === "TRIAL_EXPIRED") alCaducar(r.error); else toast(r.error, "error"); }
      else if (r.token) setEnlace(r.token);
      else { toast("Guardado", "success"); cerrar(); }
    } catch { toast("No se ha podido guardar", "error"); }
    setOcupado(false);
  }

  if (enlace) {
    return (
      <Ventana titulo={`Invita a ${m.name}`} cerrar={cerrar}>
        <p style={{ margin: "0 0 18px", lineHeight: 1.5 }}>Mándale este enlace. Creará su cuenta y verá solo sus obras, sin presupuestos ni gastos. Sirve una vez y caduca en 7 días.</p>
        <button type="button" className="btn-primary" style={{ width: "100%" }} onClick={() => compartir(enlace)}><Icono n="enlace" />Enviar el enlace</button>
      </Ventana>
    );
  }

  return (
    <Ventana titulo={dentro ? m.name : `Dar acceso a ${m.name}`} cerrar={cerrar}>
      <form onSubmit={guardar} className="forma-col">
        <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
          <legend className="campo">Obras en las que entra</legend>
          {obras.length === 0 && <p className="text-secondary" style={{ margin: 0 }}>Aún no tienes obras abiertas.</p>}
          {obras.map((o) => <label key={o.id} className="casilla"><input type="checkbox" checked={elegidas.includes(o.id)} onChange={(e) => setElegidas((x) => e.target.checked ? [...x, o.id] : x.filter((y) => y !== o.id))} /><span>{o.name}</span></label>)}
        </fieldset>
        <div><label className="campo" htmlFor="a-c">Coste por hora (€)</label><input id="a-c" {...CASILLA_NUMERO} value={coste} onChange={(e) => setCoste(e.target.value)} placeholder="Opcional" /><small className="text-secondary">Solo lo ves tú. Vale para las horas que se apunten desde ahora.</small></div>
        <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : dentro ? "Guardar" : "Crear invitación"}</button>
        {dentro && <button type="button" className="btn-secondary" style={{ color: "var(--mal)" }} disabled={ocupado} onClick={async () => {
          if (!confirm(`¿Quitar el acceso a ${m.name}?`)) return;
          setOcupado(true);
          try { await quitarAcceso(m.id); toast("Acceso quitado", "info"); cerrar(); } catch { toast("No se ha podido quitar", "error"); setOcupado(false); }
        }}>Quitar el acceso</button>}
      </form>
    </Ventana>
  );
}
