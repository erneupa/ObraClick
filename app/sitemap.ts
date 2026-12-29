import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { contenido } from "@/lib/calculadoras/contenido";

export default function sitemap(): MetadataRoute.Sitemap {
  const rutas = ["", "/calculadoras", ...contenido.map((c) => `/calculadoras/${c.id}`), "/login", "/terminos", "/privacidad", "/cookies", "/aviso-legal"];
  return rutas.map((r) => ({ url: `${getSiteUrl()}${r}` }));
}
