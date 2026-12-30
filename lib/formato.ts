export const euros = (n: number) =>
  n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: Number.isInteger(n) ? 0 : 2, useGrouping: true });

export const fecha = (d: Date | string) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

export const ESTADOS: Record<string, { texto: string; clase: string }> = {
  PLANIFICACION: { texto: "En planificación", clase: "azul" },
  EN_EJECUCION: { texto: "En ejecución", clase: "ok" },
  PARALIZADA: { texto: "Paralizada", clase: "aviso" },
  FINALIZADA: { texto: "Finalizada", clase: "" },
};

/**
 * Beta gratuita: sin precios, sin prueba de 14 días, sin límites y sin marca de agua.
 * Para volver a cobrar: ponerlo en false, avisar antes a los usuarios, darles una fecha
 * nueva en trialEndsAt (la antigua ya habrá pasado y se quedarían bloqueados) y rehacer
 * los textos de precios de la portada, los términos y los datos estructurados.
 */
export const BETA_GRATIS: boolean = true;

export const esPro = (plan: string | null | undefined) => BETA_GRATIS || plan === "PRO" || plan === "ENTERPRISE";

/** Días que quedan de prueba. null si no hay prueba (plan Pro o sin fecha). */
export function diasDePrueba(plan: string | null | undefined, fin: Date | string | null | undefined): number | null {
  if (esPro(plan) || !fin) return null;
  return Math.max(0, Math.ceil((new Date(fin).getTime() - Date.now()) / 86_400_000));
}

/** Totales de un presupuesto. Cada línea se redondea a céntimos, como en una factura. */
export function totales(items: { quantity: number; price: number }[], iva: number) {
  const c = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const base = c(items.reduce((s, i) => s + c(i.quantity * i.price), 0));
  const cuota = c((base * iva) / 100);
  return { base, cuota, total: c(base + cuota) };
}

export const UNIDADES = ["ud", "m²", "ml", "m³", "h", "día", "kg", "pa"];

export const ESTADOS_PRESUPUESTO: Record<string, { texto: string; clase: string }> = {
  BORRADOR: { texto: "Borrador", clase: "" },
  ENVIADO: { texto: "Enviado", clase: "azul" },
  ACEPTADO: { texto: "Aceptado", clase: "ok" },
  RECHAZADO: { texto: "Rechazado", clase: "mal" },
};
