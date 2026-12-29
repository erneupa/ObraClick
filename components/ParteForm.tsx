"use client";

import { useId, useState } from "react";
import Icono from "@/components/Icono";
import SignaturePad from "@/components/SignaturePad";
import { toast } from "@/components/ToastProvider";
import { type ParteCuerpo, SinConexion, encolar, enviar } from "@/lib/cola";
import { MAX_FOTOS, comprimir } from "@/lib/imagen";

export type ParteGuardado = {
  id: string; title: string; notes: string; weather: string | null; workersCount: number;
  imageUrl: string | null; signatureUrl: string | null; photos: { id: string }[];
};
type Foto = { clave: string; src: string; nueva: boolean };

const TIEMPO = ["Soleado", "Nublado", "Lluvia ligera", "Temporal / Viento"];
const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function ParteForm({ userId, projectId, parte, sinRed = false, alGuardar, alCancelar, alCaducar }: {
  userId: string; projectId: string; parte?: ParteGuardado; sinRed?: boolean;
  alGuardar: (enviado: boolean) => void; alCancelar?: () => void; alCaducar?: () => void;
}) {
  const uid = useId();
  const [fotos, setFotos] = useState<Foto[]>(() => parte ? [
    ...(parte.imageUrl ? [{ clave: "vieja", src: parte.imageUrl, nueva: false }] : []),
    ...parte.photos.map((p) => ({ clave: p.id, src: `/api/fotos/${p.id}`, nueva: false })),
  ] : []);
  const [quitar, setQuitar] = useState<string[]>([]);
  const [firma, setFirma] = useState<string | null>(parte?.signatureUrl ?? null);
  const [firmaCambiada, setFirmaCambiada] = useState(false);
  const [firmando, setFirmando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  // El mismo identificador en cada intento: si se reenvía, no se duplica
  const [clientId, setClientId] = useState(nuevoId);

  async function añadir(e: React.ChangeEvent<HTMLInputElement>) {
    const elegidas = Array.from(e.target.files ?? []);
    e.target.value = "";
    const caben = MAX_FOTOS - fotos.length;
    if (elegidas.length > caben) toast(`Caben ${MAX_FOTOS} fotos por parte`, "info");
    for (const a of elegidas.slice(0, caben)) {
      try {
        const src = await comprimir(a);
        setFotos((f) => [...f, { clave: nuevoId(), src, nueva: true }]);
      } catch { toast(`No se ha podido leer «${a.name}»`, "error"); }
    }
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const t = (k: string) => String(d.get(k) ?? "").trim();
    const cuerpo: ParteCuerpo = {
      clientId, userId, projectId, id: parte?.id,
      title: t("title"), notes: t("notes"), weather: t("weather"), workersCount: Number(t("workersCount")) || 0,
      fotos: fotos.filter((f) => f.nueva).map((f) => f.src),
      ...(parte ? { quitar, ...(firmaCambiada ? { firma } : {}) } : { firma: firma ?? undefined }),
      fecha: new Date().toISOString(),
    };
    setOcupado(true);
    let enviado = true;
    try {
      if (sinRed && !navigator.onLine) throw new SinConexion();
      await enviar(cuerpo);
      toast(parte ? "Parte cambiado" : "Parte guardado", "success");
    } catch (err) {
      if (!(err instanceof SinConexion)) {
        if ((err as { status?: number }).status === 402 && alCaducar) alCaducar();
        else toast((err as Error).message, "error");
        setOcupado(false);
        return;
      }
      if (parte) { toast("Sin conexión. No cierres y prueba otra vez.", "error"); setOcupado(false); return; }
      try {
        await encolar(cuerpo);
        enviado = false;
        toast("Sin cobertura: guardado en el móvil", "info");
      } catch { toast("No hay conexión y este navegador no deja guardarlo. No cierres la página.", "error"); setOcupado(false); return; }
    }
    form.reset();
    setFotos([]); setFirma(null); setClientId(nuevoId()); setOcupado(false);
    alGuardar(enviado);
  }

  return (
    <>
      <form onSubmit={guardar} className="forma-col">
        <div>
          <label htmlFor={`${uid}t`} className="campo">Resumen del día *</label>
          <input id={`${uid}t`} type="text" name="title" required maxLength={150} defaultValue={parte?.title} placeholder="Ej.: Tabiques de la planta 2" />
        </div>
        <div className="dos-campos">
          <div>
            <label htmlFor={`${uid}c`} className="campo">Tiempo</label>
            <select id={`${uid}c`} name="weather" defaultValue={parte?.weather ?? "Soleado"}>
              {[...TIEMPO, ...(parte?.weather && !TIEMPO.includes(parte.weather) ? [parte.weather] : [])].map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}o`} className="campo">Operarios</label>
            <input id={`${uid}o`} type="number" name="workersCount" min={0} max={10000} inputMode="numeric" defaultValue={parte?.workersCount ?? 1} />
          </div>
        </div>
        <div>
          <label htmlFor={`${uid}n`} className="campo">Qué se ha hecho *</label>
          <textarea id={`${uid}n`} name="notes" rows={4} required maxLength={2000} defaultValue={parte?.notes} placeholder="Trabajos, material que ha llegado, lo que queda para mañana" />
        </div>
        <div>
          <span className="campo">Fotos</span>
          <div className="mini-fotos">
            {fotos.map((f, i) => (
              <span key={f.clave}>
                <img src={f.src} alt={`Foto ${i + 1}`} />
                <button type="button" aria-label={`Quitar la foto ${i + 1}`} onClick={() => { setFotos((x) => x.filter((y) => y.clave !== f.clave)); if (!f.nueva) setQuitar((q) => [...q, f.clave]); }}><Icono n="cerrar" t={16} /></button>
              </span>
            ))}
            {fotos.length < MAX_FOTOS && (
              <label className="mas-foto">
                <Icono n="foto" t={24} />{fotos.length ? "Otra" : "Añadir"}
                <input type="file" accept="image/*" multiple onChange={añadir} aria-label="Añadir fotos" />
              </label>
            )}
          </div>
        </div>
        <div>
          <span className="campo">Firma</span>
          {firma ? (
            <div className="firmado" style={{ marginTop: 0 }}>
              <img src={firma} alt="Firma" />Firmado
              <button type="button" className="enlace" style={{ minHeight: "44px" }} onClick={() => { setFirma(null); setFirmaCambiada(true); }}>Quitar</button>
            </div>
          ) : (
            <button type="button" className="btn-secondary" style={{ width: "100%" }} onClick={() => setFirmando(true)}><Icono n="firma" />Firmar</button>
          )}
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          {alCancelar && <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={alCancelar}>Cancelar</button>}
          <button type="submit" className="btn-primary" style={{ flex: 2 }} disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar parte"}</button>
        </div>
      </form>
      {firmando && <SignaturePad title="Firma del parte" onSave={(f) => { setFirma(f); setFirmaCambiada(true); setFirmando(false); }} onCancel={() => setFirmando(false)} />}
    </>
  );
}
