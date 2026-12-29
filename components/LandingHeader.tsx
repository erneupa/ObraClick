"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Marca from "@/components/landing/Marca";
import s from "@/components/landing/landing.module.css";

const enlaces = [
  { href: "/#funciones", texto: "Qué hace" },
  { href: "/calculadoras", texto: "Calculadoras" },
  { href: "/#precios", texto: "Precio" },
  { href: "/#preguntas", texto: "Preguntas" },
];

export default function LandingHeader({ hasSession = false }: { hasSession?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);

  return (
    <div className={s.cab} onKeyDown={(e) => e.key === "Escape" && cerrar()}>
      <header className={s.cabFila}>
        <Marca />
        <nav className={s.navPc} aria-label="Principal">
          {enlaces.map((l) => <Link key={l.href} href={l.href}>{l.texto}</Link>)}
        </nav>
        <div className={s.cabFin}>
          <ThemeToggle />
          {!hasSession && <Link href="/login" className={s.entrar}>Entrar</Link>}
          <Link href={hasSession ? "/dashboard" : "/login"} className={s.botonPeq}>{hasSession ? "Mi panel" : "Probar gratis"}</Link>
          <button type="button" className={s.menuBtn} aria-expanded={abierto} aria-controls="menu-movil" aria-label={abierto ? "Cerrar menú" : "Abrir menú"} onClick={() => setAbierto(!abierto)}>
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d={abierto ? "M4 4l14 14M18 4L4 18" : "M2 6h18M2 11h18M2 16h18"} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>
      {abierto && (
        <nav id="menu-movil" className={s.navMovil} aria-label="Menú">
          {enlaces.map((l) => <Link key={l.href} href={l.href} onClick={cerrar}>{l.texto}</Link>)}
          <Link href={hasSession ? "/dashboard" : "/login"} onClick={cerrar}>{hasSession ? "Mi panel" : "Entrar"}</Link>
        </nav>
      )}
    </div>
  );
}
