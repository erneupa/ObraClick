"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icono from "@/components/Icono";
import { toast } from "@/components/ToastProvider";
import { CAMBIO, type Contexto, type ParteCuerpo, SinConexion, descartar, enviar, guardarContexto, pendientes } from "@/lib/cola";

/** Prepara el modo sin cobertura y envía los partes que quedaron guardados en el móvil. */
export default function ColaPartes({ contexto }: { contexto: Contexto }) {
  const router = useRouter();
  const [cola, setCola] = useState<ParteCuerpo[]>([]);
  const [fallo, setFallo] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);
  const { userId } = contexto;

  const mirar = useCallback(() => pendientes(userId).then(setCola).catch(() => {}), [userId]);

  const mandar = useCallback(async () => {
    if (enviando.current || !navigator.onLine) return;
    enviando.current = true;
    setOcupado(true);
    let hechos = 0;
    try {
      for (const p of await pendientes(userId)) {
        try {
          await enviar(p);
          await descartar(p.clientId);
          hechos++;
          setFallo(null);
        } catch (e) {
          if (!(e instanceof SinConexion)) setFallo(`«${p.title}»: ${(e as Error).message}.`);
          else break;
        }
      }
    } catch { /* el navegador no deja usar el almacén */ } finally {
      enviando.current = false;
      setOcupado(false);
    }
    if (hechos) {
      toast(hechos === 1 ? "Parte enviado" : `${hechos} partes enviados`, "success");
      router.refresh();
    }
  }, [userId, router]);

  useEffect(() => {
    guardarContexto(contexto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(contexto)]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((r) => r.active?.postMessage("actualiza")).catch(() => {});
    }
    const t = setTimeout(() => { mirar(); mandar(); }, 0);
    window.addEventListener("online", mandar);
    window.addEventListener(CAMBIO, mirar);
    return () => { clearTimeout(t); window.removeEventListener("online", mandar); window.removeEventListener(CAMBIO, mirar); };
  }, [mirar, mandar]);

  if (!cola.length) return null;
  return (
    <div className="cola" role="status">
      <Icono n="tiempo" t={22} />
      <div>
        <b>{cola.length === 1 ? "1 parte sin enviar" : `${cola.length} partes sin enviar`}</b>
        <span>{fallo ?? "Está guardado en este móvil. Se envía solo cuando haya cobertura."}</span>
      </div>
      <button type="button" className="btn-secondary" disabled={ocupado} onClick={mandar}>{ocupado ? "Enviando…" : "Enviar ahora"}</button>
      {fallo && <button type="button" className="btn-secondary" onClick={() => { if (confirm("¿Borrar los partes que no se han podido enviar?")) Promise.all(cola.map((p) => descartar(p.clientId))).then(() => setFallo(null)); }}>Borrar</button>}
    </div>
  );
}
