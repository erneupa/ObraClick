"use client";

import { useState } from "react";
import Link from "next/link";
import Buscador from "@/components/Buscador";
import { ESTADOS_PRESUPUESTO, coincide, enCasilla, euros, fecha } from "@/lib/formato";

type Fila = { id: string; number: string; title: string; clientName: string | null; status: string; createdAt: Date | string; total: number; caducado: boolean };

export default function PresupuestosLista({ lista }: { lista: Fila[] }) {
  const [busca, setBusca] = useState("");
  const estado = (q: Fila) => (q.caducado ? { texto: "Caducado", clase: "aviso" } : ESTADOS_PRESUPUESTO[q.status]);
  const vistos = lista.filter((q) => coincide(busca, q.title, q.clientName, q.number, estado(q)?.texto, euros(q.total), enCasilla(q.total)));
  return (
    <div className="glass-panel" style={{ padding: "20px 22px" }}>
      <Buscador valor={busca} cambiar={setBusca} texto="Buscar por trabajo, cliente o número" />
      {vistos.length === 0 ? <p className="text-secondary" style={{ margin: 0 }}>No hay ningún presupuesto que coincida.</p> : (
        <ul className="lista-lineas">
          {vistos.map((q) => (
            <li key={q.id} className="gasto">
              <span><Link href={`/dashboard/presupuestos/${q.id}`}><b>{q.title}</b></Link><br /><small>{[q.clientName, q.number, fecha(q.createdAt)].filter(Boolean).join(" · ")}</small></span>
              <span className="importe"><b>{euros(q.total)}</b><span className={`etq ${estado(q)?.clase}`}>{estado(q)?.texto}</span></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
