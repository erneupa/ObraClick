import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CreateProjectModal from "@/components/CreateProjectModal";
import ProjectsListClient from "@/components/ProjectsListClient";

export const instant = false;
export const metadata = { title: "Obras" };

export default async function ProjectsPage() {
  const session = await getServerSession(authOptions);

  let projects: any[] = [];
  if (session?.user?.email) {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        projects: {
          include: {
            milestones: { select: { completed: true } },
            incidents: { select: { status: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    projects = user?.projects || [];
  }

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
      <div className="titulo-pag">
        <div><h1>Obras</h1><p>{projects.length === 1 ? "1 obra" : `${projects.length} obras`}</p></div>
        {projects.length > 0 && <CreateProjectModal />}
      </div>
      {projects.length === 0 ? (
        <div className="glass-panel" style={{ padding: "48px 28px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "24px" }}>Aún no tienes obras</h2>
          <p className="text-secondary" style={{ maxWidth: "440px", margin: "0 auto 22px", lineHeight: 1.5 }}>Crea la primera y empieza a apuntar partes, hitos y gastos.</p>
          <CreateProjectModal />
        </div>
      ) : (
        <ProjectsListClient projects={JSON.parse(JSON.stringify(projects))} />
      )}
    </div>
  );
}
