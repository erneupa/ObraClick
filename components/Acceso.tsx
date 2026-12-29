import Link from "next/link";
import type { ReactNode } from "react";
import Marca from "@/components/landing/Marca";
import Edificio from "@/components/landing/Edificio";
import s from "@/components/landing/landing.module.css";

export default function Acceso({ titulo, texto, volver, children }: { titulo: string; texto: string; volver?: string; children: ReactNode }) {
  return (
    <div className="acceso">
      <header className={`lado ${s.lado}`}>
        <Marca />
        <p className="lema">Tus obras, apuntadas el mismo día</p>
        <div className="dibujo"><Edificio /></div>
      </header>
      <main className="forma">
        <h1>{titulo}</h1>
        <p>{texto}</p>
        {children}
        {volver && <p style={{ margin: "20px 0 0" }}><Link href={volver} className="enlace">Volver a entrar</Link></p>}
      </main>
    </div>
  );
}
