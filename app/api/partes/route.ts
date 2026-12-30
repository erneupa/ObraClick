import { revalidatePath } from "next/cache";
import { demasiados } from "@/lib/limite";
import { prisma } from "@/lib/prisma";
import { MAX_FOTOS } from "@/lib/imagen";
import { puedeCorregir } from "@/lib/trabajo";
import { MAX_PHOTO_CHARS, MAX_SIGNATURE_CHARS, accesoObra, getSessionUser, isTrialExpired, validateImageData } from "@/lib/servidor";

const MAX_CUERPO = 12 * 1024 * 1024;
const error = (status: number, texto: string) => Response.json({ error: texto }, { status });
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Lee el cuerpo sin fiarse del tamaño que dice traer: se corta en cuanto se pasa. */
async function leerConTope(req: Request): Promise<string | null> {
  const lector = req.body?.getReader();
  if (!lector) return "";
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.length;
    if (total > MAX_CUERPO) { await lector.cancel(); return null; }
    trozos.push(value);
  }
  return Buffer.concat(trozos).toString("utf8");
}

/**
 * Guarda un parte, nuevo o editado. Es una dirección fija y no una acción de servidor
 * para que un parte escrito sin cobertura se pueda enviar aunque la web se haya actualizado.
 */
export async function POST(req: Request) {
  // Exigir JSON impide que otra web lo envíe con un formulario
  if (!req.headers.get("content-type")?.startsWith("application/json")) return error(415, "Formato no válido");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_CUERPO) return error(413, "Las fotos pesan demasiado. Quita alguna.");

  let user;
  try { user = await getSessionUser(); } catch { return error(401, "Vuelve a entrar en tu cuenta"); }

  if (demasiados(`parte:${user.id}`, 60, 60)) return error(429, "Has enviado muchos partes seguidos. Prueba dentro de un rato.");

  const cuerpo = await leerConTope(req);
  if (cuerpo === null) return error(413, "Las fotos pesan demasiado. Quita alguna.");
  let d: Record<string, unknown>;
  try { d = JSON.parse(cuerpo); } catch { return error(400, "Formato no válido"); }
  if (!d || typeof d !== "object") return error(400, "Formato no válido");
  // Un parte guardado en el móvil solo lo envía quien lo escribió
  if (d.userId && d.userId !== user.id) return error(401, "Este parte lo escribió otra persona");

  const projectId = texto(d.projectId, 100);
  const acceso = await accesoObra(user.id, projectId);
  if (!acceso) return error(403, "No tienes permiso en esta obra");
  if (isTrialExpired(acceso.owner)) return error(402, "La prueba ha terminado");

  const id = texto(d.id, 100);

  const datos = {
    title: texto(d.title, 150),
    notes: texto(d.notes, 2000),
    weather: texto(d.weather, 40) || "Soleado",
    workersCount: Math.min(10_000, Math.max(0, Math.floor(Number(d.workersCount)) || 0)),
  };
  if (!datos.title || !datos.notes) return error(400, "Pon el resumen y qué se ha hecho");

  let fotos: string[];
  let firma: string | null | undefined;
  try {
    fotos = (Array.isArray(d.fotos) ? d.fotos : []).slice(0, MAX_FOTOS).map((f) => validateImageData(String(f), MAX_PHOTO_CHARS, "Una foto"));
    firma = typeof d.firma === "string" && d.firma ? validateImageData(d.firma, MAX_SIGNATURE_CHARS, "La firma") : d.firma === null ? null : undefined;
  } catch (e) {
    return error(400, e instanceof Error ? e.message : "Una foto no vale");
  }

  if (id) {
    const actual = await prisma.dailyReport.findFirst({ where: { id, projectId }, select: { imageUrl: true, authorId: true, clientVisible: true, createdAt: true, photos: { select: { id: true } } } });
    if (!actual) return error(404, "Ese parte ya no existe");
    // El operario corrige solo lo suyo, durante un día y mientras el cliente no lo haya visto
    if (acceso.member && !puedeCorregir(actual, user.id)) return error(403, actual.clientVisible && actual.authorId === user.id ? "El cliente ya ve este parte. Pide el cambio a tu empresa." : "Este parte ya solo lo puede cambiar la empresa.");
    const quitar = (Array.isArray(d.quitar) ? d.quitar : []).filter((x): x is string => typeof x === "string").slice(0, MAX_FOTOS);
    const vieja = quitar.includes("vieja");
    const quedan = actual.photos.filter((f) => !quitar.includes(f.id)).length + (actual.imageUrl && !vieja ? 1 : 0);
    if (quedan + fotos.length > MAX_FOTOS) return error(400, `Caben ${MAX_FOTOS} fotos por parte`);
    const hecho = await prisma.$transaction([
      prisma.reportPhoto.deleteMany({ where: { dailyReportId: id, id: { in: quitar } } }),
      prisma.dailyReport.update({
        // Si la empresa se lo enseña al cliente justo ahora, el cambio del operario ya no entra
        where: { id, ...(acceso.member ? { clientVisible: false, authorId: user.id } : {}) },
        data: { ...datos, ...(vieja ? { imageUrl: null } : {}), ...(firma !== undefined ? { signatureUrl: firma } : {}), photos: { create: fotos.map((data) => ({ data })) } },
      }),
    ]).catch((e) => { if ((e as { code?: string }).code === "P2025") return null; throw e; });
    if (!hecho) return error(403, "Este parte ya solo lo puede cambiar la empresa.");
  } else {
    // Si el móvil lo reenvía porque no le llegó la respuesta, no se duplica
    const clientId = texto(d.clientId, 60) || null;
    if (clientId && (await prisma.dailyReport.findFirst({ where: { clientId, projectId }, select: { id: true } }))) return Response.json({ ok: true });
    // La fecha es la del día en que se escribió, no la del día en que hubo cobertura
    const escrito = new Date(typeof d.fecha === "string" ? d.fecha : NaN).getTime();
    const vale = escrito <= Date.now() && escrito > Date.now() - 31 * 86_400_000;
    await prisma.dailyReport.create({
      data: {
        ...datos,
        projectId,
        clientId,
        authorName: acceso.member?.name ?? null,
        authorId: acceso.member ? user.id : null,
        clientVisible: !acceso.member,
        signatureUrl: firma ?? null,
        photos: { create: fotos.map((data) => ({ data })) },
        ...(vale ? { createdAt: new Date(escrito) } : {}),
      },
    });
  }

  revalidatePath(`/dashboard/proyectos/${projectId}`);
  revalidatePath(`/trabajo/${projectId}`);
  revalidatePath("/dashboard");
  return Response.json({ ok: true });
}
