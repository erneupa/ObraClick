"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icono from "@/components/Icono";
import UpgradeModal from "@/components/UpgradeModal";
import { toast } from "@/components/ToastProvider";
import { type DatosPresupuesto, guardarPresupuesto } from "@/lib/acciones-presupuestos";
import { borrarBorrador, guardarBorrador, leerBorrador } from "@/lib/borrador";
import { generarPartidas } from "@/lib/generarPartidas";
import { CASILLA_NUMERO, UNIDADES, enCasilla, leerNumero, euros, totales } from "@/lib/formato";

type Capitulo = { k: number; titulo: string };
type Linea = { k: number; cap: number; concept: string; detail: string; unit: string; quantity: string; price: string; auto?: boolean; notaPrecio?: string; notaCantidad?: string };
const NOTA_PRECIO = { orientativo: "Precio orientativo", tuyo: "Tu precio de otras veces", falta: "Falta el precio", dicho: "" };
const NOTA_CANTIDAD = { calculada: "Cantidad calculada", falta: "Falta la cantidad", dicha: "" };
const CAMPOS = ["title", "clientName", "clientPhone", "clientTaxId", "location", "validUntil", "notes"];
type Tarifa = { concept: string; unit: string; price: number };
const num = (s: string) => leerNumero(s) ?? 0;
const enTexto = enCasilla;
const UNO: Capitulo[] = [{ k: 0, titulo: "" }];

/** Reparte las partidas guardadas en capítulos seguidos. */
function repartir(items: DatosPresupuesto["items"]) {
  const caps: Capitulo[] = [];
  const lineas: Linea[] = items.map((i, k) => {
    const titulo = i.chapter ?? "";
    if (caps.at(-1)?.titulo !== titulo) caps.push({ k: caps.length, titulo });
    return { k, cap: caps.length - 1, concept: i.concept, detail: i.detail ?? "", unit: i.unit, quantity: enTexto(i.quantity), price: enTexto(i.price) };
  });
  return { caps, lineas };
}

