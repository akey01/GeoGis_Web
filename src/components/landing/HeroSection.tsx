'use client';

import React from 'react';
import { ArrowRight, PlayCircle, Smartphone } from 'lucide-react';
import LiveGeodesyPreview from '@/src/components/landing/LiveGeodesyPreview';
import { getDesktopAuthUrl, PUBLIC_CONFIG } from '@/src/config/env';

export default function HeroSection() {
  return (
    <section id="top" className="bg-blueprint-dark pt-14 pb-20 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-emerald-300 mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          GeoCerm6 by PCRM C.A. · Plataforma SaaS Geodésica y Catastral
        </div>

        <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1]">
          Deja de perder días corrigiendo coordenadas.{' '}
          <span className="text-[#10B981]">Entrega planos aprobados el mismo día.</span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
          Software geodésico diseñado para topógrafos, firmas de ingeniería y oficinas de catastro
          municipal en Venezuela y el mundo. Conversión oficial desde datums históricos (PSAD56,
          Bogotá 75, ED50, SAD69, NAD27) hacia el marco catastral legal vigente (SIRGAS-REGVEN,
          MAGNA-SIRGAS, ETRS89, NAD83, ITRF) con precisión submilimétrica y auditoría QA/QC.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href={getDesktopAuthUrl('trial')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#061017] text-sm font-extrabold transition-colors shadow-lg shadow-emerald-500/20"
          >
            Probar gratis 14 días
            <ArrowRight className="w-4 h-4" />
          </a>

          <a
            href={getDesktopAuthUrl('login')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F1B2B] hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-bold transition-colors"
          >
            Iniciar Sesión
          </a>

          <a
            href="#la-solucion"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 text-sm font-bold transition-colors"
          >
            <PlayCircle className="w-4 h-4 text-emerald-400" />
            Ver cómo funciona
          </a>

          <a
            href={PUBLIC_CONFIG.apkDownloadUrl}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-700 hover:border-teal-400/50 text-slate-300 hover:text-teal-200 text-xs font-mono-tabular font-bold transition-colors"
          >
            <Smartphone className="w-4 h-4 text-teal-400" />
            Descargar APK Android
          </a>
        </div>

        {/* Vista interactiva conectada al motor geodésico y exportadores */}
        <div className="mt-12">
          <LiveGeodesyPreview />
        </div>
      </div>
    </section>
  );
}
