"use client";

import { useActionState } from "react";

export type EstadoClave = { ok: boolean; texto: string } | null;

export default function CambiarClave({ accion }: { accion: (previo: EstadoClave, datos: FormData) => Promise<EstadoClave> }) {
  const [estado, enviar, enviando] = useActionState(accion, null);
  return (
    <form action={enviar} style={{ display: "grid", gap: "16px" }}>
      <div>
        <label htmlFor="clave-actual">Contraseña actual</label>
        <input id="clave-actual" type="password" name="currentPassword" required autoComplete="current-password" />
      </div>
      <div className="dos-campos">
        <div>
          <label htmlFor="clave-nueva">Contraseña nueva</label>
          <input id="clave-nueva" type="password" name="newPassword" required minLength={8} maxLength={72} autoComplete="new-password" aria-describedby="clave-nota" />
          <small id="clave-nota">8 caracteres como mínimo</small>
        </div>
        <div>
          <label htmlFor="clave-repite">Repite la contraseña nueva</label>
          <input id="clave-repite" type="password" name="confirmPassword" required minLength={8} maxLength={72} autoComplete="new-password" />
        </div>
      </div>
      {estado && <p role="alert" style={{ margin: 0, padding: "12px 14px", borderRadius: "8px", background: estado.ok ? "var(--tinte-ok)" : "var(--tinte-mal)" }}>{estado.texto}</p>}
      <div><button type="submit" className="btn-secondary" disabled={enviando}>{enviando ? "Cambiando…" : "Cambiar contraseña"}</button></div>
    </form>
  );
}
