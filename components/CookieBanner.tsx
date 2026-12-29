"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";

const emptySubscribe = () => () => {};

export default function CookieBanner() {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const initialConsent = useSyncExternalStore(
    emptySubscribe,
    () => localStorage.getItem("certiobra_cookie_consent") || localStorage.getItem("obraclick_cookie_consent"),
    () => "server"
  );

  const [dismissed, setDismissed] = useState(false);

  function aceptar() {
    try {
      localStorage.setItem("certiobra_cookie_consent", "essential");
    } catch {
      // Sin almacenamiento, el aviso volverá a salir en la próxima visita.
    }
    setDismissed(true);
  }

  if (!isMounted || initialConsent || dismissed) return null;

  return (
    <div role="region" aria-label="Aviso de cookies" style={{
      position: "fixed", bottom: "12px", left: "12px", right: "12px", maxWidth: "560px", margin: "0 auto", zIndex: 999,
      background: "#0b1330", color: "#fff", border: "1px solid #3a476e", borderRadius: "10px", padding: "12px 14px",
      display: "flex", alignItems: "center", gap: "14px", fontSize: "14px", lineHeight: 1.4,
    }}>
      <p style={{ margin: 0, flex: 1 }}>
        Solo usamos cookies técnicas, necesarias para iniciar sesión.{" "}
        <Link href="/cookies" style={{ textDecoration: "underline" }}>Más información</Link>
      </p>
      <button onClick={aceptar} style={{ background: "#ffc91f", color: "#0b1330", fontWeight: 700, fontSize: "15px", minHeight: "44px", padding: "0 16px", borderRadius: "8px" }}>
        Entendido
      </button>
    </div>
  );
}
