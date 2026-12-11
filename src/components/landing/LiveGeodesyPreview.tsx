'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeftRight, CheckCircle2, FileText, MapPin } from 'lucide-react';
import PdfProjectionPreviewModal from '@/src/components/landing/PdfProjectionPreviewModal';
import {
  CRS_BY_ZONE,
  GEODETIC_PRESETS,
  GeoEngine,
  type TransformDirection,
  type TransformMethod,
  type UtmZone,
} from '@/src/lib/geo-engine';

const OpenLayersGeodesyMap = dynamic(
  () => import('@/src/components/landing/OpenLayersGeodesyMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[390px] sm:h-[430px] rounded-xl bg-[#070E17] border border-slate-800 flex items-center justify-center text-xs font-mono-tabular text-slate-400">
        Cargando motor gráfico OpenLayers + PROJ4...
      </div>
    ),
  },
);

export default function LiveGeodesyPreview() {
  const [presetKey, setPresetKey] = useState<string>('al318');
  const [method, setMethod] = useState<TransformMethod>('badekas');
  const [direction, setDirection] = useState<TransformDirection>('canoa_regven');
  const [husoOverride, setHusoOverride] = useState<UtmZone | null>(null);
  const [showComparison, setShowComparison] = useState<boolean>(true);
  const [pdfModalOpen, setPdfModalOpen] = useState<boolean>(false);

  const preset = GEODETIC_PRESETS[presetKey] || GEODETIC_PRESETS.al318;
  const effectiveHuso = husoOverride ?? preset.huso;

  const batch = useMemo(() => {
    return GeoEngine.transformBatch(preset.sample, {
      huso: effectiveHuso,
      method,
      direction,
      deltaEste: preset.de,
      deltaNorte: preset.dn,
      cotaGeoidal: preset.cotaGeoidal,
    });
  }, [preset, effectiveHuso, method, direction]);

  const selectPreset = (key: string) => {
    setPresetKey(key);
    setHusoOverride(null);
  };

  return (
    <>
      <div className="rounded-2xl bg-[#0D1724] border border-slate-800/90 shadow-2xl overflow-hidden">
        {/* Barra de Estado y Presets Regionales */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800/80 bg-[#0A121C] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono-tabular text-xs font-bold text-slate-200 tracking-wide uppercase">
                MOTOR ESPACIAL REAL: {preset.nombre}
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 font-mono-tabular text-[11px] font-bold text-emerald-400">
                {batch.targetCrs} · {batch.huso}N
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono-tabular text-slate-400">Huso:</span>
              {([18, 19, 20] as UtmZone[]).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setHusoOverride(z)}
                  className={`px-2 py-0.5 rounded font-mono-tabular text-xs font-bold transition-colors ${
                    effectiveHuso === z
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {z}N
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {Object.values(GEODETIC_PRESETS).map((p) => {
                const active = p.id === presetKey;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300'
                        : 'bg-[#0F1B2B] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    {p.sectorTag}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMethod('badekas')}
                className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-bold transition-colors ${
                  method === 'badekas'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                }`}
              >
                PATVEN-98 (10P)
              </button>
              <button
                type="button"
                onClick={() => setMethod('rigida02')}
                className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-bold transition-colors ${
                  method === 'rigida02'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                }`}
              >
                RIGIDA02 (ΔE {preset.de} / ΔN {preset.dn})
              </button>
              <button
                type="button"
                onClick={() =>
                  setDirection((d) => (d === 'canoa_regven' ? 'regven_canoa' : 'canoa_regven'))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono-tabular font-bold bg-[#132236] border border-slate-700 text-cyan-300 hover:border-cyan-500/50 transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {direction === 'canoa_regven' ? 'PSAD56 → REGVEN' : 'REGVEN → PSAD56'}
              </button>
            </div>
          </div>
        </div>

        {/* Cuerpo Principal: Visor OpenLayers + Telemetria + Cuadro de Coordenadas */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Izquierda: Motor grafico OpenLayers real con etiquetado estilo DXF */}
          <div className="lg:col-span-7 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#08101A] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-tabular text-slate-400 uppercase tracking-wider">
                VISOR OPENLAYERS · POLIGONAL DXF ({batch.resultados.length} VÉRTICES)
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                QA/QC OK ({batch.maxDistDiffMm.toFixed(2)} mm)
              </span>
            </div>

            <OpenLayersGeodesyMap
              parcelName={preset.nombre}
              batch={batch}
              showComparison={showComparison}
              onToggleComparison={setShowComparison}
            />

            {/* Tarjetas de Metricas Realistas (Area, Perimetro, Desplazamiento ΔD, Escala k/γ) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-lg bg-[#0D1826] border border-slate-800 px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-slate-400">
                  Área Shoelace
                </div>
                <div className="font-mono-tabular text-sm font-bold text-emerald-400 mt-0.5">
                  {batch.stats.areaM2.toLocaleString('es-VE', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{' '}
                  m²
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1826] border border-slate-800 px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-slate-400">
                  Perímetro
                </div>
                <div className="font-mono-tabular text-sm font-bold text-white mt-0.5">
                  {batch.stats.perimeter.toFixed(2)} m
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1826] border border-slate-800 px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-amber-300/90">
                  Desplazamiento ΔD
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-amber-300 mt-0.5">
                  {batch.deltaPromedioM.toFixed(3)} m · {batch.azimutDesplazamientoDeg.toFixed(2)}°
                </div>
              </div>
              <div className="rounded-lg bg-[#0D1826] border border-slate-800 px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-slate-400">
                  Escala k / γ
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-cyan-300 mt-0.5">
                  {batch.projection.scaleFactorK.toFixed(6)} · {batch.projection.convergenceDms}
                </div>
              </div>
            </div>
          </div>

          {/* Derecha: Cuadro de Coordenadas + Unico Boton de Proyeccion PDF */}
          <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4 bg-[#0D1724]">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-xs font-mono-tabular font-bold uppercase tracking-wider text-slate-200">
                    TRANSFORMACIÓN {batch.sourceCrs} → {batch.targetCrs}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {CRS_BY_ZONE[effectiveHuso].region}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#08101A] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] font-mono-tabular uppercase text-slate-400">
                      <th className="py-2 px-2.5">Vért.</th>
                      <th className="py-2 px-2.5">
                        {direction === 'canoa_regven' ? 'PSAD56 (N / E)' : 'REGVEN (N / E)'}
                      </th>
                      <th className="py-2 px-2.5 text-emerald-400">
                        {direction === 'canoa_regven' ? 'REGVEN (N / E)' : 'PSAD56 (N / E)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono-tabular text-[11px]">
                    {batch.resultados.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-2 px-2.5 font-bold text-white">{v.id}</td>
                        <td className="py-2 px-2.5 text-slate-400">
                          {v.norteOrig.toFixed(3)} N / {v.esteOrig.toFixed(3)} E
                        </td>
                        <td className="py-2 px-2.5 text-emerald-300 font-semibold">
                          {v.norte.toFixed(3)} N / {v.este.toFixed(3)} E
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Resumen breve de linderos DXF */}
              <div className="mt-3 rounded-lg bg-[#09121D] border border-slate-800/80 p-2.5">
                <div className="text-[10px] font-mono-tabular uppercase text-slate-400 mb-1.5">
                  Etiquetado de Linderos (Rumbos y Distancias DXF)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 font-mono-tabular text-[10px] text-slate-300">
                  {batch.stats.legs.slice(0, 4).map((leg) => (
                    <div key={`${leg.from}-${leg.to}`} className="truncate">
                      <span className="text-cyan-300 font-bold">
                        {leg.from}→{leg.to}:
                      </span>{' '}
                      {leg.rumbo} ({leg.distancia.toFixed(2)} m)
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Unica Accion Permitida: Ver Resultado Grafico (PDF sin DXF/TXT/KML ni cajetin) */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Inspección vectorial de proyección geodésica</span>
                <span className="font-mono-tabular text-emerald-400 font-semibold">Solo Lectura PDF</span>
              </div>

              <button
                type="button"
                onClick={() => setPdfModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" />
                Ver Resultado Gráfico (PDF)
              </button>

              <p className="text-[10px] text-slate-500 leading-relaxed">
                Genera el plano vectorial de proyección sin cajetín de impresión ni descarga de
                archivos editables DXF, CivilCAD TXT o KML.
              </p>
            </div>
          </div>
        </div>
      </div>

      <PdfProjectionPreviewModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        parcelName={preset.nombre}
        huso={effectiveHuso}
        method={method}
        direction={direction}
        deltaEste={preset.de}
        deltaNorte={preset.dn}
        showComparison={showComparison}
        vertices={preset.sample}
      />
    </>
  );
}
