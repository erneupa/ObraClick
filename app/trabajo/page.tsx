import Link from "next/link";
import EdificioObra from "@/components/EdificioObra";
import { ESTADOS } from "@/lib/formato";
import { getSessionUser } from "@/lib/servidor";
import { obrasAsignadas } from "@/lib/trabajo";

export const instant = false;

export default async function TrabajoPage() {
  const user = await getSessionUser();
  const obras = await obrasAsignadas(user.id);
  return (
    <>
      <div className="titulo-pag"><div><h1>Hola, {(user.name || "").split(" ")[0]}</h1><p>{obras.length ? "Elige la obra en la que estás." : "Todavía no tienes obras asignadas. Pídeselo a tu empresa."}</p></div></div>
      {obras.map((o) => {
        const estado = ESTADOS[o.status] ?? ESTADOS.EN_EJECUCION;
        return (
          <article key={o.id} className="obra">
            <div className="edif"><EdificioObra hitos={o.milestones} /></div>
            <div className="datos">
              <div><h3><Link href={`/trabajo/${o.id}`}>{o.name}</Link></h3><p className="lugar">{[o.location, o.user.companyName || o.user.name].filter(Boolean).join(" · ")}</p></div>
              <div><span className={`etq ${estado.clase}`}>{estado.texto}</span></div>
            </div>
          </article>
        );
      })}
    </>
  );
}
