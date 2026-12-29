"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { salir } from "@/components/CerrarSesion";
import Icono, { type NombreIcono } from "@/components/Icono";
import UpgradeModal from "@/components/UpgradeModal";

const enlaces: { href: string; texto: string; icono: NombreIcono }[] = [
  { href: "/dashboard", texto: "Inicio", icono: "inicio" },
  { href: "/dashboard/proyectos", texto: "Obras", icono: "obra" },
  { href: "/dashboard/presupuestos", texto: "Presupuestos", icono: "parte" },
  { href: "/dashboard/finanzas", texto: "Gastos", icono: "dinero" },
  { href: "/dashboard/equipo", texto: "Equipo", icono: "equipo" },
];
const cuenta: typeof enlaces = [
  { href: "/dashboard/suscripcion", texto: "Plan", icono: "plan" },
  { href: "/dashboard/settings", texto: "Ajustes", icono: "ajustes" },
  { href: "/", texto: "Ver la web", icono: "web" },
];

export function Logo({ t = 32 }: { t?: number }) {
  return (
    <svg width={t} height={t} viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="7" fill="#0b1c5c" />
      <path d="M7 27V17h7v10M14 27V11h7v16M21 27V6h6v21" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M5 27.5h24" stroke="#ffc91f" strokeWidth="3" />
    </svg>
  );
}

export default function DashboardSidebar({ isPro, dias, enEquipos = false }: { isPro: boolean; dias: number | null; enEquipos?: boolean }) {
  const ruta = usePathname();
  const [menu, setMenu] = useState(false);
  const [mejorar, setMejorar] = useState(false);
  const otros: typeof enlaces = enEquipos ? [{ href: "/trabajo", texto: "Mis trabajos", icono: "tiempo" }, ...cuenta] : cuenta;
  const actual = (href: string) => (href === "/dashboard" || href === "/" ? ruta === href : ruta.startsWith(href)) ? "page" as const : undefined;

  return (
    <>
      <aside className="lateral">
        <Link href="/dashboard" className="marca-app"><Logo />CertiObra</Link>
        <nav aria-label="Panel">
          {enlaces.map((l) => <Link key={l.href} href={l.href} className="ir" aria-current={actual(l.href)}><Icono n={l.icono} />{l.texto}</Link>)}
        </nav>
        {!isPro && dias !== null && (
          <div className="plan">
            <strong>{dias > 0 ? `${dias} ${dias === 1 ? "día" : "días"} de prueba` : "Prueba terminada"}</strong>
            {dias > 0 ? "1 obra y 2 personas en el equipo." : "Puedes ver tus datos, pero no cambiarlos."}
            <button type="button" className="btn-primary btn-amarillo" onClick={() => setMejorar(true)}>Ver el plan Pro</button>
          </div>
        )}
        <div className="abajo">
          {otros.map((l) => <Link key={l.href} href={l.href} className="ir" aria-current={actual(l.href)}><Icono n={l.icono} />{l.texto}</Link>)}
        </div>
      </aside>

      <nav className="barra-movil" aria-label="Panel">
        {enlaces.slice(0, 4).map((l) => <Link key={l.href} href={l.href} aria-current={actual(l.href)}><Icono n={l.icono} t={22} />{l.texto}</Link>)}
        <button type="button" onClick={() => setMenu(true)} aria-expanded={menu}><Icono n="menu" t={22} />Más</button>
      </nav>

      {menu && (
        <div className="hoja-fondo" onClick={() => setMenu(false)} onKeyDown={(e) => e.key === "Escape" && setMenu(false)}>
          <div className="hoja" role="dialog" aria-modal="true" aria-label="Más opciones" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <strong style={{ fontSize: "20px" }}>Más</strong>
              <button type="button" className="icono-btn" aria-label="Cerrar" onClick={() => setMenu(false)} autoFocus><Icono n="cerrar" /></button>
            </div>
            {[...enlaces.slice(4), ...otros].map((l) => <Link key={l.href} href={l.href} className="ir" onClick={() => setMenu(false)}><Icono n={l.icono} />{l.texto}</Link>)}
            <button type="button" className="ir" onClick={salir}><Icono n="salir" />Cerrar sesión</button>
          </div>
        </div>
      )}

      <UpgradeModal isOpen={mejorar} onClose={() => setMejorar(false)} reason="Con Pro llevas todas tus obras y a todo tu equipo, sin límite." />
    </>
  );
}
