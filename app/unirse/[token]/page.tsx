import { getServerSession } from "next-auth";
import Acceso from "@/components/Acceso";
import Unirse from "@/components/Unirse";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;
export const metadata = { title: "Invitación", robots: { index: false, follow: false } };

export default async function UnirsePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [inv, session] = await Promise.all([
    prisma.teamMember.findFirst({ where: { inviteToken: token, accountId: null, inviteExpires: { gt: new Date() } }, select: { name: true, user: { select: { name: true, companyName: true } } } }),
    getServerSession(authOptions),
  ]);
  if (!inv) return <Acceso titulo="Esta invitación ya no vale" texto="Se ha usado o ha caducado. Pide a la empresa que te mande un enlace nuevo." volver="/login">{null}</Acceso>;
  return (
    <Acceso titulo={`${inv.user.companyName || inv.user.name} te invita`} texto="Entra para apuntar partes, horas y tiques desde el móvil.">
      <Unirse token={token} nombre={inv.name} sesion={session?.user?.email ?? null} />
    </Acceso>
  );
}
