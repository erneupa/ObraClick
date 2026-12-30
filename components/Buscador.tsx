import Icono from "@/components/Icono";

export default function Buscador({ valor, cambiar, texto }: { valor: string; cambiar: (v: string) => void; texto: string }) {
  return (
    <div className="buscador">
      <Icono n="buscar" />
      <input type="search" aria-label={texto} placeholder={texto} value={valor} onChange={(e) => cambiar(e.target.value)} />
    </div>
  );
}
