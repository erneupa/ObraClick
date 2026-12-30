import PresupuestoEditor from "@/components/PresupuestoEditor";
import { usuarioDePagina } from "@/lib/servidor";
import { tarifasDe } from "@/lib/tarifas";

export const instant = false;
export const metadata = { title: "Nuevo presupuesto" };

export default async function NuevoPresupuestoPage() {
  const user = await usuarioDePagina();
  return (
    <div style={{ maxWidth: "900px", margin: "0 auto" }}>
      <div className="titulo-pag"><h1>Nuevo presupuesto</h1></div>
      <PresupuestoEditor userId={user.id} tarifas={await tarifasDe(user.id)} />
    </div>
  );
}
