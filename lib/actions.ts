"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { demasiados, miIp } from "@/lib/limite";
import { sendUrgentIncidentEmail, sendWelcomeEmail, sendPasswordResetEmail } from "@/lib/email";
import { getSiteUrl } from "@/lib/site";
import {
  TRIAL_DURATION_MS,
  MAX_PHOTO_CHARS,
  MAX_SIGNATURE_CHARS,
  PROJECT_STATUSES,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  REGISTER_ROLES,
  CIF_VALIDO,
  readText,
  readChoice,
  readAmount,
  readCount,
  readDate,
  validateImageData,
  fail,
  isProPlan,
  isTrialExpired,
  checkUserTrial,
  getAuthenticatedUser,
  verifyProjectOwnership,
  recalcProgress,
  recalcSpent,
  accesoObra,
  getSessionUser,
} from "@/lib/servidor";

// ================= PROJECTS =================
export async function createProject(formData: FormData) {
  const user = await getAuthenticatedUser();

  if (isTrialExpired(user)) {
    return fail("TRIAL_EXPIRED", "Tu período de prueba de 14 días ha finalizado.");
  }

  // Freemium limit: Free tier allows maximum 1 active project
  if (!isProPlan(user.plan)) {
    const projectCount = await prisma.project.count({
      where: { userId: user.id },
    });
    if (projectCount >= 1) {
      return fail("PLAN_LIMIT_PROJECTS", "Has alcanzado el límite de obras del Plan Gratuito.");
    }
  }

  const name = readText(formData.get("name"), 150);
  const description = readText(formData.get("description"), 2000);
  const location = readText(formData.get("location"), 200);
  const clientName = readText(formData.get("clientName"), 150);
  const status = readChoice(formData.get("status"), PROJECT_STATUSES, "EN_EJECUCION");

  if (!name) {
    return fail("INVALID", "El nombre de la obra es obligatorio");
  }

  const budgetRaw = readText(formData.get("budget"), 30);
  const budget = budgetRaw === "" ? 0 : readAmount(budgetRaw);
  if (budget === null) {
    return fail("INVALID", "El presupuesto indicado no es válido");
  }

  const endDateRaw = readText(formData.get("endDate"), 40);
  const endDate = readDate(endDateRaw);
  if (endDateRaw && !endDate) {
    return fail("INVALID", "La fecha de fin indicada no es válida");
  }

  const project = await prisma.project.create({
    data: {
      name,
      description,
      location,
      clientName,
      budget,
      spent: 0,
      progress: 0,
      status,
      endDate,
      userId: user.id,
      milestones: {
        create: [
          { title: "Permisos y preparación", order: 1, completed: false },
          { title: "Demoliciones", order: 2, completed: false },
          { title: "Instalaciones (agua, luz y clima)", order: 3, completed: false },
          { title: "Albañilería", order: 4, completed: false },
          { title: "Acabados y pintura", order: 5, completed: false },
          { title: "Limpieza y entrega", order: 6, completed: false },
        ],
      },
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/proyectos");
  return { ok: true as const, projectId: project.id };
}

export async function deleteProject(projectId: string) {
  const user = await getAuthenticatedUser();
  await prisma.project.deleteMany({
    where: {
      id: projectId,
      userId: user.id,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/proyectos");
}

export async function updateProject(formData: FormData) {
  const user = await getAuthenticatedUser();

  if (isTrialExpired(user)) {
    return fail("TRIAL_EXPIRED", "Tu período de prueba ha finalizado.");
  }

  const projectId = readText(formData.get("projectId"), 100);
  await verifyProjectOwnership(projectId, user.id);

  const name = readText(formData.get("name"), 150);
  const description = readText(formData.get("description"), 2000);
  const location = readText(formData.get("location"), 200);
  const clientName = readText(formData.get("clientName"), 150);
  const status = readChoice(formData.get("status"), PROJECT_STATUSES, "EN_EJECUCION");

  if (!name) {
    return fail("INVALID", "El nombre de la obra es obligatorio");
  }

  const budgetRaw = readText(formData.get("budget"), 30);
  const budget = budgetRaw === "" ? 0 : readAmount(budgetRaw);
  if (budget === null) {
    return fail("INVALID", "El presupuesto indicado no es válido");
  }

  const endDateRaw = readText(formData.get("endDate"), 40);
  const endDate = readDate(endDateRaw);
  if (endDateRaw && !endDate) {
    return fail("INVALID", "La fecha de fin indicada no es válida");
  }

  await prisma.project.update({
    where: { id: projectId },
    data: {
      name,
      description,
      location,
      clientName,
      budget,
      status,
      endDate,
    },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function generateClientToken(projectId: string) {
  const user = await getAuthenticatedUser();
  await verifyProjectOwnership(projectId, user.id);

  const token = crypto.randomUUID();
  await prisma.project.update({
    where: { id: projectId },
    data: { clientToken: token },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  return token;
}

export async function revokeClientToken(projectId: string) {
  const user = await getAuthenticatedUser();
  await verifyProjectOwnership(projectId, user.id);

  await prisma.project.update({
    where: { id: projectId },
    data: { clientToken: null },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
}

export async function updateProjectStatus(projectId: string, status: string) {
  const user = await getAuthenticatedUser();
  if (!(PROJECT_STATUSES as readonly string[]).includes(status)) return;

  await prisma.project.updateMany({
    where: {
      id: projectId,
      userId: user.id,
    },
    data: { status },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard");
}

// ================= MILESTONES =================
export async function toggleMilestone(milestoneId: string, projectId: string) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  await verifyProjectOwnership(projectId, user.id);

  // El hito debe pertenecer a la obra verificada (evita tocar hitos de otras obras)
  const milestone = await prisma.milestone.findFirst({
    where: { id: milestoneId, projectId },
  });

  if (!milestone) return;

  const newCompleted = !milestone.completed;
  await prisma.milestone.update({
    where: { id: milestone.id },
    data: {
      completed: newCompleted,
      completedAt: newCompleted ? new Date() : null,
    },
  });

  await recalcProgress(projectId);

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard");
}

export async function addMilestone(formData: FormData) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  const projectId = readText(formData.get("projectId"), 100);
  await verifyProjectOwnership(projectId, user.id);
  const title = readText(formData.get("title"), 150);
  const description = readText(formData.get("description"), 500);

  if (!title) {
    throw new Error("El título del hito constructivo es obligatorio");
  }

  // Mantener el orden: el nuevo hito va al final
  const last = await prisma.milestone.aggregate({
    where: { projectId },
    _max: { order: true },
  });

  await prisma.milestone.create({
    data: {
      projectId,
      title,
      description,
      order: (last._max.order ?? 0) + 1,
      completed: false,
    },
  });

  // Al añadir un hito cambia la proporción de hitos completados
  await recalcProgress(projectId);

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard");
}

export async function updateMilestone(formData: FormData) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  const milestoneId = readText(formData.get("id"), 100);
  const projectId = readText(formData.get("projectId"), 100);
  await verifyProjectOwnership(projectId, user.id);
  const title = readText(formData.get("title"), 150);
  const description = readText(formData.get("description"), 500);

  if (!title) {
    throw new Error("El título del hito constructivo es obligatorio");
  }

  await prisma.milestone.updateMany({
    where: { id: milestoneId, projectId },
    data: { title, description },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
}

export async function deleteMilestone(milestoneId: string, projectId: string) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  await verifyProjectOwnership(projectId, user.id);

  await prisma.milestone.deleteMany({
    where: { id: milestoneId, projectId },
  });

  await recalcProgress(projectId);

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard");
}

// ================= DAILY REPORTS =================
export async function deleteDailyReport(reportId: string, projectId: string) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  await verifyProjectOwnership(projectId, user.id);

  await prisma.dailyReport.deleteMany({
    where: { id: reportId, projectId },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard");
}

// ================= INCIDENTS =================
export async function addIncident(formData: FormData) {
  const user = await getSessionUser();
  const projectId = readText(formData.get("projectId"), 100);
  const acceso = await accesoObra(user.id, projectId);
  if (!acceso) throw new Error("No tienes permiso en esta obra");
  if (acceso.member && acceso.project.status === "FINALIZADA") throw new Error("Esta obra ya está terminada");
  if (demasiados(`addIncident:${user.id}`, 120, 60)) throw new Error("Demasiados seguidos. Prueba dentro de un rato.");
  checkUserTrial(acceso.owner);
  const title = readText(formData.get("title"), 150);
  const description = readText(formData.get("description"), 1000);
  const priority = readChoice(formData.get("priority"), INCIDENT_PRIORITIES, "MEDIA");
  const assignedTo = readText(formData.get("assignedTo"), 100);

  if (!title || !description) {
    throw new Error("El título y la descripción de la incidencia son obligatorios");
  }

  await prisma.incident.create({
    data: {
      projectId,
      title,
      description,
      priority,
      status: "ABIERTA",
      assignedTo,
      authorName: acceso.member?.name ?? null,
    },
  });

  // Como mucho 20 correos por hora y obra, para que nadie pueda llenar el buzón
  if ((priority === "ALTA" || priority === "URGENTE") && !demasiados(`aviso:${projectId}`, 20, 60)) {
    if (acceso.owner.email) {
      sendUrgentIncidentEmail(acceso.owner.email, acceso.project.name, title, priority, assignedTo, projectId).catch(() => {});
    }
  }

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard");
  revalidatePath(`/trabajo/${projectId}`);
}

export async function updateIncident(formData: FormData) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  const incidentId = readText(formData.get("id"), 100);
  const projectId = readText(formData.get("projectId"), 100);
  await verifyProjectOwnership(projectId, user.id);
  const title = readText(formData.get("title"), 150);
  const description = readText(formData.get("description"), 1000);
  const priority = readChoice(formData.get("priority"), INCIDENT_PRIORITIES, "MEDIA");
  const status = readChoice(formData.get("status"), INCIDENT_STATUSES, "ABIERTA");
  const assignedTo = readText(formData.get("assignedTo"), 100);

  if (!title || !description) {
    throw new Error("El título y la descripción de la incidencia son obligatorios");
  }

  await prisma.incident.updateMany({
    where: { id: incidentId, projectId },
    data: {
      title,
      description,
      priority,
      status,
      assignedTo,
    },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard");
}

export async function deleteIncident(incidentId: string, projectId: string) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  await verifyProjectOwnership(projectId, user.id);

  await prisma.incident.deleteMany({
    where: { id: incidentId, projectId },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard");
}

export async function resolveIncident(incidentId: string, projectId: string) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  await verifyProjectOwnership(projectId, user.id);
  await prisma.incident.updateMany({
    where: { id: incidentId, projectId },
    data: { status: "RESUELTA" },
  });

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard");
}

// ================= EXPENSES / FINANCE =================
export async function addExpense(formData: FormData) {
  const user = await getSessionUser();
  const projectId = readText(formData.get("projectId"), 100);
  const acceso = await accesoObra(user.id, projectId);
  if (!acceso) throw new Error("No tienes permiso en esta obra");
  if (acceso.member && acceso.project.status === "FINALIZADA") throw new Error("Esta obra ya está terminada");
  if (demasiados(`addExpense:${user.id}`, 120, 60)) throw new Error("Demasiados seguidos. Prueba dentro de un rato.");
  checkUserTrial(acceso.owner);
  const concept = readText(formData.get("concept"), 150);
  const category = readChoice(formData.get("category"), EXPENSE_CATEGORIES, "MATERIALES");
  const amount = readAmount(formData.get("amount"));
  const supplier = readText(formData.get("supplier"), 100);
  const invoiceNumber = readText(formData.get("invoiceNumber"), 50);
  // Lo que apunta el equipo queda pendiente de que la empresa lo revise
  const status = acceso.member ? "EN_REVISION" : readChoice(formData.get("status"), EXPENSE_STATUSES, "PAGADO");
  const dia = readDate(readText(formData.get("date"), 40));
  const tique = formData.get("ticket");
  const foto = typeof tique === "string" && tique ? validateImageData(tique, MAX_PHOTO_CHARS, "La foto del tique") : null;

  if (!concept) {
    throw new Error("El concepto del gasto o partida es obligatorio");
  }
  if (amount === null || amount <= 0) {
    throw new Error("El importe del gasto debe ser un número válido superior a 0");
  }

  await prisma.expense.create({
    data: {
      projectId,
      concept,
      category,
      amount,
      supplier,
      invoiceNumber,
      status,
      ...(dia && dia.getTime() < Date.now() + 86_400_000 ? { date: dia } : {}),
      authorName: acceso.member?.name ?? null,
      ...(foto ? { receipt: { create: { data: foto } } } : {}),
    },
  });

  await recalcSpent(projectId);

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard");
  revalidatePath(`/trabajo/${projectId}`);
}

export async function updateExpense(formData: FormData) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  const expenseId = readText(formData.get("id"), 100);
  const projectId = readText(formData.get("projectId"), 100);
  await verifyProjectOwnership(projectId, user.id);
  const concept = readText(formData.get("concept"), 150);
  const category = readChoice(formData.get("category"), EXPENSE_CATEGORIES, "MATERIALES");
  const amount = readAmount(formData.get("amount"));
  const supplier = readText(formData.get("supplier"), 100);
  const invoiceNumber = readText(formData.get("invoiceNumber"), 50);
  const status = readChoice(formData.get("status"), EXPENSE_STATUSES, "PAGADO");
  const dia = readDate(readText(formData.get("date"), 40));

  if (!concept) {
    throw new Error("El concepto del gasto o partida es obligatorio");
  }
  if (amount === null || amount <= 0) {
    throw new Error("El importe del gasto debe ser un número válido superior a 0");
  }

  await prisma.expense.updateMany({
    where: { id: expenseId, projectId },
    data: {
      concept,
      category,
      amount,
      supplier,
      // Si el formulario no trae la casilla, se queda como estaba
      ...(formData.has("invoiceNumber") ? { invoiceNumber } : {}),
      ...(dia && dia.getTime() < Date.now() + 86_400_000 ? { date: dia } : {}),
      status,
    },
  });

  await recalcSpent(projectId);

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard");
}

export async function deleteExpense(expenseId: string, projectId: string) {
  const user = await getAuthenticatedUser();
  checkUserTrial(user);
  await verifyProjectOwnership(projectId, user.id);

  await prisma.expense.deleteMany({
    where: { id: expenseId, projectId },
  });

  await recalcSpent(projectId);

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard");
}

// ================= TEAM MEMBERS =================
export async function addTeamMember(formData: FormData) {
  const user = await getAuthenticatedUser();

  if (isTrialExpired(user)) {
    return fail("TRIAL_EXPIRED", "Tu período de prueba de 14 días ha finalizado.");
  }

  // Freemium limit: Free tier allows maximum 2 team members
  if (!isProPlan(user.plan)) {
    const memberCount = await prisma.teamMember.count({
      where: { userId: user.id },
    });
    if (memberCount >= 2) {
      return fail("PLAN_LIMIT_TEAM", "Has alcanzado el límite de colaboradores del Plan Gratuito.");
    }
  }

  const name = readText(formData.get("name"), 100);
  const role = readText(formData.get("role"), 100);
  const email = readText(formData.get("email"), 150);
  const phone = readText(formData.get("phone"), 40);
  const company = readText(formData.get("company"), 150);

  if (!name || !role) {
    return fail("INVALID", "El nombre y el rol del colaborador son obligatorios");
  }

  await prisma.teamMember.create({
    data: {
      userId: user.id,
      name,
      role,
      email,
      phone,
      company,
      hourlyCost: readAmount(formData.get("hourlyCost")),
      status: "ACTIVO",
    },
  });

  revalidatePath("/dashboard/equipo");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function deleteTeamMember(memberId: string) {
  const user = await getAuthenticatedUser();
  await prisma.teamMember.deleteMany({
    where: {
      id: memberId,
      userId: user.id,
    },
  });

  revalidatePath("/dashboard/equipo");
  revalidatePath("/dashboard");
}

// ================= SUBSCRIPTION =================

/**
 * Todavía no hay pasarela de pago integrada, así que cambiar a PRO desde la
 * interfaz NO cobra nada. Para que cualquier usuario no pueda darse PRO gratis,
 * solo se permite si:
 *  - ALLOW_FREE_PRO_UPGRADE=true (modo demo, decisión consciente del propietario), o
 *  - el email del usuario coincide con ADMIN_EMAIL (cuenta del propietario).
 */
function canSelfUpgrade(email: string | null): boolean {
  if (process.env.ALLOW_FREE_PRO_UPGRADE === "true") return true;
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return !!admin && !!email && email.toLowerCase() === admin;
}

export async function upgradeToPro() {
  const user = await getAuthenticatedUser();

  if (!canSelfUpgrade(user.email)) {
    return {
      ok: false as const,
      error:
        "El pago del Plan PRO todavía no está activado. Escríbenos a soporte para contratarlo y te lo activamos.",
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      plan: "PRO",
      subscriptionStatus: "ACTIVE",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard/equipo");
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard/suscripcion");
  return { ok: true as const };
}

export async function downgradeToFree() {
  const user = await getAuthenticatedUser();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      plan: "FREE",
      subscriptionStatus: "ACTIVE",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/proyectos");
  revalidatePath("/dashboard/equipo");
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard/suscripcion");
  return { ok: true as const };
}

// ================= AUTH =================
// En la base de datos solo se guarda la huella del enlace, no el enlace
const huella = (t: string) => createHash("sha256").update(t).digest("hex");
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignora lo que exceda de 72 bytes

export async function registerUser(formData: FormData) {
  const name = readText(formData.get("name"), 100);
  const email = readText(formData.get("email"), 150).toLowerCase();
  const passwordRaw = formData.get("password");
  const password = typeof passwordRaw === "string" ? passwordRaw : "";
  const role = readChoice(formData.get("role"), REGISTER_ROLES, "Jefe de Obra");
  const cif = readText(formData.get("cif"), 30).toUpperCase().replace(/[\s.-]/g, "");
  const companyName = readText(formData.get("companyName"), 150);

  if (!name || !email || !password) {
    return { success: false as const, error: "Pon tu nombre, tu correo y una contraseña" };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { success: false as const, error: "El correo electrónico no es válido" };
  }

  if (cif && !CIF_VALIDO.test(cif)) {
    return { success: false as const, error: "El CIF/NIF no es válido: usa solo letras y números (6-20 caracteres)" };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { success: false as const, error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres` };
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    return { success: false as const, error: `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres` };
  }

  if (demasiados(`alta:${await miIp()}`, 10, 60)) {
    return { success: false as const, error: "Demasiadas cuentas creadas desde esta conexión. Prueba dentro de una hora." };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
  });

  if (existing) {
    return { success: false as const, error: "Este correo electrónico ya está registrado" };
  }

  // CERROJO 3: Control único por CIF/NIF para evitar multicuentas fraudulentas
  const existingCif = cif ? await prisma.user.findFirst({ where: { cif }, select: { id: true } }) : null;

  if (existingCif) {
    return {
      success: false as const,
      error: `El CIF/NIF (${cif}) ya tiene una cuenta en CertiObra. Entra con ella o recupera la contraseña.`,
    };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  // CERROJO 2: Período de prueba de 14 días
  const trialEndsAt = new Date(Date.now() + TRIAL_DURATION_MS);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role,
        cif: cif || null,
        companyName: companyName || name,
        trialEndsAt,
        plan: "FREE",
        subscriptionStatus: "ACTIVE",
      },
    });

    if (user.email) {
      sendWelcomeEmail(user.email, user.name || "Constructor").catch(() => {});
    }

    return { success: true as const, email: user.email };
  } catch (e) {
    // P2002 = violación de unicidad (registro simultáneo con el mismo email o CIF)
    if ((e as { code?: string })?.code === "P2002") {
      return { success: false as const, error: "Ya existe una cuenta con ese correo electrónico o CIF/NIF" };
    }
    console.error("Error creando usuario:", e);
    return { success: false as const, error: "No se pudo crear la cuenta. Inténtalo de nuevo en unos minutos." };
  }
}

export async function requestPasswordReset(formData: FormData) {
  const email = readText(formData.get("email"), 150).toLowerCase();

  if (!email || !EMAIL_REGEX.test(email)) {
    return { ok: false as const, error: "Introduce un correo electrónico válido" };
  }

  if (demasiados(`recuperar:${await miIp()}`, 10, 60) || demasiados(`recuperar:${email}`, 3, 60)) {
    return { ok: false as const, error: "Has pedido varios enlaces seguidos. Mira tu correo, también en spam, o espera una hora." };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, password: true },
    });

    // Enviamos enlace a cualquier usuario registrado (permite también añadir contraseña a cuentas de Google)
    if (user && user.email) {
      // Limpiar tokens anteriores para este email
      await prisma.verificationToken.deleteMany({
        where: { identifier: email },
      });

      const token = crypto.randomUUID();
      const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hora de validez

      await prisma.verificationToken.create({
        data: {
          identifier: email,
          token: huella(token),
          expires,
        },
      });

      const resetLink = `${getSiteUrl()}/recuperar-password?token=${token}`;
      await sendPasswordResetEmail(user.email, user.name || "Constructor", resetLink);
    }

    // Por seguridad, siempre devolvemos el mismo mensaje para evitar enumeración de cuentas
    return {
      ok: true as const,
      message: "Si este correo está registrado, recibirás un enlace de recuperación en los próximos minutos.",
    };
  } catch (error) {
    console.error("Error en requestPasswordReset:", error);
    return {
      ok: false as const,
      error: "No se pudo procesar la solicitud. Inténtalo de nuevo en unos minutos.",
    };
  }
}

export async function resetPasswordWithToken(formData: FormData) {
  const token = readText(formData.get("token"), 100);
  const password = typeof formData.get("password") === "string" ? (formData.get("password") as string) : "";
  const confirmPassword = typeof formData.get("confirmPassword") === "string" ? (formData.get("confirmPassword") as string) : "";

  if (!token) {
    return { ok: false as const, error: "El token de recuperación es obligatorio" };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false as const, error: `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres` };
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    return { ok: false as const, error: `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres` };
  }

  if (password !== confirmPassword) {
    return { ok: false as const, error: "Las contraseñas no coinciden" };
  }

  try {
    const tokenRecord = await prisma.verificationToken.findUnique({
      where: { token: huella(token) },
    });

    if (!tokenRecord || new Date() > new Date(tokenRecord.expires)) {
      return {
        ok: false as const,
        error: "El enlace de recuperación ha caducado o no es válido. Por favor, solicita uno nuevo.",
      };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { email: tokenRecord.identifier },
      data: { password: hashedPassword, sessionVersion: { increment: 1 } },
    });

    // Eliminar el token usado
    await prisma.verificationToken.delete({
      where: { token: huella(token) },
    });

    return { ok: true as const };
  } catch (error) {
    console.error("Error en resetPasswordWithToken:", error);
    return {
      ok: false as const,
      error: "Error al actualizar la contraseña. Por favor, solicita un nuevo enlace.",
    };
  }
}

// ================= GDPR & COMPLIANCE =================
export async function exportUserData() {
  const user = await getSessionUser();
  const fullData = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      plan: true,
      subscriptionStatus: true,
      companyName: true,
      cif: true,
      companyAddress: true,
      companyPhone: true,
      companyCity: true,
      companyEmail: true,
      logo: { select: { data: true } },
      fondo: { select: { tipo: true, fuerza: true, hoja: true, data: true } },
      createdAt: true,
      trialEndsAt: true,
      projects: {
        include: {
          milestones: true,
          expenses: true,
          dailyReports: { include: { photos: { select: { id: true } } } },
          incidents: true,
          extras: true,
          timeEntries: true,
        },
      },
      quotes: { include: { items: true } },
      teamMembers: true,
    },
  });
  // Lo que otras empresas guardan de esta persona como parte de su equipo
  const horas = await prisma.timeEntry.findMany({
    where: { teamMember: { accountId: user.id } },
    select: { date: true, hours: true, note: true, project: { select: { name: true } } },
  });

  if (!fullData) return null;
  // Los enlaces de clientes e invitaciones son llaves: no van en un archivo que se puede reenviar
  const { projects, quotes, teamMembers, ...resto } = fullData;
  return {
    ...resto,
    projects: projects.map(({ clientToken: _t, ...p }) => p),
    quotes: quotes.map(({ token: _t, ...q }) => q),
    teamMembers: teamMembers.map(({ inviteToken: _t, ...m }) => m),
    misHoras: horas,
  };
}

export async function deleteUserAccount() {
  const user = await getSessionUser();
  await prisma.teamMember.updateMany({ where: { accountId: user.id }, data: { accountId: null } });
  await prisma.user.delete({
    where: { id: user.id },
  });

  return { success: true };
}
