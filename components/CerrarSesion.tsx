"use client";

import { signOut } from "next-auth/react";
import Icono from "@/components/Icono";
import { borrarBorrador } from "@/lib/borrador";
import { olvidarContexto } from "@/lib/cola";

export function salir() { olvidarContexto(); borrarBorrador(); signOut({ callbackUrl: "/" }); }

export default function CerrarSesion() {
  return <button type="button" className="btn-secondary" onClick={salir}><Icono n="salir" />Cerrar sesión</button>;
}
