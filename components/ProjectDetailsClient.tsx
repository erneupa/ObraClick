"use client";

import { useRef, useState } from "react";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";
import { 
  toggleMilestone, 
  addMilestone, 
  updateMilestone,
  deleteMilestone,
  addIncident, 
  updateIncident,
  deleteIncident,
  resolveIncident, 
  addExpense, 
  updateExpense,
  deleteExpense,
  updateProjectStatus,
  generateClientToken,
  revokeClientToken 
} from "@/lib/actions";
import { 
  exportProjectCertificationPDF, 
  exportProjectFullReportPDF, 
} from "@/lib/generatePdf";
import UpgradeModal from "@/components/UpgradeModal";
import EditProjectModal from "@/components/EditProjectModal";
import { toast } from "@/components/ToastProvider";
import VerCliente from "@/components/VerCliente";
import { verIncidencia } from "@/lib/acciones-obra";
import PartesObra from "@/components/PartesObra";
import ExtrasObra from "@/components/ExtrasObra";
import HorasObra from "@/components/HorasObra";
import Tique from "@/components/Tique";
import EdificioObra from "@/components/EdificioObra";
import { hoy, diaDe, CASILLA_NUMERO, enCasilla, esPro, ESTADOS, euros, fecha } from "@/lib/formato";

interface ProjectDetailsClientProps {
  project: any;
  userPlan?: string;
  trialEndsAt?: string | null;
  userId: string;
  equipo: { id: string; name: string }[];
  ver?: string;
}

const PESTANAS = { hitos: 1, diario: 1, incidencias: 1, gastos: 1, extras: 1, horas: 1 };
type Pestana = keyof typeof PESTANAS;

const PARTIDAS: Record<string, string> = { MATERIALES: "Materiales", MANO_DE_OBRA: "Mano de obra", MAQUINARIA: "Maquinaria", SUBCONTRATAS: "Subcontratas", OTROS: "Otros" };