export default function PresupuestoEditor({ inicial, tarifas, userId }: { inicial?: DatosPresupuesto; tarifas: Tarifa[]; userId: string }) {
  const router = useRouter();
  const clave = useRef(inicial?.items.length ?? 1);
  const [guardado] = useState(() => (inicial?.items.length ? repartir(inicial.items) : null));
  const [caps, setCaps] = useState<Capitulo[]>(guardado?.caps ?? UNO);
  const [todas, setLineas] = useState<Linea[]>(guardado?.lineas ?? [{ k: 0, cap: 0, concept: "", detail: "", unit: "ud", quantity: "1", price: "" }]);
  // En el orden de los capítulos, que es como se numeran y se guardan
  const lineas = caps.flatMap((c) => todas.filter((l) => l.cap === c.k));
  const [iva, setIva] = useState(inicial?.taxRate ?? 21);
  const [abiertas, setAbiertas] = useState<number[]>([]);
  const [obra, setObra] = useState("");
  const [avisos, setAvisos] = useState<string[]>([]);
  const tituloAuto = useRef("");
  const [recuperado, setRecuperado] = useState(false);
  const forma = useRef<HTMLFormElement>(null);
  const copia = useRef<{ lista: boolean; reloj?: ReturnType<typeof setTimeout> }>({ lista: false });
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mejorar, setMejorar] = useState<string | null>(null);
  const t = totales(lineas.map((l) => ({ quantity: num(l.quantity), price: num(l.price) })), iva);

  const cambia = (k: number, c: Partial<Linea>) => setLineas((x) => x.map((l) => {
    if (l.k !== k) return l;
    // En cuanto se toca una partida generada, deja de estar por revisar
    const n = { ...l, ...c, auto: false, ...("price" in c && { notaPrecio: "" }), ...("quantity" in c && { notaCantidad: "" }) };
    // Al repetir un trabajo de otro presupuesto, se propone el mismo precio
    const antes = c.concept && !l.price ? tarifas.find((y) => y.concept === c.concept) : undefined;
    return antes ? { ...n, unit: antes.unit, price: enTexto(antes.price) } : n;
  }));

  // Un presupuesto nuevo se va guardando en el móvil: si se recarga la página, no se pierde
  const apuntar = () => {
    clearTimeout(copia.current.reloj);
    if (inicial || !copia.current.lista) return;
    copia.current.reloj = setTimeout(() => {
      const campos = Object.fromEntries(CAMPOS.map((n) => [n, (forma.current?.elements.namedItem(n) as HTMLInputElement | null)?.value ?? ""]));
      if (obra.trim() || caps.some((c) => c.titulo) || lineas.some((l) => l.concept.trim() || l.price) || Object.values(campos).some(Boolean)) guardarBorrador(userId, { obra, caps, lineas, iva, campos });
      else borrarBorrador();
    }, 400);
  };
  const apuntarCopia = useEffectEvent(apuntar);
  useEffect(() => { apuntarCopia(); }, [obra, todas, caps, iva]);
  const recuperar = useEffectEvent(() => {
    const b = leerBorrador<{ obra: string; caps?: Capitulo[]; lineas: Linea[]; iva: number; campos: Record<string, string> }>(userId);
    if (b) {
      setObra(b.obra);
      // Los que se guardaron antes de haber capítulos van todos en uno
      const guardados = b.caps?.length ? b.caps : UNO;
      setCaps(guardados);
      setLineas(b.lineas.map((l) => ({ ...l, detail: l.detail ?? "", cap: guardados.some((c) => c.k === l.cap) ? l.cap : guardados[0].k }))); setIva(b.iva); setRecuperado(true);
      clave.current = Math.max(0, ...b.lineas.map((l) => l.k), ...guardados.map((c) => c.k)) + 1;
      for (const n of CAMPOS) { const c = forma.current?.elements.namedItem(n) as HTMLInputElement | null; if (c) c.value = b.campos[n] ?? ""; }
    }
    copia.current.lista = true;
  });
  useEffect(() => {
    if (inicial) return;
    const t = setTimeout(recuperar, 0);
    const c = copia.current;
    return () => { clearTimeout(t); clearTimeout(c.reloj); };
  }, [inicial]);
  function olvidar() {
    clearTimeout(copia.current.reloj);
    copia.current.lista = false;
    borrarBorrador();
  }

  const orientativos = lineas.filter((l) => l.notaPrecio === NOTA_PRECIO.orientativo).length;

  function generar() {
    const r = generarPartidas(obra, tarifas);
    if (!r.partidas.length) { setAvisos(["No he encontrado ningún trabajo. Prueba con algo como: pintar un piso de 80 m² y cambiar 5 puertas."]); return; }
    // Se conserva lo escrito a mano y se cambia lo generado antes
    const mias = lineas.filter((l) => !l.auto && (l.concept.trim() || l.price));
    const nuevos: Capitulo[] = caps.filter((c) => mias.some((l) => l.cap === c.k));
    const capDe = (titulo: string) => {
      let c = nuevos.find((x) => x.titulo === titulo);
      if (!c) nuevos.push((c = { k: ++clave.current, titulo }));
      return c.k;
    };
    const generadas = r.partidas.map((p) => ({
      k: ++clave.current, cap: capDe(p.chapter), concept: p.concept, detail: p.detail, unit: p.unit, quantity: p.quantity === null ? "" : enTexto(p.quantity), price: p.price === null ? "" : enTexto(p.price),
      auto: true, notaPrecio: NOTA_PRECIO[p.precio], notaCantidad: NOTA_CANTIDAD[p.cantidad],
    }));
    setCaps(nuevos);
    setLineas([...mias, ...generadas]);
    setAvisos(r.avisos);
    const titulo = document.getElementById("q-t") as HTMLInputElement | null;
    if (titulo && (!titulo.value || titulo.value === tituloAuto.current)) { titulo.value = r.titulo; tituloAuto.current = r.titulo; }
    toast(r.partidas.length === 1 ? "1 partida creada" : `${r.partidas.length} partidas creadas`, "success");
    setTimeout(() => document.getElementById("partidas")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  function anadir(cap: number) {
    const k = ++clave.current;
    setLineas((x) => [...x, { k, cap, concept: "", detail: "", unit: lineas.filter((l) => l.cap === cap).at(-1)?.unit ?? "ud", quantity: "1", price: "" }]);
    return k;
  }
  function quitar(l: Linea) {
    setLineas((x) => x.filter((y) => y.k !== l.k));
    // Un capítulo sin partidas no sale en el presupuesto
    if (caps.length > 1 && lineas.filter((y) => y.cap === l.cap).length === 1) setCaps((x) => x.filter((c) => c.k !== l.cap));
  }
  const enfocar = (id: string) => setTimeout(() => document.getElementById(id)?.focus(), 0);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    if (orientativos && !confirm(`${orientativos === 1 ? "Queda 1 precio orientativo" : `Quedan ${orientativos} precios orientativos`} sin revisar. ¿Guardar igualmente?`)) return;
    const v = (n: string) => String(d.get(n) ?? "");
    setOcupado(true); setError(null);
    try {
      const r = await guardarPresupuesto({
        id: inicial?.id, title: v("title"), clientName: v("clientName"), clientPhone: v("clientPhone"), clientTaxId: v("clientTaxId"), location: v("location"), notes: v("notes"), validUntil: v("validUntil"), taxRate: iva,
        items: lineas.map((l) => ({ chapter: caps.find((c) => c.k === l.cap)?.titulo ?? "", concept: l.concept, detail: l.detail, unit: l.unit, quantity: num(l.quantity), price: num(l.price) })),
      });
      if (r.ok) { if (!inicial) olvidar(); toast("Presupuesto guardado", "success"); router.push(`/dashboard/presupuestos/${r.id}`); return; }
      if (r.code === "TRIAL_EXPIRED") setMejorar(r.error); else setError(r.error);
    } catch { setError("No se ha podido guardar. Prueba otra vez."); }
    setOcupado(false);
  }

  return (
    <form ref={forma} onSubmit={guardar} onInput={apuntar} className="presu-forma">
      {recuperado && (
        <div className="aviso-prueba" role="status"><p><b>Sigues donde lo dejaste.</b> Este presupuesto se quedó a medias.</p><button type="button" className="btn-secondary" onClick={() => {
          if (!confirm("¿Borrar lo escrito y empezar de cero?")) return;
          borrarBorrador(); forma.current?.reset(); setRecuperado(false); setObra(""); setAvisos([]); setIva(21);
          setCaps(UNO); setLineas([{ k: ++clave.current, cap: 0, concept: "", detail: "", unit: "ud", quantity: "1", price: "" }]);
        }}>Empezar de cero</button></div>
      )}
      {!inicial && (
        <section className="glass-panel ajustes generador">
          <h2 className="panel-tit">Cuéntame la obra</h2>
          <label htmlFor="q-o">Escribe o dicta lo que hay que hacer, con medidas</label>
          <textarea id="q-o" rows={4} maxLength={3000} value={obra} onChange={(e) => setObra(e.target.value)} placeholder="Ej.: Reforma de baño de 5 m², cambiar bañera por plato de ducha, 3 enchufes y pintar el pasillo de 8 m²" />
          <button type="button" className="btn-primary" disabled={!obra.trim()} onClick={generar}><Icono n="parte" />Generar presupuesto</button>
          <p className="text-secondary">Usa tus precios de otros presupuestos. Donde no haya, pone uno orientativo sin IVA para que lo cambies.</p>
          {avisos.length > 0 && <ul role="status" className="gen-avisos">{avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
        </section>
      )}
      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Trabajo y cliente</h2>
        <div className="forma-col">
          <div><label htmlFor="q-t">Trabajo *</label><input id="q-t" name="title" required maxLength={150} defaultValue={inicial?.title} placeholder="Ej.: Reforma de baño" /></div>
          <div className="dos-campos">
            <div><label htmlFor="q-c">Cliente</label><input id="q-c" name="clientName" maxLength={150} defaultValue={inicial?.clientName} /></div>
            <div><label htmlFor="q-p">Teléfono</label><input id="q-p" type="tel" name="clientPhone" maxLength={40} defaultValue={inicial?.clientPhone} /></div>
          </div>
          <div className="dos-campos">
            <div><label htmlFor="q-d">DNI o CIF</label><input id="q-d" name="clientTaxId" maxLength={30} autoCapitalize="characters" defaultValue={inicial?.clientTaxId} /></div>
            <div><label htmlFor="q-l">Dirección</label><input id="q-l" name="location" maxLength={200} defaultValue={inicial?.location} /></div>
          </div>
          <div className="dos-campos">
            <div><label htmlFor="q-v">Vale hasta</label><input id="q-v" type="date" name="validUntil" defaultValue={inicial?.validUntil} /></div>
          </div>
        </div>
      </section>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit" id="partidas">Partidas</h2>
        {orientativos > 0 && <p className="gen-revisa"><b>Revisa los precios.</b> {orientativos === 1 ? "Hay 1 orientativo" : `Hay ${orientativos} orientativos`}: no son los tuyos ni los de tu zona.</p>}
        <datalist id="tarifas">{tarifas.map((x) => <option key={x.concept} value={x.concept} />)}</datalist>
        {caps.map((c, n) => {
          const suyas = lineas.filter((l) => l.cap === c.k);
          return (
            <div key={c.k} className="capitulo-ed" role="group" aria-label={c.titulo || `Capítulo ${n + 1}`}>
              <div className="cap-cab">
                <div><label htmlFor={`cap${c.k}`}>{caps.length > 1 ? `Capítulo ${n + 1}` : "Capítulo (opcional)"}</label><input id={`cap${c.k}`} maxLength={100} value={c.titulo} onChange={(e) => setCaps((x) => x.map((y) => (y.k === c.k ? { ...y, titulo: e.target.value } : y)))} placeholder="Ej.: Baño" /></div>
                {caps.length > 1 && <b>{euros(totales(suyas.map((l) => ({ quantity: num(l.quantity), price: num(l.price) })), 0).base)}</b>}
              </div>
              <ol className="partidas">
                {suyas.map((l) => (
            <li key={l.k}>
              <div className="con"><label htmlFor={`c${l.k}`}>Partida {lineas.indexOf(l) + 1}</label><input id={`c${l.k}`} list="tarifas" required maxLength={300} value={l.concept} onChange={(e) => cambia(l.k, { concept: e.target.value })} placeholder="Ej.: Alicatado de paredes" /></div>
              <div><label htmlFor={`n${l.k}`}>Cantidad</label><input id={`n${l.k}`} {...CASILLA_NUMERO} required value={l.quantity} onChange={(e) => cambia(l.k, { quantity: e.target.value })} /></div>
              <div><label htmlFor={`u${l.k}`}>Unidad</label><select id={`u${l.k}`} value={l.unit} onChange={(e) => cambia(l.k, { unit: e.target.value })}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></div>
              <div><label htmlFor={`e${l.k}`}>Precio (€)</label><input id={`e${l.k}`} {...CASILLA_NUMERO} required value={l.price} onChange={(e) => cambia(l.k, { price: e.target.value })} placeholder="0" /></div>
              <div className="imp"><b>{euros(totales([{ quantity: num(l.quantity), price: num(l.price) }], 0).base)}</b>
                {lineas.length > 1 && <button type="button" className="icono-btn mal" aria-label={`Quitar la partida ${lineas.indexOf(l) + 1}`} onClick={() => quitar(l)}><Icono n="borrar" /></button>}
              </div>
              {(l.notaPrecio || l.notaCantidad) && <p className="nota">{[l.notaCantidad, l.notaPrecio].filter(Boolean).join(" · ")}</p>}
              {abiertas.includes(l.k)
                ? <div className="det"><label htmlFor={`d${l.k}`}>Qué incluye</label><textarea id={`d${l.k}`} rows={3} maxLength={1500} value={l.detail} onChange={(e) => setLineas((x) => x.map((y) => (y.k === l.k ? { ...y, detail: e.target.value } : y)))} placeholder="Materiales, cómo se hace, qué no entra" /></div>
                : <button type="button" className="enlace det" aria-label={`${l.detail ? "Cambiar la" : "Añadir"} descripción de la partida ${lineas.indexOf(l) + 1}`} onClick={() => { setAbiertas((x) => [...x, l.k]); enfocar(`d${l.k}`); }}>{l.detail ? <span className="det-txt">{l.detail}</span> : "Añadir descripción"}</button>}
            </li>
                ))}
              </ol>
              <button type="button" className="btn-secondary" aria-label={caps.length > 1 ? `Añadir partida a ${c.titulo || `capítulo ${n + 1}`}` : "Añadir partida"} onClick={() => enfocar(`c${anadir(c.k)}`)}><Icono n="mas" />Añadir partida</button>
            </div>
          );
        })}
        <button type="button" className="btn-secondary" style={{ marginTop: "18px" }} onClick={() => { const k = ++clave.current; setCaps((x) => [...x, { k, titulo: "" }]); anadir(k); enfocar(`cap${k}`); }}><Icono n="mas" />Añadir capítulo</button>
      </section>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Condiciones</h2>
        <div className="forma-col">
          <div style={{ maxWidth: "240px" }}><label htmlFor="q-i">IVA</label><select id="q-i" value={iva} onChange={(e) => setIva(Number(e.target.value))}><option value={21}>21 %</option><option value={10}>10 %</option><option value={0}>Sin IVA</option></select></div>
          <div><label htmlFor="q-n">Notas para el cliente</label><textarea id="q-n" name="notes" rows={4} maxLength={3000} defaultValue={inicial?.notes} placeholder={"Una condición por línea. Ej.:\nNo incluye azulejos ni sanitarios.\nSe paga la mitad al empezar y el resto al terminar."} style={{ width: "100%", padding: "10px 13px" }} /></div>
        </div>
      </section>

      {error && <p role="alert" className="caja-error">{error}</p>}
      <div className="presu-pie">
        <div><span>Total{iva ? " con IVA" : ""}</span><strong>{euros(t.total)}</strong></div>
        <span style={{ display: "flex", gap: "10px" }}>
          <Link href={inicial?.id ? `/dashboard/presupuestos/${inicial.id}` : "/dashboard/presupuestos"} className="btn-secondary" onClick={() => { if (!inicial) olvidar(); }}>Cancelar</Link>
          <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button>
        </span>
      </div>
      <UpgradeModal isOpen={!!mejorar} onClose={() => setMejorar(null)} reason={mejorar ?? undefined} />
    </form>
  );
}
