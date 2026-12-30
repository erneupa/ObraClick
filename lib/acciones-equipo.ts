"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { demasiados, miIp } from "@/lib/limite";
import {
  ROL_OPERARIO,
  accesoObra,
  checkUserTrial,
  fail,
  getAuthenticatedUser,
  getSessionUser,
  isTrialExpired,
  readAmount,
  readDate,
  readText,
} from "@/lib/servidor";

const DIAS_INVITACION = 7;

async function asignar(memberId: string, userId: string, projectIds: string[]) {
  const mias = await prisma.project.findMany({ where: { userId, id: { in: projectIds.slice(0, 500) } }, select: { id: true } });
  await prisma.$transaction([
    prisma.assignment.deleteMany({ where: { teamMemberId: memberId } }),
    prisma.assignment.createMany({ data: mias.map((p) => ({ projectId: p.id, teamMemberId: memberId })) }),
  ]);
}

/** Guarda las obras y el coste por hora. Si la persona aún no ha entrado, crea su enlace de invitación. */
export async function guardarAcceso(memberId: string, projectIds: string[], coste: string, invitar: boolean) {
  const user = await getAuthenticatedUser();
  if (isTrialExpired(user)) return fail("TRIAL_EXPIRED", "Tu prueba ha terminado. Con el plan Pro tu equipo puede entrar.");
  const m = await prisma.teamMember.findFirst({ where: { id: memberId, userId: user.id } });
  if (!m) return fail("INVALID", "Esa persona ya no está en tu equipo.");
  const hourlyCost = coste.trim() === "" ? null : readAmount(coste);
  if (hourlyCost === null && coste.trim() !== "") return fail("INVALID", "Revisa el coste por hora.");

  await asignar(m.id, user.id, Array.isArray(projectIds) ? projectIds.filter((x) => typeof x === "string") : []);
  const token = invitar && !m.accountId ? crypto.randomUUID() : null;
  await prisma.teamMember.update({
    where: { id: m.id },
    data: { hourlyCost, ...(token ? { inviteToken: token, inviteExpires: new Date(Date.now() + DIAS_INVITACION * 86_400_000) } : {}) },
  });
  revalidatePath("/dashboard/equipo");
  return { ok: true as const, token };
}

export async function updateTeamMember(formData: FormData) {
  const user = await getAuthenticatedUser();
  const name = readText(formData.get("name"), 100);
  const role = readText(formData.get("role"), 100);
  if (!name || !role) return fail("INVALID", "Pon el nombre y qué hace.");
  await prisma.teamMember.updateMany({
    where: { id: readText(formData.get("id"), 100), userId: user.id },
    data: { name, role, email: readText(formData.get("email"), 150), phone: readText(formData.get("phone"), 40), company: readText(formData.get("company"), 150) },
  });
  revalidatePath("/dashboard/equipo");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function quitarAcceso(memberId: string) {
  const user = await getAuthenticatedUser();
  await prisma.teamMember.updateMany({ where: { id: memberId, userId: user.id }, data: { accountId: null, inviteToken: null, inviteExpires: null } });
  revalidatePath("/dashboard/equipo");
}

async function invitacion(token: string) {
  if (!token) return null;
  return prisma.teamMember.findFirst({
    where: { inviteToken: token, accountId: null, inviteExpires: { gt: new Date() } },
    select: { id: true, userId: true },
  });
}

const CADUCADA = "Esta invitación ya se ha usado o ha caducado. Pide un enlace nuevo a la empresa.";

async function aceptar(id: string, token: string, accountId: string) {
  // La invitación vale una sola vez
  const { count } = await prisma.teamMember.updateMany({
    where: { id, inviteToken: token, accountId: null },
    data: { accountId, inviteToken: null, inviteExpires: null },
  });
  return count > 0;
}

/** Quien ya tiene cuenta y ha entrado con ella. */
export async function unirme(token: string) {
  const user = await getSessionUser();
  const inv = await invitacion(String(token));
  if (!inv) return fail("INVALID", CADUCADA);
  if (inv.userId === user.id) return fail("INVALID", "Esta invitación es para alguien de tu equipo, no para ti. Mándale el enlace.");
  if (await prisma.teamMember.count({ where: { userId: inv.userId, accountId: user.id } })) return fail("INVALID", "Ya estás en el equipo de esta empresa.");
  return (await aceptar(inv.id, token, user.id)) ? { ok: true as const } : fail("INVALID", CADUCADA);
}

/** Crea la cuenta de un operario a partir de su invitación. No abre empresa ni prueba. */
export async function registrarOperario(formData: FormData) {
  const token = readText(formData.get("token"), 100);
  const name = readText(formData.get("name"), 100);
  const email = readText(formData.get("email"), 150).toLowerCase();
  const p = formData.get("password");
  const password = typeof p === "string" ? p : "";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("INVALID", "Revisa tu nombre y tu correo.");
  if (password.length < 8 || password.length > 72) return fail("INVALID", "La contraseña debe tener entre 8 y 72 caracteres.");
  if (formData.get("acepta") !== "on") return fail("INVALID", "Tienes que aceptar los términos y la política de privacidad.");
  if (demasiados(`alta:${await miIp()}`, 10, 60)) return fail("INVALID", "Demasiados intentos. Prueba dentro de una hora.");
  const inv = await invitacion(token);
  if (!inv) return fail("INVALID", CADUCADA);
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return fail("EXISTE", "Ya hay una cuenta con ese correo. Entra con ella y vuelve a abrir este enlace.");
  }
  try {
    const user = await prisma.user.create({ data: { name, email, password: await bcrypt.hash(password, 10), role: ROL_OPERARIO, plan: "FREE" } });
    if (!(await aceptar(inv.id, token, user.id))) {
      await prisma.user.delete({ where: { id: user.id } });
      return fail("INVALID", CADUCADA);
    }
    return { ok: true as const };
  } catch (e) {
    console.error("[CERTIOBRA] Alta de operario", e);
    return fail("INVALID", "No se ha podido crear la cuenta. Prueba otra vez.");
  }
}

