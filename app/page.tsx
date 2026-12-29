import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import LandingHeader from "@/components/LandingHeader";
import Edificio from "@/components/landing/Edificio";
import Pie from "@/components/landing/Pie";
import { contenido } from "@/lib/calculadoras/contenido";
import s from "@/components/landing/landing.module.css";

export const instant = false;
export const metadata = { alternates: { canonical: "/" } };

// El mismo texto se ve en la página y va en los datos estructurados.
const preguntas: [string, string][] = [
  ["¿Tengo que instalar algo?", "No. Se abre en el navegador del móvil, la tableta o el ordenador. Si quieres, puedes añadirla a la pantalla de inicio como una app más."],
  ["¿Qué incluye la prueba?", "14 días con una obra y hasta dos personas en el equipo, con presupuestos, partes, horas, gastos e incidencias. No pedimos tarjeta."],
  ["¿Qué pasa cuando acaban los 14 días?", "Dejas de poder añadir o cambiar datos hasta que actives el plan Pro. No se cobra nada de forma automática."],
  ["¿Qué ve mi cliente?", "Abre un enlace y ve el avance, los hitos, los partes con sus fotos y las incidencias, y puede aprobar los extras. No ve tus gastos ni necesita cuenta. Puedes anular el enlace cuando quieras."],
  ["¿Qué ve mi equipo?", "Cada persona ve solo las obras que le asignas. Puede apuntar partes, sus horas, tiques y avisos. No ve presupuestos, gastos ni lo que cobra nadie."],
  ["¿Funciona sin cobertura?", "Los partes sí: se escriben, se guardan en el móvil y se envían al volver a abrir CertiObra con conexión. Hace falta haber entrado antes con cobertura en ese móvil."],
  ["¿La firma del parte es una firma electrónica certificada?", "No. Es la firma que se dibuja con el dedo en la pantalla y queda guardada en el parte. Para trámites que exijan certificado digital, tendrás que usar el tuyo."],
  ["¿Puedo sacar mis datos?", "Sí. Desde los ajustes de tu cuenta puedes descargar una copia de tus datos, y los partes y certificaciones se exportan en PDF."],
];

const faqLd = {
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: preguntas.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
};

