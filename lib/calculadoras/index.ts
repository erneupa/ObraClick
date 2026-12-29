// Campos, límites y presentación de cada calculadora.
import * as F from "./formulas";

export type Campo = {
  id: string; et: string; u: string; v: number | null; min: number; max: number; ay: string;
  opcional?: boolean; entero?: boolean; opciones?: [number, string][];
};
export type Dibujo = { tipo: string; w?: number; h?: number; a?: string; px?: number; py?: number; horas?: number };
export type Resultado = { n: string; u: string; frase: string; filas: [string, string][]; dibujo: Dibujo };
export type ErrorCampo = { error: { campo: string; msg: string } };
// Los campos opcionales vacíos no llegan a la calculadora.
type Calculadora = { campos: Campo[]; calcular: (v: F.Valores) => Resultado | ErrorCampo };

export const num = (n: number, d = 2) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: d }).format(n);
export const eur = (n: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);
const pl = (n: number, uno: string, varios: string) => `${num(n, 0)} ${n === 1 ? uno : varios}`;
// c(id, etiqueta, unidad, valor, mínimo, máximo, ayuda, extras)
const c = (id: string, et: string, u: string, v: number | null, min: number, max: number, ay = '', x: Partial<Campo> = {}): Campo => ({ id, et, u, v, min, max, ay, ...x });
const pega = (campo: string, msg: string): ErrorCampo => ({ error: { campo, msg } });
const HUECOS = 'Los huecos ocupan tanto como la pared o más. Revisa esta cifra.';

