"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Fotos from "@/components/Fotos";
import Icono from "@/components/Icono";
import ParteForm, { type ParteGuardado } from "@/components/ParteForm";
import Ventana from "@/components/Ventana";
import { toast } from "@/components/ToastProvider";
import VerCliente from "@/components/VerCliente";
import { verParte } from "@/lib/acciones-obra";
import { deleteDailyReport } from "@/lib/actions";
import { fecha } from "@/lib/formato";
import { exportSingleDailyReportPDF } from "@/lib/generatePdf";

type Parte = ParteGuardado & { clientVisible: boolean; createdAt: Date | string; authorName: string | null };

export const fotosDe = (p: { imageUrl: string | null; photos: { id: string }[] }, t = "") => [
  ...(p.imageUrl ? [p.imageUrl] : []),
  ...p.photos.map((f) => `/api/fotos/${f.id}${t && `?t=${t}`}`),
];

async function comoDatos(src: string) {
  if (src.startsWith("data:")) return src;
  const b = await (await fetch(src)).blob();
  return new Promise<string>((si, no) => { const r = new FileReader(); r.onload = () => si(r.result as string); r.onerror = no; r.readAsDataURL(b); });
}

export default function PartesObra({ obra, partes, userId, isPro, alCaducar }: {
  obra: { id: string; name: string; location: string | null; clientName: string | null };
  partes: Parte[]; userId: string; isPro: boolean; alCaducar: () => void;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<Parte | null>(null);

  async function pdf(p: Parte) {
    try {
      const fotos = await Promise.all(fotosDe(p).map(comoDatos));
      exportSingleDailyReportPDF({ projectName: obra.name, projectLocation: obra.location, clientName: obra.clientName, report: { ...p, fotos } }, isPro);
      toast("Parte descargado", "success");
    } catch { toast("No se ha podido crear el PDF", "error"); }
  }

  async function borrar(p: Parte) {
    if (!confirm("¿Eliminar este parte?")) return;
    try { await deleteDailyReport(p.id, obra.id); toast("Parte eliminado", "info"); }
    catch (e) { if ((e as Error).message?.includes("TRIAL_EXPIRED")) alCaducar(); else toast("No se ha podido eliminar", "error"); }
  }

  return (
    <div className="dashboard-two-column-grid">
      <div>
        <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Partes diarios</h2>
        {partes.length === 0 ? (
          <div className="glass-panel" style={{ padding: "28px" }}><p className="text-secondary" style={{ margin: 0 }}>Aún no hay partes. Guarda el de hoy.</p></div>
        ) : partes.map((r) => (
          <article key={r.id} className="glass-panel apunte">
            <div className="arriba">
              <div>
                <h3>{r.title}</h3>
                <small>{[fecha(r.createdAt), r.weather, `${r.workersCount} ${r.workersCount === 1 ? "operario" : "operarios"}`, r.authorName && `Escrito por ${r.authorName}`].filter(Boolean).join(" · ")}</small>
              </div>
              <span className="botones">
                <button type="button" className="icono-btn" aria-label={`Descargar en PDF: ${r.title}`} title="Descargar en PDF" onClick={() => pdf(r)}><Icono n="descargar" /></button>
                <button type="button" className="icono-btn" aria-label={`Editar ${r.title}`} title="Editar" onClick={() => setEditando(r)}><Icono n="editar" /></button>
                <button type="button" className="icono-btn mal" aria-label={`Eliminar ${r.title}`} title="Eliminar" onClick={() => borrar(r)}><Icono n="borrar" /></button>
              </span>
            </div>
            <p>{r.notes}</p>
            <Fotos fotos={fotosDe(r)} titulo={r.title} />
            {r.signatureUrl && <div className="firmado"><img src={r.signatureUrl} alt="Firma del parte" />Firmado en obra</div>}
            <div className="abajo"><VerCliente visible={r.clientVisible} titulo={r.title} cambiar={(v) => verParte(r.id, obra.id, v)} /></div>
          </article>
        ))}
      </div>
      <div>
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 className="mini-tit">Nuevo parte</h3>
          <ParteForm userId={userId} projectId={obra.id} alCaducar={alCaducar} alGuardar={(ok) => ok && router.refresh()} />
        </div>
      </div>
      {editando && (
        <Ventana titulo="Editar parte" cerrar={() => setEditando(null)}>
          <ParteForm userId={userId} projectId={obra.id} parte={editando} alCaducar={alCaducar} alCancelar={() => setEditando(null)} alGuardar={() => { setEditando(null); router.refresh(); }} />
        </Ventana>
      )}
    </div>
  );
}
