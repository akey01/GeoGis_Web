'use client';

import React, { useState } from 'react';
import { ChevronDown, Smartphone } from 'lucide-react';
import GeoGisLogo from '@/src/components/ui/GeoGisLogo';
import { getDesktopAuthUrl, PUBLIC_CONFIG } from '@/src/config/env';
import { cn } from '@/src/lib/utils';

const STANDARDS = [
  'IGVSB',
  'SUNAC',
  'SAREN',
  'PATVEN-98 (10P)',
  'SIRGAS / ETRS89 / NAD83',
  'UTM Global N/S',
  'ISO A3 CTB',
  'CivilCAD P,E,N,Z,D',
  'GeoJSON',
  'GML',
];

const FAQS = [
  {
    q: '¿Qué precisión tiene la transformación de datums antiguos al marco legal?',
    a: 'GeoCerm6 aplica parámetros geodésicos oficiales de cada país: en Venezuela utiliza PATVEN-98 (Molodensky-Badekas de 10 parámetros con pivote La Canoa), Bursa-Wolf 7P IGVSB, Loma Quintana 1911 y SAD69 hacia SIRGAS-REGVEN; y a nivel internacional cubre IGAC, IGM, IGN, IBGE, INEGI, DGC España (ETRS89) y NGS (NAD83) con auditoría de invariancia métrica.',
  },
  {
    q: '¿Funciona sin conexión a internet en campo?',
    a: 'Sí. El cliente GeoCerm6 Android APK guarda proyectos locales y permite ejecutar replanteo AR con cámara y sensores ENU en campo sin cobertura, sincronizando luego con GeoCerm6 Desktop y Supabase.',
  },
  {
    q: '¿Puedo probar el software antes de contratar un plan?',
    a: 'Sí. Al registrarte obtienes 14 días gratis del Plan Profesional con Proyecto Demo UTM 19N incluido, o puedes probar arriba el motor OpenLayers con cartografía satelital y vista previa vectorial en PDF.',
  },
  {
    q: '¿Pueden adaptar GeoCerm6 con el logotipo y plantillas DXF de mi empresa o alcaldía?',
    a: 'Sí. Los planes Profesional y Corporativo permiten subir tu logotipo propio en planos DXF, memorias DOCX y reportes, y en Corporativo diseñamos cajetines y formatos institucionales oficiales con doble logotipo.',
  },
];

export default function StandardsFaqFooter() {
  const [openIdx, setOpenIdx] = useState<number>(0);

  return (
    <>
      {/* Franja de estándares y formatos compatibles */}
      <section className="bg-[#08101A] py-10 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-slate-400 mb-5">
            Estándares y Formatos Compatibles
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {STANDARDS.map((item) => (
              <span
                key={item}
                className="px-3.5 py-1.5 rounded-lg bg-[#0F1B2B] border border-slate-800 font-mono-tabular text-xs font-bold text-slate-200"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Preguntas Frecuentes */}
      <section className="bg-[#0B131E] py-20 border-b border-slate-800/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-extrabold text-white text-center mb-10">
            Preguntas Frecuentes
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl bg-[#0F1B2B] border border-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold text-white">{item.q}</span>
                    <ChevronDown
                      className={cn(
                        'w-4 h-4 text-emerald-400 shrink-0 transition-transform',
                        isOpen ? 'rotate-180' : '',
                      )}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="bg-blueprint-dark py-20 border-b border-slate-800/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
            Empieza a entregar planos sin errores hoy
          </h2>
          <p className="mt-3 text-base text-slate-300">
            Activa la versión evaluativa en el navegador, descarga la app Android o agenda una
            implementación personalizada.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href={getDesktopAuthUrl('trial')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#061017] text-sm font-extrabold transition-colors"
            >
              Probar gratis 14 días
            </a>
            <a
              href={getDesktopAuthUrl('login')}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3.5 rounded-xl border border-slate-700 hover:border-emerald-400/60 text-white text-sm font-bold transition-colors"
            >
              Iniciar Sesión
            </a>
            <a
              href={PUBLIC_CONFIG.apkDownloadUrl}
              className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-xl border border-slate-700 hover:border-teal-400/60 text-teal-200 text-sm font-bold transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              Descargar APK
            </a>
          </div>
        </div>
      </section>

      {/* Footer Técnico */}
      <footer className="bg-[#070D15] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <GeoGisLogo variant="compact" />
            <span className="text-xs text-slate-400">
              © {new Date().getFullYear()} GeoCerm6 by PCRM C.A. Ingeniería Geodésica y Catastral — Estándares IGVSB / SIRGAS-REGVEN / EPSG:2201-2203.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <a href="#el-problema" className="hover:text-emerald-400">El Problema</a>
            <a href="#la-solucion" className="hover:text-emerald-400">La Solución</a>
            <a href="#calculadora-roi" className="hover:text-emerald-400">Calcula tu Ahorro</a>
            <a href="#precios" className="hover:text-emerald-400">Precios</a>
            <a href="#a-medida" className="hover:text-emerald-400">A Medida</a>
          </div>
        </div>
      </footer>
    </>
  );
}
