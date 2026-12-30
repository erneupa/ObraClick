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

/** Un operario puede corregir su propio parte durante un día, mientras la empresa no se lo haya enseñado al cliente. */
export const puedeCorregir = (p: { authorId: string | null; clientVisible: boolean; createdAt: Date }, userId: string) =>
  p.authorId === userId && !p.clientVisible && p.createdAt.getTime() > Date.now() - 86_400_000;
