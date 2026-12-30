"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { CIF_VALIDO, MAX_FONDO_CHARS, MAX_LOGO_CHARS, ROL_OPERARIO, fail, getAuthenticatedUser, readText, validateImageData } from "@/lib/servidor";

/** Datos de la empresa. `logo`: vacío lo quita, "igual" lo deja como está. */
export async function guardarEmpresa(d: FormData) {
  const user = await getAuthenticatedUser();
  const name = readText(d.get("name"), 100);
  if (!name) return fail("INVALID", "Pon tu nombre.");
  // El rol de operario solo se da al aceptar una invitación
  const role = readText(d.get("role"), 60);
  if (role === ROL_OPERARIO) return fail("INVALID", "Elige qué haces en la obra.");
  const cif = readText(d.get("cif"), 30).toUpperCase().replace(/[\s.-]/g, "");
  if (cif && !CIF_VALIDO.test(cif)) return fail("INVALID", "Revisa el CIF o NIF: solo letras y números.");
  if (cif && (await prisma.user.count({ where: { cif, id: { not: user.id } } }))) return fail("INVALID", "Ese CIF o NIF ya lo usa otra cuenta.");

  const enviado = d.get("logo");
  let logo = typeof enviado === "string" ? enviado : "igual";
  if (logo && logo !== "igual") {
    try { logo = validateImageData(logo, MAX_LOGO_CHARS, "El logo"); } catch (e) { return fail("INVALID", `${(e as Error).message}. Prueba con otra imagen.`); }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { name, role, cif: cif || null, companyName: readText(d.get("companyName"), 150), companyAddress: readText(d.get("companyAddress"), 200) || null, companyPhone: readText(d.get("companyPhone"), 40) || null, companyCity: readText(d.get("companyCity"), 100) || null, companyEmail: readText(d.get("companyEmail"), 150) || null },
      });
      if (logo === "igual") return;
      if (logo) await tx.logo.upsert({ where: { userId: user.id }, create: { userId: user.id, data: logo }, update: { data: logo } });
      else await tx.logo.deleteMany({ where: { userId: user.id } });
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return fail("INVALID", "Ese CIF o NIF ya lo usa otra cuenta.");
    throw e;
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true as const };
}

/** Marca de agua de los presupuestos. `data`: null deja la imagen que hubiera. */
export async function guardarFondo(d: { tipo: string; fuerza: number; hoja: boolean; data: string | null }) {
  const user = await getAuthenticatedUser();
  const tipo = ["NINGUNO", "LOGO", "IMAGEN"].includes(d?.tipo) ? d.tipo : "LOGO";
  const fuerza = Math.min(0.4, Math.max(0.03, Number(d?.fuerza) || 0.06));
  let data: string | undefined;
  if (tipo === "IMAGEN" && d.data) {
    try { data = validateImageData(d.data, MAX_FONDO_CHARS, "La imagen"); } catch (e) { return fail("INVALID", `${(e as Error).message}. Prueba con otra.`); }
  }
  if (tipo === "IMAGEN" && !data && !(await prisma.fondo.count({ where: { userId: user.id, data: { not: null } } }))) return fail("INVALID", "Elige una imagen.");
  const cambios = { tipo, fuerza, hoja: d.hoja === true, ...(data ? { data } : {}) };
  await prisma.fondo.upsert({ where: { userId: user.id }, create: { userId: user.id, ...cambios }, update: cambios });
  revalidatePath("/dashboard/settings");
  return { ok: true as const };
}
