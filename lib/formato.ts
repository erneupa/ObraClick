export const euros = (n: number) =>
  n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: Number.isInteger(n) ? 0 : 2, useGrouping: true });

export const fecha = (d: Date | string) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" });

/** Hoy en España, como lo piden las casillas de fecha (2026-12-30). */
export const diaDe = (d: Date | string) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
export const hoy = () => diaDe(new Date());

/**
 * Lee un número como se escribe en España: "12,50", "1.250" y "1.250,50".
 * También acepta el punto decimal ("12.5"). Devuelve null si no es un número.
 */
export function leerNumero(texto: string): number | null {
  let s = texto.replace(/[\s€]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^\d*\.?\d+$|^\d+\.$/.test(s) ? Number(s) : null;
}

/** Busca sin mirar tildes ni mayúsculas; tienen que estar todas las palabras. */
const llano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function coincide(busca: string, ...campos: (string | number | null | undefined)[]) {
  const donde = llano(campos.filter((c) => c !== null && c !== undefined).join(" "));
  return llano(busca).split(/\s+/).every((p) => donde.includes(p));
}

/** Al revés: para rellenar una casilla con un importe guardado. */
export const enCasilla = (n: number) => String(n).replace(".", ",");

/** Atributos comunes de las casillas de dinero y horas. No se usa type="number": según el idioma del navegador se come la coma. */
export const CASILLA_NUMERO = { type: "text", inputMode: "decimal", autoComplete: "off", pattern: "[0-9.,\\s€]+", title: "Un número, por ejemplo 1.250,50" } as const;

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

/** Agrupa las partidas por capítulo, en el orden en que están. */
export function capitulos<T extends { chapter?: string | null; quantity: number; price: number }>(items: T[]) {
  const grupos: { titulo: string; items: T[]; total: number }[] = [];
  for (const i of items) {
    const titulo = i.chapter?.trim() ?? "";
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.titulo === titulo) ultimo.items.push(i);
    else grupos.push({ titulo, items: [i], total: 0 });
  }
  for (const g of grupos) g.total = totales(g.items, 0).base;
  return grupos;
}

export const UNIDADES = ["ud", "m²", "ml", "m³", "h", "día", "kg", "pa"];

export const ESTADOS_PRESUPUESTO: Record<string, { texto: string; clase: string }> = {
  BORRADOR: { texto: "Borrador", clase: "" },
  ENVIADO: { texto: "Enviado", clase: "azul" },
  ACEPTADO: { texto: "Aceptado", clase: "ok" },
  RECHAZADO: { texto: "Rechazado", clase: "mal" },
};
