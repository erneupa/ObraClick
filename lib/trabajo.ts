import { cache } from "react";
import { prisma } from "@/lib/prisma";

/** Obras abiertas a las que esta persona puede entrar como parte de un equipo. */
export const obrasAsignadas = cache((userId: string) =>
  prisma.project.findMany({
    where: { status: { not: "FINALIZADA" }, assignments: { some: { teamMember: { accountId: userId } } } },
    // Nada de dinero: el operario no ve presupuesto ni gastos
    select: { id: true, name: true, location: true, status: true, milestones: { select: { completed: true } }, user: { select: { name: true, companyName: true } } },
    orderBy: { createdAt: "desc" },
  })
);
