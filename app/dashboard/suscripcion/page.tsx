import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { BETA_GRATIS } from "@/lib/formato";
import { CONTACTO } from "@/lib/site";
import SubscriptionClient from "@/components/SubscriptionClient";

export const instant = false;
export const metadata = { title: "Plan" };

export default async function SubscriptionPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/login");
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      _count: {
        select: {
          projects: true,
          teamMembers: true,
        },
      },
    },
  });

  if (BETA_GRATIS) {
    return (
      <div style={{ maxWidth: "760px", margin: "0 auto" }}>
        <div className="titulo-pag"><div><h1>Tu plan</h1><p>CertiObra es gratis durante la beta.</p></div></div>
        <div className="glass-panel" style={{ padding: "26px" }}>
          <h2 className="panel-tit" style={{ marginBottom: "10px" }}>Lo tienes todo, sin límites</h2>
          <p style={{ margin: "0 0 12px", lineHeight: 1.55 }}>Todas las obras, todo tu equipo y los PDF sin marca de agua. No hay que pagar ni poner tarjeta.</p>
          <p style={{ margin: 0, lineHeight: 1.55 }}>Si algún día hay un plan de pago, te avisaremos antes y tú decidirás si lo quieres. ¿Echas algo en falta? Escribe a <a className="enlace" href={`mailto:${CONTACTO}`}>{CONTACTO}</a>.</p>
        </div>
      </div>
    );
  }

  const plan = dbUser?.plan || "FREE";
  const trialEndsAt = dbUser?.trialEndsAt ? dbUser.trialEndsAt.toISOString() : null;
  const projectCount = dbUser?._count?.projects || 0;
  const teamCount = dbUser?._count?.teamMembers || 0;

  return (
    <SubscriptionClient
      currentPlan={plan}
      trialEndsAt={trialEndsAt}
      projectCount={projectCount}
      teamCount={teamCount}
    />
  );
}
