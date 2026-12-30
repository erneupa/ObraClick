"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAuthenticatedUser } from "@/lib/servidor";

/** Enseñar u ocultar al cliente un parte o una incidencia. */
export async function verParte(id: string, projectId: string, visible: boolean) {
  const user = await getAuthenticatedUser();
  await prisma.dailyReport.updateMany({ where: { id, projectId, project: { userId: user.id } }, data: { clientVisible: visible === true } });
  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath("/dashboard");
}

export async function verIncidencia(id: string, projectId: string, visible: boolean) {
  const user = await getAuthenticatedUser();
  await prisma.incident.updateMany({ where: { id, projectId, project: { userId: user.id } }, data: { clientVisible: visible === true } });
  revalidatePath(`/dashboard/proyectos/${projectId}`);
}

/** Da por bueno un gasto que ha apuntado el equipo. */
export async function aprobarGasto(id: string) {
  const user = await getAuthenticatedUser();
  await prisma.expense.updateMany({ where: { id, status: "EN_REVISION", project: { userId: user.id } }, data: { status: "PAGADO" } });
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard");
}
