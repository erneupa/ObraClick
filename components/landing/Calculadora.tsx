"use client";

import { useId, useState } from "react";
import { calculadoras, validar, dibujar, num, type Campo, type Resultado } from "@/lib/calculadoras";
import type { Valores } from "@/lib/calculadoras/formulas";
import s from "./landing.module.css";

const inicial = (campos: Campo[]) =>
  Object.fromEntries(campos.map((c) => [c.id, c.v === null ? "" : c.opciones ? String(c.v) : num(c.v)]));

export default function Calculadora({ slug, titulo }: { slug: string; titulo: string }) {
  const { campos, calcular } = calculadoras[slug];
  const base = useId();
  const [textos, setTextos] = useState<Record<string, string>>(() => inicial(campos));
  const [aviso, setAviso] = useState("");

  const errores: Record<string, string> = {};
  const valores: Valores = {};
  for (const c of campos) {
    const r = validar(c, textos[c.id]);
    if (r.msg) errores[c.id] = r.msg;
    else if (typeof r.valor === "number") valores[c.id] = r.valor;
  }
  let res: Resultado | null = null;
  if (Object.keys(errores).length === 0) {
    const r = calcular(valores);
    if ("error" in r) errores[r.error.campo] = r.error.msg;
    else res = r;
  }

  async function copiar() {
    if (!res) return;
    const texto = [titulo, `${res.n} ${res.u}. ${res.frase}`, ...res.filas.map((f) => f.join(": "))].join("\n");
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Resultado copiado.");
    } catch {
      setAviso("Tu navegador no deja copiar. Mantén pulsado el texto para seleccionarlo.");
    }
  }

  const cambia = (id: string, valor: string) => { setAviso(""); setTextos({ ...textos, [id]: valor }); };

  return (
    <form className={s.calc} noValidate onSubmit={(e) => e.preventDefault()}>
      <div className={s.campos}>
        {campos.map((c) => {
          const id = `${base}-${c.id}`, error = errores[c.id];
          const comun = { id, value: textos[c.id], "aria-invalid": !!error, "aria-describedby": `${id}-nota` };
          return (
            <div key={c.id}>
              <label htmlFor={id}>{c.et}</label>
              <div className={s.con}>
                {c.opciones ? (
                  <select {...comun} onChange={(e) => cambia(c.id, e.target.value)}>
                    {c.opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                ) : (
                  <input {...comun} type="text" inputMode={c.entero ? "numeric" : "decimal"} autoComplete="off" onChange={(e) => cambia(c.id, e.target.value)} />
                )}
                {c.u && <span>{c.u}</span>}
              </div>
              <p id={`${id}-nota`} className={error ? s.error : s.ayuda}>{error || c.ay}</p>
            </div>
          );
        })}
      </div>
      <div className={s.res}>
        <h2>{slug === "aire-acondicionado" ? "Gastas, más o menos" : "Necesitas, más o menos"}</h2>
        <div aria-live="polite">
          <p className={s.cifra}><strong>{res?.n ?? "—"}</strong> {res?.u}</p>
          <p>{res?.frase ?? "Corrige los datos marcados para ver el resultado."}</p>
        </div>
        {res && (
          <>
            {/* dibujar() solo recibe números ya validados */}
            <div className={s.plano} dangerouslySetInnerHTML={{ __html: dibujar(res.dibujo) }} />
            <dl>{res.filas.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
          </>
        )}
        <div className={s.botones}>
          <button type="button" className={s.amarillo} onClick={copiar} disabled={!res}>Copiar resultado</button>
          <button type="button" className={s.linea} onClick={() => { setTextos(inicial(campos)); setAviso("Medidas de ejemplo restauradas."); }}>Reiniciar</button>
        </div>
        <p role="status" className={s.aviso}>{aviso}</p>
      </div>
    </form>
  );
}
