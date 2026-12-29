import type { ReactNode } from "react";
import EdificioObra from "@/components/EdificioObra";

const aMedias = [true, true, false, false, false].map((completed) => ({ completed }));

export default function Mensaje({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <main className="mensaje">
      <div className="edif"><EdificioObra hitos={aMedias} /></div>
      <div>
        <h1>{titulo}</h1>
        <p>{texto}</p>
        <div className="acciones">{children}</div>
      </div>
    </main>
  );
}
