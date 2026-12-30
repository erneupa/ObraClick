"use client";

import { useState } from "react";
import { updateTeamMember } from "@/lib/acciones-equipo";
import { addTeamMember, deleteTeamMember } from "@/lib/actions";
import UpgradeModal from "./UpgradeModal";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";
import AccesoEquipo from "@/components/AccesoEquipo";

import { toast } from "./ToastProvider";

interface TeamClientProps {
  initialMembers: any[];
  obras: { id: string; name: string }[];
}

const OFICIOS = ["Oficial de Albañilería", "Peón", "Encargado", "Jefe de Obra", "Electricista", "Fontanero", "Pintor", "Carpintero", "Arquitecto", "Subcontrata"];

export default function TeamClient({ initialMembers, obras }: TeamClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editando, setEditando] = useState<any | null>(null);
  const [acceso, setAcceso] = useState<any | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const form = e.currentTarget;
    try {
      if (editando) formData.set("id", editando.id);
      const result = editando ? await updateTeamMember(formData) : await addTeamMember(formData);
      if (result.ok) {
        setIsOpen(false);
        form.reset();
        toast(editando ? "Datos cambiados" : "Persona añadida al equipo", "success");
      } else if (result.code === "TRIAL_EXPIRED") {
        setIsOpen(false);
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para coordinar equipos y asignar cuadrillas.");
        setShowUpgradeModal(true);
      } else if (result.code === "PLAN_LIMIT_TEAM") {
        setIsOpen(false);
        setUpgradeReason("Has alcanzado el límite de 2 colaboradores del Plan Gratuito. Pasa a CertiObra PRO para añadir cuadrillas y subcontratistas ilimitados.");
        setShowUpgradeModal(true);
      } else {
        toast(result.error || "Datos no válidos", "error");
      }
    } catch {
      toast("Error al añadir miembro al equipo. Inténtalo de nuevo.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(memberId: string) {
    if (!confirm("¿Quitar a esta persona del equipo? Dejará de poder entrar. Sus partes y horas se conservan.")) return;
    try {
      await deleteTeamMember(memberId);
      toast("Persona eliminada", "info");
    } catch {
      toast("Error al eliminar", "error");
    }
  }

  return (
    <div>
      <div className="titulo-pag">
        <div><h1>Equipo</h1><p>Dales acceso y apuntan partes, horas y tiques desde su móvil.</p></div>
        {initialMembers.length > 0 && <button type="button" onClick={() => { setEditando(null); setIsOpen(true); }} className="btn-primary"><Icono n="mas" />Añadir persona</button>}
      </div>

      {initialMembers.length === 0 ? (
        <div className="glass-panel" style={{ padding: "48px 28px", textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: "24px" }}>Aún no hay nadie en el equipo</h2>
          <p className="text-secondary" style={{ maxWidth: "440px", margin: "0 auto 22px", lineHeight: 1.5 }}>Añade a encargados, oficiales o subcontratas para llamarles desde aquí.</p>
          <button type="button" onClick={() => { setEditando(null); setIsOpen(true); }} className="btn-primary"><Icono n="mas" />Añadir persona</button>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: "22px" }}>
          <ul className="lista-lineas">
            {initialMembers.map((m) => (
              <li key={m.id} className="miembro">
                <span className="persona"><span className="avatar">{m.name.charAt(0).toUpperCase()}</span><span><b>{m.name}</b><br /><small>{[m.role, m.company, m.accountId && `Entra en ${m.assignments.length} ${m.assignments.length === 1 ? "obra" : "obras"}`].filter(Boolean).join(" · ")}</small></span></span>
                <span className="contacto">
                  <button type="button" className={m.accountId ? "btn-secondary" : "btn-primary"} onClick={() => setAcceso(m)}><Icono n="candado" />{m.accountId ? "Obras y acceso" : "Dar acceso"}</button>
                  {m.phone && <a className="btn-secondary" href={`tel:${m.phone.replace(/[^\d+]/g, "")}`}><Icono n="telefono" />{m.phone}</a>}
                  {m.email && <a className="btn-secondary" href={`mailto:${m.email}`}><Icono n="correo" />Escribir</a>}
                  <button type="button" className="icono-btn editar" aria-label={`Editar a ${m.name}`} onClick={() => { setEditando(m); setIsOpen(true); }}><Icono n="editar" /></button>
                  <button type="button" className="icono-btn mal borrar" aria-label={`Eliminar a ${m.name}`} onClick={() => handleDelete(m.id)}><Icono n="borrar" /></button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {acceso && <AccesoEquipo miembro={acceso} obras={obras} cerrar={() => setAcceso(null)} alCaducar={(m) => { setAcceso(null); setUpgradeReason(m); setShowUpgradeModal(true); }} />}

      {/* Modal Añadir Miembro */}
      {isOpen && (
        <Ventana titulo={editando ? "Editar persona" : "Añadir persona"} cerrar={() => setIsOpen(false)}>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label htmlFor="team-1" className="campo">Nombre *</label>
                <input id="team-1" 
                  type="text" 
                  name="name" 
                  defaultValue={editando?.name ?? ""}
                  required 
                  placeholder="Ej.: Carlos Gómez"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label htmlFor="team-2" className="campo">Qué hace *</label>
                  <select id="team-2" 
                    name="role"
                    defaultValue={editando?.role ?? "Oficial de Albañilería"}
                  >
                    {[...new Set([...OFICIOS, ...(editando?.role ? [editando.role] : [])])].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>

                <div>
                  <label htmlFor="team-3" className="campo">Empresa</label>
                  <input id="team-3" 
                    type="text" 
                    name="company" 
                    defaultValue={editando?.company ?? ""}
                    placeholder="Ej.: Climatizaciones Sur"
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label htmlFor="team-4" className="campo">Teléfono</label>
                  <input id="team-4" 
                    type="tel" 
                    name="phone" 
                    defaultValue={editando?.phone ?? ""}
                    placeholder="+34 600 000 000"
                  />
                </div>

                <div>
                  <label htmlFor="team-5" className="campo">Correo</label>
                  <input id="team-5" 
                    type="email" 
                    name="email" 
                    defaultValue={editando?.email ?? ""}
                    placeholder="carlos@empresa.es"
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "12px" }}>
                <button 
                  type="button" 
                  onClick={() => setIsOpen(false)}
                  className="btn-secondary"
                  style={{ padding: "10px 20px" }}
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="btn-primary"
                  style={{ padding: "10px 24px" }}
                >
                  {loading ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
        </Ventana>
      )}

      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)}
        reason={upgradeReason || "Has alcanzado el límite de 2 colaboradores del Plan Gratuito. Pasa a CertiObra PRO para añadir cuadrillas y subcontratistas ilimitados."}
      />
    </div>
  );
}
