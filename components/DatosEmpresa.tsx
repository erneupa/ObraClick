"use client";

import { useState } from "react";
import Icono from "@/components/Icono";
import { toast } from "@/components/ToastProvider";
import { guardarEmpresa } from "@/lib/acciones-empresa";
import { comprimirLogo } from "@/lib/imagen";

type Datos = { name: string; companyName: string; role: string; cif: string; companyAddress: string; companyPhone: string; companyCity: string; companyEmail: string; logo: string | null };

export default function DatosEmpresa({ inicial, roles }: { inicial: Datos; roles: string[] }) {
  const [logo, setLogo] = useState(inicial.logo);
  const [cambiado, setCambiado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    d.set("logo", cambiado ? logo ?? "" : "igual");
    setOcupado(true); setError(null);
    try {
      const r = await guardarEmpresa(d);
      if (r.ok) { setCambiado(false); toast("Datos guardados", "success"); } else setError(r.error);
    } catch { setError("No se ha podido guardar. Prueba otra vez."); }
    setOcupado(false);
  }

  return (
    <form onSubmit={guardar} style={{ display: "grid", gap: "16px" }}>
      <div className="dos-campos">
        <div><label htmlFor="nombre">Nombre</label><input id="nombre" type="text" name="name" required maxLength={100} defaultValue={inicial.name} /></div>
        <div>
          <label htmlFor="rol">Qué haces en la obra</label>
          <select id="rol" name="role" defaultValue={inicial.role}>{!inicial.role && <option value="">Elige una opción</option>}{roles.map((r) => <option key={r}>{r}</option>)}</select>
        </div>
      </div>
      <h3 className="mini-tit" style={{ margin: "10px 0 0" }}>Lo que sale en tus presupuestos</h3>
      <div className="dos-campos">
        <div><label htmlFor="empresa">Empresa</label><input id="empresa" type="text" name="companyName" maxLength={150} defaultValue={inicial.companyName} /></div>
        <div><label htmlFor="cif">CIF o NIF</label><input id="cif" type="text" name="cif" maxLength={30} autoCapitalize="characters" defaultValue={inicial.cif} /></div>
      </div>
      <div className="dos-campos">
        <div><label htmlFor="dir">Dirección</label><input id="dir" type="text" name="companyAddress" maxLength={200} defaultValue={inicial.companyAddress} /></div>
        <div><label htmlFor="pob">Población</label><input id="pob" type="text" name="companyCity" maxLength={100} defaultValue={inicial.companyCity} /></div>
      </div>
      <div className="dos-campos">
        <div><label htmlFor="cor">Correo para clientes</label><input id="cor" type="email" name="companyEmail" maxLength={150} defaultValue={inicial.companyEmail} /></div>
        <div><label htmlFor="tel">Teléfono</label><input id="tel" type="tel" name="companyPhone" maxLength={40} defaultValue={inicial.companyPhone} /></div>
      </div>
      <div>
        <span className="campo">Logo</span>
        <div className="logo-fila">
          {logo && <img src={logo} alt="Tu logo" />}
          <label className="btn-secondary">
            <Icono n="foto" />{logo ? "Cambiar logo" : "Subir logo"}
            <input type="file" accept="image/*" aria-label={logo ? "Cambiar logo" : "Subir logo"} onChange={async (e) => {
              const a = e.target.files?.[0];
              e.target.value = "";
              if (!a) return;
              try { setLogo(await comprimirLogo(a)); setCambiado(true); } catch { toast("No se ha podido leer esa imagen", "error"); }
            }} />
          </label>
          {logo && <button type="button" className="enlace" style={{ minHeight: "44px" }} onClick={() => { setLogo(null); setCambiado(true); }}>Quitar</button>}
        </div>
      </div>
      <p className="text-secondary" style={{ margin: 0, fontSize: "14px" }}>Todo menos tu nombre es opcional. Tu cliente ve estos datos, también en los presupuestos que ya enviaste.</p>
      {error && <p role="alert" className="caja-error" style={{ margin: 0 }}>{error}</p>}
      <div><button type="submit" className="btn-primary" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar cambios"}</button></div>
    </form>
  );
}
