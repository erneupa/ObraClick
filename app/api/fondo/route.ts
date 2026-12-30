import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/servidor";

/** Marca de agua para el PDF: la de la empresa que ha entrado o la del presupuesto de un enlace (?t=). */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t");
  let userId: string | undefined;
  if (t) userId = (await prisma.quote.findFirst({ where: { token: t.slice(0, 100), status: { not: "BORRADOR" } }, select: { userId: true } }))?.userId;
  else userId = (await getSessionUser().catch(() => null))?.id;
  if (!userId) return new Response(null, { status: 404 });
  const fondo = await prisma.fondo.findUnique({ where: { userId }, select: { tipo: true, fuerza: true, hoja: true, data: true } });
  return Response.json(fondo && { ...fondo, data: fondo.tipo === "IMAGEN" ? fondo.data : null }, { headers: { "Cache-Control": "private, no-store" } });
}
