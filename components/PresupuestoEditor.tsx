"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icono from "@/components/Icono";
import UpgradeModal from "@/components/UpgradeModal";
import { toast } from "@/components/ToastProvider";
import { type DatosPresupuesto, guardarPresupuesto } from "@/lib/acciones-presupuestos";
import { UNIDADES, euros, totales } from "@/lib/formato";

type Linea = { k: number; concept: string; unit: string; quantity: string; price: string };
type Tarifa = { concept: string; unit: string; price: number };
const num = (s: string) => { const n = Number(s.replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const enTexto = (n: number) => String(n).replace(".", ",");

export default function PresupuestoEditor({ inicial, tarifas }: { inicial?: DatosPresupuesto; tarifas: Tarifa[] }) {
  const router = useRouter();
  const clave = useRef(inicial?.items.length ?? 1);
  const [lineas, setLineas] = useState<Linea[]>(() => inicial?.items.map((i, k) => ({ k, concept: i.concept, unit: i.unit, quantity: enTexto(i.quantity), price: enTexto(i.price) })) ?? [{ k: 0, concept: "", unit: "ud", quantity: "1", price: "" }]);
  const [iva, setIva] = useState(inicial?.taxRate ?? 21);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mejorar, setMejorar] = useState<string | null>(null);
  const t = totales(lineas.map((l) => ({ quantity: num(l.quantity), price: num(l.price) })), iva);

  const cambia = (k: number, c: Partial<Linea>) => setLineas((x) => x.map((l) => {
    if (l.k !== k) return l;
    const n = { ...l, ...c };
    // Al repetir un trabajo de otro presupuesto, se propone el mismo precio
    const antes = c.concept && !l.price ? tarifas.find((y) => y.concept === c.concept) : undefined;
    return antes ? { ...n, unit: antes.unit, price: enTexto(antes.price) } : n;
  }));

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const v = (n: string) => String(d.get(n) ?? "");
    setOcupado(true); setError(null);
    try {
      const r = await guardarPresupuesto({
        id: inicial?.id, title: v("title"), clientName: v("clientName"), clientPhone: v("clientPhone"), location: v("location"), notes: v("notes"), validUntil: v("validUntil"), taxRate: iva,
        items: lineas.map((l) => ({ concept: l.concept, unit: l.unit, quantity: num(l.quantity), price: num(l.price) })),
      });
      if (r.ok) { toast("Presupuesto guardado", "success"); router.push(`/dashboard/presupuestos/${r.id}`); return; }
      if (r.code === "TRIAL_EXPIRED") setMejorar(r.error); else setError(r.error);
    } catch { setError("No se ha podido guardar. Prueba otra vez."); }
    setOcupado(false);
  }

  return (
    <form onSubmit={guardar} className="presu-forma">
      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Trabajo y cliente</h2>
        <div className="forma-col">
          <div><label htmlFor="q-t">Trabajo *</label><input id="q-t" name="title" required maxLength={150} defaultValue={inicial?.title} placeholder="Ej.: Reforma de baño" /></div>
          <div className="dos-campos">
            <div><label htmlFor="q-c">Cliente</label><input id="q-c" name="clientName" maxLength={150} defaultValue={inicial?.clientName} /></div>
            <div><label htmlFor="q-p">Teléfono</label><input id="q-p" type="tel" name="clientPhone" maxLength={40} defaultValue={inicial?.clientPhone} /></div>
          </div>
          <div className="dos-campos">
            <div><label htmlFor="q-l">Dirección</label><input id="q-l" name="location" maxLength={200} defaultValue={inicial?.location} /></div>
            <div><label htmlFor="q-v">Vale hasta</label><input id="q-v" type="date" name="validUntil" defaultValue={inicial?.validUntil} /></div>
          </div>
        </div>
      </section>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Partidas</h2>
        <datalist id="tarifas">{tarifas.map((x) => <option key={x.concept} value={x.concept} />)}</datalist>
        <ol className="partidas">
          {lineas.map((l, n) => (
            <li key={l.k}>
              <div className="con"><label htmlFor={`c${l.k}`}>Partida {n + 1}</label><input id={`c${l.k}`} list="tarifas" required maxLength={300} value={l.concept} onChange={(e) => cambia(l.k, { concept: e.target.value })} placeholder="Ej.: Alicatado de paredes" /></div>
              <div><label htmlFor={`n${l.k}`}>Cantidad</label><input id={`n${l.k}`} inputMode="decimal" required value={l.quantity} onChange={(e) => cambia(l.k, { quantity: e.target.value })} /></div>
              <div><label htmlFor={`u${l.k}`}>Unidad</label><select id={`u${l.k}`} value={l.unit} onChange={(e) => cambia(l.k, { unit: e.target.value })}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></div>
              <div><label htmlFor={`e${l.k}`}>Precio (€)</label><input id={`e${l.k}`} inputMode="decimal" required value={l.price} onChange={(e) => cambia(l.k, { price: e.target.value })} placeholder="0" /></div>
              <div className="imp"><b>{euros(totales([{ quantity: num(l.quantity), price: num(l.price) }], 0).base)}</b>
                {lineas.length > 1 && <button type="button" className="icono-btn mal" aria-label={`Quitar la partida ${n + 1}`} onClick={() => setLineas((x) => x.filter((y) => y.k !== l.k))}><Icono n="borrar" /></button>}
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="btn-secondary" onClick={() => { const k = ++clave.current; setLineas((x) => [...x, { k, concept: "", unit: x.at(-1)?.unit ?? "ud", quantity: "1", price: "" }]); setTimeout(() => document.getElementById(`c${k}`)?.focus(), 0); }}><Icono n="mas" />Añadir partida</button>
      </section>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Condiciones</h2>
        <div className="forma-col">
          <div style={{ maxWidth: "240px" }}><label htmlFor="q-i">IVA</label><select id="q-i" value={iva} onChange={(e) => setIva(Number(e.target.value))}><option value={21}>21 %</option><option value={10}>10 %</option><option value={0}>Sin IVA</option></select></div>
          <div><label htmlFor="q-n">Notas para el cliente</label><textarea id="q-n" name="notes" rows={4} maxLength={3000} defaultValue={inicial?.notes} placeholder="Forma de pago, plazos, qué no está incluido" style={{ width: "100%", padding: "10px 13px" }} /></div>
        </div>
      </section>

      {error && <p role="alert" className="caja-error">{error}</p>}
      <div className="presu-pie">
        <div><span>Total{iva ? " con IVA" : ""}</span><strong>{euros(t.total)}</strong></div>
        <span style={{ display: "flex", gap: "10px" }}>
          <Link href={inicial?.id ? `/dashboard/presupuestos/${inicial.id}` : "/dashboard/presupuestos"} className="btn-secondary">Cancelar</Link>
          <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button>
        </span>
      </div>
      <UpgradeModal isOpen={!!mejorar} onClose={() => setMejorar(null)} reason={mejorar ?? undefined} />
    </form>
  );
}
