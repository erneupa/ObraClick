import Link from "next/link";
import { notFound } from "next/navigation";
import PresupuestoAcciones from "@/components/PresupuestoAcciones";
import PresupuestoEditor from "@/components/PresupuestoEditor";
import PresupuestoHoja from "@/components/PresupuestoHoja";
import PresupuestoPdf from "@/components/PresupuestoPdf";
import { ESTADOS_PRESUPUESTO, fecha } from "@/lib/formato";
import { prisma } from "@/lib/prisma";
import { SELECT_EMPRESA, empresaDe, usuarioDePagina, isProPlan } from "@/lib/servidor";
import { tarifasDe } from "@/lib/tarifas";

export const instant = false;
export const metadata = { title: "Presupuesto" };

export default async function PresupuestoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ editar?: string }> }) {
  const user = await usuarioDePagina();
  const { id } = await params;
  const q = await prisma.quote.findFirst({ where: { id, userId: user.id }, include: { items: { orderBy: { order: "asc" } } } });
  if (!q) notFound();

  if ((await searchParams).editar && q.status !== "ACEPTADO") {
    return (
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div className="titulo-pag"><div><h1>Editar presupuesto</h1>{q.status === "ENVIADO" && <p>Tu cliente verá los cambios en el mismo enlace.</p>}</div></div>
        <PresupuestoEditor userId={user.id} tarifas={await tarifasDe(user.id)} inicial={{
          id: q.id, title: q.title, clientName: q.clientName ?? "", clientPhone: q.clientPhone ?? "", clientTaxId: q.clientTaxId ?? "", location: q.location ?? "", notes: q.notes ?? "", taxRate: q.taxRate,
          validUntil: q.validUntil ? q.validUntil.toISOString().slice(0, 10) : "", items: q.items.map(({ chapter, concept, detail, unit, quantity, price }) => ({ chapter, concept, detail, unit, quantity, price })),
        }} />
      </div>
    );
  }

  const empresa = empresaDe(await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: SELECT_EMPRESA }));
  const estado = ESTADOS_PRESUPUESTO[q.status] ?? ESTADOS_PRESUPUESTO.BORRADOR;
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <p style={{ margin: "0 0 18px" }}><Link className="volver" href="/dashboard/presupuestos">← Presupuestos</Link></p>
      <div className="titulo-pag" style={{ marginBottom: "16px" }}>
        <div>
          <span className={`etq ${estado.clase}`}>{estado.texto}</span>
          <h1 style={{ marginTop: "8px" }}>{q.title}</h1>
          <p>{[q.number, q.clientName, q.location, q.validUntil && `vale hasta el ${fecha(q.validUntil)}`].filter(Boolean).join(" · ")}</p>
        </div>
      </div>
      <div className="fila-botones">
        <PresupuestoAcciones id={q.id} titulo={q.title} estado={q.status} projectId={q.projectId} />
        <PresupuestoPdf q={q} empresa={empresa} isPro={isProPlan(user.plan)} />
      </div>
      {!empresa.logo && !empresa.telefono && <p className="text-secondary" style={{ margin: "0 0 14px" }}><Link className="enlace" href="/dashboard/settings">Pon tu logo y tu teléfono</Link> para que salgan en el presupuesto.</p>}
      <PresupuestoHoja q={q} empresa={empresa} />
    </div>
  );
}
