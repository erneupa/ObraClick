"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ESTADO_EXTRA, type ExtraVista } from "@/components/ExtrasObra";
import { responderExtra } from "@/lib/acciones-presupuestos";
import { euros, fecha } from "@/lib/formato";

export default function ResponderExtra({ token, extra: x }: { token: string; extra: ExtraVista }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function responder(acepta: boolean) {
    if (!nombre.trim()) { setError("Pon tu nombre y apellidos."); return; }
    setOcupado(true); setError(null);
    try {
      const r = await responderExtra(token, x.id, x.amount, acepta, nombre);
      if (r.ok) router.refresh(); else setError(r.error);
    } catch { setError("No se ha podido enviar. Prueba otra vez."); }
    setOcupado(false);
  }

  return (
    <article className="glass-panel apunte">
      <div className="arriba"><h3>{x.concept}</h3><b style={{ whiteSpace: "nowrap" }}>{euros(x.amount)} + IVA</b></div>
      {x.description && <p>{x.description}</p>}
      {x.status !== "PENDIENTE" ? (
        <div className="abajo"><span className={`etq ${ESTADO_EXTRA[x.status]?.clase}`}>{ESTADO_EXTRA[x.status]?.texto}</span>{x.decidedAt && <small style={{ margin: 0 }}>{x.decidedName}, {fecha(x.decidedAt)}</small>}</div>
      ) : !abierto ? (
        <button type="button" className="btn-primary" style={{ marginTop: "14px" }} onClick={() => setAbierto(true)}>Contestar</button>
      ) : (
        <form className="forma-col" style={{ marginTop: "14px" }} onSubmit={(e) => { e.preventDefault(); responder(true); }}>
          <div><label className="campo" htmlFor={`n${x.id}`}>Tu nombre y apellidos</label><input id={`n${x.id}`} type="text" maxLength={100} autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus /></div>
          {error && <p role="alert" className="caja-error">{error}</p>}
          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="btn-secondary" style={{ flex: 1 }} disabled={ocupado} onClick={() => responder(false)}>Rechazar</button>
            <button type="submit" className="btn-primary" style={{ flex: 2 }} disabled={ocupado}>{ocupado ? "Enviando…" : "Aprobar extra"}</button>
          </div>
        </form>
      )}
    </article>
  );
}
