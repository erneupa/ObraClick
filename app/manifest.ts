import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CertiObra",
    short_name: "CertiObra",
    description: "Presupuestos, partes, horas y gastos de tus obras desde el móvil.",
    lang: "es",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0b1330",
    theme_color: "#1747e0",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
