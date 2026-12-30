import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Empresa } from "./servidor";
import { ESTADOS, capitulos, euros, fecha, totales } from "./formato";

interface ProjectPDFData {
  id: string;
  name: string;
  location?: string | null;
  clientName?: string | null;
  budget: number;
  spent: number;
  progress: number;
  status: string;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  milestones?: Array<{ id: string; title: string; completed: boolean; completedAt?: string | Date | null; description?: string | null }>;
  expenses?: Array<{ id: string; concept: string; category: string; supplier?: string | null; amount: number; status: string }>;
  incidents?: Array<{ id: string; title: string; priority: string; status: string; assignedTo?: string | null }>;
  dailyReports?: Array<{ id: string; title: string; createdAt: string | Date; weather?: string | null; workersCount: number; notes: string }>;
}

export interface SingleDailyReportPDFData {
  projectName: string;
  projectLocation?: string | null;
  clientName?: string | null;
  report: {
    id: string;
    title: string;
    notes: string;
    weather?: string | null;
    workersCount: number;
    fotos?: string[];
    signatureUrl?: string | null;
    createdAt: string | Date;
  };
}

/** La letra del PDF no tiene emojis ni alfabetos que no sean el nuestro, y uno solo estropea la línea entera: se quitan. */
const EXTRAS = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const limpio = (s: string) => Array.from(String(s).normalize("NFC"), (c) => {
  if (c <= "\u00ff" || EXTRAS.includes(c)) return c;
  if (c === "\u202f" || c === "\u2009") return " ";
  const base = c === "Ł" ? "L" : c === "ł" ? "l" : c.normalize("NFD")[0];
  return base <= "\u00ff" ? base : "";
}).join("");

function documento() {
  const d = new jsPDF({ unit: "mm", format: "a4" });
  const texto = d.text.bind(d);
  const partir = d.splitTextToSize.bind(d);
  d.text = ((t: string | string[], ...r: [number, number]) => texto(Array.isArray(t) ? t.map(limpio) : limpio(t), ...r)) as typeof d.text;
  d.splitTextToSize = ((t: string, ...r: [number]) => partir(limpio(t), ...r)) as typeof d.splitTextToSize;
  return d;
}

type Color = [number, number, number];
const AZUL: Color = [23, 71, 224];
const TINTA: Color = [11, 19, 48];
const GRIS: Color = [86, 96, 122];
const LINEA: Color = [208, 214, 228];
const M = 15; // margen en mm

const CATEGORIAS: Record<string, string> = { MATERIALES: "Materiales", MANO_DE_OBRA: "Mano de obra", MAQUINARIA: "Maquinaria", SUBCONTRATAS: "Subcontratas", OTROS: "Otros" };
const PAGO: Record<string, string> = { PAGADO: "Pagado", PENDIENTE: "Pendiente", EN_REVISION: "En revisión" };
const INCIDENCIA: Record<string, string> = { ABIERTA: "Abierta", EN_PROCESO: "En proceso", RESUELTA: "Resuelta" };
const PRIORIDAD: Record<string, string> = { BAJA: "Baja", MEDIA: "Media", ALTA: "Alta", URGENTE: "Urgente" };

