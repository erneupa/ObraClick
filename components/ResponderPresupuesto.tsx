"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icono from "@/components/Icono";
import SignaturePad from "@/components/SignaturePad";
import { responderPresupuesto } from "@/lib/acciones-presupuestos";

export default function ResponderPresupuesto({ token, version, estado, empresa }: { token: string; version: string; estado: string; empresa: string }) {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [firma, setFirma] = useState<string | null>(null);
  const [firmando, setFirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (estado !== "ENVIADO") {
    return <p className="respuesta" role="status">{estado === "ACEPTADO" ? `Has aceptado este presupuesto. ${empresa} ya lo sabe.` : estado === "CADUCADO" ? `Este presupuesto ha caducado. Pide uno nuevo a ${empresa}.` : `Has rechazado este presupuesto. Si cambias de idea, habla con ${empresa}.`}</p>;
  }

  async function responder(acepta: boolean) {
    if (!acepta && !confirm("¿Rechazar este presupuesto?")) return;
    setOcupado(true); setError(null);
    try {
      const r = await responderPresupuesto(token, version, acepta, nombre, firma);
      if (r.ok) router.refresh(); else setError(r.error);
    } catch { setError("No se ha podido enviar. Prueba otra vez."); }
    setOcupado(false);
  }

  return (
    <form className="glass-panel responder" onSubmit={(e) => { e.preventDefault(); responder(true); }}>
      <h2>¿Lo aceptas?</h2>
      <div><label className="campo" htmlFor="r-n">Tu nombre y apellidos</label><input id="r-n" type="text" required maxLength={100} autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
      {firma ? <div className="firmado"><img src={firma} alt="Tu firma" /><button type="button" className="enlace" style={{ minHeight: "44px" }} onClick={() => setFirma(null)}>Quitar la firma</button></div>
        : <button type="button" className="btn-secondary" onClick={() => setFirmando(true)}><Icono n="firma" />Firmar con el dedo (opcional)</button>}
      {error && <p role="alert" className="caja-error">{error}</p>}
      <div style={{ display: "flex", gap: "10px" }}>
        <button type="button" className="btn-secondary" style={{ flex: 1 }} disabled={ocupado} onClick={() => responder(false)}>Rechazar</button>
        <button type="submit" className="btn-primary" style={{ flex: 2 }} disabled={ocupado}>{ocupado ? "Enviando…" : "Aceptar presupuesto"}</button>
      </div>
      <p className="text-secondary" style={{ margin: 0, fontSize: "14px" }}>Se guarda tu nombre, la fecha y la firma si la pones, y se avisa a {empresa}.</p>
      {firmando && <SignaturePad title="Tu firma" onSave={(f) => { setFirma(f); setFirmando(false); }} onCancel={() => setFirmando(false)} />}
    </form>
  );
}
