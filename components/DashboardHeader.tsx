import { BETA_GRATIS } from "@/lib/formato";
import Link from "next/link";
import { LogoutButton } from "./AuthButtons";
import ThemeToggle from "./ThemeToggle";
import { Logo } from "./DashboardSidebar";

type Props = { nombre: string; rol: string; imagen?: string | null; isPro: boolean; dias: number | null };

export default function DashboardHeader({ nombre, rol, imagen, isPro, dias }: Props) {
  return (
    <header className="cab-app">
      <div className="grupo">
        <Link href="/dashboard" className="marca-movil"><Logo t={30} />CertiObra</Link>
        {isPro ? <span className="etq ok">{BETA_GRATIS ? "Beta gratis" : "Pro"}</span> : dias !== null && (
          <span className={`etq ${dias > 0 ? "azul" : "mal"}`}>{dias > 0 ? <>{dias} {dias === 1 ? "día" : "días"}<span className="solo-ancho"> de prueba</span></> : "Prueba terminada"}</span>
        )}
      </div>
      <div className="grupo">
        <div className="quien"><b>{nombre}</b>{rol}</div>
        <Link href="/dashboard/settings" aria-label="Ajustes de tu cuenta">
          {imagen ? <img src={imagen} alt="" className="avatar" referrerPolicy="no-referrer" /> : <span className="avatar">{nombre.charAt(0).toUpperCase()}</span>}
        </Link>
        <ThemeToggle />
        <span className="solo-ancho"><LogoutButton /></span>
      </div>
    </header>
  );
}
