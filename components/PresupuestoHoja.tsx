import type { Empresa } from "@/lib/servidor";
import { Fragment } from "react";
import { capitulos, euros, fecha, totales } from "@/lib/formato";

export type PresupuestoVista = {
  number: string; title: string; clientName: string | null; clientTaxId?: string | null; location: string | null; notes: string | null; taxRate: number;
  validUntil: Date | string | null; createdAt: Date | string; decidedAt: Date | string | null; decidedName: string | null; signatureUrl: string | null; status: string;
  items: { id: string; chapter?: string | null; concept: string; detail?: string | null; unit: string; quantity: number; price: number }[];
};

/** El presupuesto tal como lo ve el cliente. */
export default function PresupuestoHoja({ q, empresa }: { q: PresupuestoVista; empresa: Empresa }) {
  const t = totales(q.items, q.taxRate);
  const caps = capitulos(q.items);
  return (
    <div className="glass-panel hoja-presu">
      <table>
        <thead><tr><th scope="col">Partida</th><th scope="col">Importe</th></tr></thead>
        <tbody>
          {caps.map((c, n) => (<Fragment key={n}>
            {c.titulo && <tr className="capitulo"><th scope="rowgroup">{caps.length > 1 ? `${n + 1}. ` : ""}{c.titulo}</th><td>{caps.length > 1 ? euros(c.total) : ""}</td></tr>}
            {c.items.map((i) => (
            <tr key={i.id}><td><b>{i.concept}</b>{i.detail && <span className="detalle">{i.detail}</span>}<small>{i.quantity.toLocaleString("es-ES")} {i.unit} × {euros(i.price)}</small></td><td>{euros(totales([i], 0).base)}</td></tr>
            ))}
          </Fragment>))}
        </tbody>
      </table>
      {/* Aparte, para que el total en grande no estreche la columna de los textos */}
      <table className="sumas">
        <tfoot>
          <tr><td>Base</td><td>{euros(t.base)}</td></tr>
          {q.taxRate > 0 && <tr><td>IVA {q.taxRate} %</td><td>{euros(t.cuota)}</td></tr>}
          <tr className="total"><td>Total</td><td>{euros(t.total)}</td></tr>
        </tfoot>
      </table>
      {(empresa.cif || empresa.direccion || empresa.poblacion || empresa.correo || empresa.telefono) && (
        <div className="notas"><h3>{empresa.nombre}</h3><p>{[empresa.cif && `CIF/NIF ${empresa.cif}`, empresa.direccion, empresa.poblacion, empresa.correo].filter(Boolean).join("\n")}</p>{empresa.telefono && <p><a className="enlace" href={`tel:${empresa.telefono.replace(/[^\d+]/g, "")}`}>{empresa.telefono}</a></p>}</div>
      )}
      {q.notes && <div className="notas"><h3>Condiciones</h3><p>{q.notes}</p></div>}
      {q.status === "ACEPTADO" && q.decidedAt && (
        <div className="notas"><h3>Aceptado</h3><p>{q.decidedName}, el {fecha(q.decidedAt)}</p>{q.signatureUrl && <div className="firmado"><img src={q.signatureUrl} alt={`Firma de ${q.decidedName}`} style={{ height: "64px" }} /></div>}</div>
      )}
    </div>
  );
}
