import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { esPro, leerNumero, totales } from "@/lib/formato";

// ================= HELPERS =================
//
// NOTA: en producción Next.js oculta el mensaje de los errores lanzados desde
// Server Actions (el cliente solo recibe un texto genérico). Por eso las acciones
// cuyo error debe verse en pantalla (registro, crear obra, equipo, planes) devuelven
// un objeto de resultado en lugar de lanzar una excepción.

/** Rol de quien entra invitado por una empresa y no tiene panel propio. */
export const ROL_OPERARIO = "Operario";

export const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000;
export const MAX_AMOUNT = 100_000_000;
export const MAX_PHOTO_CHARS = 5 * 1024 * 1024;
export const MAX_SIGNATURE_CHARS = 512 * 1024;

export const PROJECT_STATUSES = ["PLANIFICACION", "EN_EJECUCION", "PARALIZADA", "FINALIZADA"] as const;
export const INCIDENT_PRIORITIES = ["BAJA", "MEDIA", "ALTA", "URGENTE"] as const;
// La interfaz usa EN_PROCESO; EN_REVISION se mantiene por compatibilidad con datos antiguos.
export const INCIDENT_STATUSES = ["ABIERTA", "EN_PROCESO", "EN_REVISION", "RESUELTA"] as const;
export const EXPENSE_CATEGORIES = ["MATERIALES", "MANO_DE_OBRA", "MAQUINARIA", "SUBCONTRATAS", "OTROS"] as const;
export const EXPENSE_STATUSES = ["PAGADO", "PENDIENTE", "EN_REVISION"] as const;
export const REGISTER_ROLES = [
  "Jefe de Obra",
  "Arquitecto / Aparejador",
  "Empresa Constructora",
  "Promotor Inmobiliario",
] as const;

export const CIF_VALIDO = /^[A-Z0-9]{6,20}$/;
export const MAX_LOGO_CHARS = 300 * 1024;
export const MAX_FONDO_CHARS = 600 * 1024;

export function readText(value: FormDataEntryValue | null, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function readChoice<T extends string>(
  value: FormDataEntryValue | null,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** Importe en euros: devuelve null si no es un número válido entre 0 y MAX_AMOUNT. */
export function readAmount(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string") return null;
  const n = leerNumero(value);
  if (n === null || n < 0 || n > MAX_AMOUNT) return null;
  return Math.round(n * 100) / 100;
}

export function readCount(value: FormDataEntryValue | null, max = 10000): number {
  const n = typeof value === "string" ? parseInt(value, 10) : 0;
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : 0;
}

export function readDate(value: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function validateImageData(value: string, maxChars: number, label: string): string {
  // Solo formatos de foto: un SVG podría llevar código dentro
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    throw new Error(`${label} no es una imagen válida`);
  }
  if (value.length > maxChars) {
    throw new Error(`${label} es demasiado grande`);
  }
  return value;
}

export function fail<C extends string>(code: C, error: string) {
  return { ok: false as const, code, error };
}

export type TrialInfo = { plan: string | null; trialEndsAt: Date | null };

export function isProPlan(plan: string | null | undefined): boolean {
  return esPro(plan);
}

// CERROJO 2: Verificación de período de prueba de 14 días
export function isTrialExpired(user: TrialInfo): boolean {
  if (isProPlan(user.plan)) return false;
  return !!user.trialEndsAt && new Date() > new Date(user.trialEndsAt);
}

export function checkUserTrial(user: TrialInfo) {
  if (isTrialExpired(user)) {
    throw new Error("TRIAL_EXPIRED");
  }
}

/** Usuario de la sesión, sea empresa u operario. */
export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    throw new Error("No autenticado");
  }
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user) {
    throw new Error("Usuario no encontrado");
  }
  return user;
}

/** Usuario con empresa propia. Las cuentas de operario no pueden usar el panel. */
export async function getAuthenticatedUser() {
  const user = await getSessionUser();
  if (user.role === ROL_OPERARIO) throw new Error("Esta cuenta no tiene permiso para hacer esto");
  return user;
}

/**
 * Permiso sobre una obra: su dueño, o una persona de su equipo que la tenga asignada.
 * Devuelve null si no hay permiso. `member` solo existe si no es el dueño.
 */
