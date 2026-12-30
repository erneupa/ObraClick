import Link from "next/link";
import { notFound } from "next/navigation";
import TrabajoObra from "@/components/TrabajoObra";
import { prisma } from "@/lib/prisma";
import { puedeCorregir } from "@/lib/trabajo";
import { accesoObra, getSessionUser, isTrialExpired } from "@/lib/servidor";

export const instant = false;

export default async function TrabajoObraPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  const acceso = await accesoObra(user.id, id);
  if (!acceso?.member || acceso.project.status === "FINALIZADA") notFound();
  // Solo lo que necesita para trabajar: ni presupuesto, ni gastos, ni coste por hora
  const obra = await prisma.project.findUniqueOrThrow({
    where: { id },
    select: {
      id: true, name: true, location: true,
      milestones: { select: { id: true, title: true, completed: true }, orderBy: { order: "asc" } },
      dailyReports: { select: { id: true, title: true, notes: true, createdAt: true, authorName: true, authorId: true, clientVisible: true, weather: true, workersCount: true, signatureUrl: true, imageUrl: true, photos: { select: { id: true }, orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "desc" }, take: 10 },
      incidents: { where: { status: { not: "RESUELTA" } }, select: { id: true, title: true, description: true, priority: true }, orderBy: { createdAt: "desc" } },
      timeEntries: { where: { teamMemberId: acceso.member.id }, select: { id: true, date: true, hours: true, note: true, memberName: true }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 30 },
    },
  });
  return (
    <>
      <p style={{ margin: "0 0 14px" }}><Link className="volver" href="/trabajo">← Mis obras</Link></p>
      <div className="titulo-pag" style={{ marginBottom: "18px" }}><div><h1>{obra.name}</h1><p>{obra.location}</p></div></div>
      {isTrialExpired(acceso.owner)
        ? <div className="aviso-prueba fin"><p><b>Tu empresa tiene la cuenta parada.</b> Puedes ver la obra, pero no apuntar nada.</p></div>
        : null}
      <TrabajoObra obra={{ ...obra, dailyReports: obra.dailyReports.map(({ authorId, clientVisible, signatureUrl, ...r }) => { const mio = puedeCorregir({ authorId, clientVisible, createdAt: r.createdAt }, user.id); return { ...r, signatureUrl: mio ? signatureUrl : null, mio }; }) }} userId={user.id} />
    </>
  );
}
