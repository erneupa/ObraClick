import type { Metadata } from "next";
import Link from "next/link";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import { contenido } from "@/lib/calculadoras/contenido";
import s from "@/components/landing/landing.module.css";

export const metadata: Metadata = {
  title: "Calculadoras de obra y reforma gratis",
  description: "Calcula cuánta pintura, suelo, azulejos, papel u hormigón necesitas y cuánto gasta el aire. Gratis y sin registro.",
  alternates: { canonical: "/calculadoras" },
};

export default function CalculadorasPage() {
  return (
    <div className={s.web}>
      <LandingHeader />
      <main>
        <section className={s.cabeza}><div className={s.ancho}>
          <h1>Calculadoras de obra</h1>
          <p>Pon las medidas y sabrás cuánto material pedir. Gratis y sin registro.</p>
        </div></section>
        <section className={s.banda}><div className={s.ancho}>
          <ul className={s.lista}>{contenido.map((c) => <li key={c.id}><Link href={`/calculadoras/${c.id}`}><b>{c.nombre}</b>{c.desc}</Link></li>)}</ul>
        </div></section>
      </main>
      <Pie />
    </div>
  );
}