export default function ProjectDetailsClient({ 
  project, 
  userPlan = "FREE", 
  trialEndsAt = null,
  userId,
  equipo,
  ver,
}: ProjectDetailsClientProps) {
  const [activeTab, setActiveTab] = useState<Pestana>(ver && ver in PESTANAS ? (ver as Pestana) : "hitos");
  const [loading, setLoading] = useState(false);
  const guardando = useRef(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingFullReport, setExportingFullReport] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  // Edit states for modals
  const [editingMilestone, setEditingMilestone] = useState<any | null>(null);
  const [editingIncident, setEditingIncident] = useState<any | null>(null);
  const [editingExpense, setEditingExpense] = useState<any | null>(null);
  const [clientToken, setClientToken] = useState<string | null>(project.clientToken || null);
  const [sharingLoading, setSharingLoading] = useState(false);

  const isPro = esPro(userPlan);
  const isTrialExpired = !isPro && trialEndsAt ? new Date() > new Date(trialEndsAt) : false;
  const pasado = project.budget > 0 && project.spent > project.budget;

  async function copiarEnlace(token: string) {
    const url = `${window.location.origin}/obra/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("Enlace copiado. Ya puedes mandárselo a tu cliente.", "success");
    } catch {
      // iPhone puede negar el portapapeles tras una espera: se enseña para copiarlo a mano
      window.prompt("Copia este enlace:", url);
    }
  }

  function caducada() {
    setUpgradeReason("Tu prueba ha terminado. Con el plan Pro puedes seguir apuntando en tus obras.");
    setShowUpgradeModal(true);
  }

  async function compartir() {
    if (clientToken) return copiarEnlace(clientToken);
    setSharingLoading(true);
    try {
      const token = await generateClientToken(project.id);
      setClientToken(token);
      await copiarEnlace(token);
    } catch {
      toast("No se ha podido crear el enlace", "error");
    } finally {
      setSharingLoading(false);
    }
  }

  // Milestone toggle handler
  async function handleToggleMilestone(milestoneId: string) {
    try {
      await toggleMilestone(milestoneId, project.id);
      toast("Hito actualizado", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para seguir actualizando hitos y avances.");
        setShowUpgradeModal(true);
        return;
      }
      toast("No se ha podido cambiar el hito", "error");
    }
  }

  // Handle adding milestone
  async function handleAddMilestone(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Un doble toque no debe guardar dos veces
    if (guardando.current) return;
    guardando.current = true;
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      await addMilestone(formData);
      (e.target as HTMLFormElement).reset();
      toast("Hito añadido", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para añadir nuevos hitos y fases de obra.");
        setShowUpgradeModal(true);
        return;
      }
      toast("No se ha podido añadir el hito", "error");
    } finally {
      guardando.current = false;
      setLoading(false);
    }
  }

  // Handle adding incident
  async function handleAddIncident(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Un doble toque no debe guardar dos veces
    if (guardando.current) return;
    guardando.current = true;
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      await addIncident(formData);
      (e.target as HTMLFormElement).reset();
      toast("Incidencia guardada", "info");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para registrar y resolver incidencias.");
        setShowUpgradeModal(true);
        return;
      }
      toast("No se ha podido guardar la incidencia", "error");
    } finally {
      guardando.current = false;
      setLoading(false);
    }
  }

  // Handle resolving incident
  async function handleResolveIncident(incidentId: string) {
    try {
      await resolveIncident(incidentId, project.id);
      toast("Incidencia marcada como resuelta", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para gestionar incidencias.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al resolver incidencia", "error");
    }
  }

  // Handle adding expense
  async function handleAddExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Un doble toque no debe guardar dos veces
    if (guardando.current) return;
    guardando.current = true;
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      await addExpense(formData);
      (e.target as HTMLFormElement).reset();
      toast("Gasto guardado", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para controlar partidas presupuestarias y gastos.");
        setShowUpgradeModal(true);
        return;
      }
      toast("No se ha guardado. Revisa el concepto y el importe.", "error");
    } finally {
      guardando.current = false;
      setLoading(false);
    }
  }

  // Handle status change
  async function handleStatusChange(status: string) {
    try {
      await updateProjectStatus(project.id, status);
      toast("Estado de la obra actualizado", "success");
    } catch {
      toast("Error actualizando estado", "error");
    }
  }

  // ===== MILESTONES CRUD =====
  async function handleDeleteMilestone(id: string) {
    if (!confirm("¿Eliminar este hito?")) return;
    try {
      await deleteMilestone(id, project.id);
      toast("Hito eliminado", "info");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar hitos.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al eliminar hito", "error");
    }
  }

  async function handleUpdateMilestone(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      await updateMilestone(formData);
      setEditingMilestone(null);
      toast("Hito actualizado", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar hitos.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al actualizar hito", "error");
    } finally {
      setLoading(false);
    }
  }

  // ===== INCIDENTS CRUD =====
  async function handleDeleteIncident(id: string) {
    if (!confirm("¿Eliminar esta incidencia?")) return;
    try {
      await deleteIncident(id, project.id);
      toast("Incidencia eliminada", "info");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar incidencias.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al eliminar incidencia", "error");
    }
  }

  async function handleUpdateIncident(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      await updateIncident(formData);
      setEditingIncident(null);
      toast("Incidencia actualizada", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar incidencias.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al actualizar incidencia", "error");
    } finally {
      setLoading(false);
    }
  }

  // ===== EXPENSES CRUD =====
  async function handleDeleteExpense(id: string) {
    if (!confirm("¿Eliminar este gasto?")) return;
    try {
      await deleteExpense(id, project.id);
      toast("Gasto eliminado", "info");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar gastos.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al eliminar gasto", "error");
    }
  }

  async function handleUpdateExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      await updateExpense(formData);
      setEditingExpense(null);
      toast("Gasto actualizado", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar gastos.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al actualizar gasto", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {isTrialExpired && (
        <div className="aviso-prueba fin">
          <p><b>Tu prueba ha terminado.</b> Puedes ver esta obra, pero no añadir ni cambiar datos.</p>
          <button type="button" className="btn-primary btn-amarillo" onClick={() => { setUpgradeReason("Tu prueba ha terminado. Con el plan Pro puedes seguir apuntando partes, hitos y gastos."); setShowUpgradeModal(true); }}>Ver el plan Pro</button>
        </div>
      )}

      <div className="ficha">
        <div className="edif"><EdificioObra hitos={project.milestones} /></div>
        <div className="cuerpo">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap" }}>
            <div>
              <h1>{project.name}</h1>
              <p className="text-secondary" style={{ margin: "6px 0 0", fontSize: "16px" }}>{[project.location || "Sin dirección", project.clientName].filter(Boolean).join(" · ")}</p>
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <select aria-label="Estado de la obra" defaultValue={project.status} onChange={(e) => handleStatusChange(e.target.value)} style={{ padding: "0 12px" }}>
                {Object.entries(ESTADOS).map(([k, e]) => <option key={k} value={k}>{e.texto}</option>)}
              </select>
              <EditProjectModal project={project} />
            </div>
          </div>

          <div className="cifras">
            <div><span>Gastado</span><strong style={{ color: pasado ? "var(--mal)" : undefined }}>{euros(project.spent)}</strong></div>
            <div><span>Presupuesto</span><strong>{euros(project.budget)}</strong></div>
            <div><span>{pasado ? "Te has pasado" : "Te queda"}</span><strong style={{ color: pasado ? "var(--mal)" : undefined }}>{euros(Math.abs(project.budget - project.spent))}</strong></div>
            <div><span>Hitos</span><strong>{project.milestones.filter((m: any) => m.completed).length} de {project.milestones.length}</strong></div>
          </div>
          <div className="barra"><i className={pasado ? "mal" : ""} style={{ width: `${project.budget > 0 ? Math.min(100, (project.spent / project.budget) * 100) : 0}%` }} /></div>

          <div className="acciones">
            {clientToken ? (
              <>
                <button type="button" className="btn-primary" onClick={() => copiarEnlace(clientToken)}><Icono n="enlace" />Copiar enlace del cliente</button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={sharingLoading}
                  onClick={async () => {
                    if (!confirm("¿Anular el enlace? Tu cliente dejará de poder ver la obra.")) return;
                    setSharingLoading(true);
                    try {
                      await revokeClientToken(project.id);
                      setClientToken(null);
                      toast("Enlace anulado", "info");
                    } catch {
                      toast("No se ha podido anular el enlace", "error");
                    } finally {
                      setSharingLoading(false);
                    }
                  }}
                >
                  Anular enlace
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn-primary"
                disabled={sharingLoading}
                onClick={compartir}
              >
                <Icono n="enlace" />{sharingLoading ? "Creando enlace…" : "Compartir con el cliente"}
              </button>
            )}
            <button type="button" className="btn-secondary" disabled={exportingPdf} onClick={() => {
              setExportingPdf(true);
              try { exportProjectCertificationPDF(project, isPro); toast("Certificación descargada", "success"); }
              catch { toast("No se ha podido crear el PDF", "error"); }
              finally { setExportingPdf(false); }
            }}><Icono n="descargar" />Certificación</button>
            <button type="button" className="btn-secondary" disabled={exportingFullReport} onClick={() => {
              setExportingFullReport(true);
              try { exportProjectFullReportPDF(project, isPro); toast("Informe descargado", "success"); }
              catch { toast("No se ha podido crear el PDF", "error"); }
              finally { setExportingFullReport(false); }
            }}><Icono n="descargar" />Informe completo</button>
          </div>
          {!isPro && <p className="text-secondary" style={{ margin: "12px 0 0", fontSize: "14px" }}>En la prueba, los PDF llevan marca de agua.</p>}
        </div>
      </div>

      <div className="pestanas" role="tablist" aria-label="Apartados de la obra">
        {([["hitos", "Hitos", project.milestones.length], ["diario", "Partes", project.dailyReports.length], ["incidencias", "Incidencias", project.incidents.length], ["gastos", "Gastos", project.expenses.length], ["extras", "Extras", project.extras.length], ["horas", "Horas", ""]] as const).map(([k, texto, n]) => (
          <button key={k} type="button" role="tab" aria-selected={activeTab === k} onClick={() => setActiveTab(k)}>{texto}{n !== "" && ` ${n}`}</button>
        ))}
      </div>

      {/* TAB 1: HITOS */}
      {activeTab === "hitos" && (
        <div className="dashboard-two-column-grid">
          <div>
            <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Hitos de la obra</h2>
            {project.milestones.length === 0 ? (
              <div className="glass-panel" style={{ padding: "28px" }}><p className="text-secondary" style={{ margin: 0 }}>No hay hitos. Añade el primero.</p></div>
            ) : (
              <div style={{ display: "grid", gap: "10px" }}>
                {project.milestones.map((m: any) => (
                  <div key={m.id} className="hito">
                    <input type="checkbox" id={`hito-${m.id}`} checked={m.completed} onChange={() => handleToggleMilestone(m.id)} />
                    <label htmlFor={`hito-${m.id}`} style={{ flex: 1, minWidth: 0, fontSize: "16px", lineHeight: 1.35, cursor: "pointer" }}>
                      <b style={{ fontWeight: 600 }}>{m.title}</b>
                      {m.description && <span className="text-secondary" style={{ display: "block", fontSize: "14px" }}>{m.description}</span>}
                      {m.completed && <span style={{ display: "block", fontSize: "14px", color: "var(--ok)" }}>Terminado{m.completedAt ? ` el ${fecha(m.completedAt)}` : ""}</span>}
                    </label>
                    <span style={{ display: "flex" }}>
                      <button type="button" className="icono-btn" aria-label={`Editar ${m.title}`} onClick={() => setEditingMilestone(m)}><Icono n="editar" /></button>
                      <button type="button" className="icono-btn mal" aria-label={`Eliminar ${m.title}`} onClick={() => handleDeleteMilestone(m.id)}><Icono n="borrar" /></button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="glass-panel" style={{ padding: "24px" }}>
              <h3 style={{ fontSize: "16px", margin: "0 0 16px 0", fontWeight: "700" }}>Nuevo hito</h3>
              <form onSubmit={handleAddMilestone} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label htmlFor="proj-1" className="campo">Hito *</label>
                  <input id="proj-1" 
                    type="text" 
                    name="title" 
                    required 
                    placeholder="Ej.: Montaje de carpintería exterior"
                  />
                </div>
                <div>
                  <label htmlFor="proj-2" className="campo">Notas</label>
                  <textarea id="proj-2" 
                    name="description" 
                    rows={2}
                    placeholder="Detalles técnicos o fecha prevista..."
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-primary" style={{ padding: "10px", fontSize: "14px", width: "100%" }}>
                  {loading ? "Guardando..." : "Añadir hito"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {activeTab === "diario" && <PartesObra obra={project} partes={project.dailyReports} userId={userId} isPro={isPro} alCaducar={caducada} />}
      {activeTab === "extras" && <ExtrasObra projectId={project.id} extras={project.extras} hayEnlace={!!clientToken} alCompartir={compartir} alCaducar={caducada} />}
      {activeTab === "horas" && <HorasObra projectId={project.id} horas={project.timeEntries} equipo={equipo} alCaducar={caducada} />}

      {/* TAB 3: INCIDENCIAS */}
      {activeTab === "incidencias" && (
        <div className="dashboard-two-column-grid">
          <div>
            <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Incidencias</h2>
            {project.incidents.length === 0 ? (
              <div className="glass-panel" style={{ padding: "28px" }}><p className="text-secondary" style={{ margin: 0 }}>No hay incidencias en esta obra.</p></div>
            ) : project.incidents.map((inc: any) => (
              <article key={inc.id} className="glass-panel apunte">
                <div className="arriba">
                  <div>
                    <h3>{inc.title}</h3>
                    <small>{[fecha(inc.createdAt), inc.assignedTo && `A cargo de ${inc.assignedTo}`, inc.authorName && `Avisó ${inc.authorName}`].filter(Boolean).join(" · ")}</small>
                  </div>
                  <span className="botones">
                    <button type="button" className="icono-btn" aria-label={`Editar ${inc.title}`} title="Editar" onClick={() => setEditingIncident(inc)}><Icono n="editar" /></button>
                    <button type="button" className="icono-btn mal" aria-label={`Eliminar ${inc.title}`} title="Eliminar" onClick={() => handleDeleteIncident(inc.id)}><Icono n="borrar" /></button>
                  </span>
                </div>
                <p>{inc.description}</p>
                <div className="abajo">
                  <span className={`etq ${inc.status === "RESUELTA" ? "ok" : inc.status === "ABIERTA" ? "mal" : "aviso"}`}>{inc.status === "RESUELTA" ? "Resuelta" : inc.status === "ABIERTA" ? "Abierta" : "En proceso"}</span>
                  {inc.status !== "RESUELTA" && <span className={`etq ${inc.priority === "URGENTE" || inc.priority === "ALTA" ? "mal" : ""}`}>Prioridad {String(inc.priority).toLowerCase()}</span>}
                  <VerCliente visible={inc.clientVisible} titulo={inc.title} cambiar={(v) => verIncidencia(inc.id, project.id, v)} />
                  {inc.status !== "RESUELTA" && <button type="button" className="btn-secondary" onClick={() => handleResolveIncident(inc.id)}><Icono n="bien" />Marcar resuelta</button>}
                </div>
              </article>
            ))}
          </div>

          <div>
            <div className="glass-panel" style={{ padding: "24px" }}>
              <h3 style={{ fontSize: "16px", margin: "0 0 16px 0", fontWeight: "700" }}>Nueva incidencia</h3>
              <form onSubmit={handleAddIncident} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label htmlFor="proj-8" className="campo">Título *</label>
                  <input id="proj-8" 
                    type="text" 
                    name="title" 
                    required 
                    placeholder="Ej.: Fisura en muro de contención"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label htmlFor="proj-9" className="campo">Prioridad</label>
                    <select id="proj-9" 
                      name="priority" 
                      defaultValue="MEDIA"
                    >
                      <option value="BAJA">Baja</option>
                      <option value="MEDIA">Media</option>
                      <option value="ALTA">Alta</option>
                      <option value="URGENTE">Urgente</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="proj-10" className="campo">A cargo de</label>
                    <input id="proj-10" 
                      type="text" 
                      name="assignedTo" 
                      placeholder="Jefe de Obra / Cuadrilla"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="proj-11" className="campo">Qué pasa *</label>
                  <textarea id="proj-11" 
                    name="description" 
                    required
                    rows={3}
                    placeholder="Dónde está y qué hace falta para arreglarlo"
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-primary" style={{ padding: "10px", fontSize: "14px", width: "100%" }}>
                  {loading ? "Registrando..." : "Guardar incidencia"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: GASTOS Y FINANZAS */}
      {activeTab === "gastos" && (
        <div className="dashboard-two-column-grid">
          <div>
            <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Gastos de la obra</h2>
            <div className="glass-panel" style={{ padding: "20px 22px" }}>
              {project.expenses.length === 0 ? <p className="text-secondary" style={{ margin: 0 }}>Aún no has apuntado gastos en esta obra.</p> : (
                <ul className="lista-lineas">
                  {project.expenses.map((e: any) => (
                    <li key={e.id} className="gasto">
                      <span><b>{e.concept}</b><br /><small>{[PARTIDAS[e.category] ?? e.category, e.supplier, fecha(e.date), e.authorName && `Lo apuntó ${e.authorName}`].filter(Boolean).join(" · ")}{e.receipt && <> · <a className="enlace" href={`/api/tiques/${e.receipt.id}`} target="_blank" rel="noreferrer">Ver tique</a></>}</small></span>
                      <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span className="importe"><b>{euros(e.amount)}</b><span className={`etq ${e.status === "PAGADO" ? "ok" : "aviso"}`}>{e.status === "PAGADO" ? "Pagado" : e.status === "PENDIENTE" ? "Pendiente" : "En revisión"}</span></span>
                        <span className="botones">
                          <button type="button" className="icono-btn" aria-label={`Editar ${e.concept}`} title="Editar" onClick={() => setEditingExpense(e)}><Icono n="editar" /></button>
                          <button type="button" className="icono-btn mal" aria-label={`Eliminar ${e.concept}`} title="Eliminar" onClick={() => handleDeleteExpense(e.id)}><Icono n="borrar" /></button>
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div>
            <div className="glass-panel" style={{ padding: "24px" }}>
              <h3 style={{ fontSize: "16px", margin: "0 0 16px 0", fontWeight: "700" }}>Nuevo gasto</h3>
              <form key={project.expenses.length} onSubmit={handleAddExpense} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <Tique />
                <div>
                  <label htmlFor="proj-12" className="campo">Concepto *</label>
                  <input id="proj-12" 
                    type="text" 
                    name="concept" 
                    required 
                    placeholder="Ej.: Suministro de hormigón HA-25"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label htmlFor="proj-13" className="campo">Importe (€) *</label>
                    <input id="proj-13" 
                      {...CASILLA_NUMERO} 
                      name="amount" 
                      required 
                      placeholder="1850"
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-14" className="campo">Categoría</label>
                    <select id="proj-14" 
                      name="category" 
                      defaultValue="MATERIALES"
                    >
                      <option value="MATERIALES">Materiales</option>
                      <option value="MANO_DE_OBRA">Mano de obra</option>
                      <option value="MAQUINARIA">Maquinaria</option>
                      <option value="SUBCONTRATAS">Subcontratas</option>
                      <option value="OTROS">Otros</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="proj-15" className="campo">Proveedor</label>
                  <input id="proj-15" 
                    type="text" 
                    name="supplier" 
                    placeholder="Ej.: Hormigones del Norte S.A."
                  />
                </div>
                <div className="dos-campos">
                  <div><label htmlFor="proj-f" className="campo">Fecha</label><input id="proj-f" type="date" name="date" defaultValue={hoy()} /></div>
                  <div><label htmlFor="proj-nf" className="campo">Nº de factura</label><input id="proj-nf" type="text" name="invoiceNumber" maxLength={50} /></div>
                </div>
                <button type="submit" disabled={loading} className="btn-primary" style={{ padding: "10px", fontSize: "14px", width: "100%" }}>
                  {loading ? "Añadiendo..." : "Guardar gasto"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: EDITAR HITO */}
      {editingMilestone && (
        <Ventana titulo="Editar hito" cerrar={() => setEditingMilestone(null)}>
            <form onSubmit={handleUpdateMilestone} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <input type="hidden" name="id" value={editingMilestone.id} />
              <div>
                <label htmlFor="proj-16" className="campo">Hito *</label>
                <input id="proj-16" 
                  type="text" 
                  name="title" 
                  required 
                  defaultValue={editingMilestone.title}
                />
              </div>
              <div>
                <label htmlFor="proj-17" className="campo">Notas</label>
                <textarea id="proj-17" 
                  name="description" 
                  rows={3}
                  defaultValue={editingMilestone.description || ""}
                />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="button" onClick={() => setEditingMilestone(null)} className="btn-secondary" style={{ flex: 1, padding: "10px" }}>Cancelar</button>
                <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, padding: "10px" }}>{loading ? "Guardando..." : "Guardar Cambios"}</button>
              </div>
            </form>
        </Ventana>
      )}

      {/* MODAL: EDITAR INCIDENCIA */}
      {editingIncident && (
        <Ventana titulo="Editar incidencia" cerrar={() => setEditingIncident(null)}>
            <form onSubmit={handleUpdateIncident} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <input type="hidden" name="id" value={editingIncident.id} />
              <div>
                <label htmlFor="proj-23" className="campo">Título *</label>
                <input id="proj-23" 
                  type="text" 
                  name="title" 
                  required 
                  defaultValue={editingIncident.title}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label htmlFor="proj-24" className="campo">Prioridad</label>
                  <select id="proj-24" 
                    name="priority" 
                    defaultValue={editingIncident.priority || "MEDIA"}
                  >
                    <option value="BAJA">Baja</option>
                    <option value="MEDIA">Media</option>
                    <option value="ALTA">Alta</option>
                    <option value="URGENTE">Urgente</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="proj-25" className="campo">Estado</label>
                  <select id="proj-25" 
                    name="status" 
                    defaultValue={editingIncident.status || "ABIERTA"}
                  >
                    <option value="ABIERTA">Abierta</option>
                    <option value="EN_PROCESO">En proceso</option>
                    <option value="RESUELTA">Resuelta</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="proj-26" className="campo">A cargo de</label>
                <input id="proj-26" 
                  type="text" 
                  name="assignedTo" 
                  defaultValue={editingIncident.assignedTo || ""}
                />
              </div>
              <div>
                <label htmlFor="proj-27" className="campo">Qué pasa *</label>
                <textarea id="proj-27" 
                  name="description" 
                  required
                  rows={3}
                  defaultValue={editingIncident.description}
                />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="button" onClick={() => setEditingIncident(null)} className="btn-secondary" style={{ flex: 1, padding: "10px" }}>Cancelar</button>
                <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, padding: "10px" }}>{loading ? "Guardando..." : "Guardar Cambios"}</button>
              </div>
            </form>
        </Ventana>
      )}

      {/* MODAL: EDITAR GASTO */}
      {editingExpense && (
        <Ventana titulo="Editar gasto" cerrar={() => setEditingExpense(null)}>
            <form onSubmit={handleUpdateExpense} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <input type="hidden" name="id" value={editingExpense.id} />
              <div>
                <label htmlFor="proj-28" className="campo">Concepto *</label>
                <input id="proj-28" 
                  type="text" 
                  name="concept" 
                  required 
                  defaultValue={editingExpense.concept}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label htmlFor="proj-29" className="campo">Importe (€) *</label>
                  <input id="proj-29" 
                    {...CASILLA_NUMERO} 
                    name="amount" 
                    required
                    defaultValue={enCasilla(editingExpense.amount)}
                  />
                </div>
                <div>
                  <label htmlFor="proj-30" className="campo">Categoría</label>
                  <select id="proj-30" 
                    name="category" 
                    defaultValue={editingExpense.category || "MATERIALES"}
                  >
                    <option value="MATERIALES">Materiales</option>
                    <option value="MANO_DE_OBRA">Mano de obra</option>
                    <option value="MAQUINARIA">Maquinaria</option>
                    <option value="SUBCONTRATAS">Subcontratas</option>
                    <option value="OTROS">Otros</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label htmlFor="proj-31" className="campo">Proveedor</label>
                  <input id="proj-31" 
                    type="text" 
                    name="supplier" 
                    defaultValue={editingExpense.supplier || ""}
                  />
                </div>
                <div>
                  <label htmlFor="proj-32" className="campo">Estado</label>
                  <select id="proj-32" 
                    name="status" 
                    defaultValue={editingExpense.status || "PAGADO"}
                  >
                    <option value="PAGADO">Pagado</option>
                    <option value="PENDIENTE">Pendiente</option>
                    <option value="EN_REVISION">En revisión</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div><label htmlFor="proj-33" className="campo">Fecha</label><input id="proj-33" type="date" name="date" defaultValue={diaDe(editingExpense.date)} /></div>
                <div><label htmlFor="proj-34" className="campo">N.º de factura</label><input id="proj-34" type="text" name="invoiceNumber" maxLength={50} defaultValue={editingExpense.invoiceNumber || ""} /></div>
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="button" onClick={() => setEditingExpense(null)} className="btn-secondary" style={{ flex: 1, padding: "10px" }}>Cancelar</button>
                <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, padding: "10px" }}>{loading ? "Guardando..." : "Guardar Cambios"}</button>
              </div>
            </form>
        </Ventana>
      )}

      {/* Upgrade Modal for Expired Trial or Pro Limits */}
      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)}
        reason={upgradeReason || "Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para continuar gestionando todas tus obras sin interrupciones."}
      />
    </div>
  );
}
