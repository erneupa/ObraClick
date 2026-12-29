import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";
import { redirect } from "next/navigation";
import Acceso from "@/components/Acceso";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Entrar o crear cuenta",
  description: "Entra en CertiObra o crea tu cuenta y prueba 14 días gratis, sin tarjeta.",
  alternates: {
    canonical: "/login",
  },
};

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; registered?: string }>;
}) {
  const params = await searchParams;
  const session = await getServerSession(authOptions);
  
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <Acceso titulo="Entra en CertiObra" texto="O crea tu cuenta y prueba 14 días gratis, sin tarjeta.">
      <AuthForm serverError={params?.error} />
    </Acceso>
  );
}
