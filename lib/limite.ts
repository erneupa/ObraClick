import { headers } from "next/headers";

/**
 * Freno a los intentos repetidos (adivinar contraseñas, llenar un buzón de correos).
 * Se guarda en memoria: vale para un solo servidor, que es lo que hay hoy.
 */
const intentos = new Map<string, number[]>();

export function demasiados(clave: string, max: number, minutos: number): boolean {
  const ahora = Date.now();
  const desde = ahora - minutos * 60_000;
  if (intentos.size > 5000) for (const [k, v] of intentos) if (v[v.length - 1] < ahora - 3_600_000) intentos.delete(k);
  const lista = (intentos.get(clave) ?? []).filter((t) => t > desde);
  if (lista.length >= max) return true;
  lista.push(ahora);
  intentos.set(clave, lista);
  return false;
}

export const olvidar = (clave: string) => { intentos.delete(clave); };

type Cabeceras = { get(n: string): string | null } | Record<string, unknown> | undefined;
export function ipDe(h: Cabeceras): string {
  const v = (n: string) => (h && typeof (h as Headers).get === "function" ? (h as Headers).get(n) : (h as Record<string, unknown> | undefined)?.[n]);
  return String(v("cf-connecting-ip") || String(v("x-forwarded-for") ?? "").split(",")[0].trim() || "sin-ip");
}
export const miIp = async () => ipDe(await headers());