// ================= HORAS =================

export async function apuntarHoras(formData: FormData) {
  const user = await getSessionUser();
  const projectId = readText(formData.get("projectId"), 100);
  const acceso = await accesoObra(user.id, projectId);
  if (!acceso) return fail("INVALID", "No tienes permiso en esta obra.");
  if (acceso.member && acceso.project.status === "FINALIZADA") return fail("INVALID", "Esta obra ya está terminada.");
  try { checkUserTrial(acceso.owner); } catch { return fail("TRIAL_EXPIRED", "La prueba de la empresa ha terminado."); }

  const hours = readAmount(formData.get("hours"));
  const date = readDate(readText(formData.get("date"), 40));
  if (!hours || hours > 24) return fail("INVALID", "Las horas tienen que ser entre 0 y 24.");
  if (!date || date.getTime() > Date.now() + 86_400_000) return fail("INVALID", "Revisa la fecha.");

  // Un operario solo apunta sus horas; la empresa, las de cualquiera de su equipo
  const m = acceso.member ?? (await prisma.teamMember.findFirst({
    where: { id: readText(formData.get("memberId"), 100), userId: user.id },
    select: { id: true, name: true, hourlyCost: true },
  }));
  if (!m) return fail("INVALID", "Elige a quién le apuntas las horas.");

  const dia = await prisma.timeEntry.aggregate({ where: { teamMemberId: m.id, date }, _sum: { hours: true } });
  if ((dia._sum.hours ?? 0) + hours > 24) return fail("INVALID", "Ese día sumaría más de 24 horas.");

  await prisma.timeEntry.create({
    data: { projectId, teamMemberId: m.id, memberName: m.name, hourlyCost: m.hourlyCost, date, hours, note: readText(formData.get("note"), 300) },
  });
  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath(`/trabajo/${projectId}`);
  return { ok: true as const };
}

/** La empresa puede borrar cualquiera; el operario, las suyas durante un día. */
export async function borrarHoras(id: string, projectId: string) {
  const user = await getSessionUser();
  const acceso = await accesoObra(user.id, projectId);
  if (!acceso) return;
  await prisma.timeEntry.deleteMany({
    where: { id, projectId, ...(acceso.member ? { teamMemberId: acceso.member.id, createdAt: { gt: new Date(Date.now() - 86_400_000) } } : {}) },
  });
  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath(`/trabajo/${projectId}`);
}
