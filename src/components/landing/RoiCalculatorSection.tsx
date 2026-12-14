'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';

interface RoiCalculatorSectionProps {
  onSelectRoiSummary?: (summary: string) => void;
}

export default function RoiCalculatorSection({ onSelectRoiSummary }: RoiCalculatorSectionProps) {
  const [surveysPerMonth, setSurveysPerMonth] = useState(12);
  const [hoursPerSurvey, setHoursPerSurvey] = useState(6);
  const [hourlyRateUsd, setHourlyRateUsd] = useState(15);

  const calc = useMemo(() => {
    const manualHours = surveysPerMonth * hoursPerSurvey;
    const savedHours = Math.round(manualHours * 0.8);
    const savedUsdMonth = Math.round(savedHours * hourlyRateUsd);
    const savedUsdYear = savedUsdMonth * 12;
    return { manualHours, savedHours, savedUsdMonth, savedUsdYear };
  }, [surveysPerMonth, hoursPerSurvey, hourlyRateUsd]);

  const handleApplyRoi = () => {
    const summary = `Ahorro estimado: ${calc.savedHours} h/mes (${calc.savedUsdMonth} USD/mes) con ${surveysPerMonth} levantamientos/mes.`;
    onSelectRoiSummary?.(summary);
    const target = document.getElementById('a-medida');
    target?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="calculadora-roi" className="bg-blueprint-light py-20 text-[#0B131E] border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-emerald-700">
            Calculadora de ROI
          </span>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B131E]">
            Calcula tu ahorro mensual con GeoCerm6
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Ajusta los parámetros de tu operación actual para estimar las horas de gabinete y el
            presupuesto que recuperas cada mes.
          </p>
        </div>

        <div className="mt-10 rounded-2xl bg-white border border-slate-200 shadow-lg p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Sliders */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <div className="flex items-center justify-between text-sm font-bold text-[#0B131E] mb-2">
                <label htmlFor="roi-surveys">Levantamientos por mes</label>
                <span className="font-mono-tabular text-base text-emerald-700">{surveysPerMonth}</span>
              </div>
              <input
                id="roi-surveys"
                type="range"
                min={2}
                max={60}
                value={surveysPerMonth}
                onChange={(e) => setSurveysPerMonth(Number(e.target.value))}
                className="geogis-slider w-full"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-400 mt-1">
                <span>2 / mes</span>
                <span>30 / mes</span>
                <span>60 / mes</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm font-bold text-[#0B131E] mb-2">
                <label htmlFor="roi-hours">Horas de gabinete por levantamiento</label>
                <span className="font-mono-tabular text-base text-emerald-700">{hoursPerSurvey} h</span>
              </div>
              <input
                id="roi-hours"
                type="range"
                min={1}
                max={20}
                value={hoursPerSurvey}
                onChange={(e) => setHoursPerSurvey(Number(e.target.value))}
                className="geogis-slider w-full"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-400 mt-1">
                <span>1 h</span>
                <span>10 h</span>
                <span>20 h</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm font-bold text-[#0B131E] mb-2">
                <label htmlFor="roi-rate">Costo por hora profesional (USD)</label>
                <span className="font-mono-tabular text-base text-emerald-700">${hourlyRateUsd} USD</span>
              </div>
              <input
                id="roi-rate"
                type="range"
                min={5}
                max={60}
                step={1}
                value={hourlyRateUsd}
                onChange={(e) => setHourlyRateUsd(Number(e.target.value))}
                className="geogis-slider w-full"
              />
              <div className="flex justify-between text-[11px] font-mono-tabular text-slate-400 mt-1">
                <span>$5</span>
                <span>$30</span>
                <span>$60</span>
              </div>
            </div>
          </div>

          {/* Resultado */}
          <div className="lg:col-span-5 rounded-2xl bg-[#0B131E] border border-emerald-500/40 p-6 sm:p-7 text-white">
            <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-[#10B981]">
              Ahorro Estimado (80% menos gabinete)
            </span>
            <p className="font-display mt-3 text-2xl sm:text-3xl font-extrabold text-white leading-tight font-mono-tabular">
              Ahorras {calc.savedHours} horas/mes · {calc.savedUsdMonth.toLocaleString('es-VE')} USD/mes
            </p>
            <p className="mt-2 text-xs font-mono-tabular text-slate-300">
              Proyección anual recuperada:{' '}
              <span className="text-emerald-300 font-bold">
                ${calc.savedUsdYear.toLocaleString('es-VE')} USD/año
              </span>
            </p>

            <button
              type="button"
              onClick={handleApplyRoi}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-400 text-[#061017] text-sm font-extrabold transition-colors cursor-pointer"
            >
              Quiero este ahorro
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
