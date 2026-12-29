"use client";

import { useEffect } from "react";
import Link from "next/link";
import Mensaje from "@/components/Mensaje";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("[CERTIOBRA]", error); }, [error]);
  return (
    <Mensaje titulo="No se ha podido cargar" texto="Ha fallado algo por nuestra parte. Prueba otra vez en unos segundos.">
      <button type="button" className="btn-primary" onClick={() => reset()}>Probar otra vez</button>
      <Link href="/dashboard" className="btn-secondary">Ir a mi panel</Link>
    </Mensaje>
  );
}
