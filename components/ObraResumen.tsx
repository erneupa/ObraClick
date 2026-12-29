import Link from "next/link";
import type { ReactNode } from "react";
import EdificioObra from "@/components/EdificioObra";
import { ESTADOS, euros } from "@/lib/formato";

export type ObraVista = {
  id: string; name: string; location: string | null; clientName: string | null; status: string;
  budget: number; spent: number; milestones: { completed: boolean }[]; incidents: { status: string }[];
};

export default function ObraResumen({ obra: o, extra }: { obra: ObraVista; extra?: ReactNode }) {
  const estado = ESTADOS[o.status] ?? ESTADOS.EN_EJECUCION;
  const abiertas = o.incidents.filter((i) => i.status !== "RESUELTA").length;
  const hechos = o.milestones.filter((m) => m.completed).length;
  const pasado = o.budget > 0 && o.spent > o.budget;
  const parte = o.budget > 0 ? Math.min(100, (o.spent / o.budget) * 100) : 0;
  return (
    <article className="obra">
      <div className="edif"><EdificioObra hitos={o.milestones} /></div>
      <div className="datos">
        <div>
          <h3><Link href={`/dashboard/proyectos/${o.id}`}>{o.name}</Link></h3>
          <p className="lugar">{[o.location || "Sin dirección", o.clientName].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="fila" style={{ justifyContent: "flex-start", alignItems: "center" }}>
          <span className={`etq ${estado.clase}`}>{estado.texto}</span>
          {abiertas > 0 && <span className="etq mal">{abiertas} {abiertas === 1 ? "incidencia" : "incidencias"}</span>}
          {extra}
        </div>
        <div>
          <div className="fila" style={{ marginBottom: "6px" }}>
            <span><b className={pasado ? "mal" : ""}>{euros(o.spent)}</b> de {euros(o.budget)}</span>
            <span>{hechos} de {o.milestones.length} hitos</span>
          </div>
          <div className="barra"><i className={pasado ? "mal" : ""} style={{ width: `${parte}%` }} /></div>
          {pasado && <p className="lugar" style={{ color: "var(--mal)", fontWeight: 600, marginTop: "6px" }}>Te has pasado {euros(o.spent - o.budget)}</p>}
        </div>
      </div>
    </article>
  );
}
