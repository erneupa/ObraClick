import SinCobertura from "@/components/SinCobertura";

export const metadata = { title: "Sin cobertura", robots: { index: false, follow: false } };

/** Página estática que se guarda en el móvil y se abre cuando no hay red. No lleva datos: los lee del propio móvil. */
export default function SinCoberturaPage() {
  return <SinCobertura />;
}
