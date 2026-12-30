import { prisma } from "@/lib/prisma";
import { accesoObra, getSessionUser, respuestaImagen } from "@/lib/servidor";

/** Foto de un parte. La ve quien tiene acceso a la obra o quien trae el enlace del cliente (?t=). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = new URL(req.url).searchParams.get("t");
  const foto = await prisma.reportPhoto.findUnique({
    where: { id },
    select: { data: true, dailyReport: { select: { clientVisible: true, projectId: true, project: { select: { clientToken: true } } } } },
  });
  if (!foto) return new Response(null, { status: 404 });
  const cliente = !!t && foto.dailyReport.clientVisible && t === foto.dailyReport.project.clientToken;
  if (!cliente) {
    const user = await getSessionUser().catch(() => null);
    if (!user || !(await accesoObra(user.id, foto.dailyReport.projectId))) return new Response(null, { status: 404 });
  }
  return respuestaImagen(foto.data);
}
