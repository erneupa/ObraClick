"use server";

import { demasiados, miIp } from "@/lib/limite";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { sendDecisionEmail } from "@/lib/email";
import { euros, totales, UNIDADES, hoy } from "@/lib/formato";
import {
  MAX_AMOUNT,
  MAX_SIGNATURE_CHARS,
  fail,
  getAuthenticatedUser,
  isTrialExpired,
  obraDesdePresupuesto,
  readAmount,
  readText,
  sinHuecoParaObra,
  validateImageData,
  verifyProjectOwnership,
} from "@/lib/servidor";

export type DatosPresupuesto = {
  id?: string;
  title: string;
  clientName: string;
  clientPhone: string;
  clientTaxId?: string;
  location: string;
  notes: string;
  taxRate: number;
  validUntil: string;
  items: { chapter?: string | null; concept: string; detail?: string | null; unit: string; quantity: number; price: number }[];
};

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const FIN_PRUEBA = "Tu prueba ha terminado. Con el plan Pro puedes seguir haciendo presupuestos.";
const refrescar = () => { revalidatePath("/dashboard/presupuestos", "layout"); revalidatePath("/dashboard"); };

export async function guardarPresupuesto(d: DatosPresupuesto) {
  const user = await getAuthenticatedUser();
  if (isTrialExpired(user)) return fail("TRIAL_EXPIRED", FIN_PRUEBA);

  const title = texto(d?.title, 150);
  if (!title) return fail("INVALID", "Pon qué trabajo es.");
  if (!Array.isArray(d.items) || d.items.length > 200) return fail("INVALID", "Revisa las partidas.");

  const items: (DatosPresupuesto["items"][number] & { order: number })[] = [];
  for (const [order, i] of d.items.entries()) {
    const concept = texto(i?.concept, 300);
    const quantity = Number(i?.quantity);
    const price = Number(i?.price);
    if (!concept) return fail("INVALID", `Falta el concepto de la partida ${order + 1}.`);
    if (!(quantity > 0 && quantity <= 1_000_000) || !(price >= 0 && price <= MAX_AMOUNT) || quantity * price > MAX_AMOUNT) {
      return fail("INVALID", `Revisa la cantidad y el precio de «${concept.slice(0, 40)}».`);
    }
    items.push({ order, chapter: texto(i.chapter, 100) || null, concept, detail: texto(i.detail, 1500) || null, unit: UNIDADES.includes(i.unit) ? i.unit : "ud", quantity: Math.round(quantity * 1000) / 1000, price: Math.round(price * 100) / 100 });
  }
  if (!items.length) return fail("INVALID", "Añade al menos una partida.");

  const hasta = d.validUntil ? new Date(`${texto(d.validUntil, 10)}T21:59:59Z`) : null;
  const data = {
    title,
    clientName: texto(d.clientName, 150),
    clientPhone: texto(d.clientPhone, 40),
    clientTaxId: texto(d.clientTaxId, 30) || null,
    location: texto(d.location, 200),
    notes: texto(d.notes, 3000),
    taxRate: [21, 10, 0].includes(d.taxRate) ? d.taxRate : 21,
    validUntil: hasta && !Number.isNaN(hasta.getTime()) ? hasta : null,
  };

  if (d.id) {
    // Lo que el cliente ya ha aceptado no se puede cambiar
    const id = texto(d.id, 100);
    const hecho = await prisma.$transaction(async (tx) => {
      const { count } = await tx.quote.updateMany({ where: { id, userId: user.id, status: { not: "ACEPTADO" } }, data });
      if (!count) return false;
      await tx.quoteItem.deleteMany({ where: { quoteId: id } });
      await tx.quoteItem.createMany({ data: items.map((i) => ({ ...i, quoteId: id })) });
      // Si lo había rechazado, al corregirlo puede volver a contestar
      await tx.quote.updateMany({ where: { id, status: "RECHAZADO" }, data: { status: "ENVIADO", decidedAt: null, decidedName: null } });
      return true;
    });
    if (!hecho) return fail("INVALID", "Este presupuesto ya está aceptado y no se puede cambiar.");
    refrescar();
    return { ok: true as const, id };
  }

  // Número correlativo por año: 2026-001, 2026-002…
  const año = hoy().slice(0, 4);
  const ultimos = await prisma.quote.findMany({ where: { userId: user.id, number: { startsWith: `${año}-` } }, select: { number: true } });
  const n = Math.max(0, ...ultimos.map((q) => parseInt(q.number.split("-")[1], 10) || 0)) + 1;
  const q = await prisma.quote.create({ data: { ...data, number: `${año}-${String(n).padStart(3, "0")}`, userId: user.id, items: { create: items } } });
  refrescar();
  return { ok: true as const, id: q.id };
}

