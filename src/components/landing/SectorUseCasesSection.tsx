'use client';

import React, { useState } from 'react';
import { cn } from '@/src/lib/utils';

const SECTORS = [
  {
    id: 'topografo',
    tab: 'Topógrafo Independiente',
    headline: 'Entrega levantamientos el mismo día sin trasnochos en AutoCAD',
    body: 'Pasa de entregar planos en 3 días a cerrar el expediente completo el mismo día del levantamiento. Importa tus puntos GNSS, transforma al datum municipal legal con PATVEN-98 o Bursa-Wolf 7P y exporta la lámina A3 lista para firmar.',
    badges: ['PATVEN-98 10P + 7P', 'Planos ISO A3 / DXF', 'App Android Replanteo AR'],
    quote:
      'Antes tardaba dos noches cuadrando coordenadas PSAD56 a REGVEN y armando el cuadro de linderos. Con GeoCerm6 lo resuelvo en 20 minutos antes de salir de la obra.',
    author: 'ING. CARLOS MENDOZA — TOPÓGRAFO INDEPENDIENTE, CARABOBO',
  },
  {
    id: 'firma',
    tab: 'Firma de Ingeniería',
    headline: 'Auditoría QA/QC multiproyecto y control de equipo en campo',
    body: 'Centraliza levantamientos de múltiples frentes en Supabase, valida solapamientos antes de emitir planos y utiliza el Escáner IA multiparcela para digitalizar edictos y escrituras antiguas sin errores de tipeo.',
    badges: ['Escáner IA Multiparcela', 'Análisis de Solapamientos', 'Device Binding por Usuario'],
    quote:
      'El detector de sentido antihorario, inversión Este/Norte y el reporte de invariancia métrica eliminaron por completo nuestras devoluciones técnicas en revisión.',
    author: 'DIRECCIÓN TÉCNICA — CONSULTORA GEOMÁTICA OCCIDENTE',
  },
  {
    id: 'constructora',
    tab: 'Constructora',
    headline: 'Del replanteo de linderos en obra a entregables CivilCAD y GIS',
    body: 'Conecta a los ingenieros residentes en obra con GeoCerm6 Android para replanteo por cámara y sensores ENU, mientras oficina técnica consolida polígonos, movimiento de parcelas y entregables DXF.',
    badges: ['Replanteo AR Cámara/ENU', 'CivilCAD P,E,N,Z,D', 'GeoJSON y KMZ'],
    quote:
      'Poder revisar desde oficina exactamente el mismo polígono que la cuadrilla está replanteando en campo redujo retrabajos desde la primera semana.',
    author: 'GERENCIA DE PROYECTOS — DESARROLLOS URBANOS FALCÓN',
  },
  {
    id: 'alcaldia',
    tab: 'Alcaldía / Catastro',
    headline: 'Expedientes de aclaratoria, códigos SUNAC y control normado',
    body: 'Homologa levantamientos privados a SIRGAS-REGVEN oficial bajo calibraciones locales de cada parroquia, verifica cabidas y traslapes catastrales con códigos SUNAC de 20 dígitos y audita usuarios por rol.',
    badges: ['Código SUNAC 20 dígitos', 'Aclaratorias SAREN / Sindicatura', 'RBAC + Panel Admin'],
    quote:
      'Digitalizar carruseles completos de edictos y cruzar cada lote contra las parcelas existentes nos dio trazabilidad inmediata para catastro y sindicatura.',
    author: 'COORDINACIÓN CATASTRAL — PROYECTO MUNICIPAL PILOTO',
  },
];

export default function SectorUseCasesSection() {
  const [activeId, setActiveId] = useState(SECTORS[0].id);
  const current = SECTORS.find((s) => s.id === activeId) || SECTORS[0];

  return (
    <section className="bg-blueprint-light pb-20 pt-10 text-[#0B131E] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2 border-b border-slate-300 pb-3">
          {SECTORS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveId(sec.id)}
              className={cn(
                'px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer',
                activeId === sec.id
                  ? 'bg-[#0B131E] text-white border-b-2 border-[#10B981]'
                  : 'text-slate-600 hover:text-[#0B131E] hover:bg-slate-200/70',
              )}
            >
              {sec.tab}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B131E]">
              {current.headline}
            </h3>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">{current.body}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {current.badges.map((badge) => (
                <span
                  key={badge}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-mono-tabular text-xs font-bold text-[#0B131E]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#0B131E] border border-slate-800 p-6 sm:p-7 text-white shadow-xl">
            <span className="font-display text-3xl font-black text-[#10B981] leading-none block">
              &ldquo;
            </span>
            <p className="mt-2 text-sm sm:text-base text-slate-200 italic leading-relaxed">
              &ldquo;{current.quote}&rdquo;
            </p>
            <p className="mt-4 pt-4 border-t border-slate-800 font-mono-tabular text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              — {current.author}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
