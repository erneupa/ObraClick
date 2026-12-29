"use client";

import { useState } from "react";
import { upgradeToPro, downgradeToFree } from "@/lib/actions";
import { diasDePrueba } from "@/lib/formato";
import { CONTACTO } from "@/lib/site";

type Props = { currentPlan: string; projectCount: number; teamCount: number; trialEndsAt?: string | null };

const preguntas: [string, string][] = [
  ["¿Hay permanencia?", "No. Puedes dejar el plan Pro cuando quieras desde esta pantalla."],
  ["¿Qué pasa con mis obras si dejo Pro?", "No se borran. Podrás verlas, pero si tu prueba ya terminó no podrás añadir ni cambiar datos."],
  ["¿Cómo se paga?", "Estamos en beta y el pago con tarjeta aún no está activo. Escríbenos y te activamos el plan."],
];

export default function SubscriptionClient({ currentPlan, projectCount, teamCount, trialEndsAt = null }: Props) {
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const isPro = currentPlan === "PRO" || currentPlan === "ENTERPRISE";
  const dias = diasDePrueba(currentPlan, trialEndsAt);

  async function cambiar(aPro: boolean) {
    if (!aPro && !confirm("¿Dejar el plan Pro? Tus obras no se borran.")) return;
    setCargando(true);
    setAviso(null);
    try {
      const r = aPro ? await upgradeToPro() : await downgradeToFree();
      if (!r.ok) { setAviso({ ok: false, texto: r.error }); return; }
      setAviso({ ok: true, texto: aPro ? "Plan Pro activado." : "Has dejado el plan Pro." });
      setTimeout(() => window.location.reload(), 1000);
    } catch {
      setAviso({ ok: false, texto: "No se ha podido cambiar el plan. Prueba otra vez." });
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ maxWidth: "980px", margin: "0 auto" }}>
      <div className="titulo-pag">
        <div>
          <h1>Tu plan</h1>
          <p>{isPro ? "Tienes el plan Pro." : dias === null ? "Estás en la prueba." : dias > 0 ? `Te ${dias === 1 ? "queda 1 día" : `quedan ${dias} días`} de prueba.` : "Tu prueba ha terminado: puedes ver tus datos, pero no cambiarlos."}</p>
        </div>
      </div>

      {aviso && <p role="alert" style={{ margin: "0 0 20px", padding: "14px 16px", borderRadius: "8px", background: aviso.ok ? "var(--tinte-ok)" : "var(--tinte-aviso)", lineHeight: 1.5 }}>{aviso.texto}{!aviso.ok && <> <a className="enlace" href={`mailto:${CONTACTO}?subject=Quiero%20el%20plan%20Pro`}>{CONTACTO}</a></>}</p>}

      <div className="planes-app">
        <div>
          <h2>Prueba {!isPro && <span className="etq azul">Tu plan</span>}</h2>
          <p className="precio"><strong>0 €</strong> durante 14 días</p>
          <ul>
            <li>1 obra {!isPro && <span className="text-secondary">(tienes {projectCount})</span>}</li>
            <li>2 personas en el equipo {!isPro && <span className="text-secondary">(tienes {teamCount})</span>}</li>
            <li>Presupuestos, partes, horas y gastos</li>
            <li>PDF con marca de agua</li>
          </ul>
          {isPro && <button type="button" className="btn-secondary" disabled={cargando} onClick={() => cambiar(false)}>Dejar el plan Pro</button>}
        </div>
        <div className="pro">
          <h2>Pro {isPro && <span className="etq">Tu plan</span>}</h2>
          <p className="precio"><strong>79 €</strong> al mes + IVA</p>
          <ul><li>Obras sin límite</li><li>Equipo sin límite</li><li>Todo lo de la prueba</li><li>PDF sin marca de agua</li></ul>
          {!isPro && <button type="button" className="btn-primary btn-amarillo" disabled={cargando} onClick={() => cambiar(true)}>{cargando ? "Un momento…" : "Quiero el plan Pro"}</button>}
        </div>
      </div>

      <h2 className="panel-tit" style={{ margin: "36px 0 6px" }}>Preguntas</h2>
      {preguntas.map(([q, a]) => <details key={q} className="pregunta"><summary>{q}</summary><p>{a}</p></details>)}
    </div>
  );
}