/** Crea el enlace para el cliente (o devuelve el que ya hay) y lo marca como enviado. */
export async function compartirPresupuesto(id: string) {
  const user = await getAuthenticatedUser();
  if (isTrialExpired(user)) return fail("TRIAL_EXPIRED", FIN_PRUEBA);
  const q = await prisma.quote.findFirst({ where: { id, userId: user.id }, select: { token: true, status: true } });
  if (!q) return fail("INVALID", "No se encuentra el presupuesto.");
  const token = q.token ?? crypto.randomUUID();
  await prisma.quote.updateMany({ where: { id, userId: user.id, status: "BORRADOR" }, data: { status: "ENVIADO" } });
  if (!q.token) await prisma.quote.updateMany({ where: { id, userId: user.id }, data: { token } });
  refrescar();
  return { ok: true as const, token };
}

export async function borrarPresupuesto(id: string) {
  const user = await getAuthenticatedUser();
  await prisma.quote.deleteMany({ where: { id, userId: user.id } });
  refrescar();
}

export async function duplicarPresupuesto(id: string) {
  const user = await getAuthenticatedUser();
  const q = await prisma.quote.findFirst({ where: { id, userId: user.id }, include: { items: { orderBy: { order: "asc" } } } });
  if (!q) return fail("INVALID", "No se encuentra el presupuesto.");
  return guardarPresupuesto({
    title: `${q.title} (copia)`, clientName: "", clientPhone: "", location: "", notes: q.notes ?? "", taxRate: q.taxRate, validUntil: "",
    items: q.items.map(({ chapter, concept, detail, unit, quantity, price }) => ({ chapter, concept, detail, unit, quantity, price })),
  });
}

export async function pasarAObra(id: string) {
  const user = await getAuthenticatedUser();
  if (isTrialExpired(user)) return fail("TRIAL_EXPIRED", FIN_PRUEBA);
  const q = await prisma.quote.findFirst({ where: { id, userId: user.id }, select: { projectId: true } });
  if (!q) return fail("INVALID", "No se encuentra el presupuesto.");
  if (!q.projectId && (await sinHuecoParaObra(user))) return fail("PLAN_LIMIT_PROJECTS", "En la prueba puedes llevar una obra. Con Pro no hay límite.");
  const projectId = await obraDesdePresupuesto(id);
  refrescar();
  revalidatePath("/dashboard/proyectos");
  return { ok: true as const, projectId };
}

// ================= LO QUE CONTESTA EL CLIENTE (sin cuenta, con su enlace) =================

export async function responderPresupuesto(token: string, version: string, acepta: boolean, nombre: string, firma: string | null) {
  const decidedName = texto(nombre, 100);
  if (acepta && !decidedName) return fail("INVALID", "Pon tu nombre y apellidos.");
  if (demasiados(`responder:${await miIp()}`, 30, 60)) return fail("INVALID", "Demasiados intentos. Prueba dentro de un rato.");
  const q = await prisma.quote.findUnique({
    where: { token: texto(token, 100) || "-" },
    include: { items: true, user: { select: { id: true, email: true, plan: true, trialEndsAt: true } } },
  });
  if (!q) return fail("INVALID", "Este presupuesto ya no está disponible.");
  if (q.status !== "ENVIADO") return fail("INVALID", "Este presupuesto ya está contestado.");
  if (acepta && q.validUntil && q.validUntil < new Date()) return fail("INVALID", "Este presupuesto ha caducado. Pide uno nuevo a la empresa.");

  let signatureUrl: string | null = null;
  try { signatureUrl = acepta && firma ? validateImageData(firma, MAX_SIGNATURE_CHARS, "La firma") : null; }
  catch { return fail("INVALID", "La firma no se ha podido leer. Vuelve a firmar."); }

  // Se acepta justo lo que el cliente está viendo: si ha cambiado, no vale
  const { count } = await prisma.quote.updateMany({
    where: { id: q.id, status: "ENVIADO", updatedAt: new Date(version) },
    data: { status: acepta ? "ACEPTADO" : "RECHAZADO", decidedAt: new Date(), decidedName: decidedName || null, signatureUrl },
  });
  if (!count) return fail("CAMBIADO", "La empresa acaba de cambiar el presupuesto. Recarga la página y revísalo.");

  if (acepta && !isTrialExpired(q.user) && !(await sinHuecoParaObra(q.user))) {
    await obraDesdePresupuesto(q.id).catch((e) => console.error("[CERTIOBRA] No se pudo crear la obra del presupuesto", e));
  }
  if (q.user.email) {
    sendDecisionEmail(
      q.user.email,
      acepta ? `Presupuesto aceptado: ${q.title}` : `Presupuesto rechazado: ${q.title}`,
      `${decidedName || q.clientName || "Tu cliente"} ha ${acepta ? "aceptado" : "rechazado"} el presupuesto ${q.number}, de ${euros(totales(q.items, q.taxRate).total)}.`,
      `/dashboard/presupuestos/${q.id}`
    ).catch(() => {});
  }
  refrescar();
  return { ok: true as const };
}

