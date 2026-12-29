import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { getSiteUrl } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const viewport: Viewport = {
  themeColor: "#1747e0",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CertiObra | Presupuestos, partes y gastos de obra desde el móvil",
    template: "%s | CertiObra",
  },
  description:
    "Programa para reformas y obras: presupuestos que el cliente acepta con un enlace, partes con foto y firma, horas y gastos. Prueba de 14 días sin tarjeta.",
  applicationName: "CertiObra",
  authors: [{ name: "CertiObra", url: siteUrl }],
  generator: "Next.js",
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
  openGraph: {
    title: "CertiObra | Presupuestos, partes y gastos de obra desde el móvil",
    description:
      "Presupuestos que el cliente acepta con un enlace, partes con foto y firma, horas y gastos en un solo sitio.",
    url: siteUrl,
    siteName: "CertiObra",
    locale: "es_ES",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CertiObra | Tus obras desde el móvil",
    description:
      "Presupuestos, partes con foto y firma, horas y gastos. 14 días gratis, sin tarjeta.",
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
    icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

const jsonLdOrganization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "CertiObra",
  alternateName: "CertiObra Software",
  url: siteUrl,
  logo: `${siteUrl}/icon-512.png`,
  description:
    "Programa para llevar obras y reformas desde el móvil, para empresas de reformas y constructoras en España.",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer service",
    email: "contacto@certiobra.es",
    availableLanguage: ["Spanish"],
  },
};

const jsonLdSoftwareApp = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "CertiObra",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Presupuestos, partes diarios, horas, gastos e incidencias de obras y reformas.",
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
    "Presupuestos que el cliente acepta desde un enlace",
    "Partes diarios con foto y firma, también sin cobertura",
    "Horas y accesos del equipo",
    "Gastos comparados con el presupuesto",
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
    <html lang="es" className={geistSans.variable} suppressHydrationWarning>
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
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
