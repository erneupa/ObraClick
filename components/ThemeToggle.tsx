"use client";

import { useEffect, useSyncExternalStore } from "react";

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
    <button
      onClick={toggleTheme}
      title={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      aria-label="Cambiar tema visual"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flex: "none",
        width: "44px",
        height: "44px",
        borderRadius: "10px",
        background: theme === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
        border: "1px solid var(--surface-border)",
        color: "var(--text-primary)",
        fontSize: "16px",
        cursor: "pointer",
        transition: "all 0.2s ease",
      }}
    >
      <span>{theme === "dark" ? "☀️" : "🌙"}</span>
    </button>
  );
}
