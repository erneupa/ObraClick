import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "./prisma";
import { sendWelcomeEmail } from "./email";
import { demasiados, ipDe, olvidar } from "./limite";

// Se compara siempre con algo: así tarda lo mismo exista o no la cuenta
const HASH_VACIO = "$2b$10$Ri3ExY2Eu2B82gnhnfOn3OLZ4hIpKy5iibwKC7NqQTOjNyPfzC7qm";

if (process.env.NEXTAUTH_URL) {
  process.env.NEXTAUTH_URL = process.env.NEXTAUTH_URL.trim().replace(/\/$/, "");
} else if (process.env.RENDER_EXTERNAL_URL) {
  process.env.NEXTAUTH_URL = process.env.RENDER_EXTERNAL_URL.trim().replace(/\/$/, "");
}

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  console.warn("⚠️ [Auth] GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET no están definidos en las variables de entorno.");
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma as any),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "Credenciales",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Por favor introduce tu email y contraseña");
        }
        const email = credentials.email.toLowerCase().trim().slice(0, 150);
        const clave = `entrar:${ipDe(req?.headers)}:${email}`;
        if (demasiados(clave, 8, 15) || demasiados(`entrar:${email}`, 40, 60)) {
          throw new Error("Demasiados intentos. Espera 15 minutos o cambia la contraseña.");
        }
        // bcrypt solo mira 72: más largo no puede ser una contraseña de aquí
        if (credentials.password.length > 72) credentials.password = "";
        const user = await prisma.user.findUnique({
          where: { email },
        });

        // Mismo mensaje para "no existe", "cuenta de Google" y "contraseña incorrecta":
        // así no se puede averiguar qué correos están registrados.
        const invalidMessage =
          "Correo o contraseña incorrectos. Si te registraste con Google, usa «Continuar con Google».";

        if (!user || !user.password) {
          await bcrypt.compare(credentials.password, HASH_VACIO);
          throw new Error(invalidMessage);
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) {
          throw new Error(invalidMessage);
        }

        olvidar(clave);
        return user;
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.plan = (user as any).plan || "FREE";
        token.v = (user as any).sessionVersion ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user && token) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role;
        (session.user as any).plan = token.plan || "FREE";
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { plan: true, role: true, sessionVersion: true },
        });
        // Cuenta borrada, o contraseña cambiada desde que se abrió esta sesión: ya no vale
        if (!dbUser || dbUser.sessionVersion !== (token.v ?? 0)) return { expires: session.expires };
        (session.user as any).plan = dbUser.plan || "FREE";
        (session.user as any).role = dbUser.role;
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          },
        });
        if (user.email) {
          sendWelcomeEmail(user.email, user.name || "Constructor").catch(() => {});
        }
      } catch (e) {
        console.error("Error setting trialEndsAt on createUser:", e);
      }
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  // Las trazas de depuración de NextAuth solo en desarrollo (en producción exponen datos de sesión en los logs)
  debug: process.env.NODE_ENV !== "production",
};
