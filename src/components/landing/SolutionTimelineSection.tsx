'use client';

import React, { useState } from 'react';
import { CheckCircle2, FileCode2, ScanLine } from 'lucide-react';
import { cn } from '@/src/lib/utils';

const STEPS = [
  {
    num: '01',
    tag: 'IMPORTA',
    icon: ScanLine,
    title: 'Captura desde cualquier fuente',
    desc: 'Carga archivos CSV, DXF de estación total o GNSS, o digitaliza planos y edictos antiguos con nuestro Escáner IA multiparcela directamente desde una imagen o PDF.',
  },
  {
    num: '02',
    tag: 'TRANSFORMA Y AUDITA',
    icon: CheckCircle2,
    title: 'Precisión geodésica y QA/QC',
    desc: 'Reproyecta desde datums antiguos al marco catastral oficial vigente en Venezuela (SIRGAS-REGVEN con PATVEN-98 10P, Helmert 7P y SAD69) y en 11 países más, verificando cabida legal y solapamientos.',
  },
  {
    num: '03',
    tag: 'ENTREGA',
    icon: FileCode2,
    title: 'Listo para AutoCAD y Catastro',
    desc: 'Descarga planos DXF vectoriales, puntos CivilCAD (P,E,N,Z,D), láminas PDF formato A3 con cuadro de coordenadas y archivos GeoJSON / GML listos para SIG.',
  },
];

const GALLERY_PREVIEWS = [
  {
    id: 'badekas',
    label: 'Visor OpenLayers + Badekas 10P',
    src: '/assets/screenshots/02-web-dashboard-badekas.png',
    caption: 'Dashboard Web con visor satelital OpenLayers 10 GPU y transformación PATVEN-98 en tiempo real.',
  },
  {
    id: 'parcelas',
    label: 'Control Multiparcela y Catastro',
    src: '/assets/screenshots/04-web-parcelas-proyectos.png',
    caption: 'Gestión unificada de proyectos prediales, cálculo de áreas Shoelace, rumbos geodésicos e invariancia métrica.',
  },
  {
    id: 'mobile',
    label: 'App Android + Replanteo AR ENU',
    src: '/assets/screenshots/05-mobile-map-view.png',
    caption: 'Cliente móvil Android offline con cámara, brújula magnetométrica y vectores ENU para campo.',
  },
];

export default function SolutionTimelineSection() {
  const [activeShot, setActiveShot] = useState(GALLERY_PREVIEWS[0]);

  return (
    <section id="la-solucion" className="bg-[#0B131E] py-20 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-[#10B981]">
            La Solución en 3 Pasos
          </span>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Del campo al plano aprobado en minutos
          </h2>
          <p className="mt-3 text-base text-slate-300">
            Un flujo lineal diseñado para eliminar la fricción entre el levantamiento topográfico y la entrega técnica.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {STEPS.map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.num}
                className="rounded-2xl bg-[#0F1B2B] border border-slate-800 p-6 hover:border-emerald-500/40 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-extrabold text-[#10B981] tracking-wider">
                    {st.num} / {st.tag}
                  </span>
                  <Icon className="w-4 h-4 text-slate-400" />
                </div>
                <h3 className="font-display mt-4 text-lg font-bold text-white">{st.title}</h3>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{st.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Vista interactiva con capturas reales en producción */}
        <div className="mt-12 rounded-2xl border border-slate-800 bg-[#08101A] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap gap-2">
              {GALLERY_PREVIEWS.map((shot) => (
                <button
                  key={shot.id}
                  type="button"
                  onClick={() => setActiveShot(shot)}
                  className={cn(
                    'px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer border',
                    activeShot.id === shot.id
                      ? 'bg-[#10B981] text-[#061017] border-emerald-400'
                      : 'bg-[#0F1B2B] text-slate-300 border-slate-700 hover:border-slate-500',
                  )}
                >
                  {shot.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-mono-tabular text-slate-400">{activeShot.caption}</span>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-800 bg-black/50 flex items-center justify-center max-h-[440px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeShot.src}
              alt={activeShot.label}
              className="w-full h-full max-h-[440px] object-contain"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
