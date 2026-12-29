/**
 * Partes escritos sin cobertura. Se guardan en el propio móvil (IndexedDB) y se
 * envían a /api/partes en cuanto vuelve la conexión.
 */
export type ParteCuerpo = {
  clientId: string; userId?: string; projectId: string; id?: string;
  title: string; notes: string; weather: string; workersCount: number;
  fotos: string[]; quitar?: string[]; firma?: string | null; fecha: string;
};
export type Contexto = { userId: string; obras: { id: string; name: string }[] };

const CLAVE = "certiobra-obras";
export const CAMBIO = "certiobra-cola";

function abrir(): Promise<IDBDatabase> {
  return new Promise((si, no) => {
    const p = indexedDB.open("certiobra", 1);
    p.onupgradeneeded = () => p.result.createObjectStore("partes", { keyPath: "clientId" });
    p.onsuccess = () => si(p.result);
    p.onerror = () => no(p.error);
  });
}

async function almacen<T>(modo: IDBTransactionMode, hacer: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  try {
    return await new Promise<T>((si, no) => {
      const tx = db.transaction("partes", modo);
      const r = hacer(tx.objectStore("partes"));
      tx.oncomplete = () => si(r.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}

const avisar = () => window.dispatchEvent(new Event(CAMBIO));

export async function pendientes(userId: string): Promise<ParteCuerpo[]> {
  const todos = await almacen<ParteCuerpo[]>("readonly", (s) => s.getAll());
  return todos.filter((p) => p.userId === userId);
}
export async function encolar(p: ParteCuerpo) { await almacen("readwrite", (s) => s.put(p)); avisar(); }
export async function descartar(clientId: string) { await almacen("readwrite", (s) => s.delete(clientId)); avisar(); }

export function leerContexto(): Contexto | null {
  try { return JSON.parse(localStorage.getItem(CLAVE) ?? "null"); } catch { return null; }
}
export function guardarContexto(c: Contexto) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin espacio: solo se pierde el modo sin cobertura */ } }
export function olvidarContexto() { try { localStorage.removeItem(CLAVE); } catch { /* nada que borrar */ } }

export class SinConexion extends Error {}

/** Envía un parte. Lanza SinConexion si no hay red, o un Error con el motivo si el servidor lo rechaza. */
export async function enviar(p: ParteCuerpo) {
  let r: Response;
  try {
    r = await fetch("/api/partes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
  } catch {
    throw new SinConexion();
  }
  if (r.ok) return;
  // El servidor está arrancando o caído: se trata como falta de red
  if (r.status >= 500) throw new SinConexion();
  const { error } = await r.json().catch(() => ({ error: "" }));
  throw Object.assign(new Error(error || "No se ha podido guardar el parte"), { status: r.status });
}
