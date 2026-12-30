import { notFound } from "next/navigation";
import PresupuestoHoja from "@/components/PresupuestoHoja";
import PresupuestoPdf from "@/components/PresupuestoPdf";
import ResponderPresupuesto from "@/components/ResponderPresupuesto";
import { fecha } from "@/lib/formato";
import { prisma } from "@/lib/prisma";
import { SELECT_EMPRESA, empresaDe, isProPlan } from "@/lib/servidor";

export const instant = false;
export const metadata = { title: "Presupuesto", robots: { index: false, follow: false } };

export default async function PresupuestoClientePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const fila = await prisma.quote.findUnique({
    where: { token },
    include: { items: { orderBy: { order: "asc" } }, user: { select: { ...SELECT_EMPRESA, plan: true } }, project: { select: { clientToken: true } } },
  });
  if (!fila || fila.status === "BORRADOR") notFound();
  // Solo sale hacia el navegador lo que el cliente tiene que ver
  const { user, project, userId: _u, token: _t, projectId: _p, clientPhone: _c, clientTaxId, ...resto } = fila;
  // El enlace se puede reenviar: el DNI va casi todo tapado
  const q = { ...resto, clientTaxId: clientTaxId && clientTaxId.replace(/[^\s-](?=(?:[\s-]*[^\s-]){4})/g, "*") };
  const empresa = empresaDe(user);
  const caducado = q.status === "ENVIADO" && !!q.validUntil && q.validUntil < new Date();

  return (
    <div className="portal">
      <header className="portal-cab simple">
        <div className="ancho"><div>
          {empresa.logo && <img className="logo-empresa" src={empresa.logo} alt="" />}
          <p className="portal-marca">{empresa.nombre}</p>
          <h1>{q.title}</h1>
          <p>{[`Presupuesto ${q.number}`, fecha(q.createdAt), q.clientName && `Para ${q.clientName}`, q.location].filter(Boolean).join(" · ")}</p>
          {q.validUntil && q.status === "ENVIADO" && <p>{caducado ? "Caducó" : "Vale hasta"} el {fecha(q.validUntil)}</p>}
        </div></div>
      </header>
      <main className="ancho" style={{ paddingBottom: "50px" }}>
        <PresupuestoHoja q={q} empresa={empresa} />
        <div className="fila-botones" style={{ margin: "18px 0" }}>
          <PresupuestoPdf token={token} q={q} empresa={empresa} isPro={isProPlan(user.plan)} />
          {q.status === "ACEPTADO" && project?.clientToken && <a className="btn-primary" href={`/obra/${project.clientToken}`}>Ver cómo va la obra</a>}
        </div>
        <ResponderPresupuesto token={token} version={q.updatedAt.toISOString()} estado={caducado ? "CADUCADO" : q.status} empresa={empresa.nombre} />
      </main>
    </div>
  );
}
