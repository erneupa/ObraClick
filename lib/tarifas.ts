import { prisma } from "@/lib/prisma";

/** Trabajos que esta empresa ya ha presupuestado, con su último precio. */
export async function tarifasDe(userId: string) {
  const items = await prisma.quoteItem.findMany({
    where: { quote: { userId } },
    select: { concept: true, unit: true, price: true },
    orderBy: { quote: { createdAt: "desc" } },
    take: 600,
  });
  const vistos = new Map<string, (typeof items)[number]>();
  for (const i of items) if (!vistos.has(i.concept)) vistos.set(i.concept, i);
  return [...vistos.values()].slice(0, 200);
}
