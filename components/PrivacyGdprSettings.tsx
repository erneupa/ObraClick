"use client";

import { useState } from "react";
import { exportUserData, deleteUserAccount } from "@/lib/actions";
import { salir } from "@/components/CerrarSesion";
import Link from "next/link";
import { toast } from "./ToastProvider";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";

export default function PrivacyGdprSettings({ operario = false }: { operario?: boolean }) {
  const [downloading, setDownloading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleExportData() {
    setDownloading(true);
    try {
      const data = await exportUserData();
      const enlace = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", enlace);
      downloadAnchor.setAttribute("download", `certiobra_datos_personales_${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setTimeout(() => URL.revokeObjectURL(enlace), 10_000);
      toast("Archivo JSON con tus datos descargado correctamente", "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Error al exportar los datos", "error");
    } finally {
      setDownloading(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await deleteUserAccount();
      toast("Tu cuenta y todos tus datos han sido eliminados conforme al RGPD.", "info");
      salir();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Error al eliminar la cuenta", "error");
      setDeleting(false);
    }
  }

  return (
    <div>
      <h2 className="panel-tit">Tus datos y tu cuenta</h2>
      <div style={{ display: "grid", gap: "18px" }}>
        <div>
          <p style={{ margin: "0 0 10px", lineHeight: 1.5 }}>{operario ? "Descarga una copia de tus datos y de tus horas." : "Descarga una copia de tus obras, presupuestos, gastos, partes y equipo. Las fotos van en el PDF de cada parte."}</p>
          <button type="button" onClick={handleExportData} disabled={downloading} className="btn-secondary"><Icono n="descargar" />{downloading ? "Preparando…" : "Descargar mis datos"}</button>
        </div>
        <div style={{ borderTop: "1px solid var(--surface-border)", paddingTop: "18px" }}>
          <p style={{ margin: "0 0 10px", lineHeight: 1.5 }}>{operario ? "Al borrar la cuenta dejas de poder entrar. Los partes y las horas que apuntaste siguen en la empresa." : "Si borras la cuenta, se borran también todas tus obras y presupuestos. No se puede deshacer."}</p>
          <button type="button" onClick={() => setShowDeleteModal(true)} className="btn-secondary" style={{ color: "var(--mal)", borderColor: "var(--mal)" }}><Icono n="borrar" />Eliminar mi cuenta</button>
        </div>
        <p style={{ margin: 0, display: "flex", gap: "8px 18px", flexWrap: "wrap" }}>
          <Link className="enlace" href="/aviso-legal">Aviso legal</Link><Link className="enlace" href="/privacidad">Privacidad</Link><Link className="enlace" href="/cookies">Cookies</Link><Link className="enlace" href="/terminos">Términos</Link>
        </p>
      </div>

      {/* Confirmation Modal */}
      {showDeleteModal && (
        <Ventana titulo="¿Eliminar tu cuenta para siempre?" cerrar={() => setShowDeleteModal(false)}>
          <p style={{ margin: "0 0 22px", lineHeight: 1.5 }}>{operario ? "No podrás volver a entrar con ella. No se puede deshacer." : "Se borrarán todas tus obras, presupuestos, gastos y partes. No se puede deshacer."}</p>
          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" onClick={() => setShowDeleteModal(false)} className="btn-secondary" style={{ flex: 1 }}>Cancelar</button>
            <button type="button" onClick={handleDeleteAccount} disabled={deleting} className="btn-primary" style={{ flex: 1, background: "var(--mal-fondo)", borderColor: "var(--mal-fondo)" }}>{deleting ? "Borrando…" : "Borrar todo"}</button>
          </div>
        </Ventana>
      )}
    </div>
  );
}