const ancho = (d: jsPDF) => d.internal.pageSize.getWidth();
const alto = (d: jsPDF) => d.internal.pageSize.getHeight();
const finTabla = (d: jsPDF) => (d as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
const fechaCorta = (f: Date | string) => new Date(f).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Madrid" });
const fechaLarga = (f: Date | string) => new Date(f).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
const nombreArchivo = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");

function letra(d: jsPDF, t: number, color: Color, negrita = false) {
  d.setFont("helvetica", negrita ? "bold" : "normal");
  d.setFontSize(t);
  d.setTextColor(...color);
}

/** Banda azul con el tipo de documento, la obra y el cliente. Devuelve la altura a la que sigue el contenido. */
function cabecera(d: jsPDF, tipo: string, obra: string, lugar: string, fechaDoc: string) {
  letra(d, 21, TINTA, true);
  const titulo = d.splitTextToSize(obra, ancho(d) - 2 * M) as string[];
  d.setFillColor(...AZUL);
  d.rect(0, 0, ancho(d), 28, "F");
  d.setFillColor(181, 83, 44);
  d.rect(0, 28, ancho(d), 2.5, "F");
  // Edificio de la marca
  d.setFillColor(255, 255, 255);
  d.rect(M, 15, 3.4, 5, "F");
  d.rect(M + 4.4, 11.5, 3.4, 8.5, "F");
  d.rect(M + 8.8, 8, 3.4, 12, "F");
  letra(d, 15, [255, 255, 255], true);
  d.text("CertiObra", M + 16, 18);
  letra(d, 13, [255, 255, 255], true);
  d.text(tipo, ancho(d) - M, 14, { align: "right" });
  letra(d, 10, [255, 255, 255]);
  d.text(fechaDoc, ancho(d) - M, 20, { align: "right" });

  letra(d, 21, TINTA, true);
  d.text(titulo, M, 45);
  let y = 45 + titulo.length * 8;
  if (lugar) {
    letra(d, 10.5, GRIS);
    const l = d.splitTextToSize(lugar, ancho(d) - 2 * M) as string[];
    d.text(l, M, y);
    y += l.length * 5;
  }
  return y + 5;
}

function cifras(d: jsPDF, y: number, datos: [string, string][]) {
  const w = (ancho(d) - 2 * M) / datos.length;
  d.setDrawColor(...LINEA);
  d.line(M, y, ancho(d) - M, y);
  datos.forEach(([k, v], i) => {
    letra(d, 9.5, GRIS);
    d.text(k, M + i * w, y + 7);
    letra(d, 14, TINTA, true);
    d.text(v, M + i * w, y + 14);
  });
  d.line(M, y + 19, ancho(d) - M, y + 19);
  return y + 30;
}

function seccion(d: jsPDF, y: number, titulo: string, columnas: string[], filas: string[][], vacio: string, derecha?: number) {
  if (y > alto(d) - 50) { d.addPage(); y = 25; }
  letra(d, 14, TINTA, true);
  d.text(titulo, M, y);
  if (!filas.length) {
    letra(d, 10.5, GRIS);
    d.text(vacio, M, y + 7);
    return y + 19;
  }
  autoTable(d, {
    startY: y + 4,
    head: [columnas],
    body: filas,
    theme: "plain",
    styles: { font: "helvetica", fontSize: 10, textColor: TINTA, cellPadding: { top: 2.6, bottom: 2.6, left: 0, right: 4 }, lineColor: LINEA, lineWidth: { bottom: 0.2 }, overflow: "linebreak" },
    headStyles: { textColor: GRIS, fontStyle: "bold", fontSize: 9.5 },
    columnStyles: { 0: { fontStyle: "bold" }, ...(derecha !== undefined ? { [derecha]: { halign: "right" as const, cellPadding: { top: 2.6, bottom: 2.6, left: 4, right: 0 } } } : {}) },
    didParseCell: (c) => { if (c.section === "head" && c.column.index === derecha) { c.cell.styles.halign = "right"; c.cell.styles.cellPadding = { top: 2.6, bottom: 2.6, left: 4, right: 0 }; } },
    rowPageBreak: "avoid",
    margin: { left: M, right: M, top: 20, bottom: 22 },
  });
  return finTabla(d) + 14;
}

function firmas(d: jsPDF, y: number, quienes: string[]) {
  if (y > alto(d) - 55) { d.addPage(); y = 25; }
  const hueco = 8;
  const w = (ancho(d) - 2 * M - hueco * (quienes.length - 1)) / quienes.length;
  d.setDrawColor(...GRIS);
  quienes.forEach((q, i) => {
    const x = M + i * (w + hueco);
    d.line(x, y + 24, x + w, y + 24);
    letra(d, 9.5, GRIS);
    d.text(q, x, y + 29);
  });
}

/** Pie en todas las páginas y, en la prueba, la marca de agua. */
function rematar(d: jsPDF, pie: string, isPro: boolean) {
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    d.setPage(i);
    if (!isPro) {
      d.saveGraphicsState();
      d.setGState(new (d as unknown as { GState: new (o: object) => never }).GState({ opacity: 0.13 }));
      letra(d, 58, AZUL, true);
      d.text("COPIA DE PRUEBA", ancho(d) / 2 + 8, alto(d) / 2 + 75, { align: "center", angle: 52 });
      d.restoreGraphicsState();
    }
    letra(d, 8.5, GRIS);
    d.text(isPro ? pie : `${pie}  ·  Hecho con la prueba gratuita de certiobra.es`, M, alto(d) - 9);
    d.text(`${i} de ${n}`, ancho(d) - M, alto(d) - 9, { align: "right" });
  }
}

