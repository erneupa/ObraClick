"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Logo } from "@/components/DashboardSidebar";
import ParteForm from "@/components/ParteForm";
import { CAMBIO, type Contexto, leerContexto, pendientes } from "@/lib/cola";

const red = (f: () => void) => { window.addEventListener("online", f); window.addEventListener("offline", f); return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); }; };

export default function SinCobertura() {
  const hayRed = useSyncExternalStore(red, () => navigator.onLine, () => false);
  const [ctx, setCtx] = useState<Contexto | null | undefined>(undefined);
  const [obra, setObra] = useState("");
  const [n, setN] = useState(0);

  useEffect(() => {
    // Los datos están en el móvil: solo se pueden leer después de montar
    const c = leerContexto();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCtx(c);
    // Si venía de la página de una obra, se deja elegida
    const id = window.location.pathname.split("/").pop();
    setObra(c?.obras.find((o) => o.id === id)?.id ?? c?.obras[0]?.id ?? "");
    const mirar = () => { if (c) pendientes(c.userId).then((p) => setN(p.length)).catch(() => {}); };
    mirar();
    window.addEventListener(CAMBIO, mirar);
    return () => window.removeEventListener(CAMBIO, mirar);
  }, []);

  return (
    <div className="trabajo">
      <header className="cab-app"><span className="marca-trabajo"><Logo t={30} />CertiObra</span></header>
      <main>
        <div className="titulo-pag"><div><h1>{hayRed ? "Vuelve a haber conexión" : "No hay cobertura"}</h1><p>{ctx?.obras.length ? "Puedes escribir el parte. Se guarda en este móvil y se envía cuando abras CertiObra con cobertura." : "Cuando vuelva la conexión, recarga la página."}</p></div>
          {hayRed && <a href="/dashboard" className="btn-primary" onClick={(e) => { e.preventDefault(); if (window.location.pathname === "/sin-cobertura") window.location.href = "/dashboard"; else window.location.reload(); }}>Volver a CertiObra</a>}
        </div>
        {n > 0 && <div className="cola" role="status"><div><b>{n === 1 ? "1 parte guardado" : `${n} partes guardados`}</b><span>Se enviará al recuperar la conexión.</span></div></div>}
        {ctx && obra && (
          <div className="glass-panel" style={{ padding: "20px" }}>
            <div className="ventana-plana" style={{ marginBottom: "14px" }}><label className="campo" htmlFor="s-o">Obra</label><select id="s-o" value={obra} onChange={(e) => setObra(e.target.value)}>{ctx.obras.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></div>
            <ParteForm userId={ctx.userId} projectId={obra} sinRed alGuardar={() => {}} />
          </div>
        )}
      </main>
    </div>
  );
}
