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

/** Logo pequeño que conserva el fondo transparente. Si pesa demasiado, pasa a JPG con fondo blanco. */
export async function comprimirLogo(archivo: Blob): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Un SVG sin medidas propias llega con tamaño 0
    const w = img.naturalWidth || 480;
    const h = img.naturalHeight || 240;
    const k = Math.min(1, 480 / Math.max(w, h));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.max(1, Math.round(w * k));
    lienzo.height = Math.max(1, Math.round(h * k));
    const ctx = lienzo.getContext("2d");
    if (!ctx) throw new Error("sin lienzo");
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    const png = lienzo.toDataURL("image/png");
    if (png.length <= 280 * 1024) return png;
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Imagen para el fondo de los presupuestos: sobre blanco y con el peso justo para guardarla. */
export async function comprimirFondo(archivo: Blob): Promise<string> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w = img.naturalWidth || 1000;
    const h = img.naturalHeight || 1414;
    let salida = "";
    for (const [lado, calidad] of [[1400, 0.75], [1200, 0.65], [1000, 0.55], [800, 0.5]]) {
      const k = Math.min(1, lado / Math.max(w, h));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.max(1, Math.round(w * k));
      lienzo.height = Math.max(1, Math.round(h * k));
      const ctx = lienzo.getContext("2d");
      if (!ctx) throw new Error("sin lienzo");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      salida = lienzo.toDataURL("image/jpeg", calidad);
      if (salida.length <= 560 * 1024) break;
    }
    return salida;
  } finally {
    URL.revokeObjectURL(url);
  }
}
