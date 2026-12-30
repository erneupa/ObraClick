import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import ProjectDetailsClient from "@/components/ProjectDetailsClient";

export const instant = false;
export const metadata = { title: "Obra" };

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ver?: string | string[] }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect("/login");
  }

  const { id } = await params;
  const { ver: verParam } = await searchParams;
  const ver = typeof verParam === "string" ? verParam : undefined;

  const [user, project] = await Promise.all([
    prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, plan: true, trialEndsAt: true, teamMembers: { select: { id: true, name: true }, orderBy: { name: "asc" } } },
    }),
    prisma.project.findFirst({
      where: { 
        id,
        user: { email: session.user.email },
      },
      include: {
        milestones: { orderBy: { order: "asc" } },
        dailyReports: { orderBy: { createdAt: "desc" }, include: { photos: { select: { id: true }, orderBy: { createdAt: "asc" } } } },
        incidents: { orderBy: { createdAt: "desc" } },
        expenses: { orderBy: { date: "desc" }, include: { receipt: { select: { id: true } } } },
        extras: { orderBy: { createdAt: "desc" } },
        timeEntries: { orderBy: [{ date: "desc" }, { createdAt: "desc" }] },
      },
    }),
  ]);

  if (!project || !user) {
    notFound();
  }

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
      <div style={{ marginBottom: "20px" }}>
        <Link 
          href="/dashboard/proyectos" 
          style={{ 
            display: "inline-flex", 
            alignItems: "center", 
            gap: "8px", 
            color: "var(--text-secondary)", 
            fontSize: "14px",
            textDecoration: "none"
          }}
        >
          ← Todas las obras
        </Link>
      </div>

      <ProjectDetailsClient 
        project={project} 
        userId={user.id}
        equipo={user.teamMembers}
        ver={ver}
        userPlan={user.plan || "FREE"}
        trialEndsAt={user?.trialEndsAt ? user.trialEndsAt.toISOString() : null}
      />
    </div>
  );
}
