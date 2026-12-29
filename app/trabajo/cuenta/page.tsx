import CerrarSesion from "@/components/CerrarSesion";
import PrivacyGdprSettings from "@/components/PrivacyGdprSettings";
import { getSessionUser } from "@/lib/servidor";

export const instant = false;
export const metadata = { title: "Mi cuenta" };

export default async function CuentaPage() {
  const user = await getSessionUser();
  return (
    <>
      <div className="titulo-pag"><div><h1>Mi cuenta</h1><p>{user.email}</p></div><CerrarSesion /></div>
      <section className="glass-panel ajustes"><PrivacyGdprSettings operario /></section>
    </>
  );
}
