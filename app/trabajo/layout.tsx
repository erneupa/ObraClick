import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import ColaPartes from "@/components/ColaPartes";
import { Logo } from "@/components/DashboardSidebar";
import ThemeToggle from "@/components/ThemeToggle";
import { ROL_OPERARIO, getSessionUser } from "@/lib/servidor";
import { obrasAsignadas } from "@/lib/trabajo";

export const instant = false;
export const metadata = { title: "Mis trabajos" };

export default async function TrabajoLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser().catch(() => null);
  if (!user) redirect("/login");
  const obras = await obrasAsignadas(user.id);
  return (
    <div className="trabajo">
      <header className="cab-app">
        <Link href="/trabajo" className="marca-trabajo"><Logo t={30} />CertiObra</Link>
        <div className="grupo">
          {user.role !== ROL_OPERARIO && <Link href="/dashboard" className="btn-secondary">Mi empresa</Link>}
          <ThemeToggle />
          <Link href="/trabajo/cuenta" aria-label="Mi cuenta"><span className="avatar">{(user.name || "?").charAt(0).toUpperCase()}</span></Link>
        </div>
      </header>
      <main>
        <ColaPartes contexto={{ userId: user.id, obras: obras.map(({ id, name }) => ({ id, name })) }} />
        {children}
      </main>
    </div>
  );
}
