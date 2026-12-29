export const euros = (n: number) =>
  n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: Number.isInteger(n) ? 0 : 2, useGrouping: true });

export const fecha = (d: Date | string) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });

export const ESTADOS: Record<string, { texto: string; clase: string }> = {
  PLANIFICACION: { texto: "En planificación", clase: "azul" },
  EN_EJECUCION: { texto: "En ejecución", clase: "ok" },
  PARALIZADA: { texto: "Paralizada", clase: "aviso" },
  FINALIZADA: { texto: "Finalizada", clase: "" },
};

/** Días que quedan de prueba. null si no hay prueba (plan Pro o sin fecha). */
export function diasDePrueba(plan: string | null | undefined, fin: Date | string | null | undefined): number | null {
  if (plan === "PRO" || plan === "ENTERPRISE" || !fin) return null;
  return Math.max(0, Math.ceil((new Date(fin).getTime() - Date.now()) / 86_400_000));
}
