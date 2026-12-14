import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GeoCerm6 by PCRM C.A. — Plataforma SaaS de Ingeniería Geodésica y Catastral',
  description:
    'Plataforma SaaS geodésica y catastral desarrollada por PCRM C.A.: conversión oficial desde datums históricos hacia SIRGAS-REGVEN, MAGNA-SIRGAS, ETRS89, NAD83 e ITRF, visor OpenLayers con GeoTIFF, replanteo AR ENU y planos ISO A3 con marca empresarial y formatos institucionales.',
  icons: {
    icon: '/images/akeygis6-isotipo.png',
    apple: '/images/akeygis6-isotipo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}
