export const MAX_FOTOS = 8;

/** Reduce una foto en el móvil antes de guardarla o enviarla. */
export async function comprimir(archivo: Blob, lado = 1280, calidad = 0.72): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.naturalWidth * k);
    lienzo.height = Math.round(img.naturalHeight * k);
    const ctx = lienzo.getContext("2d");
    if (!ctx) throw new Error("sin lienzo");
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL("image/jpeg", calidad);
  } finally {
    URL.revokeObjectURL(url);
  }
}
