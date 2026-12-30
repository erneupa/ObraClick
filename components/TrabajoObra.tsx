"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Fotos from "@/components/Fotos";
import { type Hora, HorasForm, HorasLista } from "@/components/HorasObra";
import Icono, { type NombreIcono } from "@/components/Icono";
import ParteForm, { type ParteGuardado } from "@/components/ParteForm";
import Ventana from "@/components/Ventana";
import Tique from "@/components/Tique";
import { toast } from "@/components/ToastProvider";
import { addExpense, addIncident } from "@/lib/actions";
import { hoy, CASILLA_NUMERO, fecha } from "@/lib/formato";

type Obra = {
  id: string; name: string;
  milestones: { id: string; title: string; completed: boolean }[];
  dailyReports: (ParteGuardado & { createdAt: Date | string; authorName: string | null; mio: boolean })[];
  incidents: { id: string; title: string; description: string; priority: string }[];
  timeEntries: Hora[];
};
const OPCIONES: [string, string, NombreIcono][] = [["parte", "Parte", "parte"], ["horas", "Horas", "tiempo"], ["tique", "Tique", "dinero"], ["aviso", "Aviso", "aviso"]];

export default function TrabajoObra({ obra, userId }: { obra: Obra; userId: string }) {
  const router = useRouter();
  const [ver, setVer] = useState("parte");
  const [ocupado, setOcupado] = useState(false);
  const [vez, setVez] = useState(0);
  const [corrigiendo, setCorrigiendo] = useState<ParteGuardado | null>(null);

  function guardar(accion: (d: FormData) => Promise<void>, hecho: string) {
    return async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const d = new FormData(e.currentTarget);
      d.set("projectId", obra.id);
      setOcupado(true);
      try { await accion(d); toast(hecho, "success"); setVez((n) => n + 1); }
      catch { toast("No se ha podido guardar. Mira si tienes cobertura.", "error"); }
      setOcupado(false);
    };
  }

  return (
    <>
      <div className="acciones-obra" role="tablist" aria-label="Qué quieres apuntar">
        {OPCIONES.map(([k, t, i]) => <button key={k} type="button" role="tab" aria-selected={ver === k} onClick={() => setVer(k)}><Icono n={i} t={24} />{t}</button>)}
      </div>

      <div className="glass-panel" style={{ padding: "20px", marginBottom: "28px" }}>
        {ver === "parte" && <ParteForm userId={userId} projectId={obra.id} alGuardar={(ok) => ok && router.refresh()} />}
        {ver === "horas" && <HorasForm projectId={obra.id} />}
        {ver === "tique" && (
          <form key={vez} className="forma-col" onSubmit={guardar(addExpense, "Tique enviado a la empresa")}>
            <Tique />
            <div><label className="campo" htmlFor="t-c">Qué has comprado *</label><input id="t-c" name="concept" type="text" required maxLength={150} /></div>
            <div className="dos-campos">
              <div><label className="campo" htmlFor="t-i">Total (€) *</label><input id="t-i" name="amount" {...CASILLA_NUMERO} required /></div>
              <div><label className="campo" htmlFor="t-f">Fecha</label><input id="t-f" name="date" type="date" defaultValue={hoy()} /></div>
            </div>
            <div><label className="campo" htmlFor="t-p">Dónde</label><input id="t-p" name="supplier" type="text" maxLength={100} /></div>
            <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar tique"}</button>
          </form>
        )}
        {ver === "aviso" && (
          <form key={vez} className="forma-col" onSubmit={guardar(addIncident, "Aviso enviado a la empresa")}>
            <div><label className="campo" htmlFor="a-t">Qué pasa *</label><input id="a-t" name="title" type="text" required maxLength={150} placeholder="Ej.: Gotea una tubería" /></div>
            <div><label className="campo" htmlFor="a-d">Dónde y qué hace falta *</label><textarea id="a-d" name="description" rows={3} required maxLength={1000} /></div>
            <div><label className="campo" htmlFor="a-p">Prioridad</label><select id="a-p" name="priority" defaultValue="MEDIA"><option value="BAJA">Baja</option><option value="MEDIA">Media</option><option value="ALTA">Alta</option><option value="URGENTE">Urgente</option></select></div>
            <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Enviando…" : "Enviar aviso"}</button>
          </form>
        )}
      </div>

      {ver === "parte" && (
        <section className="bloque"><h2 className="panel-tit">Últimos partes</h2>
          {obra.dailyReports.length === 0 && <p className="text-secondary">Aún no hay partes en esta obra.</p>}
          {obra.dailyReports.map((r) => (
            <article key={r.id} className="glass-panel apunte"><h3>{r.title}</h3><small>{[fecha(r.createdAt), r.authorName].filter(Boolean).join(" · ")}</small><p>{r.notes}</p><Fotos fotos={[...(r.imageUrl ? [r.imageUrl] : []), ...r.photos.map((f) => `/api/fotos/${f.id}`)]} titulo={r.title} />{r.mio && <div className="abajo"><button type="button" className="btn-secondary" aria-label={`Corregir ${r.title}`} onClick={() => setCorrigiendo(r)}><Icono n="editar" />Corregir</button></div>}</article>
          ))}
        </section>
      )}
      {corrigiendo && (
        <Ventana titulo="Corregir parte" cerrar={() => setCorrigiendo(null)}>
          <ParteForm userId={userId} projectId={obra.id} parte={corrigiendo} alCancelar={() => setCorrigiendo(null)} alGuardar={() => { setCorrigiendo(null); router.refresh(); }} />
        </Ventana>
      )}
      {ver === "horas" && obra.timeEntries.length > 0 && <section className="bloque"><h2 className="panel-tit">Tus horas en esta obra</h2><div className="glass-panel" style={{ padding: "20px" }}><HorasLista projectId={obra.id} horas={obra.timeEntries} conNombre={false} /></div></section>}
      {ver === "aviso" && obra.incidents.length > 0 && (
        <section className="bloque"><h2 className="panel-tit">Sin resolver</h2>
          {obra.incidents.map((i) => <article key={i.id} className="glass-panel apunte"><h3>{i.title}</h3><p>{i.description}</p></article>)}
        </section>
      )}
    </>
  );
}
