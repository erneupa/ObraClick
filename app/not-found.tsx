import Link from "next/link";
import Mensaje from "@/components/Mensaje";

export const metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <Mensaje titulo="Esta página no existe" texto="Puede que el enlace esté mal escrito o que lo hayan anulado. Si te lo mandó tu constructora, pídele uno nuevo.">
      <Link href="/" className="btn-primary">Ir al inicio</Link>
      <Link href="/dashboard" className="btn-secondary">Ir a mi panel</Link>
    </Mensaje>
  );
}
