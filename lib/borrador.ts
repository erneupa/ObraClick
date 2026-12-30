/** Presupuesto nuevo a medias, guardado solo en este móvil. Caduca a las dos semanas. */
const CLAVE = "certiobra-presupuesto";
const DIAS = 14;

export function guardarBorrador(userId: string, datos: object) {
  try { localStorage.setItem(CLAVE, JSON.stringify({ userId, cuando: Date.now(), datos })); } catch { /* sin espacio: se sigue sin copia */ }
}
export function leerBorrador<T>(userId: string): T | null {
  try {
    const b = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    if (!b || b.userId !== userId || Date.now() - b.cuando > DIAS * 86_400_000 || !Array.isArray(b.datos?.lineas) || !b.datos.campos) return null;
    return b.datos;
  } catch { return null; }
}
export function borrarBorrador() { try { localStorage.removeItem(CLAVE); } catch { /* nada que borrar */ } }
