import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import EdificioObra from "@/components/EdificioObra";
import Fotos from "@/components/Fotos";
import ResponderExtra from "@/components/ResponderExtra";
import Icono from "@/components/Icono";
import { Logo } from "@/components/DashboardSidebar";
import { ESTADOS, euros, fecha } from "@/lib/formato";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const project = await prisma.project.findUnique({
    where: { clientToken: token },
    select: { name: true, clientName: true },
  });

  if (!project) return { title: "Obra no encontrada" };

  return {
    title: `${project.name}: cómo va la obra`,
    description: `Seguimiento en tiempo real de la obra "${project.name}"${project.clientName ? ` para ${project.clientName}` : ""}. Consulta hitos, avance y fotografías.`,
    robots: { index: false, follow: false },
  };
}

export default async function ClientPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const project = await prisma.project.findUnique({
    where: { clientToken: token },
    include: {
      milestones: { orderBy: { order: "asc" } },
      dailyReports: { where: { clientVisible: true }, orderBy: { createdAt: "desc" }, take: 20, include: { photos: { select: { id: true }, orderBy: { createdAt: "asc" } } } },
      extras: { orderBy: { createdAt: "desc" } },
      user: { select: { companyName: true } },
      incidents: { where: { clientVisible: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!project) {
    notFound();
  }

  const abiertas = project.incidents.filter((i) => i.status !== "RESUELTA").length;
  const hechos = project.milestones.filter((m) => m.completed).length;
  const estado = ESTADOS[project.status] ?? ESTADOS.EN_EJECUCION;

  return (
    <div className="portal">
      <header className="portal-cab">
        <div className="ancho">
          <div>
            <p className="portal-marca"><Logo t={28} />{project.user.companyName || "CertiObra"}</p>
            <h1>{project.name}</h1>
            <p>{[project.location, project.clientName].filter(Boolean).join(" · ")}</p>
            {project.description && <p>{project.description}</p>}
            <p style={{ marginTop: "18px" }}><span className={`etq ${estado.clase}`}>{estado.texto}</span></p>
            <p className="portal-avance"><strong>{hechos} de {project.milestones.length}</strong> hitos terminados</p>
          </div>
          <EdificioObra hitos={project.milestones} />
        </div>
      </header>

      <main className="ancho">
        <div className="resumen dos">
          <div><span>Presupuesto</span><strong>{euros(project.budget)}</strong></div>
          {project.incidents.length > 0 ? <div><span>Incidencias abiertas</span><strong>{abiertas}</strong></div> : <div><span>Entrega prevista</span><strong>{project.endDate ? fecha(project.endDate) : "Sin fecha"}</strong></div>}
        </div>

        {project.extras.length > 0 && (
          <section style={{ padding: 0 }}>
            <h2>Extras</h2>
            {project.extras.map((x) => <ResponderExtra key={x.id} token={token} extra={x} />)}
          </section>
        )}

        <section style={{ padding: 0 }}>
          <h2>Cómo va la obra</h2>
          <ol className="portal-hitos">
            {project.milestones.map((m) => (
              <li key={m.id} data-hecho={m.completed}>
                <span className="punto">{m.completed && <Icono n="bien" t={16} />}</span>
                <span><b>{m.title}</b>{m.description && <small>{m.description}</small>}<small>{m.completed ? `Terminado${m.completedAt ? ` el ${fecha(m.completedAt)}` : ""}` : "Pendiente"}</small></span>
              </li>
            ))}
          </ol>
        </section>

        {project.dailyReports.length > 0 && (
          <section style={{ padding: 0 }}>
            <h2>Últimos partes</h2>
            {project.dailyReports.map((r) => (
              <article key={r.id} className="portal-parte">
                <div>
                  <h3>{r.title}</h3>
                  <small>{[fecha(r.createdAt), r.weather, r.workersCount > 0 && `${r.workersCount} ${r.workersCount === 1 ? "operario" : "operarios"}`].filter(Boolean).join(" · ")}</small>
                  <p>{r.notes}</p>
                  <Fotos fotos={[...(r.imageUrl ? [r.imageUrl] : []), ...r.photos.map((f) => `/api/fotos/${f.id}?t=${token}`)]} titulo={r.title} />
                  {r.signatureUrl && <p className="firma"><img src={r.signatureUrl} alt="Firma del parte" />Firmado en obra</p>}
                </div>
              </article>
            ))}
          </section>
        )}

        {project.incidents.length > 0 && (
          <section style={{ padding: 0 }}>
            <h2>Incidencias</h2>
            <ul className="lista-lineas">
              {project.incidents.map((inc) => (
                <li key={inc.id} style={{ display: "flex", justifyContent: "space-between", gap: "14px", alignItems: "flex-start" }}>
                  <span><b>{inc.title}</b>{inc.description && <><br />{inc.description}</>}<br /><small>{fecha(inc.createdAt)}</small></span>
                  <span className={`etq ${inc.status === "RESUELTA" ? "ok" : inc.status === "ABIERTA" ? "mal" : "aviso"}`}>{inc.status === "RESUELTA" ? "Resuelta" : inc.status === "ABIERTA" ? "Abierta" : "En proceso"}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer style={{ background: "none", border: 0, color: "var(--text-secondary)", padding: "24px 0 40px" }}>Página creada con <Link href="/" className="enlace">CertiObra</Link></footer>
      </main>
    </div>
  );
}
