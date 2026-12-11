'use client';

import React, { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { DEMO_TIER_NOTE, RBAC_PLANS } from '@/src/lib/rbac-catalog';
import { getDesktopAuthUrl } from '@/src/config/env';
import { cn } from '@/src/lib/utils';

interface PricingSectionProps {
  onSelectPlan?: (planName: string) => void;
}

export default function PricingSection({ onSelectPlan }: PricingSectionProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');

  const handleChoosePlan = (planName: string) => {
    onSelectPlan?.(`${planName} (${billing === 'annual' ? 'Anual' : 'Mensual'})`);
    document.getElementById('a-medida')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="precios" className="bg-[#0B131E] py-20 border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-[#10B981]">
            Planes y Licenciamiento RBAC
          </span>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Escala según tu volumen de levantamientos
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

              <button
                type="button"
                onClick={() => handleChoosePlan(plan.name)}
                className={cn(
                  'mt-7 w-full py-3 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer',
                  plan.popular
                    ? 'bg-[#10B981] hover:bg-emerald-400 text-[#061017]'
                    : 'bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white',
                )}
              >
                {plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>

        {/* Nota Demo Gratuita */}
        <div className="mt-8 text-center">
          <p className="text-xs sm:text-sm text-slate-300">
            * {DEMO_TIER_NOTE.summary}{' '}
            <a
              href={getDesktopAuthUrl('demo')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#10B981] hover:text-emerald-300 font-bold underline underline-offset-4 ml-1"
            >
              Activar Demo Web ahora →
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
