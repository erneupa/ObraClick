import Link from "next/link";
import type { ReactNode } from "react";
import Marca from "@/components/landing/Marca";
import Edificio from "@/components/landing/Edificio";
import s from "@/components/landing/landing.module.css";

export default function Acceso({ titulo, texto, volver, children }: { titulo: string; texto: string; volver?: string; children: ReactNode }) {
  return (
    <div className="acceso">
      <div className={`lado ${s.lado}`}>
        <Marca />
        <h2>Tus obras, apuntadas el mismo día</h2>
        <div className="dibujo"><Edificio /></div>
      </div>
      <main className="forma">
        <h1>{titulo}</h1>
        <p>{texto}</p>
        {children}
        {volver && <p style={{ margin: "20px 0 0" }}><Link href={volver} className="enlace">Volver a entrar</Link></p>}
      </main>
    </div>
  );
}