const lugarDe = (p: ProjectPDFData) => [p.location, p.clientName && `Cliente: ${p.clientName}`].filter(Boolean).join("  ·  ");
const filasGastos = (p: ProjectPDFData) => (p.expenses || []).map((e) => [e.concept, CATEGORIAS[e.category] ?? e.category, e.supplier || "", PAGO[e.status] ?? e.status, euros(e.amount)]);
const filasHitos = (p: ProjectPDFData) => (p.milestones || []).map((m) => [m.title, m.completed ? `Terminado${m.completedAt ? ` el ${fecha(m.completedAt)}` : ""}` : "Pendiente", m.description || ""]);

function resumen(p: ProjectPDFData): [string, string][] {
  const queda = p.budget - p.spent;
  return [
    ["Estado", (ESTADOS[p.status] ?? ESTADOS.EN_EJECUCION).texto],
    ["Avance", `${p.progress} %`],
    ["Presupuesto", euros(p.budget)],
    ["Gastado", euros(p.spent)],
    [queda < 0 ? "Exceso" : "Queda", euros(Math.abs(queda))],
  ];
}

export function exportProjectCertificationPDF(project: ProjectPDFData, isPro: boolean = false) {
  const d = documento();
  let y = cabecera(d, "Certificación de obra", project.name, lugarDe(project), fecha(new Date()));
  y = cifras(d, y, resumen(project));
  y = seccion(d, y, "Hitos", ["Hito", "Estado", "Notas"], filasHitos(project), "Esta obra no tiene hitos.");
  y = seccion(d, y, "Gastos", ["Concepto", "Partida", "Proveedor", "Estado", "Importe"], filasGastos(project), "No hay gastos apuntados.", 4);
  firmas(d, y, ["Dirección facultativa", "Constructora"]);
  rematar(d, project.name, isPro);
  d.save(`Certificacion-${nombreArchivo(project.name)}.pdf`);
}

export function exportProjectFullReportPDF(project: ProjectPDFData, isPro: boolean = false) {
  const d = documento();
  let y = cabecera(d, "Informe de la obra", project.name, lugarDe(project), fecha(new Date()));
  y = cifras(d, y, resumen(project));
  y = seccion(d, y, "Hitos", ["Hito", "Estado", "Notas"], filasHitos(project), "Esta obra no tiene hitos.");
  y = seccion(d, y, "Partes diarios", ["Parte", "Fecha", "Tiempo", "Operarios", "Qué se hizo"],
    (project.dailyReports || []).map((r) => [r.title, fecha(r.createdAt), r.weather || "", String(r.workersCount), r.notes]), "No hay partes.");
  y = seccion(d, y, "Incidencias", ["Incidencia", "Prioridad", "Estado", "Responsable"],
    (project.incidents || []).map((i) => [i.title, PRIORIDAD[i.priority] ?? i.priority, INCIDENCIA[i.status] ?? i.status, i.assignedTo || "Sin asignar"]), "No hay incidencias.");
  y = seccion(d, y, "Gastos", ["Concepto", "Partida", "Proveedor", "Estado", "Importe"], filasGastos(project), "No hay gastos apuntados.", 4);
  firmas(d, y, ["Dirección facultativa", "Constructora", "Cliente"]);
  rematar(d, project.name, isPro);
  d.save(`Informe-${nombreArchivo(project.name)}.pdf`);
}

