"use client";

import { useState, useMemo } from "react";
import { deleteProject } from "@/lib/actions";
import { toast } from "./ToastProvider";
import Icono from "@/components/Icono";
import ObraResumen from "@/components/ObraResumen";
import { ESTADOS } from "@/lib/formato";

interface ProjectsListClientProps {
  projects: any[];
}

export default function ProjectsListClient({ projects }: ProjectsListClientProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("TODOS");
  const [sortBy, setSortBy] = useState<"reciente" | "nombre" | "presupuesto" | "progreso">("reciente");

  const filteredProjects = useMemo(() => {
    let result = projects;

    // Search filter
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        (p.clientName && p.clientName.toLowerCase().includes(q)) ||
        (p.location && p.location.toLowerCase().includes(q))
      );
    }

    // Status filter
    if (statusFilter !== "TODOS") {
      result = result.filter((p) => p.status === statusFilter);
    }

    // Sort
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case "nombre": return a.name.localeCompare(b.name);
        case "presupuesto": return b.budget - a.budget;
        case "progreso": return b.progress - a.progress;
        default: return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    return result;
  }, [projects, search, statusFilter, sortBy]);

  // Stats per status
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { TODOS: projects.length };
    projects.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });
    return counts;
  }, [projects]);

  async function handleDelete(projectId: string, projectName: string) {
    if (!confirm(`¿Seguro que deseas eliminar la obra "${projectName}"? Esta acción no se puede deshacer.`)) return;
    try {
      await deleteProject(projectId);
      toast(`Obra "${projectName}" eliminada`, "info");
    } catch {
      toast("Error al eliminar la obra", "error");
    }
  }

  return (
    <div>
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "14px" }}>
        <div style={{ flex: "1 1 260px" }}>
          <input type="search" aria-label="Buscar obra" placeholder="Buscar por nombre, cliente o dirección" value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: "100%", padding: "0 14px" }} />
        </div>
        <select aria-label="Ordenar" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} style={{ padding: "0 14px", flex: "0 1 200px" }}>
          <option value="reciente">Más recientes</option>
          <option value="nombre">Nombre A-Z</option>
          <option value="presupuesto">Mayor presupuesto</option>
          <option value="progreso">Mayor avance</option>
        </select>
      </div>

      <div className="pestanas" role="tablist" aria-label="Filtrar por estado">
        {[["TODOS", "Todas"], ...Object.entries(ESTADOS).map(([k, e]) => [k, e.texto])].map(([k, texto]) => (
          <button key={k} type="button" role="tab" aria-selected={statusFilter === k} onClick={() => setStatusFilter(k)}>{texto} {statusCounts[k] || 0}</button>
        ))}
      </div>

      {filteredProjects.length === 0 ? (
        <div className="glass-panel" style={{ padding: "40px 24px", textAlign: "center" }}>
          <h3 style={{ margin: "0 0 6px", fontSize: "20px" }}>No hay ninguna obra así</h3>
          <p className="text-secondary" style={{ margin: 0 }}>{search ? "Prueba con otra palabra." : "Ninguna obra está en este estado."}</p>
        </div>
      ) : (
        <div className="obras-rej">
          <h2 className="solo-lector">Lista de obras</h2>
          {filteredProjects.map((p) => (
            <ObraResumen key={p.id} obra={p} extra={
              <button type="button" className="icono-btn mal borrar" style={{ marginLeft: "auto" }} aria-label={`Eliminar ${p.name}`} title="Eliminar obra" onClick={() => handleDelete(p.id, p.name)}><Icono n="borrar" /></button>
            } />
          ))}
        </div>
      )}
    </div>
  );
}
