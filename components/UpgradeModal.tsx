"use client";

import { useState } from "react";
import { upgradeToPro } from "@/lib/actions";
import { CONTACTO } from "@/lib/site";
import Icono from "@/components/Icono";
import { toast } from "./ToastProvider";

type Props = { isOpen: boolean; onClose: () => void; reason?: string };

export default function UpgradeModal({ isOpen, onClose, reason }: Props) {
  const [cargando, setCargando] = useState(false);
  const [aviso, setAviso] = useState("");

  if (!isOpen) return null;

  async function activar() {
    setCargando(true);
    setAviso("");
    try {
      const r = await upgradeToPro();
      if (!r.ok) { setAviso(r.error); return; }
      toast("Plan Pro activado", "success");
      setTimeout(() => window.location.reload(), 1000);
    } catch {
      setAviso("No se ha podido cambiar el plan. Prueba otra vez.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1200, background: "var(--velo)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-pro" onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: "440px", maxHeight: "90dvh", overflowY: "auto", background: "var(--surface-color)", color: "var(--text-primary)", borderRadius: "10px" }}>
        <div style={{ background: "#1747e0", color: "#fff", padding: "20px 22px 24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 id="titulo-pro" style={{ margin: 0, fontSize: "22px" }}>Plan Pro</h2>
            <button type="button" aria-label="Cerrar" onClick={onClose} autoFocus style={{ width: "44px", height: "44px", display: "grid", placeItems: "center", marginRight: "-10px" }}><Icono n="cerrar" /></button>
          </div>
          <p style={{ margin: 0, fontSize: "18px" }}><strong style={{ fontSize: "52px", letterSpacing: "-0.04em", lineHeight: 1.05 }}>79 €</strong> al mes + IVA</p>
        </div>
        <div style={{ padding: "20px 22px 24px" }}>
          {reason && <p style={{ margin: "0 0 14px", lineHeight: 1.5 }}>{reason}</p>}
          <ul className="lista-lineas" style={{ marginBottom: "20px" }}>
            <li>Obras sin límite</li><li>Equipo sin límite</li><li>PDF sin marca de agua</li><li>Sin permanencia</li>
          </ul>
          {aviso && <p role="alert" style={{ margin: "0 0 14px", padding: "12px 14px", borderRadius: "8px", background: "var(--tinte-aviso)", lineHeight: 1.45 }}>{aviso} <a className="enlace" href={`mailto:${CONTACTO}?subject=Quiero%20el%20plan%20Pro`}>{CONTACTO}</a></p>}
          <button type="button" className="btn-primary" style={{ width: "100%" }} disabled={cargando} onClick={activar}>{cargando ? "Un momento…" : "Quiero el plan Pro"}</button>
        </div>
      </div>
    </div>
  );
}