export const calculadoras: Record<string, Calculadora> = {
  pintura: {
    campos: [
      c('largo', 'Largo de la habitación', 'm', 4, 0.1, 200),
      c('ancho', 'Ancho de la habitación', 'm', 3, 0.1, 200),
      c('alto', 'Altura de las paredes', 'm', 2.5, 0.1, 30),
      c('huecos', 'Puertas y ventanas', 'm²', 3, 0, 5000, 'Una puerta son unos 1,6 m²; una ventana mediana, 1,5 m².'),
      c('techo', '¿Pintas también el techo?', '', 0, 0, 1, '', { opciones: [[0, 'No'], [1, 'Sí']] }),
      c('manos', 'Manos de pintura', '', 2, 1, 10, '', { entero: true }),
      c('rendimiento', 'Rendimiento', 'm²/l', 10, 1, 30, 'Orientativo. Viene en la etiqueta del bote.'),
      c('bote', 'Tamaño del bote', 'l', 4, 0.1, 100)
    ],
    calcular(v) {
      const r = F.pintura(v);
      if (r.paredes < 1e-9) return pega('huecos', HUECOS);
      return { n: num(r.litros, 1), u: 'litros de pintura', frase: `Compra ${pl(r.botes, 'bote', 'botes')} de ${num(v.bote)} l.`,
        filas: [['Paredes sin huecos', num(r.paredes) + ' m²'], ['Superficie total', num(r.superficie) + ' m²'], ['Superficie con las manos', num(r.superficie * v.manos) + ' m²'], ['Pintura que compras', num(r.botes * v.bote) + ' l']],
        dibujo: { tipo: 'pintura', w: 2 * (v.largo + v.ancho), h: v.alto, a: 'paredes seguidas' } };
    }
  },
  'suelo-laminado': {
    campos: [
      c('largo', 'Largo de la habitación', 'm', 5, 0.1, 500), c('ancho', 'Ancho de la habitación', 'm', 3.5, 0.1, 500),
      c('merma', 'Merma por cortes', '%', 10, 0, 50, 'Orientativo: 10 % en recto y 15 % en diagonal.'),
      c('caja', 'Superficie por caja', 'm²', 2.2, 0.1, 20, 'Orientativo. Cópialo de la caja o de la ficha del producto.'),
      c('precio', 'Precio por caja', '€', null, 0, 10000, 'Si lo dejas vacío, no se calcula el coste.', { opcional: true })
    ],
    calcular(v) {
      const r = F.suelo(v), f: [string, string][] = [['Suelo real', num(r.superficie) + ' m²'], ['Con merma', num(r.conMerma) + ' m²'], ['Metros que compras', num(r.comprado) + ' m²']];
      if (v.precio !== undefined) f.push(['Coste del suelo', eur(r.cajas * v.precio)]);
      return { n: num(r.cajas, 0), u: r.cajas === 1 ? 'caja de suelo' : 'cajas de suelo', frase: `Cubres ${num(r.superficie)} m² y te queda margen para los cortes.`, filas: f, dibujo: { tipo: 'suelo', w: v.largo, h: v.ancho } };
    }
  },
  azulejos: {
    campos: [
      c('largo', 'Largo de la pared o suelo', 'm', 6, 0.1, 500, 'Para varias paredes, suma sus largos.'), c('alto', 'Alto de la pared o ancho del suelo', 'm', 2.2, 0.1, 500),
      c('huecos', 'Huecos sin alicatar', 'm²', 1.6, 0, 5000),
      c('piezaLargo', 'Largo del azulejo', 'cm', 60, 1, 300), c('piezaAlto', 'Alto del azulejo', 'cm', 30, 1, 300),
      c('merma', 'Merma por cortes', '%', 10, 0, 50, 'Orientativo: súbelo en diagonal o con muchas esquinas.'),
      c('porCaja', 'Piezas por caja', '', 6, 1, 500, 'Míralo en la caja: cambia con cada modelo.', { entero: true })
    ],
    calcular(v) {
      const r = F.azulejos(v);
      if (r.superficie < 1e-9) return pega('huecos', HUECOS);
      return { n: num(r.cajas, 0), u: r.cajas === 1 ? 'caja de azulejos' : 'cajas de azulejos', frase: `Necesitas ${pl(r.piezas, 'pieza', 'piezas')}, con la merma incluida.`,
        filas: [['Superficie sin huecos', num(r.superficie) + ' m²'], ['Con merma', num(r.conMerma) + ' m²'], ['Piezas necesarias', num(r.piezas, 0)], ['Piezas de sobra al cerrar cajas', num(r.sobran, 0)]],
        dibujo: { tipo: 'azulejos', w: v.largo, h: v.alto, px: v.piezaLargo / 100, py: v.piezaAlto / 100 } };
    }
  },
  'papel-pintado': {
    campos: [
      c('pared', 'Ancho total de pared', 'm', 4, 0.1, 500, 'Suma las paredes que vas a empapelar.'), c('alto', 'Altura de la pared', 'm', 2.5, 0.1, 30),
      c('rolloAncho', 'Ancho del rollo', 'cm', 53, 5, 300), c('rolloLargo', 'Largo del rollo', 'm', 10.05, 0.5, 200),
      c('repeticion', 'Repetición del dibujo', 'cm', 0, 0, 500, 'Está en la etiqueta. Pon 0 si es liso.'),
      c('margen', 'Margen de corte por tira', 'cm', 10, 0, 100, 'Orientativo: 5 cm arriba y 5 cm abajo.')
    ],
    calcular(v) {
      const r = F.papel(v);
      if (r.porRollo < 1) return pega('rolloLargo', `De este rollo no sale ni una tira entera: cada una mide ${num(r.tira)} m.`);
      return { n: num(r.rollos, 0), u: r.rollos === 1 ? 'rollo de papel' : 'rollos de papel', frase: `Son ${pl(r.tiras, 'tira', 'tiras')} y de cada rollo ${r.porRollo === 1 ? 'sale 1' : 'salen ' + num(r.porRollo, 0)}.`,
        filas: [['Largo de cada tira', num(r.tira) + ' m'], ['Tiras necesarias', num(r.tiras, 0)], ['Tiras por rollo', num(r.porRollo, 0)], ['Tiras de sobra', num(r.rollos * r.porRollo - r.tiras, 0)]],
        dibujo: { tipo: 'papel', w: v.pared, h: v.alto, px: v.rolloAncho / 100 } };
    }
  },
  hormigon: {
    campos: [
      c('largo', 'Largo', 'm', 3, 0.05, 500), c('ancho', 'Ancho', 'm', 2, 0.05, 500), c('espesor', 'Espesor', 'cm', 10, 0.5, 300),
      c('merma', 'Merma', '%', 5, 0, 50, 'Orientativo: cubre derrames y un terreno irregular.'),
      c('saco', 'Hormigón que da cada saco', 'l', 12, 0.5, 1000, 'Orientativo para un saco de 25 kg. Comprueba el envase.'),
      c('peso', 'Peso del saco', 'kg', 25, 0.5, 2000)
    ],
    calcular(v) {
      const r = F.hormigon(v);
      return { n: num(r.volumen, 3), u: 'm³ de hormigón', frase: `Equivale a ${pl(r.sacos, 'saco', 'sacos')} de ${num(v.peso)} kg.`,
        filas: [['Volumen sin merma', num(r.neto, 3) + ' m³'], ['Volumen en litros', num(r.volumen * 1000, 0) + ' l'], ['Sacos necesarios', num(r.sacos, 0)], ['Peso que hay que mover', num(r.kilos, 0) + ' kg']],
        dibujo: { tipo: 'hormigon', w: v.largo, h: v.ancho } };
    }
  },
  'aire-acondicionado': {
    campos: [
      c('potencia', 'Consumo eléctrico medio', 'kW', 0.7, 0.01, 100, 'Orientativo. Es lo que gasta del enchufe, no la potencia de frío.'),
      c('horas', 'Horas al día', 'h', 6, 0.1, 24), c('dias', 'Días de uso', '', 30, 1, 366, '', { entero: true }),
      c('precio', 'Precio de la luz', '€/kWh', 0.15, 0.001, 5, 'Cifra de ejemplo. Pon la de tu factura, con impuestos si quieres incluirlos.')
    ],
    calcular(v) {
      const r = F.aire(v);
      return { n: eur(r.total), u: `en ${pl(v.dias, 'día', 'días')}`, frase: `Consumes ${num(r.kwh)} kWh en ese tiempo.`,
        filas: [['Cada hora', eur(r.hora)], ['Cada día', eur(r.dia)], ['Consumo diario', num(r.kwhDia) + ' kWh'], ['Con una hora menos al día', v.horas > 1 ? eur(r.total * (v.horas - 1) / v.horas) : '—']],
        dibujo: { tipo: 'aire', horas: v.horas } };
    }
  }
};