export async function accesoObra(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, name: true, status: true, userId: true, user: { select: { id: true, email: true, plan: true, trialEndsAt: true } } },
  });
  if (!project) return null;
  if (project.userId === userId) return { project, owner: project.user, member: null };
  const member = await prisma.teamMember.findFirst({
    where: { accountId: userId, userId: project.userId, assignments: { some: { projectId } } },
    select: { id: true, name: true, hourlyCost: true },
  });
  return member ? { project, owner: project.user, member } : null;
}

/** Plan gratuito: una sola obra. */
export async function sinHuecoParaObra(user: TrialInfo & { id: string }) {
  return !isProPlan(user.plan) && (await prisma.project.count({ where: { userId: user.id } })) >= 1;
}

/**
 * Crea la obra de un presupuesto aceptado: cada partida es un hito y el
 * presupuesto de la obra es la base sin IVA. Si ya tenía obra, devuelve esa.
 */
export async function obraDesdePresupuesto(quoteId: string) {
  return prisma.$transaction(async (tx) => {
    const q = await tx.quote.findUnique({ where: { id: quoteId }, include: { items: { orderBy: { order: "asc" } } } });
    if (!q) return null;
    if (q.projectId) return q.projectId;
    const varios = new Set(q.items.map((i) => i.chapter)).size > 1;
    const obra = await tx.project.create({
      data: {
        name: q.title,
        description: "",
        location: q.location,
        clientName: q.clientName,
        budget: totales(q.items, 0).base,
        status: "PLANIFICACION",
        userId: q.userId,
        milestones: { create: q.items.slice(0, 40).map((i, n) => ({ title: (varios && i.chapter ? `${i.chapter}: ${i.concept}` : i.concept).slice(0, 150), order: n + 1 })) },
      },
    });
    // Si otra petición la ha creado a la vez, esta se deshace
    const { count } = await tx.quote.updateMany({ where: { id: q.id, projectId: null }, data: { projectId: obra.id } });
    if (!count) throw new Error("Este presupuesto ya tiene obra");
    return obra.id;
  });
}

/** Lo que sale de la empresa en la cabecera de un presupuesto. */
export type Empresa = { nombre: string; cif: string | null; direccion: string | null; poblacion: string | null; correo: string | null; telefono: string | null; logo: string | null };
export const SELECT_EMPRESA = { name: true, companyName: true, cif: true, companyAddress: true, companyCity: true, companyEmail: true, companyPhone: true, logo: { select: { data: true } } } as const;
export function empresaDe(u: { name: string | null; companyName: string | null; cif: string | null; companyAddress: string | null; companyCity: string | null; companyEmail: string | null; companyPhone: string | null; logo: { data: string } | null }): Empresa {
  return { nombre: u.companyName || u.name || "", cif: u.cif, direccion: u.companyAddress, poblacion: u.companyCity, correo: u.companyEmail, telefono: u.companyPhone, logo: u.logo?.data ?? null };
}

export async function verifyProjectOwnership(projectId: string, userId: string) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
  });
  if (!project) {
    throw new Error("Acceso no autorizado: la obra no pertenece a este usuario");
  }
  return project;
}

/** Recalcula el % de avance de la obra a partir de sus hitos. */
export async function recalcProgress(projectId: string) {
  const [total, done] = await Promise.all([
    prisma.milestone.count({ where: { projectId } }),
    prisma.milestone.count({ where: { projectId, completed: true } }),
  ]);
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;
  await prisma.project.update({
    where: { id: projectId },
    data: { progress },
  });
}

/** Recalcula el gasto total de la obra a partir de sus gastos. */
export async function recalcSpent(projectId: string) {
  const agg = await prisma.expense.aggregate({
    where: { projectId },
    _sum: { amount: true },
  });
  const spent = Math.round((agg._sum.amount ?? 0) * 100) / 100;
  await prisma.project.update({
    where: { id: projectId },
    data: { spent },
  });
}

/** Convierte una imagen guardada como data URL en una respuesta. */
export function respuestaImagen(data: string) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(data);
  if (!m) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(m[2], "base64")), {
    headers: { "Content-Type": m[1], "Cache-Control": "private, max-age=86400", "Content-Disposition": "inline" },
  });
}

/** Para páginas del panel: manda a entrar o a la zona de operarios a quien no le toca estar ahí. */
export async function usuarioDePagina() {
  const user = await getSessionUser().catch(() => null);
  if (!user) redirect("/login");
  if (user.role === ROL_OPERARIO) redirect("/trabajo");
  return user;
}
