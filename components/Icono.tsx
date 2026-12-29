const trazos = {
  sol: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  luna: "M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z",
  inicio: "M3 11l9-7 9 7M5 10v10h14V10",
  obra: "M3 21h18M6 21V9h7v12M13 21V4h5v17M9 13h1M9 17h1",
  equipo: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.200.8 3.500 2.900 3.500 5.500",
  dinero: "M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6 9v0M18 15v0",
  plan: "M3 5h18v14H3zM3 10h18M7 15h4",
  ajustes: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5",
  web: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18",
  menu: "M4 6h16M4 12h16M4 18h16",
  cerrar: "M5 5l14 14M19 5L5 19",
  salir: "M9 21H4V3h5M15 17l5-5-5-5M20 12H9",
  aviso: "M12 3l10 18H2zM12 10v5M12 18v0",
  editar: "M4 20h4L20 8l-4-4L4 16zM14 6l4 4",
  borrar: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6",
  buscar: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.500 15.500L21 21",
  descargar: "M12 3v12M7 11l5 5 5-5M4 21h16",
  enlace: "M10 14a4 4 0 0 0 6 0l4-4a4.200 4.200 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-4 4a4.200 4.200 0 0 0 6 6l1-1",
  foto: "M3 7h4l2-3h6l2 3h4v13H3zM12 9.500a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  firma: "M3 17c4-9 6-9 5-2s3 2 5-1 2 3 4 1 2-2 4-1M3 21h18",
  tiempo: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 3",
  bien: "M4 12.500l5 5L20 6",
  mas: "M12 5v14M5 12h14",
  parte: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
  telefono: "M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2",
  correo: "M3 5h18v14H3zM3 6l9 7 9-7",
  candado: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
};

export type NombreIcono = keyof typeof trazos;

export default function Icono({ n, t = 20 }: { n: NombreIcono; t?: number }) {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
      <path d={trazos[n]} />
    </svg>
  );
}
