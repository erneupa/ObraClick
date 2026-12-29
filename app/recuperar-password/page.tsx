import { Suspense } from "react";
import Acceso from "@/components/Acceso";
import type { Metadata } from "next";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  description: "Restablece el acceso a tu cuenta en CertiObra.",
  alternates: {
    canonical: "/recuperar-password",
  },
};

export default function RecuperarPasswordPage() {
  return (
    <Acceso titulo="Recuperar contraseña" texto="Te mandamos un enlace a tu correo para poner una nueva." volver="/login">
      <Suspense fallback={<p>Cargando…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </Acceso>
  );
}
