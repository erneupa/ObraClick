import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { diasDePrueba, euros, fecha } from "@/lib/formato";
import CreateProjectModal from "@/components/CreateProjectModal";
import ObraResumen from "@/components/ObraResumen";

export const instant = false;
export const metadata = { title: "Inicio" };

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  const usuario = session?.user?.email
    ? await prisma.user.findUnique({
        where: { email: session.user.email },
        include: {
          projects: {
            include: {
              milestones: { select: { completed: true } },
              incidents: { select: { status: true } },
              // Sin fotos ni firmas: aquí solo hace falta el texto
              dailyReports: { select: { id: true, title: true, notes: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 5 },
            },
            orderBy: { createdAt: "desc" },
          },
          teamMembers: { orderBy: { createdAt: "desc" } },
        },
      })
    : null;

  const [gastosPorRevisar, partesOcultos] = usuario
    ? await Promise.all([
        prisma.expense.count({ where: { status: "EN_REVISION", project: { userId: usuario.id } } }),
        prisma.dailyReport.findMany({ where: { clientVisible: false, authorName: { not: null }, project: { userId: usuario.id, clientToken: { not: null } }, createdAt: { gt: new Date(new Date().getTime() - 7 * 86_400_000) } }, select: { projectId: true } }),
      ])
    : [0, []];
  const obras = usuario?.projects ?? [];
  const equipo = usuario?.teamMembers ?? [];
  const activas = obras.filter((o) => o.status !== "FINALIZADA");
  const presupuesto = obras.reduce((s, o) => s + o.budget, 0);
  const gastado = obras.reduce((s, o) => s + o.spent, 0);
  const incidencias = obras.reduce((s, o) => s + o.incidents.filter((i) => i.status !== "RESUELTA").length, 0);
  const partes = obras
    .flatMap((o) => o.dailyReports.map((r) => ({ ...r, obra: o.name, obraId: o.id })))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5);
  const dias = diasDePrueba(usuario?.plan, usuario?.trialEndsAt);

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
      <div className="titulo-pag">
        <div>
          <h1>Hola, {(usuario?.name || "de nuevo").split(" ")[0]}</h1>
          <p>{obras.length === 0 ? "Crea tu primera obra para empezar." : `Llevas ${activas.length} ${activas.length === 1 ? "obra en marcha" : "obras en marcha"}.`}</p>
        </div>
        {obras.length > 0 && <CreateProjectModal />}
      </div>

      {dias === 0 && (
        <div className="aviso-prueba fin">
          <p><b>Tu prueba ha terminado.</b> Puedes ver tus obras, pero no añadir ni cambiar datos.</p>
          <Link href="/dashboard/suscripcion" className="btn-primary btn-amarillo">Ver el plan Pro</Link>
        </div>
      )}

      {obras.length === 0 ? (
        <div className="glass-panel" style={{ padding: "48px 28px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "24px" }}>Aún no tienes obras</h2>
          <p className="text-secondary" style={{ maxWidth: "440px", margin: "0 auto 22px", lineHeight: 1.5 }}>Pon el nombre y el presupuesto. Los seis hitos básicos ya vienen puestos y puedes cambiarlos.</p>
          <CreateProjectModal />
        </div>
      ) : (
        <>
          {gastosPorRevisar > 0 && <div className="aviso-prueba"><p><b>{gastosPorRevisar === 1 ? "1 gasto por revisar" : `${gastosPorRevisar} gastos por revisar`}.</b> Comprueba el importe y dalos por buenos.</p><Link href="/dashboard/finanzas" className="btn-secondary">Revisar</Link></div>}
          {partesOcultos.length > 0 && <div className="aviso-prueba"><p><b>{partesOcultos.length === 1 ? "1 parte nuevo de tu equipo" : `${partesOcultos.length} partes nuevos de tu equipo`}.</b> Tu cliente no los ve hasta que se los enseñes.</p><Link href={`/dashboard/proyectos/${partesOcultos[0].projectId}?ver=diario`} className="btn-secondary">Ver partes</Link></div>}
          <div className="resumen">
            <div><span>Gastado</span><strong>{euros(gastado)}</strong><span>de {euros(presupuesto)}</span></div>
            <div><span>Te queda</span><strong className={presupuesto < gastado ? "mal" : ""}>{euros(presupuesto - gastado)}</strong><span>en todas las obras</span></div>
            <div><span>Incidencias abiertas</span><strong className={incidencias ? "mal" : ""}>{incidencias}</strong><span>{incidencias ? "por resolver" : "todo en orden"}</span></div>
            <div><span>Equipo</span><strong>{equipo.length}</strong><span>{equipo.length === 1 ? "persona" : "personas"}</span></div>
          </div>

          <div className="dashboard-two-column-grid">
            <section style={{ padding: 0 }}>
              <div className="seccion-tit"><h2>Tus obras</h2><Link href="/dashboard/proyectos">Ver todas ({obras.length})</Link></div>
              {(activas.length ? activas : obras).slice(0, 4).map((o) => <ObraResumen key={o.id} obra={o} />)}
            </section>
            <div style={{ display: "grid", gap: "24px" }}>
              <div className="glass-panel" style={{ padding: "22px" }}>
                <h2 className="panel-tit" style={{ marginBottom: "16px" }}>Últimos partes</h2>
                {partes.length === 0 ? (
                  <p className="text-secondary" style={{ margin: 0, lineHeight: 1.5 }}>Todavía no hay partes. Entra en una obra y apunta el de hoy.</p>
                ) : (
                  <ul className="lista-lineas">
                    {partes.map((r) => (
                      <li key={r.id}>
                        <Link href={`/dashboard/proyectos/${r.obraId}`}><b>{r.title}</b></Link><br />
                        <small>{fecha(r.createdAt)} · {r.obra}</small>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="glass-panel" style={{ padding: "22px" }}>
                <div className="seccion-tit"><h2>Equipo</h2><Link href="/dashboard/equipo">Gestionar</Link></div>
                {equipo.length === 0 ? (
                  <p className="text-secondary" style={{ margin: 0, lineHeight: 1.5 }}>Añade a tu gente para tener a mano su teléfono y su empresa.</p>
                ) : (
                  <ul className="lista-lineas">
                    {equipo.slice(0, 4).map((m) => (
                      <li key={m.id} className="persona"><span className="avatar">{m.name.charAt(0).toUpperCase()}</span><span><b>{m.name}</b><br /><small>{[m.role, m.company].filter(Boolean).join(" · ")}</small></span></li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
