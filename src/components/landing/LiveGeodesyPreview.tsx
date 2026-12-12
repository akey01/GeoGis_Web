'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowLeftRight, CheckCircle2, FileText, MapPin } from 'lucide-react';
import PdfProjectionPreviewModal from '@/src/components/landing/PdfProjectionPreviewModal';
import { formatBearingVenezuela, normalizeVertexId } from '@/src/lib/cad-geometry';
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
      <div className="w-full h-[405px] sm:h-[455px] rounded-xl bg-[#080e1d] border border-[#242a3a] flex items-center justify-center text-xs font-mono-tabular text-[#869397]">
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
  const [showComparison, setShowComparison] = useState<boolean>(false);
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

  const legsVenezuelan = useMemo(() => {
    const res = batch.resultados;
    if (res.length < 2) return [];
    return res.map((p1, i) => {
      const nextIdx = (i + 1) % res.length;
      const p2 = res[nextIdx];
      const dx = p2.este - p1.este;
      const dy = p2.norte - p1.norte;
      return {
        from: normalizeVertexId(p1.id, i + 1),
        to: normalizeVertexId(p2.id, nextIdx + 1),
        rumbo: formatBearingVenezuela(dx, dy),
        distancia: Math.hypot(dx, dy),
      };
    });
  }, [batch.resultados]);

  const selectPreset = (key: string) => {
    setPresetKey(key);
    setHusoOverride(null);
  };

  return (
    <>
      <div className="rounded-2xl bg-[#0d1322] border border-[#242a3a] shadow-2xl overflow-hidden">
        {/* Barra Superior de Seleccion Regional y Metodo */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#242a3a] bg-[#080e1d] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#4edea3] animate-pulse" />
              <span className="font-mono-tabular text-xs font-bold text-[#dde2f8] tracking-wide uppercase">
                MOTOR ESPACIAL: {preset.nombre}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#06b6d4]/15 border border-[#4cd7f6]/40 font-mono-tabular text-[11px] font-bold text-[#4cd7f6]">
                {batch.targetCrs} · {batch.huso}N
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono-tabular text-[#869397]">Huso:</span>
              {([18, 19, 20] as UtmZone[]).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setHusoOverride(z)}
                  className={`px-2 py-0.5 rounded font-mono-tabular text-xs font-bold transition-colors ${
                    effectiveHuso === z
                      ? 'bg-[#00a572]/25 text-[#4edea3] border border-[#4edea3]/50'
                      : 'bg-[#151b2b] text-[#869397] border border-[#242a3a] hover:text-[#dde2f8]'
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
                        ? 'bg-[#00a572]/20 border-[#4edea3]/60 text-[#4edea3]'
                        : 'bg-[#151b2b] border-[#242a3a] text-[#bcc9cd] hover:text-[#dde2f8] hover:border-[#2f3445]'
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
                    ? 'bg-[#00a572] text-[#080e1d]'
                    : 'bg-[#151b2b] text-[#bcc9cd] border border-[#2f3445] hover:border-[#4cd7f6]/50'
                }`}
              >
                PATVEN-98 (10P)
              </button>
              <button
                type="button"
                onClick={() => setMethod('rigida02')}
                className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-bold transition-colors ${
                  method === 'rigida02'
                    ? 'bg-[#00a572] text-[#080e1d]'
                    : 'bg-[#151b2b] text-[#bcc9cd] border border-[#2f3445] hover:border-[#4cd7f6]/50'
                }`}
              >
                RIGIDA02 (ΔE {preset.de} / ΔN {preset.dn})
              </button>
              <button
                type="button"
                onClick={() =>
                  setDirection((d) => (d === 'canoa_regven' ? 'regven_canoa' : 'canoa_regven'))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono-tabular font-bold bg-[#151b2b] border border-[#2f3445] text-[#4cd7f6] hover:border-[#4cd7f6]/60 transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {direction === 'canoa_regven' ? 'PSAD56 → REGVEN' : 'REGVEN → PSAD56'}
              </button>
            </div>
          </div>
        </div>

        {/* Cuerpo Principal: Viewport MapViewer + Resultados/Linderos + Unico Boton PDF A3 */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Izquierda: Viewport clónico de GeoGis_Desktop */}
          <div className="lg:col-span-7 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#242a3a] bg-[#080e1d] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-tabular text-[#869397] uppercase tracking-wider">
                VISOR GEODÉSICO OPENLAYERS · POLIGONAL NORMATIVA IGVSB
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-[#4edea3]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                QA/QC OK ({batch.maxDistDiffMm.toFixed(2)} mm)
              </span>
            </div>

            <OpenLayersGeodesyMap
              projectName={preset.nombre}
              parcelLabel={preset.parcelLabel}
              batch={batch}
              showComparison={showComparison}
              onToggleComparison={setShowComparison}
            />

            {/* Tarjetas de Metricas Realistas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-[#869397]">
                  Área Total
                </div>
                <div className="font-mono-tabular text-sm font-bold text-[#4edea3] mt-0.5">
                  {batch.stats.areaM2.toFixed(2)} m²
                </div>
              </div>
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-[#869397]">
                  Perímetro
                </div>
                <div className="font-mono-tabular text-sm font-bold text-[#dde2f8] mt-0.5">
                  {batch.stats.perimeter.toFixed(2)} m
                </div>
              </div>
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-[#ffb95f]/90">
                  Delta Promedio
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-[#ffb95f] mt-0.5">
                  {batch.deltaPromedioM.toFixed(3)} m · {batch.azimutDesplazamientoDeg.toFixed(2)}°
                </div>
              </div>
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-3 py-2">
                <div className="text-[10px] font-mono-tabular uppercase text-[#869397]">
                  Escala k / γ
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-[#4cd7f6] mt-0.5">
                  {batch.projection.scaleFactorK.toFixed(6)} · {batch.projection.convergenceDms}
                </div>
              </div>
            </div>
          </div>

          {/* Derecha: Cuadro de Coordenadas y Rumbos/Distancias + Unico Boton PDF A3 */}
          <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4 bg-[#0d1322]">
            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-mono-tabular font-bold uppercase tracking-wider text-[#dde2f8]">
                  TRANSFORMACIÓN {batch.sourceCrs} → {batch.targetCrs}
                </h3>
                <p className="text-[11px] text-[#869397]">
                  {CRS_BY_ZONE[effectiveHuso].region}
                </p>
              </div>

              <div className="rounded-xl border border-[#242a3a] bg-[#080e1d] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#242a3a] text-[10px] font-mono-tabular uppercase text-[#869397]">
                      <th className="py-2 px-2.5">Vért.</th>
                      <th className="py-2 px-2.5">
                        {direction === 'canoa_regven' ? 'PSAD56 (E / N)' : 'REGVEN (E / N)'}
                      </th>
                      <th className="py-2 px-2.5 text-[#4edea3]">
                        {direction === 'canoa_regven' ? 'REGVEN (E / N)' : 'PSAD56 (E / N)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242a3a]/70 font-mono-tabular text-[11px]">
                    {batch.resultados.map((v, idx) => (
                      <tr key={v.id} className="hover:bg-[#151b2b]/60 transition-colors">
                        <td className="py-2 px-2.5 font-bold text-[#dde2f8]">
                          {normalizeVertexId(v.id, idx + 1)}
                        </td>
                        <td className="py-2 px-2.5 text-[#869397]">
                          {v.esteOrig.toFixed(3)} / {v.norteOrig.toFixed(3)}
                        </td>
                        <td className="py-2 px-2.5 text-[#4edea3] font-semibold">
                          {v.este.toFixed(3)} / {v.norte.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Tabla tecnica de Linderos (Rumbos geodésicos viven en tabla, NO sobre el polígono) */}
              <div className="rounded-xl border border-[#242a3a] bg-[#080e1d] p-2.5">
                <div className="text-[10px] font-mono-tabular uppercase text-[#869397] mb-1.5">
                  Cuadro de Rumbos y Distancias (Planimetría Venezuela)
                </div>
                <div className="space-y-1 font-mono-tabular text-[10.5px]">
                  {legsVenezuelan.slice(0, 4).map((leg) => (
                    <div
                      key={`${leg.from}-${leg.to}`}
                      className="flex items-center justify-between gap-2 text-[#bcc9cd]"
                    >
                      <span className="text-[#4cd7f6] font-bold">
                        {leg.from}-{leg.to}
                      </span>
                      <span>{leg.rumbo}</span>
                      <span className="text-[#dde2f8] font-semibold">
                        {leg.distancia.toFixed(2)} m
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Unica Accion Permitida: Ver Resultado Grafico (PDF ISO A3 identico a la App) */}
            <div className="pt-3 border-t border-[#242a3a] space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#869397]">
                <span>Plano oficial ISO A3 (sin DXF / TXT / KML editables)</span>
                <span className="font-mono-tabular text-[#4edea3] font-semibold">
                  Solo Vista PDF
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPdfModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00a572] hover:bg-[#10b981] text-[#080e1d] font-bold text-xs sm:text-sm shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" />
                Ver Resultado Gráfico (PDF)
              </button>

              <p className="text-[10px] text-[#869397] leading-relaxed">
                Renderiza el plano catastral A3 monocromático CTB idéntico al exportador de
                GeoGIS6 Desktop, bloqueando la descarga de archivos CAD/SIG editables.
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
        estado={preset.estado}
        municipio={preset.municipio}
        parroquia={preset.parroquia}
        vertices={preset.sample}
      />
    </>
  );
}
