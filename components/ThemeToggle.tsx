"use client";

import { useEffect, useSyncExternalStore } from "react";
import Icono from "@/components/Icono";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): "dark" | "light" {
  if (typeof window === "undefined") return "dark";
  const saved = localStorage.getItem("certiobra-theme") || localStorage.getItem("obraclick-theme");
  return saved === "light" ? "light" : "dark";
}

function getServerSnapshot(): "dark" | "light" {
  return "dark";
}

export default function ThemeToggle() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Aplica el tema guardado también al recargar la página
  useEffect(() => {
    if (mounted) document.documentElement.setAttribute("data-theme", theme);
  }, [mounted, theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("certiobra-theme", next);
    document.documentElement.setAttribute("data-theme", next);
    window.dispatchEvent(new Event("storage"));
  }

  if (!mounted) {
    return <div style={{ width: "44px", height: "44px" }} />;
  }

  return (
    <button type="button" onClick={toggleTheme} className="icono-btn" title={theme === "dark" ? "Pasar a claro" : "Pasar a oscuro"} aria-label={theme === "dark" ? "Pasar a modo claro" : "Pasar a modo oscuro"}>
      <Icono n={theme === "dark" ? "sol" : "luna"} t={22} />
    </button>
  );
}
