'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { CheckCircle2, FileText, Globe2, ShieldCheck } from 'lucide-react';
import PdfProjectionPreviewModal from '@/src/components/landing/PdfProjectionPreviewModal';
import { formatBearingVenezuela, normalizeVertexId } from '@/src/lib/cad-geometry';
import { CADASTRAL_COUNTRIES, DATUM_PROFILES, GeoEngine } from '@/src/lib/geo-engine';

const OpenLayersGeodesyMap = dynamic(
  () => import('@/src/components/landing/OpenLayersGeodesyMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[430px] sm:h-[480px] rounded-xl bg-[#080e1d] border border-[#242a3a] flex items-center justify-center text-xs font-mono-tabular text-[#869397]">
        Cargando motor gráfico OpenLayers...
      </div>
    ),
  },
);

export default function LiveGeodesyPreview() {
  const [countryCode, setCountryCode] = useState<string>('VE');
  const [profileId, setProfileId] = useState<string>('ve_canoa_patven98');
  const [veZoneOverride, setVeZoneOverride] = useState<number | null>(null);
  const [showComparison, setShowComparison] = useState<boolean>(false);
  const [pdfModalOpen, setPdfModalOpen] = useState<boolean>(false);

  const country = CADASTRAL_COUNTRIES[countryCode] || CADASTRAL_COUNTRIES.VE;
  const profile = DATUM_PROFILES[profileId] || DATUM_PROFILES[country.defaultProfileId];
  const effectiveHuso =
    country.code === 'VE' && veZoneOverride ? veZoneOverride : profile.defaultHuso;

  const legacyInputVertices = useMemo(() => {
    return GeoEngine.buildDemoVerticesForProfile(profile.id);
  }, [profile.id]);

  const batch = useMemo(() => {
    return GeoEngine.transformBatch(legacyInputVertices, {
      profileId: profile.id,
      huso: effectiveHuso,
    });
  }, [legacyInputVertices, profile.id, effectiveHuso]);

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

  const handleSelectCountry = (code: string) => {
    const nextCountry = CADASTRAL_COUNTRIES[code];
    if (!nextCountry) return;
    setCountryCode(code);
    setProfileId(nextCountry.defaultProfileId);
    setVeZoneOverride(null);
  };

  return (
    <>
      <div className="rounded-2xl bg-[#0d1322] border border-[#242a3a] shadow-2xl overflow-hidden text-left">
        {/* Cabecera: Parcela Real + País + Transformaciones Oficiales Datum Antiguo -> Catastro Vigente */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#242a3a] bg-[#080e1d] flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="h-2 w-2 rounded-full bg-[#4edea3] animate-pulse shrink-0" />
              <span className="font-mono-tabular text-xs font-bold text-[#dde2f8] tracking-wide uppercase truncate">
                {country.parcelNombre}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#06b6d4]/15 border border-[#4cd7f6]/40 font-mono-tabular text-[10.5px] font-bold text-[#4cd7f6] shrink-0">
                {batch.targetCrs} · {batch.zoneLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00a572]/15 border border-[#4edea3]/35 font-mono-tabular text-[10.5px] font-semibold text-[#4edea3]">
                <ShieldCheck className="w-3 h-3 shrink-0" />
                {country.legalAuthority}
              </span>

              {country.allowZoneSwitch && country.availableZones && (
                <div className="flex items-center gap-1">
                  <span className="text-[10.5px] font-mono-tabular text-[#869397]">Huso:</span>
                  {country.availableZones.map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setVeZoneOverride(z)}
                      className={`px-1.5 py-0.5 rounded font-mono-tabular text-[10.5px] font-bold transition-colors ${
                        effectiveHuso === z
                          ? 'bg-[#00a572]/25 text-[#4edea3] border border-[#4edea3]/50'
                          : 'bg-[#151b2b] text-[#869397] border border-[#242a3a] hover:text-[#dde2f8]'
                      }`}
                    >
                      {z}N
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Fila 2: Selector de Países (Venezuela + Global) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular uppercase text-[#869397] mr-1">
              <Globe2 className="w-3 h-3 text-[#4cd7f6]" />
              País:
            </span>
            {Object.values(CADASTRAL_COUNTRIES).map((c) => {
              const active = c.code === countryCode;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => handleSelectCountry(c.code)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all border ${
                    active
                      ? 'bg-[#00a572] border-[#4edea3] text-[#080e1d] font-bold'
                      : 'bg-[#151b2b] border-[#242a3a] text-[#bcc9cd] hover:text-[#dde2f8] hover:border-[#2f3445]'
                  }`}
                >
                  {c.sectorTag}
                </button>
              );
            })}
          </div>

          {/* Fila 3: Transformaciones del país (Datum Antiguo -> Datum Catastral Legal Vigente) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono-tabular uppercase text-[#869397] mr-1">
              Datum Antiguo → Marco Legal:
            </span>
            {country.profileIds.map((pid) => {
              const p = DATUM_PROFILES[pid];
              if (!p) return null;
              const active = p.id === profile.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProfileId(p.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono-tabular font-bold transition-colors border ${
                    active
                      ? 'bg-[#06b6d4]/20 border-[#4cd7f6] text-[#dde2f8]'
                      : 'bg-[#151b2b] border-[#242a3a] text-[#869397] hover:text-[#dde2f8]'
                  }`}
                >
                  {p.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cuerpo Principal Proporcionado: Mapa 8 cols (~67%) + Barra Derecha Compacta 4 cols (~33%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Visor MapViewer OpenLayers */}
          <div className="lg:col-span-8 p-3.5 sm:p-4 border-b lg:border-b-0 lg:border-r border-[#242a3a] bg-[#080e1d] flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-tabular text-[#869397] uppercase tracking-wider">
                VISOR ESPACIAL REAL · {profile.name}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-[#4edea3]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                QA/QC OK ({batch.maxDistDiffMm.toFixed(2)} mm)
              </span>
            </div>

            <OpenLayersGeodesyMap
              projectName={country.parcelNombre}
              parcelLabel={country.parcelLabel}
              batch={batch}
              showComparison={showComparison}
              onToggleComparison={setShowComparison}
            />

            {/* Tarjetas de Métricas */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-2.5 py-1.5">
                <div className="text-[9.5px] font-mono-tabular uppercase text-[#869397]">
                  Área Mensura
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-[#4edea3] mt-0.5">
                  {batch.stats.areaM2.toFixed(2)} m²
                </div>
              </div>
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-2.5 py-1.5">
                <div className="text-[9.5px] font-mono-tabular uppercase text-[#869397]">
                  Perímetro
                </div>
                <div className="font-mono-tabular text-xs sm:text-sm font-bold text-[#dde2f8] mt-0.5">
                  {batch.stats.perimeter.toFixed(2)} m
                </div>
              </div>
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-2.5 py-1.5">
                <div className="text-[9.5px] font-mono-tabular uppercase text-[#ffb95f]/90">
                  Corrección ΔD
                </div>
                <div className="font-mono-tabular text-[11px] sm:text-xs font-bold text-[#ffb95f] mt-0.5">
                  {batch.deltaPromedioM.toFixed(2)} m · {batch.azimutDesplazamientoDeg.toFixed(1)}°
                </div>
              </div>
              <div className="rounded-lg bg-[#151b2b] border border-[#242a3a] px-2.5 py-1.5">
                <div className="text-[9.5px] font-mono-tabular uppercase text-[#869397]">
                  Escala k / γ
                </div>
                <div className="font-mono-tabular text-[11px] sm:text-xs font-bold text-[#4cd7f6] mt-0.5">
                  {batch.projection.scaleFactorK.toFixed(6)} · {batch.projection.convergenceDms}
                </div>
              </div>
            </div>
          </div>

          {/* Barra Derecha Compacta y Proporcionada (4 cols) */}
          <div className="lg:col-span-4 p-3.5 flex flex-col justify-between gap-3 bg-[#0d1322]">
            <div className="space-y-2.5">
              <div>
                <h3 className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider text-[#dde2f8]">
                  {batch.sourceCrs} → {batch.targetCrs}
                </h3>
                <p className="text-[10.5px] text-[#869397] truncate">
                  {profile.legacyShort} → {profile.legalDatumName}
                </p>
              </div>

              <div className="rounded-lg border border-[#242a3a] bg-[#080e1d] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#242a3a] text-[9.5px] font-mono-tabular uppercase text-[#869397]">
                      <th className="py-1.5 px-2">V</th>
                      <th className="py-1.5 px-2">{batch.legacyShort}</th>
                      <th className="py-1.5 px-2 text-[#4edea3]">{batch.legalShort}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242a3a]/70 font-mono-tabular text-[10px]">
                    {batch.resultados.map((v, idx) => (
                      <tr key={v.id} className="hover:bg-[#151b2b]/60 transition-colors">
                        <td className="py-1.5 px-2 font-bold text-[#dde2f8]">
                          {normalizeVertexId(v.id, idx + 1)}
                        </td>
                        <td className="py-1.5 px-2 text-[#869397] whitespace-nowrap">
                          {v.esteOrig.toFixed(2)} / {v.norteOrig.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 text-[#4edea3] font-semibold whitespace-nowrap">
                          {v.este.toFixed(2)} / {v.norte.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cuadro compacto de Rumbos y Distancias */}
              <div className="rounded-lg border border-[#242a3a] bg-[#080e1d] p-2">
                <div className="text-[9.5px] font-mono-tabular uppercase text-[#869397] mb-1">
                  Linderos · Rumbos y Distancias
                </div>
                <div className="space-y-0.5 font-mono-tabular text-[10px]">
                  {legsVenezuelan.slice(0, 4).map((leg) => (
                    <div
                      key={`${leg.from}-${leg.to}`}
                      className="flex items-center justify-between gap-1.5 text-[#bcc9cd]"
                    >
                      <span className="text-[#4cd7f6] font-bold">
                        {leg.from}-{leg.to}
                      </span>
                      <span className="truncate">{leg.rumbo}</span>
                      <span className="text-[#dde2f8] font-semibold shrink-0">
                        {leg.distancia.toFixed(2)} m
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Única Acción: Ver Resultado Gráfico (PDF A3 CTB sin archivos editables) */}
            <div className="pt-2.5 border-t border-[#242a3a] space-y-2">
              <button
                type="button"
                onClick={() => setPdfModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#00a572] hover:bg-[#10b981] text-[#080e1d] font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                Ver Resultado Gráfico (PDF)
              </button>

              <p className="text-[9.5px] text-[#869397] leading-snug">
                Plano ISO A3 CTB ({country.legalAuthority}). Solo vista gráfica PDF sin descarga de
                DXF, TXT o KML.
              </p>
            </div>
          </div>
        </div>
      </div>

      <PdfProjectionPreviewModal
        open={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
        parcelName={country.parcelNombre}
        profileId={profile.id}
        profileLabel={profile.shortLabel}
        zoneLabel={batch.zoneLabel}
        huso={effectiveHuso}
        estado={country.estado}
        municipio={country.municipio}
        parroquia={country.parroquia}
        vertices={legacyInputVertices}
      />
    </>
  );
}
