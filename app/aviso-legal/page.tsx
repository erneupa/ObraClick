import type { Metadata } from "next";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import s from "@/components/landing/landing.module.css";

export const metadata: Metadata = {
  title: "Aviso Legal e Información Corporativa",
  description: "Información legal, mercantil y condiciones de prestación de servicios de la plataforma CertiObra en cumplimiento de la LSSI-CE.",
  alternates: {
    canonical: "/aviso-legal",
  },
};

export const instant = false;

export default function AvisoLegalPage() {
  return (
    <div className={s.web}>
      <LandingHeader />

      {/* Main Content */}
      <main className="legal">
        <div className="glass-panel" style={{ padding: "48px 40px" }}>
          <h1 style={{ margin: "0 0 14px" }}>
            Aviso Legal e Información Corporativa
          </h1>
          <p className="text-secondary" style={{ marginBottom: "32px", fontSize: "17px" }}>
            En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE).
          </p>

          <section style={{ display: "flex", flexDirection: "column", gap: "28px", lineHeight: "1.7", color: "var(--text-secondary)", fontSize: "17px" }}>
            
            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>1. Datos Identificativos del Proyecto y Contacto</h2>
              <p style={{ margin: "0 0 8px 0" }}>
                El presente sitio web y la plataforma CertiObra operan como un <strong>proyecto de software y desarrollo tecnológico en fase de prelanzamiento y Beta abierta</strong>:
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "6px" }}>
                <li><strong>Nombre del Proyecto:</strong> CertiObra</li>
                <li><strong>Naturaleza del Servicio:</strong> Solución de software en la nube en periodo de evaluación tecnológica para profesionales y empresas del sector de la construcción.</li>
                <li><strong>Correo Electrónico de Contacto y Soporte:</strong> contacto@certiobra.es</li>
                <li><strong>Finalidad:</strong> Pruebas operativas, recogida de feedback técnico y validación funcional sin comercialización obligatoria previa.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>2. Propiedad Intelectual e Industrial</h2>
              <p style={{ margin: 0 }}>
                El código fuente, diseños gráficos, interfaces, logotipos, algoritmos de cálculo de avances y desviaciones presupuestarias, textos y arquitectura de la plataforma CertiObra son titularidad exclusiva de los creadores y titulares de CertiObra o de sus licenciantes legítimos, encontrándose protegidos por la legislación española e internacional sobre propiedad intelectual e industrial (Real Decreto Legislativo 1/1996).
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>3. Exclusión de Responsabilidad Técnica y Facultativa</h2>
              <p style={{ margin: "0 0 8px 0" }}>
                CertiObra proporciona herramientas digitales para el seguimiento organizativo, documental, presupuestario y fotográfico de obras. Conforme a la <strong>Ley 38/1999, de 5 de noviembre, de Ordenación de la Edificación (LOE)</strong>:
              </p>
              <ul style={{ paddingLeft: "20px", margin: 0 }}>
                <li>CertiObra <strong>no ostenta ni asume</strong> la condición de Director de Obra, Director de Ejecución de la Obra ni Coordinador de Seguridad y Salud.</li>
                <li>Los datos de avance, mediciones y fotografías son introducidos por los usuarios facultativos habilitados, siendo estos los responsables exclusivos de su veracidad ante colegios oficiales, promotores y administraciones públicas.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>4. Legislación Aplicable y Jurisdicción</h2>
              <p style={{ margin: 0 }}>
                Para la resolución de todas las controversias o cuestiones relacionadas con el presente sitio web o con las actividades en él desarrolladas, será de aplicación la legislación española. Las partes se someten expresamente a los Juzgados y Tribunales de la ciudad de Madrid, con renuncia a cualquier otro fuero que pudiera corresponderles, sin perjuicio de los derechos que asistan a consumidores en virtud de la normativa de defensa del consumidor.
              </p>
            </div>

          </section>
        </div>
      </main>
      <Pie />
    </div>
  );
}
