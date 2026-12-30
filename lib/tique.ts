/** Saca los datos de un gasto del texto leído en un tique. Lo que no ve claro lo deja vacío. */
export type DatosTique = { importe?: number; proveedor?: string; numero?: string; fecha?: string };

// Sin «lookbehind»: los iPhone con iOS anterior a 16.4 no lo entienden y no abrirían la página
const IMPORTE = /(?:^|[^\d.,])(\d{1,3}(?:[. ]\d{3})+|\d+)\s?[.,]\s?(\d{2})(?![\d.,]*\d)/g;
const importes = (l: string) => [...l.matchAll(IMPORTE)].map((m) => Number(m[1].replace(/[. ]/g, "") + "." + m[2])).filter((n) => n > 0 && n < 1_000_000);

export function leerTique(texto: string): DatosTique {
  const lineas = texto.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const r: DatosTique = {};

  // El total: la línea que dice TOTAL (no subtotal ni base). Si está sola, el número va en la siguiente
  const dice = (l: string) => /\bT[O0]TA[L1I]\b|A PAGAR|IMPORTE/i.test(l) && !/SUB\s?-?T[O0]TAL|BASE|CUOTA|IVA\b(?!.*INC)|ART[IÍ]CULOS|AHORRO|DESCUENTO/i.test(l);
  const totales = lineas.flatMap((l, i) => {
    if (!dice(l)) return [];
    const aqui = importes(l);
    return aqui.length ? aqui.slice(-1) : importes(lineas[i + 1] ?? "").slice(-1);
  });
  if (totales.length) r.importe = Math.max(...totales);

  // El proveedor suele ser lo primero que se lee con letras de verdad
  r.proveedor = lineas.slice(0, 6).find((l) => (l.match(/\p{L}/gu)?.length ?? 0) >= 4 && (l.match(/\p{L}/gu)!.length / l.length) > 0.6 && !/FACTURA|TICKET|TIQUE|FECHA|TEL[EÉ]?F?|CALLE|AVDA|AVENIDA|C\/|WWW|N\.?I\.?F|C\.?I\.?F|BIENVENID|COPIA/i.test(l))?.replace(/^[^\p{L}\d]+|[^\p{L}\d.)]+$/gu, "").slice(0, 100);

  r.numero = texto.match(/(?:FACTURA|FRA|TICKET|TIQUE|ALBAR[AÁ]N)(?:\s+SIMPLIFICADA)?\s*(?:N[ºO°.]*|N[UÚ]M\w*\.?)?\s*[:.]?\s*((?=[\w/-]*\d)[A-Z0-9][A-Z0-9/-]{2,24})/i)?.[1];

  const f = texto.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/);
  if (f) {
    const [d, m, a] = [Number(f[1]), Number(f[2]), f[3].length === 2 ? 2000 + Number(f[3]) : Number(f[3])];
    const t = Date.UTC(a, m - 1, d);
    if (new Date(t).getUTCDate() === d && m <= 12 && t <= Date.now() + 86_400_000 && t > Date.now() - 2 * 365 * 86_400_000) r.fecha = new Date(t).toISOString().slice(0, 10);
  }
  return r;
}
