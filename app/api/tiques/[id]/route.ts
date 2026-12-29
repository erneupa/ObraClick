import { prisma } from "@/lib/prisma";
import { getSessionUser, respuestaImagen } from "@/lib/servidor";

/** Foto del tique de un gasto. Solo la ve la empresa. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser().catch(() => null);
  const tique = user && (await prisma.expenseReceipt.findFirst({ where: { id, expense: { project: { userId: user.id } } }, select: { data: true } }));
  return tique ? respuestaImagen(tique.data) : new Response(null, { status: 404 });
}