// ================= EXTRAS =================

export async function crearExtra(formData: FormData) {
  const user = await getAuthenticatedUser();
  if (isTrialExpired(user)) return fail("TRIAL_EXPIRED", "Tu prueba ha terminado.");
  const projectId = readText(formData.get("projectId"), 100);
  await verifyProjectOwnership(projectId, user.id);
  const concept = readText(formData.get("concept"), 150);
  const amount = readAmount(formData.get("amount"));
  if (!concept || !amount) return fail("INVALID", "Pon qué trabajo es y cuánto cuesta.");
  await prisma.extra.create({ data: { projectId, concept, amount, description: readText(formData.get("description"), 1000) } });
  revalidatePath(`/dashboard/proyectos/${projectId}`);
  return { ok: true as const };
}

/** Un extra aprobado ya cuenta en el presupuesto y no se puede borrar. */
export async function borrarExtra(id: string, projectId: string) {
  const user = await getAuthenticatedUser();
  await verifyProjectOwnership(projectId, user.id);
  await prisma.extra.deleteMany({ where: { id, projectId, status: { not: "APROBADO" } } });
  revalidatePath(`/dashboard/proyectos/${projectId}`);
}

export async function responderExtra(token: string, extraId: string, importe: number, acepta: boolean, nombre: string) {
  const decidedName = texto(nombre, 100);
  if (!decidedName) return fail("INVALID", "Pon tu nombre y apellidos.");
  if (demasiados(`responder:${await miIp()}`, 30, 60)) return fail("INVALID", "Demasiados intentos. Prueba dentro de un rato.");
  const extra = await prisma.extra.findFirst({
    where: { id: texto(extraId, 100), project: { clientToken: texto(token, 100) || "-" } },
    include: { project: { select: { id: true, name: true, user: { select: { email: true } } } } },
  });
  if (!extra) return fail("INVALID", "Este extra ya no está disponible.");

  const hecho = await prisma.$transaction(async (tx) => {
    const { count } = await tx.extra.updateMany({
      where: { id: extra.id, status: "PENDIENTE", amount: importe },
      data: { status: acepta ? "APROBADO" : "RECHAZADO", decidedAt: new Date(), decidedName },
    });
    if (count && acepta) await tx.project.update({ where: { id: extra.project.id }, data: { budget: { increment: extra.amount } } });
    return count > 0;
  });
  if (!hecho) return fail("INVALID", "Este extra ya está contestado.");

  if (extra.project.user.email) {
    sendDecisionEmail(
      extra.project.user.email,
      `Extra ${acepta ? "aprobado" : "rechazado"}: ${extra.concept}`,
      `${decidedName} ha ${acepta ? "aprobado" : "rechazado"} este extra de ${euros(extra.amount)} más IVA en ${extra.project.name}.`,
      `/dashboard/proyectos/${extra.project.id}`
    ).catch(() => {});
  }
  revalidatePath(`/dashboard/proyectos/${extra.project.id}`);
  revalidatePath(`/obra/${token}`);
  return { ok: true as const };
}
