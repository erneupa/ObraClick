"use client";

import { useState } from "react";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";
import { 
  toggleMilestone, 
  addMilestone, 
  updateMilestone,
  deleteMilestone,
  addDailyReport, 
  updateDailyReport,
  deleteDailyReport,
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
  exportSingleDailyReportPDF 
} from "@/lib/generatePdf";
import UpgradeModal from "@/components/UpgradeModal";
import EditProjectModal from "@/components/EditProjectModal";
import SignaturePad from "@/components/SignaturePad";
import { toast } from "@/components/ToastProvider";
import EdificioObra from "@/components/EdificioObra";
import { ESTADOS, euros, fecha } from "@/lib/formato";

function compressImage(file: File, maxDimension = 1280, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

interface ProjectDetailsClientProps {
  project: any;
  userPlan?: string;
  trialEndsAt?: string | null;
}

const PARTIDAS: Record<string, string> = { MATERIALES: "Materiales", MANO_DE_OBRA: "Mano de obra", MAQUINARIA: "Maquinaria", SUBCONTRATAS: "Subcontratas", OTROS: "Otros" };

export default function ProjectDetailsClient({ 
  project, 
  userPlan = "FREE", 
  trialEndsAt = null 
}: ProjectDetailsClientProps) {
  const [activeTab, setActiveTab] = useState<"hitos" | "diario" | "incidencias" | "gastos">("hitos");
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingFullReport, setExportingFullReport] = useState(false);
  const [reportImage, setReportImage] = useState<string | null>(null);
  const [reportSignature, setReportSignature] = useState<string | null>(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  // Edit states for modals
  const [editingMilestone, setEditingMilestone] = useState<any | null>(null);
  const [editingDailyReport, setEditingDailyReport] = useState<any | null>(null);
  const [editReportImage, setEditReportImage] = useState<string | null | undefined>(undefined);
  const [editReportSignature, setEditReportSignature] = useState<string | null | undefined>(undefined);
  const [showEditSignaturePad, setShowEditSignaturePad] = useState(false);
  const [editingIncident, setEditingIncident] = useState<any | null>(null);
  const [editingExpense, setEditingExpense] = useState<any | null>(null);
  const [clientToken, setClientToken] = useState<string | null>(project.clientToken || null);
  const [sharingLoading, setSharingLoading] = useState(false);

  const isPro = userPlan === "PRO" || userPlan === "ENTERPRISE";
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
      toast("Error al añadir hito", "error");
    } finally {
      setLoading(false);
    }
  }

  // Handle adding daily report
  async function handleAddDailyReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    if (reportImage) {
      formData.set("imageUrl", reportImage);
    }
    if (reportSignature) {
      formData.set("signatureUrl", reportSignature);
    }
    try {
      await addDailyReport(formData);
      (e.target as HTMLFormElement).reset();
      setReportImage(null);
      setReportSignature(null);
      toast("Parte guardado", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para seguir registrando partes diarios con fotos y firmas.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al añadir parte diario", "error");
    } finally {
      setLoading(false);
    }
  }

  // Handle adding incident
  async function handleAddIncident(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
      toast("Error al registrar incidencia", "error");
    } finally {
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
      toast("Error al registrar gasto", "error");
    } finally {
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

  // ===== DAILY REPORTS CRUD =====
  async function handleDeleteDailyReport(id: string) {
    if (!confirm("¿Eliminar este parte?")) return;
    try {
      await deleteDailyReport(id, project.id);
      toast("Parte de obra eliminado", "info");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar partes diarios.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al eliminar parte de obra", "error");
    }
  }

  async function handleUpdateDailyReport(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    if (editReportImage !== undefined) {
      formData.set("imageUrl", editReportImage || "");
    }
    if (editReportSignature !== undefined) {
      formData.set("signatureUrl", editReportSignature || "");
    }
    try {
      await updateDailyReport(formData);
      setEditingDailyReport(null);
      setEditReportImage(undefined);
      setEditReportSignature(undefined);
      toast("Parte diario actualizado", "success");
    } catch (err: any) {
      if ((err?.message?.includes("TRIAL_EXPIRED") || isTrialExpired)) {
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para modificar partes diarios.");
        setShowUpgradeModal(true);
        return;
      }
      toast("Error al actualizar parte diario", "error");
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
                onClick={async () => {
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
                }}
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
        {([["hitos", "Hitos", project.milestones.length], ["diario", "Partes", project.dailyReports.length], ["incidencias", "Incidencias", project.incidents.length], ["gastos", "Gastos", project.expenses.length]] as const).map(([k, texto, n]) => (
          <button key={k} type="button" role="tab" aria-selected={activeTab === k} onClick={() => setActiveTab(k)}>{texto} {n}</button>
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

      {/* TAB 2: DIARIO DE OBRA */}
      {activeTab === "diario" && (
        <div className="dashboard-two-column-grid">
          <div>
            <h2 className="panel-tit" style={{ marginBottom: "14px" }}>Partes diarios</h2>
            {project.dailyReports.length === 0 ? (
              <div className="glass-panel" style={{ padding: "28px" }}><p className="text-secondary" style={{ margin: 0 }}>Aún no hay partes. Guarda el de hoy.</p></div>
            ) : project.dailyReports.map((r: any) => (
              <article key={r.id} className="glass-panel apunte">
                <div className="arriba">
                  <div>
                    <h3>{r.title}</h3>
                    <small>{[fecha(r.createdAt), r.weather, `${r.workersCount} ${r.workersCount === 1 ? "operario" : "operarios"}`].filter(Boolean).join(" · ")}</small>
                  </div>
                  <span className="botones">
                    <button type="button" className="icono-btn" aria-label={`Descargar en PDF: ${r.title}`} title="Descargar en PDF" onClick={() => {
                      try {
                        exportSingleDailyReportPDF({ projectName: project.name, projectLocation: project.location, clientName: project.clientName, report: r }, isPro);
                        toast("Parte descargado", "success");
                      } catch { toast("No se ha podido crear el PDF", "error"); }
                    }}><Icono n="descargar" /></button>
                    <button type="button" className="icono-btn" aria-label={`Editar ${r.title}`} title="Editar" onClick={() => { setEditingDailyReport(r); setEditReportImage(r.imageUrl || null); setEditReportSignature(r.signatureUrl || null); }}><Icono n="editar" /></button>
                    <button type="button" className="icono-btn mal" aria-label={`Eliminar ${r.title}`} title="Eliminar" onClick={() => handleDeleteDailyReport(r.id)}><Icono n="borrar" /></button>
                  </span>
                </div>
                <p>{r.notes}</p>
                {r.imageUrl && <button type="button" className="foto" aria-label="Ver la foto en grande" onClick={() => setPreviewModalImage(r.imageUrl)}><img src={r.imageUrl} alt={`Foto del parte: ${r.title}`} /></button>}
                {r.signatureUrl && <div className="firmado"><img src={r.signatureUrl} alt="Firma del parte" />Firmado en obra</div>}
              </article>
            ))}
          </div>

          <div>
            <div className="glass-panel" style={{ padding: "24px" }}>
              <h3 style={{ fontSize: "16px", margin: "0 0 16px 0", fontWeight: "700" }}>Nuevo parte</h3>
              <form onSubmit={handleAddDailyReport} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label htmlFor="proj-3" className="campo">Resumen del día *</label>
                  <input id="proj-3" 
                    type="text" 
                    name="title" 
                    required 
                    placeholder="Ej.: Hormigonado de pilares planta 2"
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label htmlFor="proj-4" className="campo">Clima</label>
                    <select id="proj-4" 
                      name="weather" 
                      defaultValue="Soleado"
                    >
                      <option value="Soleado">Soleado</option>
                      <option value="Nublado">Nublado</option>
                      <option value="Lluvia ligera">Lluvia ligera</option>
                      <option value="Temporal / Viento">Temporal</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="proj-5" className="campo">Operarios</label>
                    <input id="proj-5" 
                      type="number" 
                      name="workersCount" 
                      defaultValue={1} min={0} inputMode="numeric"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="proj-6" className="campo">Qué se ha hecho *</label>
                  <textarea id="proj-6" 
                    name="notes" 
                    required
                    rows={4}
                    placeholder="Detalles de avance, recepción de materiales, subcontratas presentes..."
                  />
                </div>
                <div>
                  <label htmlFor="proj-7" className="campo">
                    Foto (opcional)
                  </label>
                  <input id="proj-7" 
                    type="file" 
                    accept="image/*" 
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        try {
                          const compressed = await compressImage(file);
                          setReportImage(compressed);
                        } catch {
                          const reader = new FileReader();
                          reader.onloadend = () => setReportImage(reader.result as string);
                          reader.readAsDataURL(file);
                        }
                      }
                    }}
                    style={{ 
                      width: "100%", 
                      fontSize: "14px", 
                      color: "var(--text-secondary)",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px dashed var(--surface-border)",
                      background: "var(--relleno)"
                    }} 
                  />
                  {reportImage && (
                    <div style={{ marginTop: "8px", position: "relative", display: "inline-block" }}>
                      <img 
                        src={reportImage} 
                        alt="Previsualización" 
                        style={{ width: "100px", height: "70px", objectFit: "cover", borderRadius: "6px", border: "2px solid var(--accent-primary)" }}
                      />
                      <button
                        type="button"
                        onClick={() => setReportImage(null)}
                        style={{ position: "absolute", top: "-6px", right: "-6px", background: "var(--mal-fondo)", color: "#fff", border: "none", borderRadius: "50%", width: "18px", height: "18px", fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                      >
                        <Icono n="cerrar" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="campo">
                    Firma (opcional)
                  </label>
                  {reportSignature ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", background: "var(--relleno)", padding: "10px", borderRadius: "8px", border: "1px solid var(--surface-border)" }}>
                      <img src={reportSignature} alt="Firma" style={{ height: "36px", background: "#fff", borderRadius: "4px", padding: "2px 8px" }} />
                      <div style={{ flex: 1, fontSize: "14px", color: "var(--ok)", fontWeight: "600" }}>Firma guardada</div>
                      <button type="button" onClick={() => setReportSignature(null)} style={{ color: "var(--mal)", fontSize: "14px", background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}>Borrar</button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowSignaturePad(true)}
                      className="btn-secondary"
                      style={{ width: "100%", padding: "9px", fontSize: "14px", gap: "8px", justifyContent: "center" }}
                    >
                      <Icono n="firma" />
                      <span>Firmar con el dedo o ratón</span>
                    </button>
                  )}
                </div>

                <button type="submit" disabled={loading} className="btn-primary" style={{ padding: "10px", fontSize: "14px", width: "100%" }}>
                  {loading ? "Guardando..." : "Guardar parte"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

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
                    <small>{[fecha(inc.createdAt), inc.assignedTo && `A cargo de ${inc.assignedTo}`].filter(Boolean).join(" · ")}</small>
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
                      <span><b>{e.concept}</b><br /><small>{[PARTIDAS[e.category] ?? e.category, e.supplier].filter(Boolean).join(" · ")}</small></span>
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
              <form onSubmit={handleAddExpense} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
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
                      type="number" 
                      name="amount" 
                      required 
                      step="0.01" 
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
                <button type="submit" disabled={loading} className="btn-primary" style={{ padding: "10px", fontSize: "14px", width: "100%" }}>
                  {loading ? "Añadiendo..." : "Guardar gasto"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Lightbox Modal for Photos */}
      {previewModalImage && (
        <div 
          onClick={() => setPreviewModalImage(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "var(--velo)",
            zIndex: 400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}
        >
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }} onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewModalImage(null)}
              style={{
                position: "absolute",
                top: "-36px",
                right: "0",
                background: "transparent",
                border: "none",
                color: "var(--text-primary)",
                fontSize: "28px",
                cursor: "pointer"
              }}
            >
              <Icono n="cerrar" />
            </button>
            <img 
              src={previewModalImage} 
              alt="Foto de obra ampliada" 
              style={{ maxWidth: "100%", maxHeight: "85vh", borderRadius: "10px", border: "2px solid var(--surface-border)" }} 
            />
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

      {/* MODAL: EDITAR PARTE DIARIO */}
      {editingDailyReport && (
        <Ventana titulo="Editar parte" cerrar={() => setEditingDailyReport(null)}>
            <form onSubmit={handleUpdateDailyReport} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <input type="hidden" name="id" value={editingDailyReport.id} />
              <div>
                <label htmlFor="proj-18" className="campo">Resumen del día *</label>
                <input id="proj-18" 
                  type="text" 
                  name="title" 
                  required 
                  defaultValue={editingDailyReport.title}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label htmlFor="proj-19" className="campo">Clima</label>
                  <select id="proj-19" 
                    name="weather" 
                    defaultValue={editingDailyReport.weather || "Soleado"}
                  >
                    <option value="Soleado">Soleado</option>
                    <option value="Nublado">Nublado</option>
                    <option value="Lluvia ligera">Lluvia ligera</option>
                    <option value="Temporal / Viento">Temporal</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="proj-20" className="campo">Operarios</label>
                  <input id="proj-20" 
                    type="number" 
                    name="workersCount" 
                    defaultValue={editingDailyReport.workersCount || 0}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="proj-21" className="campo">Qué se ha hecho *</label>
                <textarea id="proj-21" 
                  name="notes" 
                  required
                  rows={4}
                  defaultValue={editingDailyReport.notes}
                />
              </div>
              <div>
                <label htmlFor="proj-22" className="campo">Foto</label>
                <input id="proj-22" 
                  type="file" 
                  accept="image/*" 
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const compressed = await compressImage(file);
                        setEditReportImage(compressed);
                      } catch {
                        const reader = new FileReader();
                        reader.onloadend = () => setEditReportImage(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }
                  }}
                  style={{ width: "100%", fontSize: "14px", color: "var(--text-secondary)", padding: "8px", borderRadius: "6px", border: "1px dashed var(--surface-border)", background: "var(--relleno)" }} 
                />
                {(editReportImage !== undefined ? editReportImage : editingDailyReport.imageUrl) && (
                  <div style={{ marginTop: "8px", position: "relative", display: "inline-block" }}>
                    <img 
                      src={editReportImage !== undefined ? editReportImage! : editingDailyReport.imageUrl} 
                      alt="Vista previa" 
                      style={{ width: "100px", height: "70px", objectFit: "cover", borderRadius: "6px", border: "2px solid var(--accent-primary)" }}
                    />
                    <button
                      type="button"
                      onClick={() => setEditReportImage(null)}
                      style={{ position: "absolute", top: "-6px", right: "-6px", background: "var(--mal-fondo)", color: "#fff", border: "none", borderRadius: "50%", width: "18px", height: "18px", fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                    >
                      <Icono n="cerrar" />
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="campo">Firma</label>
                {(editReportSignature !== undefined ? editReportSignature : editingDailyReport.signatureUrl) ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", background: "var(--relleno)", padding: "10px", borderRadius: "8px", border: "1px solid var(--surface-border)" }}>
                    <img 
                      src={editReportSignature !== undefined ? editReportSignature! : editingDailyReport.signatureUrl} 
                      alt="Firma" 
                      style={{ height: "36px", background: "#fff", borderRadius: "4px", padding: "2px 8px" }} 
                    />
                    <div style={{ flex: 1, fontSize: "14px", color: "var(--ok)", fontWeight: "600" }}>✓ Firma registrada</div>
                    <button type="button" onClick={() => setEditReportSignature(null)} style={{ color: "var(--mal)", fontSize: "14px", background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}>Eliminar firma</button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowEditSignaturePad(true)}
                    className="btn-secondary"
                    style={{ width: "100%", padding: "9px", fontSize: "14px", gap: "8px", justifyContent: "center" }}
                  >
                    <Icono n="firma" />
                    <span>Firmar con el dedo o ratón</span>
                  </button>
                )}
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="button" onClick={() => setEditingDailyReport(null)} className="btn-secondary" style={{ flex: 1, padding: "10px" }}>Cancelar</button>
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
                    type="number" 
                    name="amount" 
                    required 
                    step="0.01"
                    defaultValue={editingExpense.amount}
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
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button type="button" onClick={() => setEditingExpense(null)} className="btn-secondary" style={{ flex: 1, padding: "10px" }}>Cancelar</button>
                <button type="submit" disabled={loading} className="btn-primary" style={{ flex: 1, padding: "10px" }}>{loading ? "Guardando..." : "Guardar Cambios"}</button>
              </div>
            </form>
        </Ventana>
      )}

      {/* Signature Pad Modals */}
      {showSignaturePad && (
        <SignaturePad
          title="Firma del parte"
          onSave={(dataUrl) => {
            setReportSignature(dataUrl);
            setShowSignaturePad(false);
          }}
          onCancel={() => setShowSignaturePad(false)}
        />
      )}

      {showEditSignaturePad && (
        <SignaturePad
          title="Modificar Firma del parte"
          onSave={(dataUrl) => {
            setEditReportSignature(dataUrl);
            setShowEditSignaturePad(false);
          }}
          onCancel={() => setShowEditSignaturePad(false)}
        />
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
