import type { Metadata } from "next";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import s from "@/components/landing/landing.module.css";
import { CONTACTO } from "@/lib/site";

export const metadata: Metadata = { title: "Aviso legal", description: "Quién está detrás de CertiObra y cómo contactar.", alternates: { canonical: "/aviso-legal" } };
export const instant = false;

export default function Pagina() {
  return (
    <div className={s.web}>
      <LandingHeader />
      <main className="legal">
        <h1>Aviso legal</h1>
        <p className="text-secondary">Última actualización: 29 de diciembre de 2026.</p>
        <h2>Qué es CertiObra</h2>
        <p>CertiObra es un programa web para llevar obras y reformas: presupuestos, partes, horas, gastos e incidencias. Está en fase beta y todavía no se puede contratar un plan de pago desde la web.</p>
        <p>Antes de abrir el pago publicaremos aquí el nombre del titular, su NIF y su domicilio.</p>
        <p>Contacto: <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a></p>
        <h2>Propiedad del programa</h2>
        <p>El diseño, los textos y el código de CertiObra son de su titular. Los datos, las fotos y los documentos que subes son tuyos.</p>
        <h2>Lo que CertiObra no es</h2>
        <p>CertiObra no es dirección facultativa, ni coordinación de seguridad y salud, ni certifica oficialmente ningún trabajo. Los PDF que genera recogen lo que apuntan sus usuarios, que son los responsables de que sea cierto.</p>
        <p>Las calculadoras dan cantidades orientativas. Compruébalas con el fabricante o con un profesional antes de comprar.</p>
        <h2>Ley aplicable</h2>
        <p>Se aplica la ley española. Si eres consumidor, puedes reclamar en los juzgados de tu domicilio.</p>
      </main>
      <Pie />
    </div>
  );
}
