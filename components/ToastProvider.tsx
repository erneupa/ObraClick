"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import Icono from "@/components/Icono";

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let globalShowToast: ((message: string, type?: ToastType, durationMs?: number) => void) | null = null;

/** Función global utilizable desde cualquier componente o helper */
export function toast(message: string, type: ToastType = "info", durationMs = 3500) {
  if (globalShowToast) {
    globalShowToast(message, type, durationMs);
  } else if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("certiobra-toast", {
        detail: { message, type, durationMs },
      })
    );
  }
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      showToast: toast,
    };
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info", durationMs = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.filter((t) => t.type === "error").slice(-1), { id, message, type }]);

      setTimeout(() => {
        removeToast(id);
      }, durationMs);
    },
    [removeToast]
  );

  useEffect(() => {
    globalShowToast = showToast;
    const handleCustomToast = (e: Event) => {
      const customEvent = e as CustomEvent<{ message: string; type?: ToastType; durationMs?: number }>;
      if (customEvent.detail?.message) {
        showToast(customEvent.detail.message, customEvent.detail.type || "info", customEvent.detail.durationMs);
      }
    };

    window.addEventListener("certiobra-toast", handleCustomToast);
    window.addEventListener("obraclick-toast", handleCustomToast);
    return () => {
      globalShowToast = null;
      window.removeEventListener("certiobra-toast", handleCustomToast);
      window.removeEventListener("obraclick-toast", handleCustomToast);
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Notification Container */}
      <div
        style={{
          position: "fixed",
          top: "14px",
          right: "14px",
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          pointerEvents: "none",
          maxWidth: "420px",
          width: "calc(100% - 28px)",
        }}
      >
        {toasts.map((t) => {
          return (
            <div key={t.id} role={t.type === "error" ? "alert" : "status"} style={{ pointerEvents: "auto", display: "flex", alignItems: "center", gap: "12px", padding: "6px 6px 6px 14px", borderRadius: "8px", fontSize: "16px", lineHeight: 1.35, fontWeight: 600, color: "#fff", background: t.type === "error" ? "#b3261e" : t.type === "success" ? "#0c6b42" : "#0b1c5c", border: "1px solid rgba(255, 255, 255, 0.35)" }}>
              <Icono n={t.type === "error" ? "aviso" : "bien"} />
              <span style={{ flex: 1 }}>{t.message}</span>
              <button type="button" onClick={() => removeToast(t.id)} aria-label="Cerrar aviso" style={{ width: "44px", height: "44px", display: "grid", placeItems: "center" }}><Icono n="cerrar" t={18} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
