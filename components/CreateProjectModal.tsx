"use client";

import { CASILLA_NUMERO } from "@/lib/formato";
import { useState } from "react";
import { createProject } from "@/lib/actions";
import UpgradeModal from "./UpgradeModal";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";

import { toast } from "./ToastProvider";

export default function CreateProjectModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    try {
      const result = await createProject(formData);
      if (result.ok) {
        setIsOpen(false);
        toast("¡Obra creada con éxito!", "success");
      } else if (result.code === "TRIAL_EXPIRED") {
        setIsOpen(false);
        setUpgradeReason("Tu período de prueba de 14 días ha finalizado. Actualiza al Plan PRO para crear nuevas obras y certificar proyectos.");
        setShowUpgradeModal(true);
      } else if (result.code === "PLAN_LIMIT_PROJECTS") {
        setIsOpen(false);
        setUpgradeReason("Has alcanzado el límite de 1 obra del Plan Gratuito. Pasa a CertiObra PRO para crear obras ilimitadas, descargar certificaciones y gestionar presupuestos sin barreras.");
        setShowUpgradeModal(true);
      } else {
        toast(result.error || "Datos no válidos", "error");
      }
    } catch {
      toast("Error al crear la obra. Inténtalo de nuevo.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="btn-primary"
        style={{ padding: "10px 20px", fontSize: "14px" }}
      >
        <span>+</span>
        <span>Nueva obra</span>
      </button>

      {isOpen && (
        <Ventana titulo="Nueva obra" cerrar={() => setIsOpen(false)}>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <div>
                <label htmlFor="crea-1" className="campo">
                  Nombre de la obra *
                </label>
                <input id="crea-1" 
                  type="text" 
                  name="name" 
                  required 
                  placeholder="Ej.: Reforma calle Mayor 12"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <label htmlFor="crea-2" className="campo">
                    Cliente
                  </label>
                  <input id="crea-2" 
                    type="text" 
                    name="clientName" 
                    placeholder="Ej.: Familia García"
                  />
                </div>

                <div>
                  <label htmlFor="crea-3" className="campo">
                    Presupuesto (€)
                  </label>
                  <input id="crea-3" 
                    {...CASILLA_NUMERO} 
                    name="budget" 
                    placeholder="Ej.: 350000"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="crea-4" className="campo">
                  Dirección
                </label>
                <input id="crea-4" 
                  type="text" 
                  name="location" 
                  placeholder="Ej.: Calle Gran Vía 54, Madrid"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <label htmlFor="crea-5" className="campo">
                    Estado
                  </label>
                  <select id="crea-5" 
                    name="status"
                    defaultValue="EN_EJECUCION"
                  >
                    <option value="PLANIFICACION">En planificación</option>
                    <option value="EN_EJECUCION">En ejecución</option>
                    <option value="PARALIZADA">Paralizada</option>
                    <option value="FINALIZADA">Finalizada</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="crea-6" className="campo">
                    Entrega prevista
                  </label>
                  <input id="crea-6" 
                    type="date" 
                    name="endDate"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="crea-7" className="campo">
                  Notas
                </label>
                <textarea id="crea-7" 
                  name="description" 
                  rows={3}
                  placeholder="Qué hay que hacer"
                />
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
                  {loading ? "Creando..." : "Crear obra"}
                </button>
              </div>
            </form>
        </Ventana>
      )}

      <UpgradeModal 
        isOpen={showUpgradeModal} 
        onClose={() => setShowUpgradeModal(false)}
        reason={upgradeReason || "Has alcanzado el límite de 1 obra del Plan Gratuito. Pasa a CertiObra PRO para crear obras ilimitadas, descargar certificaciones y gestionar presupuestos sin barreras."}
      />
    </>
  );
}
