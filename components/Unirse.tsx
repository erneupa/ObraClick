"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { registrarOperario, unirme } from "@/lib/acciones-equipo";

/** Aceptar la invitación de una empresa: con la sesión abierta, con una cuenta que ya existe o creando una. */
export default function Unirse({ token, nombre, sesion }: { token: string; nombre: string; sesion: string | null }) {
  const [modo, setModo] = useState<"crear" | "entrar">("crear");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function hacer(f: () => Promise<string | null>) {
    setOcupado(true); setError(null);
    try {
      const e = await f();
      if (!e) { window.location.href = "/trabajo"; return; }
      setError(e);
    } catch { setError("No se ha podido hacer. Mira si tienes conexión y prueba otra vez."); }
    setOcupado(false);
  }
  const aceptar = async () => { const r = await unirme(token); return r.ok ? null : r.error; };
  const entrar = async (email: string, password: string) => (await signIn("credentials", { redirect: false, email, password }))?.error ?? null;

  const caja = error && <p role="alert" className="caja-error">{error}</p>;

  if (sesion) {
    return (
      <div className="forma-col">
        <p style={{ margin: 0 }}>Has entrado como <b>{sesion}</b>.</p>
        {caja}
        <button type="button" className="btn-primary" disabled={ocupado} onClick={() => hacer(aceptar)}>{ocupado ? "Entrando…" : "Unirme con esta cuenta"}</button>
      </div>
    );
  }

  return (
    <div className="ventana-plana">
      <form className="forma-col" onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const email = String(d.get("email")), clave = String(d.get("password"));
        d.set("token", token);
        hacer(async () => {
          if (modo === "crear") {
            const r = await registrarOperario(d);
            if (!r.ok) { if (r.code === "EXISTE") setModo("entrar"); return r.error; }
            return entrar(email, clave);
          }
          return (await entrar(email, clave)) ?? aceptar();
        });
      }}>
        {modo === "crear" && <div><label className="campo" htmlFor="u-n">Tu nombre</label><input id="u-n" type="text" name="name" required maxLength={100} autoComplete="name" defaultValue={nombre} /></div>}
        <div><label className="campo" htmlFor="u-c">Correo</label><input id="u-c" type="email" name="email" required maxLength={150} autoComplete="email" /></div>
        <div><label className="campo" htmlFor="u-p">Contraseña</label><input id="u-p" type="password" name="password" required minLength={modo === "crear" ? 8 : 1} maxLength={72} autoComplete={modo === "crear" ? "new-password" : "current-password"} />{modo === "crear" && <small className="text-secondary">8 caracteres como mínimo</small>}</div>
        {modo === "crear" && <label className="casilla"><input type="checkbox" name="acepta" required /><span>Acepto los <Link className="enlace" href="/terminos" target="_blank">términos</Link> y la <Link className="enlace" href="/privacidad" target="_blank">privacidad</Link>.</span></label>}
        {caja}
        <button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Entrando…" : modo === "crear" ? "Crear cuenta y entrar" : "Entrar y unirme"}</button>
      </form>
      <p style={{ margin: "18px 0 0", display: "flex", flexWrap: "wrap", gap: "6px 20px" }}>
        <button type="button" className="enlace" style={{ minHeight: "44px" }} onClick={() => { setModo(modo === "crear" ? "entrar" : "crear"); setError(null); }}>{modo === "crear" ? "Ya tengo cuenta" : "Crear una cuenta"}</button>
        <button type="button" className="enlace" style={{ minHeight: "44px" }} onClick={() => signIn("google", { callbackUrl: `/unirse/${token}` })}>Entrar con Google</button>
      </p>
    </div>
  );
}
