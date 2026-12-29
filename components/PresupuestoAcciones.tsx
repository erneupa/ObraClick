"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icono from "@/components/Icono";
import UpgradeModal from "@/components/UpgradeModal";
import { toast } from "@/components/ToastProvider";
import { borrarPresupuesto, compartirPresupuesto, duplicarPresupuesto, pasarAObra } from "@/lib/acciones-presupuestos";
import { compartirEnlace } from "@/lib/compartir";

export default function PresupuestoAcciones({ id, titulo, estado, projectId }: { id: string; titulo: string; estado: string; projectId: string | null }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [mejorar, setMejorar] = useState<string | null>(null);

  async function hacer(f: () => Promise<void>) {
    setOcupado(true);
    try { await f(); } catch { toast("No se ha podido hacer. Prueba otra vez.", "error"); }
    setOcupado(false);
  }

  return (
    <>
      {estado !== "ACEPTADO" && (
        <button type="button" className="btn-primary" disabled={ocupado} onClick={() => hacer(async () => {
          const r = await compartirPresupuesto(id);
          if (!r.ok) { if (r.code === "TRIAL_EXPIRED") setMejorar(r.error); else toast(r.error, "error"); return; }
          await compartirEnlace(`/presupuesto/${r.token}`, `Presupuesto: ${titulo}`);
        })}><Icono n="enlace" />{estado === "BORRADOR" ? "Enviar al cliente" : "Volver a enviar"}</button>
      )}
      {projectId ? <Link href={`/dashboard/proyectos/${projectId}`} className="btn-primary"><Icono n="obra" />Ver la obra</Link> : estado !== "RECHAZADO" && (
        <button type="button" className={estado === "ACEPTADO" ? "btn-primary" : "btn-secondary"} disabled={ocupado} onClick={() => hacer(async () => {
          if (estado !== "ACEPTADO" && !confirm("El cliente aún no lo ha aceptado aquí. ¿Crear la obra igualmente?")) return;
          const r = await pasarAObra(id);
          if (r.ok) router.push(`/dashboard/proyectos/${r.projectId}`);
          else if (r.code === "INVALID") toast(r.error, "error"); else setMejorar(r.error);
        })}><Icono n="obra" />Crear la obra</button>
      )}
      {estado !== "ACEPTADO" && <Link href={`/dashboard/presupuestos/${id}?editar=1`} className="btn-secondary"><Icono n="editar" />Editar</Link>}
      <button type="button" className="btn-secondary" disabled={ocupado} onClick={() => hacer(async () => {
        const r = await duplicarPresupuesto(id);
        if (r.ok) { toast("Copia creada", "success"); router.push(`/dashboard/presupuestos/${r.id}?editar=1`); }
        else if (r.code === "TRIAL_EXPIRED") setMejorar(r.error); else toast(r.error, "error");
      })}><Icono n="parte" />Duplicar</button>
      <button type="button" className="btn-secondary" style={{ color: "var(--mal)" }} disabled={ocupado} onClick={() => hacer(async () => {
        if (!confirm(estado === "ACEPTADO" ? "Este presupuesto está aceptado por tu cliente. ¿Eliminarlo? No se puede deshacer." : "¿Eliminar este presupuesto? El enlace dejará de funcionar.")) return;
        await borrarPresupuesto(id);
        router.push("/dashboard/presupuestos");
      })}><Icono n="borrar" />Eliminar</button>
      <UpgradeModal isOpen={!!mejorar} onClose={() => setMejorar(null)} reason={mejorar ?? undefined} />
    </>
  );
}
