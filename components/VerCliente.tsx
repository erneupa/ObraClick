"use client";

import { useState } from "react";
import { toast } from "@/components/ToastProvider";

/** Interruptor: si el cliente ve esto en su enlace o no. */
export default function VerCliente({ visible, titulo, cambiar }: { visible: boolean; titulo: string; cambiar: (v: boolean) => Promise<void> }) {
  const [ocupado, setOcupado] = useState(false);
  return (
    <label className="casilla ver-cliente">
      <input type="checkbox" checked={visible} disabled={ocupado} aria-label={`Lo ve el cliente: ${titulo}`} onChange={async (e) => {
        const v = e.target.checked;
        setOcupado(true);
        try { await cambiar(v); toast(v ? "Tu cliente ya lo ve" : "Tu cliente ya no lo ve", "success"); } catch { toast("No se ha podido cambiar", "error"); }
        setOcupado(false);
      }} />
      <span>Lo ve el cliente</span>
    </label>
  );
}