export function exportSingleDailyReportPDF(data: SingleDailyReportPDFData, isPro: boolean = false) {
  const d = documento();
  const r = data.report;
  const util = ancho(d) - 2 * M;
  let y = cabecera(d, "Parte diario", r.title, [data.projectName, data.projectLocation, data.clientName && `Cliente: ${data.clientName}`].filter(Boolean).join("  ·  "), fecha(r.createdAt));
  y = cifras(d, y, [["Fecha", fecha(r.createdAt)], ["Tiempo", r.weather || "Sin apuntar"], ["Operarios", String(r.workersCount)]]);

  letra(d, 14, TINTA, true);
  d.text("Qué se ha hecho", M, y);
  y += 7;
  letra(d, 11, TINTA);
  for (const linea of d.splitTextToSize(r.notes, util) as string[]) {
    if (y > alto(d) - 25) { d.addPage(); y = 25; letra(d, 11, TINTA); }
    d.text(linea, M, y);
    y += 5.6;
  }
  y += 6;

  for (const foto of r.fotos ?? []) {
    try {
      // Se respeta la proporción de la foto
      const p = d.getImageProperties(foto);
      const k = Math.min(util / p.width, (r.fotos!.length > 1 ? 95 : 110) / p.height);
      if (y + p.height * k > alto(d) - 25) { d.addPage(); y = 25; }
      d.addImage(foto, p.fileType, M, y, p.width * k, p.height * k);
      y += p.height * k + 10;
    } catch {
      letra(d, 10, GRIS);
      d.text("Una foto de este parte solo se puede ver en CertiObra.", M, y);
      y += 10;
    }
  }

  if (y > alto(d) - 55) { d.addPage(); y = 25; }
  if (r.signatureUrl) {
    try {
      const p = d.getImageProperties(r.signatureUrl);
      const k = Math.min(70 / p.width, 22 / p.height);
      d.addImage(r.signatureUrl, p.fileType, M, y + 23 - p.height * k, p.width * k, p.height * k);
    } catch { /* sin firma legible se deja la línea en blanco */ }
  }
  firmas(d, y, ["Encargado o jefe de obra", "Dirección facultativa o cliente"]);
  rematar(d, data.projectName, isPro);
  d.save(`Parte-${new Date(r.createdAt).toISOString().slice(0, 10)}-${nombreArchivo(data.projectName)}.pdf`);
}

export type MarcaAgua = { tipo: string; fuerza: number; hoja: boolean; data: string | null };

const importe = (n: number) => n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" } as Intl.NumberFormatOptions);

/**
 * Presupuesto con el aspecto clásico de una empresa de reformas: cabecera centrada, datos del cliente,
 * capítulos numerados con su total, observaciones y las dos firmas.
 */
