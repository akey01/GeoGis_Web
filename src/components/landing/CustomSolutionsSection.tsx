'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, ExternalLink, Loader2, Send } from 'lucide-react';

interface CustomSolutionsSectionProps {
  selectedPlan?: string;
  roiSummary?: string;
}

const CUSTOM_STEPS = [
  {
    num: '01',
    title: 'Diagnóstico',
    desc: 'Evaluamos tus formatos de entrada, equipos GNSS, plantillas CAD y requisitos de entrega ante catastro o registro.',
  },
  {
    num: '02',
    title: 'Propuesta',
    desc: 'Definimos alcance, tipo de licenciamiento o despliegue dedicado, integraciones y cronograma de entrega.',
  },
  {
    num: '03',
    title: 'Configuración y normativa local',
    desc: 'Ajustamos plantillas DXF/PDF A3 con tu cajetín y logotipo, marcos geodésicos nacionales oficiales y reglas QA/QC.',
  },
  {
    num: '04',
    title: 'Capacitación y soporte',
    desc: 'Entrenamiento práctico para tu equipo de campo y gabinete más soporte técnico continuo.',
  },
];

const CLIENT_TYPES = [
  'Topógrafo Independiente',
  'Firma de Ingeniería',
  'Constructora',
  'Alcaldía / Catastro',
] as const;

export default function CustomSolutionsSection({
  selectedPlan,
  roiSummary,
}: CustomSolutionsSectionProps) {
  const [nombre, setNombre] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [tipoCliente, setTipoCliente] = useState<(typeof CLIENT_TYPES)[number]>('Topógrafo Independiente');
  const [necesidad, setNecesidad] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    ticketId: string;
    summaryText: string;
    whatsappUrl: string | null;
    mailtoUrl: string | null;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (selectedPlan && !necesidad.includes(selectedPlan)) {
      setNecesidad((prev) =>
        prev.trim()
          ? `${prev.trim()}\nPlan de interés: ${selectedPlan}`
          : `Interesado en plan: ${selectedPlan}. `,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlan]);

  useEffect(() => {
    if (roiSummary && !necesidad.includes(roiSummary)) {
      setNecesidad((prev) =>
        prev.trim() ? `${prev.trim()}\n${roiSummary}` : `${roiSummary}\nDeseo agendar una demo.`,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roiSummary]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSubmittedResult(null);

    try {
      const res = await fetch('/api/geogis/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          empresa,
          tipoCliente,
          necesidad,
          whatsapp,
          planInteres: selectedPlan || undefined,
          roiResumen: roiSummary || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Revisa los campos del formulario.');
      }
      setSubmittedResult({
        ticketId: data.ticketId,
        summaryText: data.summaryText,
        whatsappUrl: data.whatsappUrl ?? null,
        mailtoUrl: data.mailtoUrl ?? null,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Error procesando solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = () => {
    if (!submittedResult) return;
    void navigator.clipboard.writeText(submittedResult.summaryText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <section id="a-medida" className="bg-blueprint-light py-20 text-[#0B131E] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Columna izquierda: 4 pasos de implementación a medida */}
        <div className="lg:col-span-6">
          <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-widest text-emerald-700">
            Implementación a Medida
          </span>
          <h2 className="font-display mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B131E]">
            ¿Necesitas algo a medida?
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Adaptamos GeoCerm6 by PCRM C.A. a las ordenanzas de tu municipio, plantillas de planos,
            marca blanca, marcos geodésicos oficiales de tu país o flujos internos de tu firma o
            constructora.
          </p>

          <div className="mt-8 space-y-4">
            {CUSTOM_STEPS.map((st) => (
              <div
                key={st.num}
                className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-tabular text-xs font-extrabold text-emerald-700">
                    {st.num}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#0B131E]">{st.title}</h3>
                </div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Columna derecha: Formulario "Solicitar Propuesta" */}
        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 shadow-lg p-6 sm:p-8">
          <h3 className="font-display text-xl font-extrabold text-[#0B131E]">
            Solicitar Propuesta o Demo Personalizada
          </h3>
          {(selectedPlan || roiSummary) && (
            <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900 font-medium">
              {selectedPlan && <p>Plan seleccionado: <strong>{selectedPlan}</strong></p>}
              {roiSummary && <p>{roiSummary}</p>}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block space-y-1">
              <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-slate-600">
                Nombre Completo
              </span>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Ing. María Rodríguez"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#10B981] px-3.5 py-2.5 text-sm text-[#0B131E] outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-slate-600">
                Empresa / Firma / Institución
              </span>
              <input
                type="text"
                required
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                placeholder="Ej. Topografía Los Andes C.A. o Dirección de Catastro"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#10B981] px-3.5 py-2.5 text-sm text-[#0B131E] outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-slate-600">
                Tipo de Cliente
              </span>
              <select
                value={tipoCliente}
                onChange={(e) => setTipoCliente(e.target.value as (typeof CLIENT_TYPES)[number])}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#10B981] px-3.5 py-2.5 text-sm text-[#0B131E] outline-none"
              >
                {CLIENT_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-slate-600">
                Necesidad Principal
              </span>
              <textarea
                rows={4}
                required
                value={necesidad}
                onChange={(e) => setNecesidad(e.target.value)}
                placeholder="Cuéntanos si buscas licencia lista, calibración por sector, plantillas DXF propias o sistema adaptado..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#10B981] px-3.5 py-2.5 text-sm text-[#0B131E] outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-slate-600">
                WhatsApp
              </span>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+58 412 000 0000"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#10B981] px-3.5 py-2.5 text-sm text-[#0B131E] font-mono-tabular outline-none"
              />
            </label>

            {errorMsg && (
              <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-semibold">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-[#061017] text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Solicitar Propuesta
            </button>
          </form>

          {submittedResult && (
            <div className="mt-5 rounded-xl bg-[#0B131E] border border-emerald-500/40 p-4 text-white space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Solicitud registrada · Ticket {submittedResult.ticketId}</span>
              </div>
              <pre className="p-3 rounded-lg bg-[#070E17] border border-slate-800 text-[11px] font-mono-tabular text-slate-200 whitespace-pre-wrap">
                {submittedResult.summaryText}
              </pre>
              <div className="flex flex-wrap gap-2">
                {submittedResult.whatsappUrl && (
                  <a
                    href={submittedResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#10B981] text-[#061017] text-xs font-extrabold"
                  >
                    Abrir en WhatsApp
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {submittedResult.mailtoUrl && (
                  <a
                    href={submittedResult.mailtoUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-slate-200 text-xs font-bold"
                  >
                    Enviar por Correo
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
                  {copied ? 'Copiado' : 'Copiar Resumen'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
