// Servicio de Emails Transaccionales para CertiObra
// Compatible con Resend API y modo desarrollo/simulación

import { getSiteUrl } from "./site";

/** Escapa texto del usuario antes de insertarlo en una plantilla HTML. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<{ success: boolean; id?: string }> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey && process.env.NODE_ENV === "production") {
    // Nunca se escribe el contenido: podría llevar un enlace de recuperación
    console.error("[EMAIL] Falta RESEND_API_KEY: no se ha enviado el correo");
    return { success: false };
  }
  if (!apiKey) {
    // Extraer enlaces del HTML si existen para facilitar pruebas locales
    const linkMatch = html.match(/href="([^"]+)"/);
    console.log(`\n================== [EMAIL SIMULADO (SIN RESEND_API_KEY)] ==================`);
    console.log(`Destinatario: ${to}`);
    console.log(`Asunto:       ${subject}`);
    if (linkMatch && linkMatch[1]) {
      console.log(`🔗 ENLACE:     ${linkMatch[1]}`);
    }
    console.log(`ℹ️ Para recibir correos reales en tu bandeja de entrada:`);
    console.log(`   1. Crea una cuenta gratuita en https://resend.com`);
    console.log(`   2. Añade RESEND_API_KEY="re_..." en tu archivo .env.local y en Render/Vercel.`);
    console.log(`===========================================================================\n`);
    return { success: true, id: `dev_sim_${Date.now()}` };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "CertiObra <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("[RESEND ERROR]", err);
      return { success: false };
    }

    const data = await res.json();
    return { success: true, id: data.id };
  } catch (error) {
    console.error("[EMAIL ERROR]", error);
    return { success: false };
  }
}

/** Nombre para saludar. Alguien podría registrarse con un anuncio como nombre y el correo de otra persona. */
const saludo = (nombre: string) => (/[/@:]|www|\.\w{2}|\d{3}/i.test(nombre) || nombre.length > 60 ? "Hola" : `Hola, ${escapeHtml(nombre)}`);

/** Plantilla común: fondo claro, cabecera azul y un solo botón. */
function plantilla(titulo: string, cuerpo: string, boton: string, enlace: string, nota = "") {
  return `<!DOCTYPE html>
<html lang="es">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width" /></head>
  <body style="margin:0;padding:24px 12px;background:#f3f5fb;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0b1330;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;">
      <div style="background:#1747e0;border-bottom:8px solid #b5532c;color:#ffffff;padding:20px 28px;font-size:20px;font-weight:800;">CertiObra</div>
      <div style="padding:28px;font-size:16px;line-height:1.55;">
        <h1 style="margin:0 0 14px;font-size:24px;line-height:1.2;">${titulo}</h1>
        ${cuerpo}
        <p style="margin:26px 0;"><a href="${escapeHtml(enlace)}" style="background:#1747e0;color:#ffffff;padding:14px 22px;border-radius:8px;font-weight:700;text-decoration:none;display:inline-block;">${boton}</a></p>
        ${nota && `<p style="margin:0;font-size:14px;color:#56607a;">${nota}</p>`}
      </div>
    </div>
  </body>
</html>`;
}

export async function sendWelcomeEmail(to: string, userName: string) {
  return sendEmail({
    to,
    subject: "Tu cuenta de CertiObra está lista",
    html: plantilla(
      saludo(userName),
      "<p style=\"margin:0;\">Ya puedes crear tu primera obra, apuntar gastos y hacer partes con foto y firma. Es gratis durante la beta.</p>",
      "Crear mi primera obra",
      `${getSiteUrl()}/dashboard`
    ),
  });
}

export async function sendUrgentIncidentEmail(
  to: string,
  projectName: string,
  incidentTitle: string,
  priority: string,
  assignedTo?: string | null,
  projectId = ""
) {
  return sendEmail({
    to,
    subject: `Incidencia ${priority.toLowerCase()} en ${projectName}`,
    html: plantilla(
      escapeHtml(incidentTitle),
      `<p style="margin:0;">Obra: <b>${escapeHtml(projectName)}</b><br />Prioridad: <b>${escapeHtml(priority.toLowerCase())}</b><br />Responsable: <b>${escapeHtml(assignedTo || "sin asignar")}</b></p>`,
      "Ver la incidencia",
      `${getSiteUrl()}/dashboard/proyectos${projectId ? `/${projectId}?ver=incidencias` : ""}`
    ),
  });
}

export async function sendTrialExpiringEmail(to: string, userName: string, daysLeft: number) {
  const dias = `${daysLeft} ${daysLeft === 1 ? "día" : "días"}`;
  return sendEmail({
    to,
    subject: `Te quedan ${dias} de prueba en CertiObra`,
    html: plantilla(
      `Te quedan ${dias} de prueba`,
      `<p style="margin:0;">Hola, ${escapeHtml(userName)}. Cuando termine podrás seguir viendo tus obras, pero no añadir nada nuevo. Con el plan Pro tienes obras y equipo sin límite y los PDF sin marca de agua.</p>`,
      "Ver el plan Pro",
      `${getSiteUrl()}/dashboard/suscripcion`
    ),
  });
}

export async function sendPasswordResetEmail(to: string, userName: string, resetLink: string) {
  return sendEmail({
    to,
    subject: "Pon una contraseña nueva en CertiObra",
    html: plantilla(
      "Pon una contraseña nueva",
      `<p style="margin:0;">${saludo(userName)}. Has pedido cambiar la contraseña de tu cuenta.</p>`,
      "Elegir contraseña",
      resetLink,
      "El enlace vale durante 1 hora. Si no lo has pedido tú, no hagas nada: tu contraseña sigue igual."
    ),
  });
}

/** Aviso a la empresa de que su cliente ha contestado a un presupuesto o a un extra. */
export async function sendDecisionEmail(to: string, titulo: string, detalle: string, ruta: string) {
  return sendEmail({
    to,
    subject: titulo,
    html: plantilla(escapeHtml(titulo), `<p style="margin:0;">${escapeHtml(detalle)}</p>`, "Verlo en CertiObra", `${getSiteUrl()}${ruta}`),
  });
}