const gastos: [string, string, number][] = [["Materiales", "18.400 €", 82], ["Mano de obra", "12.150 €", 54], ["Subcontratas", "7.900 €", 35], ["Maquinaria", "2.300 €", 11]];
const incidencias: [string, string, string][] = [["Humedad en el baño", "Urgente", "urgente"], ["Falta el marco de la puerta 3", "Alta", "alta"], ["Repasar pintura del pasillo", "Baja", "baja"]];
const hitos: [string, boolean][] = [["Permisos", true], ["Cimentación", true], ["Estructura", true], ["Cerramientos", false], ["Instalaciones", false], ["Acabados", false]];

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const entrada = session?.user ? "/dashboard" : "/login";

  return (
    <div className={s.web}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <LandingHeader hasSession={!!session?.user} />
      <main>
        <section className={s.hero}>
          <div className={`${s.ancho} ${s.heroRej}`}>
            <div className={s.heroTxt}>
              <h1>Controla tus obras desde el móvil</h1>
              <p>Presupuestos que el cliente acepta con un enlace, partes con foto y firma, horas y gastos. Todo en un solo sitio, para ti y tu equipo.</p>
              <div className={s.botones}>
                <Link href={entrada} className={s.amarillo}>{session?.user ? "Ir a mi panel" : "Probar 14 días gratis"}</Link>
                <a href="#funciones" className={s.linea}>Ver qué hace</a>
              </div>
              <p className={s.peque}>Sin tarjeta y sin permanencia.</p>
            </div>
            <Edificio />
          </div>
        </section>

        <section id="funciones" className={s.banda}>
          <div className={s.ancho}>
            <h2>Lo que pasa en la obra, apuntado el mismo día</h2>
            <p className={s.sub}>Los datos de estas pantallas son de ejemplo.</p>
            <div className={s.mosaico}>
              <article>
                <div className={`${s.campo} ${s.cAmarillo}`}><div className={s.hoja}>
                  <p className={s.titHoja}>Parte del 14 de octubre</p>
                  <p>Soleado, 6 operarios</p>
                  <svg viewBox="0 0 260 96" aria-hidden="true"><path fill="#9cc7f0" d="M0 0h260v96H0z" /><path fill="#c9ced8" d="M0 78h260v18H0z" /><path fill="#e4572e" d="M30 34h96v44H30z" /><path stroke="#fff" strokeWidth="2" d="M30 45h96M30 56h96M30 67h96M54 34v11M90 34v11M42 45v11M78 45v11M110 45v11M54 56v11M90 56v11M42 67v11M78 67v11" /><path fill="#0b1c5c" d="M150 22h8v56h-8zM206 22h8v56h-8zM144 40h76v6h-76z" /></svg>
                  <p>Levantado el muro de la fachada norte. Mañana, dinteles.</p>
                  <svg viewBox="0 0 200 44" className={s.firma} aria-hidden="true"><path d="M8 32c14-30 24-30 20-6s10 8 18-8 10 18 20 6 14-18 20-4 16 2 26-6 20 10 34 2 24-8 40-4" fill="none" stroke="#1747e0" strokeWidth="2.6" strokeLinecap="round" /></svg>
                  <small>Firma del encargado</small>
                </div></div>
                <h3>Parte diario</h3>
                <p>Notas, tiempo, operarios, foto y firma con el dedo. Se descarga en PDF para la dirección facultativa.</p>
              </article>
              <article>
                <div className={`${s.campo} ${s.cAzul}`}><div className={s.hoja}>
                  <p className={s.titHoja}>Reforma calle Mayor</p>
                  <p>Gastado <b>40.750 €</b> de 62.000 €</p>
                  {gastos.map(([n, v, w]) => <div key={n} className={s.barra}><span>{n}</span><span>{v}</span><i><i style={{ width: `${w}%` }} /></i></div>)}
                </div></div>
                <h3>Gastos y presupuesto</h3>
                <p>Cada factura, con su proveedor y su partida. Ves cuánto llevas gastado y cuánto te queda.</p>
              </article>
              <article>
                <div className={`${s.campo} ${s.cLadrillo}`}><div className={s.hoja}>
                  <p className={s.titHoja}>Incidencias abiertas</p>
                  <ul className={s.inc}>{incidencias.map(([t, p, k]) => <li key={t}><span>{t}</span><b className={s[k]}>{p}</b></li>)}</ul>
                </div></div>
                <h3>Incidencias</h3>
                <p>Con prioridad y responsable, para que nada se quede en un audio de WhatsApp. Si es alta o urgente, te avisamos por correo.</p>
              </article>
              <article>
                <div className={`${s.campo} ${s.cGris}`}><div className={s.hoja}>
                  <p className={s.titHoja}>Así va tu obra</p>
                  <p><b className={s.grande}>50 %</b> 3 de 6 hitos terminados</p>
                  <ul className={s.hitos}>{hitos.map(([t, ok]) => <li key={t} data-hecho={ok}>{t}</li>)}</ul>
                </div></div>
                <h3>Enlace para tu cliente</h3>
                <p>Ve el avance y las fotos cuando quiera, sin cuenta y sin llamarte cada tarde.</p>
              </article>
            </div>
          </div>
        </section>

        <section className={s.empezar}>
          <div className={s.ancho}>
            <h2>Empiezas en tres pasos</h2>
            <ol>
              <li><h3>Manda el presupuesto</h3><p>Tu cliente lo acepta desde el móvil y la obra se crea sola, con sus hitos.</p></li>
              <li><h3>Da acceso a tu equipo</h3><p>Apuntan partes, horas y tiques desde su móvil, sin ver tus números. Los partes se guardan aunque no haya cobertura.</p></li>
              <li><h3>Comparte el enlace</h3><p>Tu cliente ve el avance y aprueba los extras. Tú decides cuándo anularlo.</p></li>
            </ol>
          </div>
        </section>

        <section className={s.banda}>
          <div className={s.ancho}>
            <h2>Calculadoras de obra gratis</h2>
            <p className={s.sub}>Para saber cuánto material pedir. Sin registro.</p>
            <ul className={s.lista}>{contenido.map((c) => <li key={c.id}><Link href={`/calculadoras/${c.id}`}><b>{c.nombre}</b>{c.desc}</Link></li>)}</ul>
          </div>
        </section>

        <section id="precios" className={s.precios}>
          <div className={s.ancho}>
            <h2>Un precio por empresa, no por usuario</h2>
            <div className={s.planes}>
              <div>
                <h3>Prueba</h3>
                <p className={s.precio}><strong>0 €</strong> durante 14 días</p>
                <ul><li>1 obra</li><li>Hasta 2 personas en el equipo</li><li>Presupuestos, partes, horas y gastos</li><li>Enlace para tu cliente</li></ul>
                <Link href={entrada} className={s.linea}>Empezar la prueba</Link>
              </div>
              <div className={s.pro}>
                <h3>Pro</h3>
                <p className={s.precio}><strong>79 €</strong> al mes + IVA</p>
                <ul><li>Obras sin límite</li><li>Equipo sin límite</li><li>Todo lo de la prueba</li><li>Sin permanencia</li></ul>
                <Link href={entrada} className={s.amarillo}>Probar antes de pagar</Link>
                <p className={s.peque}>Estamos en beta: el plan Pro se activa a petición, después de la prueba.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="preguntas" className={s.banda}>
          <div className={`${s.ancho} ${s.dos}`}>
            <h2>Preguntas antes de empezar</h2>
            <div>{preguntas.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
          </div>
        </section>

        <section className={s.final}>
          <div className={s.ancho}>
            <h2>Prueba con la obra que tienes ahora</h2>
            <p>Mete el parte de hoy y mira si te ahorra trabajo.</p>
            <Link href={entrada} className={s.amarillo}>{session ? "Ir a mi panel" : "Probar 14 días gratis"}</Link>
          </div>
        </section>
      </main>
      <Pie />
    </div>
  );
}
