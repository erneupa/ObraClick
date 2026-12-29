import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import DashboardSidebar from "@/components/DashboardSidebar";
import DashboardHeader from "@/components/DashboardHeader";
import { diasDePrueba } from "@/lib/formato";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  let plan = "FREE";
  let nombre = session.user?.name || "Usuario";
  let rol = "";
  let trialEndsAt: string | null = null;
  if (session?.user?.email) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: {
          id: true,
          plan: true,
          trialEndsAt: true,
          name: true,
          role: true,
        }
      });
      if (dbUser) {
        plan = dbUser.plan || "FREE";
        if (!dbUser.trialEndsAt && plan !== "PRO" && plan !== "ENTERPRISE") {
          const autoTrial = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
          await prisma.user.update({
            where: { id: dbUser.id },
            data: { trialEndsAt: autoTrial },
          });
          trialEndsAt = autoTrial.toISOString();
        } else {
          trialEndsAt = dbUser.trialEndsAt ? dbUser.trialEndsAt.toISOString() : null;
        }
        nombre = dbUser.name || nombre;
        rol = dbUser.role || "";
      }
    } catch {
      // fallback to FREE
    }
  }

  const isPro = plan === "PRO" || plan === "ENTERPRISE";
  const dias = diasDePrueba(plan, trialEndsAt);

  return (
    <div className="dashboard-container">
      <DashboardSidebar isPro={isPro} dias={dias} />
      <div className="dashboard-main-area">
        <DashboardHeader nombre={nombre} rol={rol} imagen={session.user?.image} isPro={isPro} dias={dias} />
        <main className="dashboard-content">
          {children}
        </main>
      </div>
    </div>
  );
}
