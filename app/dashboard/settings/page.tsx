import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import CambiarClave, { type EstadoClave } from "@/components/CambiarClave";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { demasiados } from "@/lib/limite";
import DatosEmpresa from "@/components/DatosEmpresa";
import FondoPresupuesto from "@/components/FondoPresupuesto";
import PrivacyGdprSettings from "@/components/PrivacyGdprSettings";

export const instant = false;
export const metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect("/login");
  }

  // Fetch latest user data from DB
  const dbUser = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { logo: true, fondo: true },
  });

  async function changePassword(_previo: EstadoClave, formData: FormData): Promise<EstadoClave> {
    "use server";
    const texto = (k: string) => { const v = formData.get(k); return typeof v === "string" ? v : ""; };
    const actual = texto("currentPassword");
    const nueva = texto("newPassword");
    const mal = (t: string) => ({ ok: false, texto: t });

    if (!actual || !nueva) return mal("Rellena todos los campos.");
    if (nueva.length < 8) return mal("La contraseña nueva debe tener al menos 8 caracteres.");
    if (nueva.length > 72) return mal("La contraseña nueva no puede pasar de 72 caracteres.");
    if (nueva !== texto("confirmPassword")) return mal("Las contraseñas nuevas no coinciden.");

    // La sesión se comprueba otra vez dentro de la acción
    const s = await getServerSession(authOptions);
    if (!s?.user?.email) return mal("Tu sesión ha caducado. Vuelve a entrar.");
    if (demasiados(`clave:${s.user.email}`, 8, 15)) return mal("Demasiados intentos. Espera 15 minutos.");
    const user = await prisma.user.findUnique({ where: { email: s.user.email }, select: { password: true } });
    if (!user?.password) return mal("Entras con Google, así que tu contraseña se cambia allí.");
    if (!(await bcrypt.compare(actual, user.password))) return mal("La contraseña actual no es correcta.");

    await prisma.user.update({ where: { email: s.user.email }, data: { password: await bcrypt.hash(nueva, 10), sessionVersion: { increment: 1 } } });
    return { ok: true, texto: "Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos." };
  }

  const isOAuth = !dbUser?.password;

  const rol = dbUser?.role || "";
  const roles = ["Jefe de Obra", "Arquitecto / Aparejador", "Empresa Constructora", "Promotor Inmobiliario"];
  if (rol && !roles.includes(rol)) roles.push(rol);

  return (
    <div style={{ maxWidth: "760px", margin: "0 auto" }}>
      <div className="titulo-pag"><div><h1>Ajustes</h1><p>{dbUser?.email}</p></div></div>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Tus datos</h2>
        <DatosEmpresa inicial={{ name: dbUser?.name ?? "", companyName: dbUser?.companyName ?? "", role: rol, cif: dbUser?.cif ?? "", companyAddress: dbUser?.companyAddress ?? "", companyPhone: dbUser?.companyPhone ?? "", companyCity: dbUser?.companyCity ?? "", companyEmail: dbUser?.companyEmail ?? "", logo: dbUser?.logo?.data ?? null }} roles={roles} />
      </section>

      <section className="glass-panel ajustes" id="fondo">
        <h2 className="panel-tit">Marca de agua del presupuesto</h2>
        <FondoPresupuesto inicial={dbUser?.fondo ? { tipo: dbUser.fondo.tipo, fuerza: dbUser.fondo.fuerza, hoja: dbUser.fondo.hoja, data: dbUser.fondo.data } : null} logo={dbUser?.logo?.data ?? null} />
      </section>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Contraseña</h2>
        {isOAuth ? <p style={{ margin: 0 }}>Entras con Google, así que tu contraseña se cambia en tu cuenta de Google.</p> : <CambiarClave email={dbUser?.email ?? ""} accion={changePassword} />}
      </section>

      <section className="glass-panel ajustes"><PrivacyGdprSettings /></section>
    </div>
  );
}
