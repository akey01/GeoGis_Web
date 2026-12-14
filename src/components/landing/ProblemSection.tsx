import React from 'react';
import { AlertTriangle, Check, Compass, FileWarning, PenTool, X } from 'lucide-react';

const PAIN_CARDS = [
  {
    icon: AlertTriangle,
    accent: 'text-amber-600 bg-amber-50 border-amber-200',
    title: 'Conversiones manuales PSAD56/REGVEN con errores de metros',
    desc: 'Usar hojas de cálculo genéricas o parámetros sin punto pivote La Canoa desplaza linderos completos más de 100 metros fuera de su ubicación real.',
  },
  {
    icon: FileWarning,
    accent: 'text-rose-600 bg-rose-50 border-rose-200',
    title: 'Planos rechazados por cabida o linderos',
    desc: 'Diferencias entre el área de escritura y el levantamiento físico, sentido antihorario o traslapes sin auditoría generan devoluciones en Catastro Municipal y SAREN.',
  },
  {
    icon: PenTool,
    accent: 'text-rose-600 bg-rose-50 border-rose-200',
    title: 'Horas redibujando en AutoCAD',
    desc: 'Transcribir coordenadas manualmente desde planos escaneados, armar cuadros de rumbo y distancia y maquetar láminas A3 consume jornadas enteras.',
  },
];

const WITHOUT_LIST = [
  'Hojas de Excel propensas a errores de fórmula',
  'Conversión manual sin parámetros oficiales (10P / 7P) del país',
  'Hasta 3 días de gabinete por cada levantamiento',
  'Alto riesgo de rechazo por cabida en Catastro y Registro',
];

const WITH_LIST = [
  'Motor oficial PATVEN-98 (10P), Bursa-Wolf 7P y Molodensky 3P multipaís',
  'Auditoría QA/QC automática de cabida y solapamientos',
  'Láminas PDF A3 monocromáticas, DXF y CivilCAD listos para gabinete',
  'App Android con Replanteo AR (cámara y sensores ENU)',
];

export default function ProblemSection() {
  return (
    <section id="el-problema" className="bg-blueprint-light py-20 text-[#0B131E] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-emerald-700">
            El Problema Actual
          </span>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B131E]">
            El flujo tradicional de gabinete te cuesta tiempo, dinero y aprobaciones.
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Cada error de datum o discrepancia de cabida retrasa semanas los trámites ante
            alcaldías, SUNAC y registros inmobiliarios.
          </p>
        </div>

        {/* 3 Tarjetas de dolor */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {PAIN_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#0B131E] leading-snug">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Comparativa Antes / Después */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-slate-100 border border-slate-300/80 p-6 sm:p-7">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-300/70">
              <h3 className="font-display text-lg font-bold text-slate-700">Sin AkeyGIS6</h3>
              <span className="px-2.5 py-0.5 rounded bg-slate-200 text-slate-600 font-mono-tabular text-[11px] font-bold uppercase">
                Flujo Manual
              </span>
            </div>
            <ul className="mt-5 space-y-3.5">
              {WITHOUT_LIST.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-600">
                  <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span className="line-through decoration-slate-400/70">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-[#0B131E] border border-emerald-500/40 p-6 sm:p-7 text-white shadow-xl shadow-emerald-950/15">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#10B981]" />
                <h3 className="font-display text-lg font-bold text-white">Con AkeyGIS6</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-mono-tabular text-[11px] font-bold uppercase">
                Flujo Automatizado
              </span>
            </div>
            <ul className="mt-5 space-y-3.5">
              {WITH_LIST.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-200">
                  <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
