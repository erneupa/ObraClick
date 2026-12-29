import type { Metadata } from "next";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import s from "@/components/landing/landing.module.css";

export const metadata: Metadata = {
  title: "Política de Cookies",
  description: "Información detallada sobre el uso de cookies técnicas y de preferencias en CertiObra conforme a la guía de la AEPD.",
  alternates: {
    canonical: "/cookies",
  },
};

export const instant = false;

export default function CookiesPage() {
  return (
    <div className={s.web}>
      <LandingHeader />

      {/* Main Content */}
      <main className="legal">
        <div className="glass-panel" style={{ padding: "48px 40px" }}>
          <h1 style={{ margin: "0 0 14px" }}>
            Política de Cookies
          </h1>
          <p className="text-secondary" style={{ marginBottom: "32px", fontSize: "17px" }}>
            Información transparente sobre el uso de cookies y almacenamiento local conforme al artículo 22.2 de la LSSI-CE.
          </p>

          <section style={{ display: "flex", flexDirection: "column", gap: "28px", lineHeight: "1.7", color: "var(--text-secondary)", fontSize: "17px" }}>
            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>1. ¿Qué es una cookie?</h2>
              <p style={{ margin: 0 }}>
                Una cookie es un pequeño fichero de texto que se descarga en su navegador al acceder a determinadas páginas web. Permite a una página web, entre otras cosas, almacenar y recuperar información sobre los hábitos de navegación de un usuario o de su equipo y facilitar el acceso seguro al panel de control de obra.
              </p>
            </div>

            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 12px 0" }}>2. Tipos de cookies utilizadas en CertiObra</h2>
              <p style={{ margin: "0 0 16px 0" }}>
                En CertiObra aplicamos el principio de <strong>privacidad por diseño y por defecto</strong>. No vendemos datos a intermediarios publicitarios.
              </p>
              
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "17px", textAlign: "left" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--surface-border)", color: "var(--text-primary)" }}>
                      <th style={{ padding: "10px" }}>Nombre</th>
                      <th style={{ padding: "10px" }}>Tipo</th>
                      <th style={{ padding: "10px" }}>Finalidad</th>
                      <th style={{ padding: "10px" }}>Duración</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--surface-border)" }}>
                      <td style={{ padding: "10px", fontWeight: "600", color: "var(--text-primary)" }}>next-auth.session-token</td>
                      <td style={{ padding: "10px" }}>Técnica / Esencial</td>
                      <td style={{ padding: "10px" }}>Mantenimiento seguro de la sesión del usuario en el dashboard</td>
                      <td style={{ padding: "10px" }}>Sesión / 30 días</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--surface-border)" }}>
                      <td style={{ padding: "10px", fontWeight: "600", color: "var(--text-primary)" }}>next-auth.csrf-token</td>
                      <td style={{ padding: "10px" }}>Seguridad</td>
                      <td style={{ padding: "10px" }}>Protección contra ataques Cross-Site Request Forgery</td>
                      <td style={{ padding: "10px" }}>Sesión</td>
                    </tr>
                    <tr>
                      <td style={{ padding: "10px", fontWeight: "600", color: "var(--text-primary)" }}>certiobra_cookie_consent</td>
                      <td style={{ padding: "10px" }}>Preferencias</td>
                      <td style={{ padding: "10px" }}>Registro de la elección del banner de cookies del usuario</td>
                      <td style={{ padding: "10px" }}>12 meses</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>Datos guardados en tu dispositivo</h2>
              <p style={{ margin: "0 0 24px 0" }}>Para poder escribir partes sin cobertura, CertiObra guarda en tu navegador el nombre de tus obras y los partes que aún no se han enviado, con sus fotos y su firma. Los partes se borran del dispositivo al enviarse, y la lista de obras al cerrar sesión. También se guarda si prefieres el modo claro u oscuro.</p>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>3. ¿Cómo configurar o deshabilitar las cookies?</h2>
              <p style={{ margin: "0 0 10px 0" }}>
                Usted puede permitir, bloquear o eliminar las cookies instaladas en su equipo mediante la configuración de las opciones del navegador instalado en su ordenador o dispositivo móvil:
              </p>
              <ul style={{ paddingLeft: "20px", margin: 0, display: "flex", flexDirection: "column", gap: "6px" }}>
                <li><strong>Google Chrome:</strong> Configuración &gt; Privacidad y seguridad &gt; Cookies y otros datos de sitios.</li>
                <li><strong>Mozilla Firefox:</strong> Opciones &gt; Privacidad y Seguridad &gt; Cookies y datos del sitio.</li>
                <li><strong>Apple Safari:</strong> Preferencias &gt; Privacidad &gt; Bloquear todas las cookies.</li>
                <li><strong>Microsoft Edge:</strong> Configuración &gt; Permisos del sitio &gt; Cookies y datos del sitio.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontSize: "22px", color: "var(--text-primary)", margin: "0 0 8px 0" }}>4. Actualización de la Política de Cookies</h2>
              <p style={{ margin: 0 }}>
                CertiObra puede modificar esta Política de Cookies en función de nuevas exigencias legislativas, reglamentarias o con la finalidad de adaptar dicha política a las instrucciones dictadas por la Agencia Española de Protección de Datos (AEPD).
              </p>
            </div>
          </section>
        </div>
      </main>
      <Pie />
    </div>
  );
}
