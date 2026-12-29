import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingHeader from "@/components/LandingHeader";
import Calculadora from "@/components/landing/Calculadora";
import Pie from "@/components/landing/Pie";
import { calculadoras, type Resultado } from "@/lib/calculadoras";
import { contenido } from "@/lib/calculadoras/contenido";
import type { Valores } from "@/lib/calculadoras/formulas";
import { getSiteUrl } from "@/lib/site";
import s from "@/components/landing/landing.module.css";

type Props = { params: Promise<{ slug: string }> };

export const instant = false;

export function generateStaticParams() {
  return contenido.map((c) => ({ slug: c.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = contenido.find((x) => x.id === slug);
  if (!c) return {};
  const url = `/calculadoras/${slug}`;
  return { title: c.title, description: c.desc, alternates: { canonical: url }, openGraph: { title: c.title, description: c.desc, url, siteName: "CertiObra", locale: "es_ES", type: "website" } };
}

export default async function CalculadoraPage({ params }: Props) {
  const { slug } = await params;
  const c = contenido.find((x) => x.id === slug);
  if (!c) notFound();

  const { campos, calcular } = calculadoras[slug];
  const ejemplo: Valores = {};
  for (const x of campos) if (x.v !== null) ejemplo[x.id] = x.v;
  const r = calcular(ejemplo) as Resultado;

  const base = getSiteUrl();
  const migas = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [["Inicio", base], ["Calculadoras", `${base}/calculadoras`], [c.nombre, `${base}/calculadoras/${slug}`]]
      .map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  };

  return (
    <div className={s.web}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(migas) }} />
      <LandingHeader />
      <main>
        <section className={s.util}><div className={s.ancho}>
          <nav className={s.migas} aria-label="Migas de pan"><Link href="/calculadoras">Calculadoras</Link> › {c.nombre}</nav>
          <h1>{c.h1}</h1>
          <p className={s.sub}>{c.intro}</p>
          <Calculadora slug={slug} titulo={c.h1} />
          <p className={s.nota}>Es una estimación. Los valores iniciales son de ejemplo: compruébalos con la ficha del producto o con un profesional.</p>
        </div></section>
        <section className={s.banda}><div className={s.ancho}>
          <h2>Cómo se calcula</h2>
          <p className={s.formula}>{c.formula}</p>
          <div className={s.dos}><p>{c.explica}</p><div><h3>Ejemplo resuelto</h3><p>{c.ejemplo(r)}</p></div></div>
        </div></section>
        <section className={s.banda}><div className={`${s.ancho} ${s.dos}`}>
          <div><h2>Errores que salen caros</h2><ul>{c.errores.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><h2>Preguntas frecuentes</h2>{c.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div></section>
        <section className={s.final}><div className={s.ancho}>
          <h2>¿Llevas la obra tú?</h2>
          <p>Apunta los gastos, los partes y las fotos en CertiObra y compáralos con tu presupuesto.</p>
          <Link href="/login" className={s.amarillo}>Probar 14 días gratis</Link>
        </div></section>
        <section className={s.banda}><div className={s.ancho}>
          <h2>También te puede servir</h2>
          <ul className={s.lista}>{c.rel.map((id) => contenido.find((x) => x.id === id)!).map((x) => <li key={x.id}><Link href={`/calculadoras/${x.id}`}><b>{x.nombre}</b>{x.desc}</Link></li>)}</ul>
        </div></section>
      </main>
      <Pie />
    </div>
  );
}
