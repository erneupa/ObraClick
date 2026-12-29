// Fórmulas puras: reciben números y devuelven números. Sin interfaz.
// El margen EPS evita que un error de coma flotante sume una caja de más.
const EPS = 1e-9;
export type Valores = Record<string, number>;
export const arriba = (x: number) => Math.ceil(x - EPS);
export const abajo = (x: number) => Math.floor(x + EPS);

export function pintura({ largo, ancho, alto, huecos, techo, manos, rendimiento, bote }: Valores) {
  const paredes = 2 * (largo + ancho) * alto - huecos;
  const superficie = paredes + (techo ? largo * ancho : 0);
  const litros = superficie * manos / rendimiento;
  return { paredes, superficie, litros, botes: arriba(litros / bote) };
}

export function suelo({ largo, ancho, merma, caja }: Valores) {
  const superficie = largo * ancho;
  const conMerma = superficie * (1 + merma / 100);
  const cajas = arriba(conMerma / caja);
  return { superficie, conMerma, cajas, comprado: cajas * caja };
}

export function azulejos({ largo, alto, huecos, piezaLargo, piezaAlto, merma, porCaja }: Valores) {
  const superficie = largo * alto - huecos;
  const conMerma = superficie * (1 + merma / 100);
  const pieza = piezaLargo * piezaAlto / 10000;
  const piezas = arriba(conMerma / pieza);
  const cajas = arriba(piezas / porCaja);
  return { superficie, conMerma, piezas, cajas, sobran: cajas * porCaja - piezas };
}

export function papel({ pared, alto, rolloAncho, rolloLargo, repeticion, margen }: Valores) {
  const minimo = alto + margen / 100;
  const rep = repeticion / 100;
  const tira = rep > 0 ? arriba(minimo / rep) * rep : minimo;
  const tiras = arriba(pared / (rolloAncho / 100));
  const porRollo = abajo(rolloLargo / tira);
  return { tira, tiras, porRollo, rollos: porRollo > 0 ? arriba(tiras / porRollo) : Infinity };
}

export function hormigon({ largo, ancho, espesor, merma, saco, peso }: Valores) {
  const neto = largo * ancho * espesor / 100;
  const volumen = neto * (1 + merma / 100);
  const sacos = arriba(volumen * 1000 / saco);
  return { neto, volumen, sacos, kilos: sacos * peso };
}

export function aire({ potencia, horas, dias, precio }: Valores) {
  const kwhDia = potencia * horas;
  const kwh = kwhDia * dias;
  return { kwhDia, kwh, hora: potencia * precio, dia: kwhDia * precio, total: kwh * precio };
}

// Admite "2,5", "2.5", "1.234,5" y "1,234.5". Devuelve NaN si no es un número.
export function leerNumero(texto: string): number {
  let t = String(texto).replace(/\s/g, '');
  if (t === '') return NaN;
  const c = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (c > -1 && p > -1) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else t = t.replace(',', '.');
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}