export function validar(campo: Campo, texto: string): { valor?: number | null; msg?: string } {
  if (campo.opcional && String(texto).trim() === '') return { valor: null };
  if (String(texto).trim() === '') return { msg: 'Falta este dato.' };
  const n = F.leerNumero(texto);
  if (Number.isNaN(n)) return { msg: 'Escribe solo un número, por ejemplo 2,5.' };
  if (n < 0) return { msg: 'No puede ser negativo.' };
  if (n < campo.min) return { msg: `El mínimo es ${num(campo.min, 3)}.` };
  if (n > campo.max) return { msg: `El máximo es ${num(campo.max)}.` };
  if (campo.entero && !Number.isInteger(n)) return { msg: 'Tiene que ser un número entero.' };
  return { valor: n };
}

// Plano a escala con sus cotas. Solo recibe números ya validados.
export function dibujar(d: Dibujo): string {
  const W = 320, H = 168;
  if (d.tipo === 'aire') {
    const horas = d.horas ?? 0;
    let s = '';
    for (let i = 0; i < 24; i++) { const f = Math.max(0, Math.min(1, horas - i)); s += `<rect x="${10 + i * 12.6}" y="36" width="9.6" height="80" class="d0"/><rect x="${10 + i * 12.6}" y="${116 - 80 * f}" width="9.6" height="${80 * f}" class="d1"/>`; }
    return `<svg viewBox="0 0 ${W} 150" role="img" aria-label="${num(horas)} de las 24 horas del día encendido">${s}<text x="10" y="24">${num(horas)} h encendido</text><text x="310" y="138" text-anchor="end">24 h</text></svg>`;
  }
  const dw = d.w ?? 1, dh = d.h ?? 1, px = d.px ?? 1, py = d.py ?? 1;
  const mw = 236, mh = 108, k = Math.min(mw / dw, mh / dh), w = Math.max(6, dw * k), h = Math.max(6, dh * k), x = 62 + (mw - w) / 2, y = 10 + (mh - h) / 2;
  let l = ''; const v = (a: number) => l += `M${a} ${y}V${y + h}`, z = (a: number) => l += `M${x} ${a}H${x + w}`;
  const paso = (p: number, tot: number, f: (a: number) => string, o: number) => { const n = tot / p; if (n > 1 && n < 70) for (let i = 1; i < n; i++) f(o + i * p); };
  if (d.tipo === 'azulejos') { paso(px * k, w, v, x); paso(py * k, h, z, y); }
  if (d.tipo === 'papel') paso(px * k, w, v, x);
  if (d.tipo === 'suelo') { const n = 8, a = h / n; for (let i = 0; i < n; i++) { if (i) z(y + i * a); for (const q of i % 2 ? [.3, .8] : [.5]) l += `M${x + w * q} ${y + i * a}v${a}`; } }
  let e = '';
  if (d.tipo === 'hormigon') for (let i = 0; i < 40; i++) e += `<circle cx="${x + w * ((i * 37 % 97 + 1) / 99)}" cy="${y + h * ((i * 53 % 89 + 1) / 91)}" r="${1 + i % 3 * .7}" class="d2"/>`;
  if (d.tipo === 'pintura') e = `<rect x="${x}" y="${y}" width="${w * .78}" height="${h}" class="d1"/>`;
  const yc = y + h + 14, xc = x - 12;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plano a escala de ${num(dw)} por ${num(dh)} metros"><rect x="${x}" y="${y}" width="${w}" height="${h}" class="${d.tipo === 'pintura' ? 'd0' : 'd1'}"/>${e}<path d="${l}" class="dl"/><path d="M${x} ${yc}H${x + w}M${x} ${yc - 5}v10M${x + w} ${yc - 5}v10M${xc} ${y}V${y + h}M${xc - 5} ${y}h10M${xc - 5} ${y + h}h10" class="dc"/><text x="${x + w / 2}" y="${yc + 20}" text-anchor="middle">${num(dw)} m${d.a ? ' de ' + d.a : ''}</text><text x="${xc - 9}" y="${y + h / 2 + 5}" text-anchor="end">${num(dh)} m</text></svg>`;
}
