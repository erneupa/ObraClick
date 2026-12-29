import type { Metadata } from "next";
import LandingHeader from "@/components/LandingHeader";
import Pie from "@/components/landing/Pie";
import s from "@/components/landing/landing.module.css";
import { CONTACTO } from "@/lib/site";

export const metadata: Metadata = { title: "Términos de uso", description: "Condiciones de uso de CertiObra: prueba, plan Pro, datos y responsabilidad.", alternates: { canonical: "/terminos" } };
export const instant = false;

export default function Pagina() {
  return (
    <div className={s.web}>
      <LandingHeader />
      <main className="legal">
        <h1>Términos de uso</h1>
        <p className="text-secondary">Última actualización: 29 de diciembre de 2026.</p>
        <h2>La prueba</h2>
        <p>Dura 14 días e incluye 1 obra y hasta 2 personas en el equipo. No pedimos tarjeta. Al terminar puedes seguir viendo y descargando lo que tienes, pero no añadir ni cambiar nada.</p>
        <h2>El plan Pro</h2>
        <p>Cuesta 79 € al mes más IVA, con obras y equipo sin límite. Durante la beta se activa escribiendo a <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a>. No tiene permanencia: puedes dejarlo cuando quieras y no se cobra el mes siguiente.</p>
        <p>Si lo contratas como consumidor, tienes 14 días para desistir.</p>
        <h2>Tu cuenta</h2>
        <p>Guarda bien tu contraseña y no la compartas: cada persona del equipo puede tener su propio acceso. Tú decides quién entra en tus obras y a quién mandas los enlaces de cliente. Quien tenga uno de esos enlaces puede abrirlo.</p>
        <p>No uses CertiObra para subir contenido ilegal o datos de otras personas sin tener derecho a hacerlo.</p>
        <h2>Tus datos</h2>
        <p>Todo lo que apuntas es tuyo. Puedes descargarlo desde Ajustes y sacar los partes, presupuestos y certificaciones en PDF. Guarda tu propia copia de los documentos que la ley te obligue a conservar.</p>
        <h2>Aceptar presupuestos y extras</h2>
        <p>Cuando un cliente acepta un presupuesto o un extra se guardan su nombre, la fecha y, si la dibuja, su firma. No es una firma electrónica con certificado y CertiObra no comprueba la identidad de quien acepta.</p>
        <h2>Funcionamiento del servicio</h2>
        <p>Trabajamos para que CertiObra esté disponible, pero en la beta puede haber cortes, esperas al abrirlo y cambios. No prometemos un porcentaje de disponibilidad.</p>
        <h2>Responsabilidad</h2>
        <p>Quien usa CertiObra responde de lo que apunta y de la obra: su ejecución, los plazos, la seguridad, los impuestos y los permisos. Lo que lee la foto de un tique puede tener errores y hay que revisarlo.</p>
        <p>Hasta donde permita la ley, la responsabilidad de CertiObra se limita a lo que hayas pagado en los últimos 3 meses. Esto no recorta los derechos que tengas como consumidor.</p>
        <h2>Cambios y ley aplicable</h2>
        <p>Si cambiamos algo importante de estos términos, avisaremos antes por correo. Se aplica la ley española. Si eres consumidor, puedes reclamar en los juzgados de tu domicilio.</p>
      </main>
      <Pie />
    </div>
  );
}