export function exportQuotePDF(
  q: {
    number: string; title: string; clientName: string | null; clientTaxId?: string | null; location: string | null; notes: string | null; taxRate: number; createdAt: Date | string;
    validUntil: Date | string | null; status: string; decidedAt: Date | string | null; decidedName: string | null; signatureUrl: string | null;
    items: { chapter?: string | null; concept: string; detail?: string | null; unit: string; quantity: number; price: number }[];
  },
  empresa: Empresa,
  isPro: boolean,
  marcaAgua: MarcaAgua | null = null
) {
  const d = documento();
  const NEGRO: Color = [20, 20, 24];
  const izq = 18;
  const der = ancho(d) - 18;
  const centro = ancho(d) / 2;
  const xCant = der - 62; // borde derecho de cada columna
  const xPrecio = der - 31;
  const abajo = alto(d) - 20;
  let y = 0;

  // Marca de agua en todas las páginas: la que eligió la empresa o, si no eligió, su logo muy suave
  const marca = marcaAgua ?? { tipo: "LOGO", fuerza: 0.06, hoja: false, data: null };
  const imagenFondo = marca.tipo === "IMAGEN" ? marca.data : marca.tipo === "LOGO" ? empresa.logo : null;
  const fondo = () => {
    if (!imagenFondo) return;
    try {
      const p = d.getImageProperties(imagenFondo);
      // "Toda la hoja" la cubre entera y recorta lo que sobra; si no, va centrada
      const k = marca.hoja ? Math.max(ancho(d) / p.width, alto(d) / p.height) : Math.min(130 / p.width, 130 / p.height);
      d.saveGraphicsState();
      d.setGState(new (d as unknown as { GState: new (o: object) => never }).GState({ opacity: marca.fuerza }));
      d.addImage(imagenFondo, p.fileType, centro - (p.width * k) / 2, alto(d) / 2 - (p.height * k) / 2, p.width * k, p.height * k);
      d.restoreGraphicsState();
    } catch { /* si no se puede leer, sin fondo */ }
  };
  const pagina = () => { d.addPage(); fondo(); y = 22; };
  const sitio = (h: number) => { if (y + h > abajo) pagina(); };
  const partir = (s: string, w: number) => d.splitTextToSize(s, w) as string[];
  const raya = (grosor = 0.3) => { d.setDrawColor(...NEGRO); d.setLineWidth(grosor); d.line(izq, y, der, y); };
  /** Texto a la izquierda, puntos y el importe a la derecha. */
  const conPuntos = (k: string, v: string, t: number, negrita = true) => {
    letra(d, t, NEGRO, negrita);
    const fin = der - d.getTextWidth(v) - 2;
    // Los totales quedan alineados a la derecha, como en el papel
    const x = Math.min(der - 88, fin - d.getTextWidth(k) - 8);
    d.text(k, x, y);
    d.text(v, der, y, { align: "right" });
    d.setDrawColor(...NEGRO);
    d.setLineWidth(0.25);
    d.setLineDashPattern([0.4, 1.1], 0);
    d.line(x + d.getTextWidth(k) + 2, y - 0.5, fin, y - 0.5);
    d.setLineDashPattern([], 0);
  };

  // ---- Empresa
  fondo();
  y = 16;
  if (empresa.logo) {
    try {
      const p = d.getImageProperties(empresa.logo);
      const k = Math.min(70 / p.width, 24 / p.height);
      d.addImage(empresa.logo, p.fileType, centro - (p.width * k) / 2, y - 4, p.width * k, p.height * k);
      y += p.height * k + 6;
    } catch { /* sin logo legible sale solo el nombre */ }
  } else y += 6;
  letra(d, 20, NEGRO, true);
  for (const l of partir(empresa.nombre.toUpperCase(), der - izq)) { d.text(l, centro, y, { align: "center" }); y += 8; }
  letra(d, 10, NEGRO, true);
  for (const s of [[empresa.direccion, empresa.poblacion].filter(Boolean).join(", "), empresa.correo, empresa.telefono && `Tel.: ${empresa.telefono}`, empresa.cif && `CIF/NIF: ${empresa.cif}`]) {
    if (!s) continue;
    for (const l of partir(s, der - izq)) { d.text(l, centro, y, { align: "center" }); y += 5; }
  }

  // ---- Cliente, y a la derecha número y fecha
  y += 7;
  letra(d, 12.5, NEGRO, true);
  if (q.clientName || q.location || q.clientTaxId) d.text("CLIENTE", izq, y);
  letra(d, 10.5, NEGRO, true);
  d.text(`Nº PRESUPUESTO: ${q.number}`, der, y, { align: "right" });
  d.text(`FECHA: ${fechaCorta(q.createdAt)}`, der, y + 5.6, { align: "right" });
  y += 6;
  const dato = (k: string, v?: string | null) => {
    if (!v) return;
    letra(d, 10.5, NEGRO, true);
    d.text(`${k}: `, izq, y);
    const x = izq + d.getTextWidth(`${k}: `);
    letra(d, 10.5, NEGRO);
    for (const l of partir(v, der - 58 - x)) { d.text(l, x, y); y += 5.4; }
  };
  const antes = y;
  dato("Nombre", q.clientName);
  dato("Dirección", q.location);
  dato("DNI/CIF", q.clientTaxId);
  y = Math.max(y, antes + 5) + 6;

  // ---- Trabajo
  letra(d, 13, NEGRO, true);
  for (const l of partir(q.title.toUpperCase(), der - izq)) { d.text(l, izq, y); d.setDrawColor(...NEGRO); d.setLineWidth(0.4); d.line(izq, y + 1.3, izq + d.getTextWidth(l), y + 1.3); y += 7; }
  y += 5;

  // ---- Capítulos
  const caps = capitulos(q.items);
  const varios = caps.length > 1;
  const titular = (nombre: string, sigue = false) => {
    letra(d, 10.5, NEGRO, true);
    const l = partir(nombre + (sigue ? " (sigue)" : ""), xCant - izq - 26);
    d.text(l, izq, y);
    d.text("CANTIDAD", xCant, y, { align: "right" });
    d.text("PRECIO", xPrecio, y, { align: "right" });
    d.text("TOTAL", der, y, { align: "right" });
    y += (l.length - 1) * 4.6 + 1.8;
    raya();
    y += 7;
  };
  caps.forEach((c, n) => {
    const nombre = varios ? `CAPÍTULO Nº ${n + 1}  ${c.titulo.toUpperCase()}` : c.titulo.toUpperCase() || "TRABAJOS";
    c.items.forEach((i, m) => {
      const num = `${m + 1}º`;
      letra(d, 10.5, NEGRO, true);
      const conc = partir(i.concept, der - izq - 9);
      letra(d, 10, NEGRO);
      const det = i.detail ? partir(i.detail, der - izq - 9) : [];
      const h = conc.length * 5 + det.length * 4.7 + 8;
      // El título del capítulo nunca se queda solo al pie de una página
      if (m === 0) { sitio(Math.min(h, 90) + 14); titular(nombre); }
      else if (y + Math.min(h, 90) > abajo) { pagina(); titular(nombre, true); }
      letra(d, 10.5, NEGRO, true);
      d.text(num, izq, y);
      for (const l of conc) { d.text(l, izq + 9, y); y += 5; }
      letra(d, 10, NEGRO);
      for (const l of det) {
        if (y > abajo - 8) { pagina(); titular(nombre, true); letra(d, 10, NEGRO); }
        d.text(l, izq + 9, y);
        y += 4.7;
      }
      y += 1.4;
      letra(d, 10.5, NEGRO, true);
      d.text(`${i.quantity.toLocaleString("es-ES")} ${i.unit}`, xCant, y, { align: "right" });
      d.text(importe(i.price), xPrecio, y, { align: "right" });
      d.text(`${importe(totales([i], 0).base)} €`, der, y, { align: "right" });
      y += 8.5;
    });
    if (varios) {
      sitio(8);
      conPuntos(`TOTAL CAPÍTULO Nº ${n + 1}`, `${importe(c.total)} €`, 10.5);
      y += 13;
    }
  });

  // ---- Totales
  const t = totales(q.items, q.taxRate);
  const sueltas = !(q.notes ?? "").trim() && !q.validUntil;
  sitio(sueltas ? 80 : 30);
  y += 1;
  if (q.taxRate > 0) {
    conPuntos("SUBTOTAL", `${importe(t.base)} €`, 11);
    y += 6.2;
    conPuntos(`${q.taxRate} % IVA`, `${importe(t.cuota)} €`, 11);
    y += 7.4;
  }
  conPuntos(q.taxRate > 0 ? "TOTAL" : "TOTAL SIN IVA", `${importe(t.total)} €`, 14);
  y += 13;

  // ---- Observaciones: una por línea de las notas
  const obs = [...(q.notes ?? "").split(/\n+/).map((s) => s.trim()).filter(Boolean), ...(q.validUntil ? [`Este presupuesto vale hasta el ${fechaLarga(q.validUntil)}.`] : [])];
  obs.forEach((s, n) => {
    const k = obs.length > 1 ? `OBSERVACIONES ${n + 1}: ` : "OBSERVACIONES: ";
    letra(d, 10, NEGRO, true);
    const sangria = d.getTextWidth(k) + 1;
    letra(d, 10, NEGRO);
    // La primera línea empieza después del título
    const primera = partir(s, der - izq - sangria)[0] ?? "";
    const resto = s.slice(primera.length).trim();
    const l = resto ? partir(resto, der - izq) : [];
    // Las firmas nunca van solas en una hoja: se llevan con ellas la última observación
    sitio(Math.min(l.length + 1, 6) * 4.8 + (n === obs.length - 1 ? 53 : 0));
    letra(d, 10, NEGRO, true);
    d.text(k, izq, y);
    letra(d, 10, NEGRO);
    d.text(primera, izq + sangria, y);
    y += 4.8;
    for (const r of l) { sitio(5); letra(d, 10, NEGRO); d.text(r, izq, y); y += 4.8; }
    y += 3;
  });

  // ---- Fecha y firmas
  sitio(50);
  y += 6;
  letra(d, 10.5, NEGRO, true);
  d.text(`${empresa.poblacion ? `${empresa.poblacion}, a` : "A"} ${fechaLarga(q.createdAt)}`, centro, y, { align: "center" });
  y += 12;
  d.text("EL CLIENTE", izq + 33, y, { align: "center" });
  d.text("LA EMPRESA", der - 33, y, { align: "center" });
  if (q.status === "ACEPTADO" && q.decidedAt) {
    if (q.signatureUrl) {
      try {
        const p = d.getImageProperties(q.signatureUrl);
        const k = Math.min(60 / p.width, 20 / p.height);
        d.addImage(q.signatureUrl, p.fileType, izq + 33 - (p.width * k) / 2, y + 23 - p.height * k, p.width * k, p.height * k);
      } catch { /* sin firma legible queda la línea */ }
    }
    letra(d, 9.5, NEGRO);
    d.text(partir(`Aceptado por ${q.decidedName} el ${fecha(q.decidedAt)}`, 72), izq + 33, y + 29, { align: "center" });
  }
  d.setDrawColor(...GRIS);
  d.setLineWidth(0.25);
  d.line(izq, y + 24, izq + 66, y + 24);
  d.line(der - 66, y + 24, der, y + 24);
  rematar(d, `Presupuesto ${q.number}`, isPro);
  d.save(`Presupuesto-${q.number}-${nombreArchivo(q.title)}.pdf`);
}
