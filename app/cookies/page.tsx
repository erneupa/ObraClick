import type { Metadata } from "next";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import s from "@/components/landing/landing.module.css";


export const metadata: Metadata = { title: "Cookies", description: "Las cookies técnicas que usa CertiObra y lo que guarda en tu dispositivo.", alternates: { canonical: "/cookies" } };
export const instant = false;

export default function Pagina() {
  return (
    <div className={s.web}>
      <LandingHeader />
      <main className="legal">
        <h1>Cookies</h1>
        <p className="text-secondary">Última actualización: 29 de diciembre de 2026.</p>
        <h2>Solo las necesarias</h2>
        <p>CertiObra usa únicamente cookies técnicas, que hacen falta para entrar en tu cuenta. No hay cookies de publicidad ni de estadísticas, y por eso no te pedimos permiso con un aviso.</p>
        <ul>
          <li><b>Sesión</b> (session-token): recuerda que has entrado. Dura hasta 30 días o hasta que cierras sesión.</li>
          <li><b>Seguridad</b> (csrf-token): evita que otra web actúe en tu nombre. Se borra al cerrar el navegador.</li>
          <li><b>Vuelta al sitio</b> (callback-url): recuerda a qué página ibas antes de entrar. Se borra al cerrar el navegador.</li>
        </ul>
        <p>Si entras con Google, Google puede usar sus propias cookies en su página.</p>
        <h2>Lo que se guarda en tu dispositivo</h2>
        <p>Para escribir partes sin cobertura, tu navegador guarda el nombre de tus obras y los partes sin enviar, con sus fotos y su firma. Los partes se borran al enviarse y la lista de obras, al cerrar sesión. También se guarda si prefieres el modo claro u oscuro.</p>
        <h2>Cómo borrarlas</h2>
        <p>Puedes borrarlas en los ajustes de tu navegador. Si lo haces, tendrás que volver a entrar y perderás los partes que aún no se hayan enviado.</p>
      </main>
      <Pie />
    </div>
  );
}
