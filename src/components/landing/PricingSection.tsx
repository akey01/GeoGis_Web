'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { DEMO_TIER_NOTE, RBAC_PLANS, SAAS_COMPARISON_ROWS } from '@/src/lib/rbac-catalog';
import { getDesktopAuthUrl } from '@/src/config/env';
import { cn } from '@/src/lib/utils';

interface PricingSectionProps {
  onSelectPlan?: (planName: string) => void;
}

export default function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');

  const handleChooseQuotePlan = (planName: string) => {
    onSelectPlan?.(`${planName} (${billing === 'annual' ? 'Anual' : 'Mensual'})`);
    document.getElementById('a-medida')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="precios" className="bg-[#0B131E] py-20 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-[#10B981]">
            Planes SaaS GeoCerm6 by PCRM C.A.
          </span>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Escala con tu marca y tus formatos oficiales
          </h2>

          {/* Toggle Mensual / Anual */}
          <div className="mt-6 inline-flex items-center p-1 rounded-xl bg-[#0F1B2B] border border-slate-700/80">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={cn(
                'px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer',
                billing === 'monthly' ? 'bg-[#10B981] text-[#061017]' : 'text-slate-300 hover:text-white',
              )}
            >
              Mensual
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={cn(
                'px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer',
                billing === 'annual' ? 'bg-[#10B981] text-[#061017]' : 'text-slate-300 hover:text-white',
              )}
            >
              Anual (2 meses gratis)
            </button>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {RBAC_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                'relative rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-all',
                plan.popular
                  ? 'bg-[#101E2E] border-2 border-[#10B981] shadow-2xl shadow-emerald-950/30'
                  : 'bg-[#0F1B2B] border border-slate-800 hover:border-slate-700',
              )}
            >
              {plan.badge && (
                <span className="absolute -top-3 right-6 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#10B981] text-[#061017] font-mono-tabular text-[10px] font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  {plan.badge}
                </span>
              )}

              <div>
                <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-slate-400">
                  {plan.name}
                </span>
                <p className="font-display mt-2 text-2xl sm:text-3xl font-extrabold text-white">
                  {billing === 'annual' ? plan.annualLabel : plan.monthlyLabel}
                </p>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed min-h-[38px]">
                  {plan.subtitle}
                </p>

                <ul className="mt-6 space-y-3 border-t border-slate-800 pt-5">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-200">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.ctaType === 'trial' ? (
                <a
                  href={getDesktopAuthUrl('trial')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'mt-7 w-full py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-1.5',
                    plan.popular
                      ? 'bg-[#10B981] hover:bg-emerald-400 text-[#061017]'
                      : 'bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white',
                  )}
                >
                  <span>{plan.ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleChooseQuotePlan(plan.name)}
                  className="mt-7 w-full py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer bg-slate-900 hover:bg-slate-800 border border-teal-500/40 text-teal-200"
                >
                  {plan.ctaLabel}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Tabla comparativa SaaS */}
        <div className="mt-14 rounded-2xl border border-slate-800 bg-[#0F1B2B]/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-800 bg-[#08121b] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Comparativa detallada de capacidades SaaS
              </h3>
              <p className="text-xs text-slate-400">
                Incluye marca propia White-Label y formatos institucionales oficiales en entregables DXF, DOCX y Excel.
              </p>
            </div>
            <span className="text-[11px] font-mono-tabular text-[#10B981] font-bold">
              Cero vendor lock-in · Exportación ZIP portable
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0B131E] text-slate-400 uppercase font-mono-tabular text-[11px]">
                  <th className="py-3 px-4 font-bold">Capacidad</th>
                  <th className="py-3 px-4 font-bold">Personal ($19/m)</th>
                  <th className="py-3 px-4 font-bold text-[#10B981]">Profesional ($49/m)</th>
                  <th className="py-3 px-4 font-bold text-cyan-300">Corporativo ($129/m)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {SAAS_COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.feature}
                    className={cn(
                      'transition-colors hover:bg-slate-900/50',
                      row.highlight ? 'bg-teal-950/20' : '',
                    )}
                  >
                    <td className="py-3 px-4 font-semibold text-slate-200">{row.feature}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono-tabular">{row.personal}</td>
                    <td className="py-3 px-4 text-emerald-300 font-semibold font-mono-tabular">
                      {row.profesional}
                    </td>
                    <td className="py-3 px-4 text-cyan-300 font-semibold font-mono-tabular">
                      {row.corporativo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Nota Trial 14 días */}
        <div className="mt-8 text-center">
          <p className="text-xs sm:text-sm text-slate-300">
            * {DEMO_TIER_NOTE.summary}{' '}
            <a
              href={getDesktopAuthUrl('trial')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#10B981] hover:text-emerald-300 font-bold underline underline-offset-4 ml-1"
            >
              Activar prueba gratuita de 14 días →
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
