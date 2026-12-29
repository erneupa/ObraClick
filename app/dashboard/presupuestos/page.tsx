import Link from "next/link";
import Icono from "@/components/Icono";
import { ESTADOS_PRESUPUESTO, euros, fecha, totales } from "@/lib/formato";
import { prisma } from "@/lib/prisma";
import { usuarioDePagina } from "@/lib/servidor";

export const instant = false;
export const metadata = { title: "Presupuestos" };

export default async function PresupuestosPage() {
  const user = await usuarioDePagina();
  const lista = (await prisma.quote.findMany({
    where: { userId: user.id },
    select: { id: true, number: true, title: true, clientName: true, status: true, taxRate: true, createdAt: true, validUntil: true, items: { select: { quantity: true, price: true } } },
    orderBy: { createdAt: "desc" },
  })).map((q) => ({ ...q, total: totales(q.items, q.taxRate).total }));
  const suma = (e: string) => lista.filter((q) => q.status === e).reduce((s, q) => s + q.total, 0);
  const contestados = lista.filter((q) => q.status === "ACEPTADO" || q.status === "RECHAZADO").length;
  const nuevo = <Link href="/dashboard/presupuestos/nuevo" className="btn-primary"><Icono n="mas" />Nuevo presupuesto</Link>;

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
      <div className="titulo-pag"><div><h1>Presupuestos</h1><p>Tu cliente los acepta desde el móvil.</p></div>{lista.length > 0 && nuevo}</div>
      {lista.length === 0 ? (
        <div className="glass-panel" style={{ padding: "48px 28px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "24px" }}>Haz tu primer presupuesto</h2>
          <p className="text-secondary" style={{ maxWidth: "460px", margin: "0 auto 22px", lineHeight: 1.5 }}>Pon las partidas, mándale el enlace a tu cliente y, cuando lo acepte, se crea la obra con sus hitos.</p>
          {nuevo}
        </div>
      ) : (
        <>
          <div className="resumen tres">
            <div><span>Esperando respuesta</span><strong>{euros(suma("ENVIADO"))}</strong></div>
            <div><span>Aceptado</span><strong>{euros(suma("ACEPTADO"))}</strong></div>
            <div><span>Te aceptan</span><strong>{contestados ? `${Math.round((lista.filter((q) => q.status === "ACEPTADO").length / contestados) * 100)} %` : "Sin datos"}</strong></div>
          </div>
          <div className="glass-panel" style={{ padding: "20px 22px" }}>
            <ul className="lista-lineas">
              {lista.map((q) => {
                const caducado = q.status === "ENVIADO" && q.validUntil && q.validUntil < new Date();
                return (
                  <li key={q.id} className="gasto">
                    <span><Link href={`/dashboard/presupuestos/${q.id}`}><b>{q.title}</b></Link><br /><small>{[q.clientName, q.number, fecha(q.createdAt)].filter(Boolean).join(" · ")}</small></span>
                    <span className="importe"><b>{euros(q.total)}</b><span className={`etq ${caducado ? "aviso" : ESTADOS_PRESUPUESTO[q.status]?.clase}`}>{caducado ? "Caducado" : ESTADOS_PRESUPUESTO[q.status]?.texto}</span></span>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
