"use client";

import { useState } from "react";
import Icono from "@/components/Icono";
import { toast } from "@/components/ToastProvider";
import { guardarFondo } from "@/lib/acciones-empresa";
import { comprimirFondo } from "@/lib/imagen";

type Fondo = { tipo: string; fuerza: number; hoja: boolean; data: string | null };
const HECHOS = [["herramientas", "Herramientas"], ["plano", "Plano"], ["ladrillos", "Ladrillos"]];
const FUERZAS: [number, string][] = [[0.06, "Muy suave"], [0.12, "Suave"], [0.2, "Media"], [0.32, "Fuerte"]];

export default function FondoPresupuesto({ inicial, logo }: { inicial: Fondo | null; logo: string | null }) {
  const [f, setF] = useState<Fondo>(inicial ?? { tipo: "LOGO", fuerza: 0.06, hoja: false, data: null });
  const [nueva, setNueva] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const imagen = f.tipo === "IMAGEN" ? f.data : f.tipo === "LOGO" ? logo : null;

  async function usar(origen: Blob | string) {
    setOcupado(true);
    try {
      const data = await comprimirFondo(typeof origen === "string" ? await (await fetch(`/fondos/${origen}.svg`)).blob() : origen);
      // Una imagen se ve mejor a hoja entera y algo más marcada que un logo
      setF((x) => ({ tipo: "IMAGEN", data, hoja: true, fuerza: x.tipo === "IMAGEN" ? x.fuerza : 0.2 }));
      setNueva(true);
    } catch { toast("No se ha podido leer esa imagen", "error"); }
    setOcupado(false);
  }

  async function guardar() {
    setOcupado(true);
    try {
      const r = await guardarFondo({ ...f, data: nueva ? f.data : null });
      if (r.ok) { setNueva(false); toast("Marca de agua guardada", "success"); } else toast(r.error, "error");
    } catch { toast("No se ha podido guardar. Prueba otra vez.", "error"); }
    setOcupado(false);
  }

  return (
    <div className="fondo-ed">
      <div className="fondo-hoja" role="img" aria-label="Así queda la marca de agua en el presupuesto">
        {imagen && <img src={imagen} alt="" className={f.hoja ? "entera" : ""} style={{ opacity: f.fuerza }} />}
        <div aria-hidden="true"><b>TU EMPRESA</b><span>CAPÍTULO Nº 1 BAÑO</span><i /><i /><i className="corta" /><span>CAPÍTULO Nº 2 COCINA</span><i /><i /><i className="corta" /><b className="tot">TOTAL 4.250,00 €</b></div>
      </div>
      <div className="fondo-op">
        <fieldset>
          <legend>Qué imagen</legend>
          <div className="fila-botones">
            <label className="btn-secondary subir"><Icono n="foto" />Subir la mía<input type="file" accept="image/*" aria-label="Subir la mía" disabled={ocupado} onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ""; if (a) usar(a); }} /></label>
            {HECHOS.map(([id, nombre]) => <button key={id} type="button" className="btn-secondary" disabled={ocupado} onClick={() => usar(id)}>{nombre}</button>)}
            <button type="button" className="btn-secondary" aria-pressed={f.tipo === "LOGO"} onClick={() => setF({ ...f, tipo: "LOGO", hoja: false, fuerza: 0.06 })}>Mi logo</button>
            <button type="button" className="btn-secondary" aria-pressed={f.tipo === "NINGUNO"} onClick={() => setF({ ...f, tipo: "NINGUNO" })}>Sin fondo</button>
          </div>
          {f.tipo === "LOGO" && !logo && <p className="text-secondary">Aún no has subido tu logo, así que ahora sale sin fondo.</p>}
        </fieldset>
        {f.tipo !== "NINGUNO" && (
          <div className="dos-campos">
            <div><label htmlFor="f-f">Cuánto se nota</label><select id="f-f" value={f.fuerza} onChange={(e) => setF({ ...f, fuerza: Number(e.target.value) })}>{FUERZAS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>
            <div><label htmlFor="f-h">Tamaño</label><select id="f-h" value={f.hoja ? "1" : "0"} onChange={(e) => setF({ ...f, hoja: e.target.value === "1" })}><option value="1">Toda la hoja</option><option value="0">En el centro</option></select></div>
          </div>
        )}
        <p className="text-secondary">Usa solo imágenes tuyas o que tengas permiso para usar. Sale en todos tus presupuestos en PDF.</p>
        <button type="button" className="btn-primary" disabled={ocupado} onClick={guardar}>{ocupado ? "Un momento…" : "Guardar marca de agua"}</button>
      </div>
    </div>
  );
}
