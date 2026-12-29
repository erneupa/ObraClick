import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import CambiarClave, { type EstadoClave } from "@/components/CambiarClave";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { demasiados } from "@/lib/limite";
import { ROL_OPERARIO } from "@/lib/servidor";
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
    where: { email: session.user.email }
  });

  async function updateProfile(formData: FormData) {
    "use server";
    const texto = (k: string, max: number) => { const v = formData.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };
    const s = await getServerSession(authOptions);
    const name = texto("name", 100);
    if (!s?.user?.email || !name) return;
    // El rol de operario solo se da al aceptar una invitación
    const role = texto("role", 60);
    const yo = await prisma.user.findUnique({ where: { email: s.user.email }, select: { role: true } });
    if (yo?.role === ROL_OPERARIO || role === ROL_OPERARIO) return;
    await prisma.user.update({
      where: { email: s.user.email },
      data: { name, role, companyName: texto("companyName", 150) },
    });
    revalidatePath("/dashboard", "layout");
  }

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
        <form action={updateProfile} style={{ display: "grid", gap: "16px" }}>
          <div className="dos-campos">
            <div><label htmlFor="nombre">Nombre</label><input id="nombre" type="text" name="name" required maxLength={100} defaultValue={dbUser?.name || ""} /></div>
            <div><label htmlFor="empresa">Empresa</label><input id="empresa" type="text" name="companyName" maxLength={150} defaultValue={dbUser?.companyName || ""} /></div>
          </div>
          <div className="dos-campos">
            <div>
              <label htmlFor="rol">Qué haces en la obra</label>
              <select id="rol" name="role" defaultValue={rol}>{!rol && <option value="">Elige una opción</option>}{roles.map((r) => <option key={r}>{r}</option>)}</select>
            </div>
            <div><label htmlFor="cif">CIF o NIF</label><input id="cif" type="text" defaultValue={dbUser?.cif || ""} disabled /><small>No se puede cambiar.</small></div>
          </div>
          <div><button type="submit" className="btn-primary">Guardar cambios</button></div>
        </form>
      </section>

      <section className="glass-panel ajustes">
        <h2 className="panel-tit">Contraseña</h2>
        {isOAuth ? <p style={{ margin: 0 }}>Entras con Google, así que tu contraseña se cambia en tu cuenta de Google.</p> : <CambiarClave email={dbUser?.email ?? ""} accion={changePassword} />}
      </section>

      <section className="glass-panel ajustes"><PrivacyGdprSettings /></section>
    </div>
  );
}
