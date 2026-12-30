"use client";

import Link from "next/link";
import { aprobarGasto } from "@/lib/acciones-obra";
import { useState } from "react";
import { addExpense } from "@/lib/actions";
import { toast } from "./ToastProvider";
import Buscador from "@/components/Buscador";
import Icono from "@/components/Icono";
import Ventana from "@/components/Ventana";
import Tique from "@/components/Tique";
import { hoy, coincide, enCasilla, CASILLA_NUMERO, euros, fecha } from "@/lib/formato";

interface FinancesClientProps {
  projects: any[];
  expenses: any[];
  totalBudget: number;
  totalSpent: number;
}

export default function FinancesClient({ projects, expenses, totalBudget, totalSpent }: FinancesClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [projectFilter, setProjectFilter] = useState("TODOS");


  // Excel ejecuta lo que empieza por = + - @; el apóstrofo lo deja en texto
  const celda = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;

  function exportToCSV() {
    if (filteredExpenses.length === 0) {
      toast("No hay gastos para exportar con los filtros actuales", "info");
      return;
    }

    const headers = ["Fecha", "Obra", "Concepto", "Categoría", "Proveedor / Subcontrata", "Estado", "Importe (€)"];
    const rows = filteredExpenses.map((e) => [
      new Date(e.date).toLocaleDateString("es-ES", { timeZone: "Europe/Madrid" }),
      celda(e.project?.name || "Obra"),
      celda(e.concept),
      celda(nombreCategoria[e.category] ?? e.category),
      celda(e.supplier || ""),
      celda(e.status === "PAGADO" ? "Pagado" : e.status === "PENDIENTE" ? "Pendiente" : "En revisión"),
      e.amount.toFixed(2).replace(".", ","),
    ]);

    const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `CertiObra_Gastos_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast("Gastos descargados", "success");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    try {
      await addExpense(formData);
      setIsOpen(false);
      (e.target as HTMLFormElement).reset();
      toast("Gasto guardado", "success");
    } catch {
      toast("Error al registrar el gasto", "error");
    } finally {
      setLoading(false);
    }
  }

  // Calculate breakdown by category
  const categories = [
    { key: "MATERIALES", label: "Materiales" },
    { key: "MANO_DE_OBRA", label: "Mano de obra" },
    { key: "MAQUINARIA", label: "Maquinaria" },
    { key: "SUBCONTRATAS", label: "Subcontratas" },
    { key: "OTROS", label: "Otros" },
  ];
  const nombreCategoria = Object.fromEntries(categories.map((c) => [c.key, c.label]));

  const categoryTotals = categories.map((cat) => {
    const total = expenses
      .filter((e) => (projectFilter === "TODOS" || e.projectId === projectFilter) && e.category === cat.key)
      .reduce((sum, e) => sum + e.amount, 0);
    return { ...cat, total };
  });

  const filteredExpenses = expenses.filter((e) => {
    const matchCategory = categoryFilter === "TODOS" || e.category === categoryFilter;
    const matchProject = projectFilter === "TODOS" || e.projectId === projectFilter;
    return matchCategory && matchProject && coincide(busca, e.concept, e.supplier, e.invoiceNumber, e.project?.name, e.authorName, euros(e.amount), enCasilla(e.amount), nombreCategoria[e.category], e.status === "PAGADO" ? "Pagado" : e.status === "PENDIENTE" ? "Pendiente" : "En revisión");
  });

  const totalFiltrado = filteredExpenses.reduce((s, e) => s + e.amount, 0);
  const maximo = Math.max(1, ...categoryTotals.map((c) => c.total));
  const queda = totalBudget - totalSpent;

  return (
    <div>
      <div className="titulo-pag">
        <div><h1>Gastos</h1><p>De todas tus obras.</p></div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button type="button" onClick={exportToCSV} className="btn-secondary" title="Se abre con Excel"><Icono n="descargar" />Descargar para Excel</button>
          {projects.length > 0 && <button type="button" onClick={() => setIsOpen(true)} className="btn-primary"><Icono n="mas" />Apuntar gasto</button>}
        </div>
      </div>

      <div className="resumen tres">
        <div><span>Presupuesto</span><strong>{euros(totalBudget)}</strong></div>
        <div><span>Gastado</span><strong>{euros(totalSpent)}</strong></div>
        <div><span>{queda < 0 ? "Te has pasado" : "Te queda"}</span><strong className={queda < 0 ? "mal" : ""}>{euros(Math.abs(queda))}</strong></div>
      </div>

      <div className="glass-panel" style={{ padding: "22px", marginBottom: "24px" }}>
        <div className="seccion-tit" style={{ alignItems: "center", flexWrap: "wrap" }}>
          <h2>En qué se va el dinero</h2>
          <select aria-label="Filtrar por obra" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} style={{ padding: "0 12px" }}>
            <option value="TODOS">Todas las obras</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        {categoryTotals.map((c) => (
          <button key={c.key} type="button" className="partida" aria-pressed={categoryFilter === c.key} onClick={() => setCategoryFilter(categoryFilter === c.key ? "TODOS" : c.key)}>
            <span>{c.label}</span><b>{euros(c.total)}</b>
            <span className="barra"><i style={{ width: `${(c.total / maximo) * 100}%` }} /></span>
          </button>
        ))}
      </div>

      <div className="glass-panel" style={{ padding: "22px" }}>
        <div className="seccion-tit" style={{ flexWrap: "wrap" }}>
          <h2>{categoryFilter === "TODOS" ? "Todos los gastos" : nombreCategoria[categoryFilter]}</h2>
          <span>{categoryFilter !== "TODOS" && <button type="button" className="enlace" style={{ marginRight: "16px", minHeight: "44px" }} onClick={() => setCategoryFilter("TODOS")}>Ver todos</button>}<b>{euros(totalFiltrado)}</b></span>
        </div>
        {expenses.length > 0 && <Buscador valor={busca} cambiar={setBusca} texto="Buscar por concepto, proveedor o factura" />}
        {filteredExpenses.length === 0 ? (
          <p className="text-secondary" style={{ margin: 0 }}>{expenses.length === 0 ? "Aún no has apuntado gastos." : busca ? "No hay ningún gasto que coincida." : "No hay gastos con ese filtro."}</p>
        ) : (
          <ul className="lista-lineas">
            {filteredExpenses.map((e) => (
              <li key={e.id} className="gasto">
                <span><Link href={`/dashboard/proyectos/${e.projectId}?ver=gastos`}><b>{e.concept}</b></Link><br /><small>{[e.project?.name, nombreCategoria[e.category] ?? e.category, e.supplier, e.invoiceNumber, fecha(e.date), e.authorName && `Lo apuntó ${e.authorName}`].filter(Boolean).join(" · ")}{e.receipt && <> · <a className="enlace" href={`/api/tiques/${e.receipt.id}`} target="_blank" rel="noreferrer">Ver tique</a></>}</small></span>
                <span className="importe"><b>{euros(e.amount)}</b><span className={`etq ${e.status === "PAGADO" ? "ok" : "aviso"}`}>{e.status === "PAGADO" ? "Pagado" : e.status === "PENDIENTE" ? "Pendiente" : "En revisión"}</span>{e.status === "EN_REVISION" && <button type="button" className="enlace" style={{ minHeight: "44px" }} onClick={async () => { try { await aprobarGasto(e.id); toast("Gasto revisado", "success"); } catch { toast("No se ha podido cambiar", "error"); } }}>Dar por bueno</button>}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Modal Registrar Gasto */}
      {isOpen && (
        <Ventana titulo="Apuntar gasto" cerrar={() => setIsOpen(false)}>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <Tique />
              <div>
                <label htmlFor="fina-1" className="campo">Obra *</label>
                <select id="fina-1" 
                  name="projectId" 
                  required
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="fina-2" className="campo">Concepto *</label>
                <input id="fina-2" 
                  type="text" 
                  name="concept" 
                  required 
                  placeholder="Ej.: Sacos de cemento"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label htmlFor="fina-3" className="campo">Importe (€) *</label>
                  <input id="fina-3" 
                    {...CASILLA_NUMERO} 
                    name="amount" 
                    required 
                    placeholder="2450.00"
                  />
                </div>

                <div>
                  <label htmlFor="fina-4" className="campo">Categoría</label>
                  <select id="fina-4" 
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                <div>
                  <label htmlFor="fina-5" className="campo">Proveedor</label>
                  <input id="fina-5" 
                    type="text" 
                    name="supplier" 
                    placeholder="Ej.: Hierros y Aceros S.L."
                  />
                </div>

                <div>
                  <label htmlFor="fina-6" className="campo">Número de factura o albarán</label>
                  <input id="fina-6" 
                    type="text" 
                    name="invoiceNumber" 
                    placeholder="F-2026-084"
                  />
                </div>
              </div>

              <div><label htmlFor="fina-7" className="campo">Fecha</label><input id="fina-7" type="date" name="date" defaultValue={hoy()} /></div>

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
                  {loading ? "Guardando..." : "Guardar gasto"}
                </button>
              </div>
            </form>
        </Ventana>
      )}
    </div>
  );
}
