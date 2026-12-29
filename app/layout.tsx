import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import CookieBanner from "@/components/CookieBanner";
import { ToastProvider } from "@/components/ToastProvider";
import { getSiteUrl } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: "#0b0f19",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CertiObra | Software de Gestión, Partes y Certificación de Obras",
    template: "%s | CertiObra",
  },
  description:
    "Programa para llevar obras y reformas desde el móvil: partes diarios con foto y firma, hitos, gastos, incidencias y un enlace para que tu cliente vea el avance. 14 días gratis.",
  applicationName: "CertiObra",
  authors: [{ name: "CertiObra", url: siteUrl }],
  generator: "Next.js",
  keywords: [
    "software gestion obras",
    "programa control de obras",
    "app para obras y reformas",
    "software construccion españa",
    "diario de obra digital",
    "control de costes construccion",
    "software para arquitectos y aparejadores",
    "app jefes de obra",
    "programa reformas integrales",
    "certificaciones de obra pdf",
    "control de subcontratas y cuadrillas",
    "software mediciones y presupuestos",
    "seguimiento fotografico de obra",
    "libro de ordenes digital",
    "plataforma gestion proyectos construccion",
  ],
  creator: "CertiObra",
  publisher: "CertiObra",
  category: "business",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CertiObra",
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "es-ES": "/",
      es: "/",
    },
  },
  openGraph: {
    title: "CertiObra | Software de Control, Partes y Certificación de Obras",
    description:
      "Partes diarios con foto y firma, hitos, gastos e incidencias en un solo sitio. Tu cliente sigue el avance con un enlace.",
    url: siteUrl,
    siteName: "CertiObra",
    locale: "es_ES",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CertiObra | Software de Gestión y Control de Obras",
    description:
      "Partes con foto y firma, hitos, gastos e incidencias desde el móvil. 14 días gratis, sin tarjeta.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico" },
    ],
    apple: [
      { url: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.webmanifest",
};

const jsonLdOrganization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "CertiObra",
  alternateName: "CertiObra Software",
  url: siteUrl,
  logo: `${siteUrl}/favicon.ico`,
  description:
    "Solución integral de software en la nube para constructoras, arquitectos y empresas de reformas en España y Latinoamérica.",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: "contacto@certiobra.es",
    availableLanguage: ["Spanish", "English"],
  },
};

const jsonLdSoftwareApp = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "CertiObra",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web, iOS, Android, macOS, Windows",
  softwareVersion: "2.0",
  description:
    "Software para gestión y control integral de obras y reformas: partes diarios, desviaciones presupuestarias, certificaciones e incidencias.",
  // Sin aggregateRating: valoraciones inventadas en datos estructurados incumplen las
  // directrices de Google y pueden ser consideradas publicidad engañosa. Añádelo solo
  // cuando tengas reseñas reales y verificables.
  offers: [
    {
      "@type": "Offer",
      price: "0",
      priceCurrency: "EUR",
      name: "Prueba de 14 días",
      description: "14 días con 1 obra y hasta 2 personas en el equipo",
    },
    {
      "@type": "Offer",
      price: "79",
      priceCurrency: "EUR",
      name: "Pro",
      description: "Obras activas ilimitadas, equipo sin límite y certificaciones en PDF",
    },
  ],
  featureList: [
    "Diario de obra digital con foto y firma",
    "Control de presupuestos y desviaciones en tiempo real",
    "Hitos de la obra",
    "Registro y asignación de incidencias",
    "Certificaciones en PDF",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Aplica el tema guardado antes de pintar, también en las páginas sin botón de tema */}
        <script dangerouslySetInnerHTML={{ __html: `try{if((localStorage.getItem("certiobra-theme")||localStorage.getItem("obraclick-theme"))==="light")document.documentElement.dataset.theme="light"}catch(e){}` }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdOrganization),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdSoftwareApp),
          }}
        />
      </head>
      <body>
        <AuthProvider>
          <ToastProvider>
            {children}
            <CookieBanner />
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
