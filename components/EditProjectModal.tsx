"use client";

import { CASILLA_NUMERO, enCasilla } from "@/lib/formato";
import { useState } from "react";
import { updateProject } from "@/lib/actions";
import UpgradeModal from "./UpgradeModal";
import { toast } from "./ToastProvider";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";

interface EditProjectModalProps {
  project: {
    id: string;
    name: string;
    description?: string | null;
    location?: string | null;
    clientName?: string | null;
    budget: number;
    status: string;
    endDate?: Date | string | null;
  };
}

const STATUS_OPTIONS = [
  { value: "PLANIFICACION", label: "Planificación" },
  { value: "EN_EJECUCION", label: "En Ejecución" },
  { value: "PARALIZADA", label: "Paralizada" },
  { value: "FINALIZADA", label: "Finalizada" },
];

export default function EditProjectModal({ project }: EditProjectModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  const endDateValue = project.endDate
    ? new Date(project.endDate).toISOString().split("T")[0]
    : "";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("projectId", project.id);
    try {
      const result = await updateProject(formData);
      if (result.ok) {
        setIsOpen(false);
        toast("Obra actualizada correctamente", "success");
      } else if (result.code === "TRIAL_EXPIRED") {
        setIsOpen(false);
        setUpgradeReason("Tu período de prueba ha finalizado. Actualiza al Plan PRO para modificar los datos de tus obras.");
        setShowUpgradeModal(true);
      } else {
        toast(result.error || "Datos no válidos", "error");
      }
    } catch {
      toast("Error al actualizar la obra. Inténtalo de nuevo.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="btn-secondary"
        style={{ padding: "8px 16px", fontSize: "14px", gap: "6px" }}
        title="Editar datos de la obra"
      >
        Editar
      </button>

      {isOpen && (
        <Ventana titulo="Editar" cerrar={() => setIsOpen(false)}>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label htmlFor="edit-1" className="campo">
                  Nombre de la Obra *
                </label>
                <input id="edit-1"
                  type="text"
                  name="name"
                  required
                  defaultValue={project.name}
                />
              </div>

              <div>
                <label htmlFor="edit-2" className="campo">
                  Descripción
                </label>
                <textarea id="edit-2"
                  name="description"
                  defaultValue={project.description || ""}
                  rows={3}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label htmlFor="edit-3" className="campo">
                    Localización
                  </label>
                  <input id="edit-3"
                    type="text"
                    name="location"
                    defaultValue={project.location || ""}
                    placeholder="Calle, ciudad..."
                  />
                </div>

                <div>
                  <label htmlFor="edit-4" className="campo">
                    Cliente / Promotor
                  </label>
                  <input id="edit-4"
                    type="text"
                    name="clientName"
                    defaultValue={project.clientName || ""}
                    placeholder="Nombre del cliente"
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label htmlFor="edit-5" className="campo">
                    Presupuesto (€)
                  </label>
                  <input id="edit-5"
                    {...CASILLA_NUMERO}
                    name="budget"
                    defaultValue={enCasilla(project.budget)}
                  />
                </div>

                <div>
                  <label htmlFor="edit-6" className="campo">
                    Fecha de Entrega
                  </label>
                  <input id="edit-6"
                    type="date"
                    name="endDate"
                    defaultValue={endDateValue}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-7" className="campo">
                  Estado de la Obra
                </label>
                <select id="edit-7"
                  name="status"
                  defaultValue={project.status}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "8px", paddingTop: "16px", borderTop: "1px solid var(--surface-border)" }}>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="btn-secondary"
                  style={{ padding: "10px 20px", fontSize: "14px" }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary"
                  style={{ padding: "10px 24px", fontSize: "14px" }}
                >
                  {loading ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
        </Ventana>
      )}

      {showUpgradeModal && (
        <UpgradeModal
          isOpen={showUpgradeModal}
          onClose={() => setShowUpgradeModal(false)}
          reason={upgradeReason}
        />
      )}
    </>
  );
}
