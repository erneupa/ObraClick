import type { Metadata } from "next";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import s from "@/components/landing/landing.module.css";
import { CONTACTO } from "@/lib/site";

export const metadata: Metadata = { title: "Política de privacidad", description: "Qué datos guarda CertiObra, para qué, quién los trata y cómo borrarlos.", alternates: { canonical: "/privacidad" } };
export const instant = false;

export default function Pagina() {
  return (
    <div className={s.web}>
      <LandingHeader />
      <main className="legal">
        <h1>Política de privacidad</h1>
        <p className="text-secondary">Última actualización: 29 de diciembre de 2026.</p>
        <h2>Quién responde de tus datos</h2>
        <p>CertiObra. Para cualquier duda o petición sobre tus datos, escribe a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>.</p>
        <h2>Qué guardamos y para qué</h2>
        <ul>
          <li><b>Tu cuenta:</b> nombre, correo, contraseña cifrada, empresa y, si los pones, NIF, dirección, población, teléfono, correo y logo, que salen en tus presupuestos. Para que puedas entrar y usar el programa (contrato).</li>
          <li><b>Lo que apuntas:</b> obras, presupuestos, partes, fotos, firmas, gastos, tiques, horas y contactos de tu equipo. Para darte el servicio (contrato).</li>
          <li><b>Correos de servicio:</b> bienvenida, cambio de contraseña, incidencias urgentes y respuestas de tus clientes (contrato).</li>
          <li><b>Datos técnicos:</b> la dirección IP y los registros del servidor, para evitar abusos y arreglar fallos (interés legítimo).</li>
        </ul>
        <p>No vendemos datos, no ponemos publicidad y no usamos herramientas para seguirte.</p>
        <h2>Datos de tu equipo y de tus clientes</h2>
        <p>La empresa que usa CertiObra es la responsable de los datos de sus trabajadores, subcontratas y clientes. CertiObra solo los guarda y los muestra por encargo suyo.</p>
        <p>Si entras invitado por una empresa, tus partes, horas, tiques y avisos son de esa empresa. Si aceptas un presupuesto o un extra, la empresa ve tu nombre, la fecha y tu firma. Para verlos, corregirlos o borrarlos, habla con ella.</p>
        <h2>Quién nos ayuda a dar el servicio</h2>
        <ul>
          <li><b>Render</b> (servidor) y <b>Neon</b> (base de datos), alojados en Fráncfort, Alemania.</li>
          <li><b>Resend</b>, para enviar los correos.</li>
          <li><b>Google</b>, solo si eliges entrar con tu cuenta de Google.</li>
        </ul>
        <p>Algunas de estas empresas son de Estados Unidos, así que ciertos datos pueden tratarse allí con las garantías que exige la ley europea.</p>
        <h2>Cuánto tiempo los guardamos</h2>
        <p>Mientras tengas la cuenta. Al eliminarla desde Ajustes se borran tus obras y todo lo que contienen. Pueden quedar durante un tiempo en copias de seguridad y registros técnicos, y conservaremos lo que la ley obligue.</p>
        <h2>Cómo los protegemos</h2>
        <p>La conexión va cifrada, las contraseñas se guardan de forma que nadie puede leerlas y cada empresa ve solo lo suyo. Al cambiar la contraseña se cierra la sesión en los demás dispositivos.</p>
        <h2>Tus derechos</h2>
        <p>Puedes ver, corregir, descargar o borrar tus datos desde Ajustes. También puedes pedirlo, u oponerte a un uso concreto, escribiendo a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>. Si crees que no lo hemos hecho bien, puedes reclamar ante la <a href="https://www.aepd.es">Agencia Española de Protección de Datos</a>.</p>
      </main>
      <Pie />
    </div>
  );
}
