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
  title: 'GeoGIS6 — Ingeniería Geodésica y Catastral | PSAD56 ↔ REGVEN & AutoCAD DXF',
  description:
    'Deja de perder días corrigiendo coordenadas. Software geodésico y catastral para Venezuela: motor PATVEN-98 (10P) y RIGIDA02, zonas UTM 18N/19N/20N, visor OpenLayers, replanteo AR ENU y exportación directa a DXF, CivilCAD y PDF A3.',
  icons: {
    icon: '/images/geogis6-isotipo.png',
    apple: '/images/geogis6-isotipo.png',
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
