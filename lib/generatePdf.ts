import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Empresa } from "./servidor";
import { ESTADOS, euros, fecha, totales } from "./formato";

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
const nombreArchivo = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");

function letra(d: jsPDF, t: number, color: Color, negrita = false) {
  d.setFont("helvetica", negrita ? "bold" : "normal");
  d.setFontSize(t);
  d.setTextColor(...color);
}

/** Banda azul con el tipo de documento, la obra y el cliente. Devuelve la altura a la que sigue el contenido. */
function cabecera(d: jsPDF, tipo: string, obra: string, lugar: string, fechaDoc: string, empresa?: string, logo?: string | null) {
  letra(d, 21, TINTA, true);
  const titulo = d.splitTextToSize(obra, ancho(d) - 2 * M) as string[];
  d.setFillColor(...AZUL);
  d.rect(0, 0, ancho(d), 28, "F");
  d.setFillColor(181, 83, 44);
  d.rect(0, 28, ancho(d), 2.5, "F");
  // Edificio de la marca
  d.setFillColor(255, 255, 255);
  if (!empresa) {
    d.rect(M, 15, 3.4, 5, "F");
    d.rect(M + 4.4, 11.5, 3.4, 8.5, "F");
    d.rect(M + 8.8, 8, 3.4, 12, "F");
  }
  let x = empresa ? M : M + 16;
  if (logo) {
    try {
      const p = d.getImageProperties(logo);
      const k = Math.min(42 / p.width, 18 / p.height);
      d.roundedRect(M, 3.5, p.width * k + 4, 21, 1.5, 1.5, "F");
      d.addImage(logo, p.fileType, M + 2, 14 - (p.height * k) / 2, p.width * k, p.height * k);
      x = M + p.width * k + 8;
    } catch { /* sin logo legible sale el nombre */ }
  }
  letra(d, 15, [255, 255, 255], true);
  // Un presupuesto lleva el nombre de quien lo hace, no el de CertiObra
  d.text(empresa ? (d.splitTextToSize(empresa, ancho(d) - M - 62 - x) as string[])[0] : "CertiObra", x, 18);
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

export function exportQuotePDF(
  q: {
    number: string; title: string; clientName: string | null; location: string | null; notes: string | null; taxRate: number; createdAt: Date | string;
    validUntil: Date | string | null; status: string; decidedAt: Date | string | null; decidedName: string | null; signatureUrl: string | null;
    items: { concept: string; unit: string; quantity: number; price: number }[];
  },
  empresa: Empresa,
  isPro: boolean
) {
  const d = documento();
  const t = totales(q.items, q.taxRate);
  let y = cabecera(d, `Presupuesto ${q.number}`, q.title, [q.location, q.clientName && `Cliente: ${q.clientName}`].filter(Boolean).join("  ·  "), fecha(q.createdAt), empresa.nombre, empresa.logo);
  letra(d, 11, TINTA, true);
  d.text([empresa.nombre, empresa.cif && `CIF/NIF ${empresa.cif}`].filter(Boolean).join("  ·  "), M, y);
  const contacto = [empresa.direccion, empresa.telefono && `Tel. ${empresa.telefono}`].filter(Boolean).join("  ·  ");
  if (contacto) {
    y += 5.5;
    letra(d, 10.5, GRIS);
    const l = d.splitTextToSize(contacto, ancho(d) - 2 * M) as string[];
    d.text(l, M, y);
    y += (l.length - 1) * 5;
  }
  y += 12;
  y = seccion(d, y, "Partidas", ["Concepto", "Cantidad", "Precio", "Importe"],
    q.items.map((i) => [i.concept, `${i.quantity.toLocaleString("es-ES")} ${i.unit}`, euros(i.price), euros(totales([i], 0).base)]), "Sin partidas.", 3) - 4;

  if (y > alto(d) - 60) { d.addPage(); y = 25; }
  const linea = (k: string, v: string, grande = false) => {
    letra(d, grande ? 15 : 11, TINTA, grande);
    d.text(k, ancho(d) - M - 75, y);
    d.text(v, ancho(d) - M, y, { align: "right" });
    y += grande ? 10 : 7;
  };
  linea("Base", euros(t.base));
  if (q.taxRate > 0) linea(`IVA ${q.taxRate} %`, euros(t.cuota));
  y += 2;
  linea("Total", euros(t.total), true);

  if (q.notes || q.validUntil) {
    y += 4;
    if (y > alto(d) - 40) { d.addPage(); y = 25; }
    letra(d, 14, TINTA, true);
    d.text("Condiciones", M, y);
    y += 7;
    letra(d, 10.5, TINTA);
    const texto = [q.notes, q.validUntil && `Este presupuesto vale hasta el ${fecha(q.validUntil)}.`].filter(Boolean).join("\n");
    for (const l of d.splitTextToSize(texto, ancho(d) - 2 * M) as string[]) {
      if (y > alto(d) - 25) { d.addPage(); y = 25; letra(d, 10.5, TINTA); }
      d.text(l, M, y);
      y += 5.4;
    }
  }

  y += 8;
  if (y > alto(d) - 60) { d.addPage(); y = 25; }
  if (q.status === "ACEPTADO" && q.decidedAt) {
    if (q.signatureUrl) {
      try {
        const p = d.getImageProperties(q.signatureUrl);
        const k = Math.min(70 / p.width, 22 / p.height);
        d.addImage(q.signatureUrl, p.fileType, M, y + 23 - p.height * k, p.width * k, p.height * k);
      } catch { /* sin firma legible queda la línea */ }
    }
    firmas(d, y, [`Aceptado por ${q.decidedName} el ${fecha(q.decidedAt)}`, empresa.nombre]);
  } else {
    firmas(d, y, ["Conforme del cliente", empresa.nombre]);
  }
  rematar(d, `Presupuesto ${q.number}`, isPro);
  d.save(`Presupuesto-${q.number}-${nombreArchivo(q.title)}.pdf`);
}
