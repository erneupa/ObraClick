import { toast } from "@/components/ToastProvider";

/** Abre el menú de compartir del móvil (WhatsApp, correo…). En ordenador, copia el enlace. */
export async function compartirEnlace(ruta: string, titulo: string) {
  const url = `${window.location.origin}${ruta}`;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ title: titulo, text: titulo, url }); return; }
    catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(url); toast("Enlace copiado", "success"); }
  catch { window.prompt("Copia este enlace:", url); }
}
