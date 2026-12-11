'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CRS_BY_ZONE,
  GEODETIC_PRESETS,
  GeoEngine,
  type TransformDirection,
  type TransformMethod,
  type UtmZone,
} from '@/src/lib/geo-engine';
import { cn } from '@/src/lib/utils';

type ExportFormat = 'dxf' | 'civilcad' | 'geojson' | 'gml';

const PRESET_LIST = Object.values(GEODETIC_PRESETS);

export default function LiveGeodesyPreview() {
  const [presetId, setPresetId] = useState<string>('al318');
  const [method, setMethod] = useState<TransformMethod>('badekas');
  const [direction, setDirection] = useState<TransformDirection>('canoa_regven');
  const [huso, setHuso] = useState<UtmZone>(19);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const activePreset = GEODETIC_PRESETS[presetId] || GEODETIC_PRESETS.al318;

  const handleSelectPreset = (nextId: string) => {
    const next = GEODETIC_PRESETS[nextId];
    if (!next) return;
    setPresetId(nextId);
    setHuso(next.huso);
    setExportNotice(null);
  };

  const batch = useMemo(() => {
    return GeoEngine.transformBatch(activePreset.sample, {
      huso,
      method,
      direction,
      deltaEste: activePreset.de,
      deltaNorte: activePreset.dn,
      cotaGeoidal: activePreset.cotaGeoidal,
    });
  }, [activePreset, huso, method, direction]);

  const svgGeometry = useMemo(() => {
    const pts = batch.resultados;
    if (pts.length === 0) return null;

    const minE = Math.min(...pts.map((p) => p.este));
    const maxE = Math.max(...pts.map((p) => p.este));
    const minN = Math.min(...pts.map((p) => p.norte));
    const maxN = Math.max(...pts.map((p) => p.norte));

    const spanE = Math.max(10, maxE - minE);
    const spanN = Math.max(10, maxN - minN);
    const pad = Math.max(spanE, spanN) * 0.25;

    const W = 460;
    const H = 260;
    const scale = Math.min((W - 64) / (spanE + pad * 2), (H - 56) / (spanN + pad * 2));
    const midE = (minE + maxE) / 2;
    const midN = (minN + maxN) / 2;

    const mapped = pts.map((p) => ({
      ...p,
      sx: W / 2 + (p.este - midE) * scale,
      sy: H / 2 - (p.norte - midN) * scale,
    }));

    const polygonPoints = mapped.map((p) => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(' ');
    const legLabels = mapped.map((p, idx) => {
      const next = mapped[(idx + 1) % mapped.length];
      const leg = batch.stats.legs[idx];
      return {
        x: (p.sx + next.sx) / 2,
        y: (p.sy + next.sy) / 2,
        text: leg ? `${leg.distancia.toFixed(2)}m` : '',
      };
    });

    return { W, H, mapped, polygonPoints, legLabels };
  }, [batch]);

  const handleExportSample = async (format: ExportFormat) => {
    setExporting(format);
    setExportNotice(null);
    try {
      const res = await fetch('/api/geogis/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          projectName: activePreset.id,
          huso,
          method,
          direction,
          vertices: activePreset.sample,
        }),
      });
      if (!res.ok) {
        throw new Error('No se pudo generar el archivo de muestra.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const extMap: Record<ExportFormat, string> = {
        dxf: 'dxf',
        civilcad: 'txt',
        geojson: 'geojson',
        gml: 'gml',
      };
      const a = document.createElement('a');
      a.href = url;
      a.download = `GeoGIS6_${activePreset.id}_${huso}N.${extMap[format]}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportNotice(`Muestra ${format.toUpperCase()} descargada desde el motor.`);
    } catch {
      setExportNotice('Error descargando muestra.');
    } finally {
      setExporting(null);
    }
  };

  const zoneInfo = CRS_BY_ZONE[huso];

  return (
    <div className="rounded-2xl border border-slate-700/90 bg-[#0E1726]/95 shadow-2xl shadow-black/60 overflow-hidden text-left">
      {/* Barra superior del panel */}
      <div className="px-4 py-2.5 bg-[#08101A] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-block w-2 h-2 rounded-full bg-[#10B981]" />
          <span className="text-slate-300 font-bold uppercase tracking-wider truncate">
            PROYECTO: {activePreset.nombre.toUpperCase()}
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
            {batch.targetCrs} · {huso}N
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_LIST.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p.id)}
              className={cn(
                'px-2.5 py-1 rounded-md border transition-colors cursor-pointer',
                presetId === p.id
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 font-bold'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200',
              )}
            >
              {p.sectorTag}
            </button>
          ))}
        </div>
      </div>

      {/* Controles del Conector 1 */}
      <div className="px-4 py-2.5 bg-[#0B1421] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
            Motor:
          </span>
          <button
            type="button"
            onClick={() => setMethod('badekas')}
            className={cn(
              'px-2.5 py-1 rounded-md font-mono-tabular text-[11px] font-bold border transition-colors cursor-pointer',
              method === 'badekas'
                ? 'bg-[#10B981] text-[#061017] border-emerald-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500',
            )}
          >
            PATVEN-98 (10P)
          </button>
          <button
            type="button"
            onClick={() => setMethod('rigida02')}
            className={cn(
              'px-2.5 py-1 rounded-md font-mono-tabular text-[11px] font-bold border transition-colors cursor-pointer',
              method === 'rigida02'
                ? 'bg-[#10B981] text-[#061017] border-emerald-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500',
            )}
          >
            RIGIDA02 (ΔE {activePreset.de.toFixed(2)} / ΔN {activePreset.dn.toFixed(2)})
          </button>

          <button
            type="button"
            onClick={() =>
              setDirection((d) => (d === 'canoa_regven' ? 'regven_canoa' : 'canoa_regven'))
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 hover:border-teal-400/60 text-teal-300 font-mono-tabular text-[11px] font-semibold cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3" />
            {direction === 'canoa_regven' ? 'PSAD56 → REGVEN' : 'REGVEN → PSAD56'}
          </button>
        </div>

        <div className="flex items-center gap-1 font-mono-tabular text-[11px]">
          <span className="text-slate-400 mr-1">Huso:</span>
          {([18, 19, 20] as UtmZone[]).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setHuso(z)}
              className={cn(
                'px-2 py-0.5 rounded border cursor-pointer',
                huso === z
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white',
              )}
            >
              {z}N
            </button>
          ))}
        </div>
      </div>

      {/* Cuerpo dividido: Visor poligonal (izq) + Tabla PSAD56 -> REGVEN (der) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        {/* Izquierda: Visor SVG de poligonal georreferenciada */}
        <div className="lg:col-span-6 p-4 bg-[#071119] relative flex flex-col justify-between min-h-[285px]">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-400 mb-2">
            <span>CAPA: POLIGONAL CATASTRAL ({batch.resultados.length} VÉRTICES)</span>
            <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              QA/QC {batch.qaqcPasado ? `OK (${batch.maxDistDiffMm.toFixed(2)} mm)` : 'REVISAR'}
            </span>
          </div>

          {svgGeometry && (
            <svg
              viewBox={`0 0 ${svgGeometry.W} ${svgGeometry.H}`}
              className="w-full h-56 rounded-xl bg-[#050C12] border border-slate-800/90"
              role="img"
              aria-label="Previsualización geométrica del polígono transformado"
            >
              <defs>
                <pattern id="utmGridSvg" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path
                    d="M 28 0 L 0 0 0 28"
                    fill="none"
                    stroke="rgba(20, 184, 166, 0.12)"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              <rect width={svgGeometry.W} height={svgGeometry.H} fill="url(#utmGridSvg)" />

              <polygon
                points={svgGeometry.polygonPoints}
                fill="rgba(16, 185, 129, 0.16)"
                stroke="#10B981"
                strokeWidth="2.2"
              />

              {svgGeometry.legLabels.map((lbl, idx) => (
                <text
                  key={idx}
                  x={lbl.x}
                  y={lbl.y - 5}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {lbl.text}
                </text>
              ))}

              {svgGeometry.mapped.map((p) => (
                <g key={p.id}>
                  <circle cx={p.sx} cy={p.sy} r="4.5" fill="#10B981" stroke="#061017" strokeWidth="1.5" />
                  <text
                    x={p.sx + 7}
                    y={p.sy - 6}
                    fill="#E2E8F0"
                    fontSize="11"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {p.id}
                  </text>
                </g>
              ))}
            </svg>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] font-mono-tabular">
            <div className="p-2 rounded-lg bg-[#0C1726] border border-slate-800">
              <span className="text-slate-400 block">ÁREA SHOELACE</span>
              <span className="text-emerald-300 font-bold text-sm">
                {batch.stats.areaM2.toLocaleString('es-VE', { minimumFractionDigits: 2 })} m²
              </span>
            </div>
            <div className="p-2 rounded-lg bg-[#0C1726] border border-slate-800">
              <span className="text-slate-400 block">PERÍMETRO</span>
              <span className="text-white font-bold text-sm">
                {batch.stats.perimeter.toFixed(2)} m
              </span>
            </div>
            <div className="p-2 rounded-lg bg-[#0C1726] border border-slate-800">
              <span className="text-slate-400 block">ESCALA k / γ</span>
              <span className="text-teal-300 font-bold text-[12px]">
                {batch.projection.scaleFactorK} · {batch.projection.convergenceDms}
              </span>
            </div>
          </div>
        </div>

        {/* Derecha: Cuadro comparativo origen -> destino + Conector 2 Exportación */}
        <div className="lg:col-span-6 p-4 bg-[#0B131E] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5 text-[11px] font-mono-tabular">
              <span className="text-slate-300 font-bold uppercase">
                TRANSFORMACIÓN {batch.sourceCrs} → {batch.targetCrs}
              </span>
              <span className="text-slate-400">{zoneInfo.region}</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#080F18]">
              <table className="w-full text-[11px] font-mono-tabular">
                <thead className="bg-[#0F1B2B] text-slate-400 uppercase border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-2.5 text-left">Vért.</th>
                    <th className="py-2 px-2.5 text-left">
                      {direction === 'canoa_regven' ? 'PSAD56 (N / E)' : 'REGVEN (N / E)'}
                    </th>
                    <th className="py-2 px-2.5 text-left text-emerald-300">
                      {direction === 'canoa_regven' ? 'REGVEN (N / E)' : 'PSAD56 (N / E)'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {batch.resultados.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-900/60">
                      <td className="py-2 px-2.5 font-bold text-white">{r.id}</td>
                      <td className="py-2 px-2.5 text-slate-300 whitespace-nowrap">
                        {r.norteOrig.toFixed(3)} N / {r.esteOrig.toFixed(3)} E
                      </td>
                      <td className="py-2 px-2.5 text-emerald-300 font-semibold whitespace-nowrap">
                        {r.norte.toFixed(3)} N / {r.este.toFixed(3)} E
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono-tabular text-slate-400">
              {exportNotice || 'Descarga muestra verificada (Conector 2 · Modo Sandbox):'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['dxf', 'civilcad', 'geojson', 'gml'] as ExportFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleExportSample(fmt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-500/20 border border-slate-700 hover:border-emerald-400/60 text-[11px] font-mono-tabular font-bold uppercase text-slate-200 hover:text-emerald-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {exporting === fmt ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Download className="w-3 h-3 text-emerald-400" />
                  )}
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
