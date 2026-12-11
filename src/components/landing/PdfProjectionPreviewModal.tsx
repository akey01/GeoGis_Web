'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Loader2, ShieldAlert, X } from 'lucide-react';
import type { InputVertex, TransformDirection, TransformMethod, UtmZone } from '@/src/lib/geo-engine';

interface PdfProjectionPreviewModalProps {
  open: boolean;
  onClose: () => void;
  parcelName: string;
  huso: UtmZone;
  method: TransformMethod;
  direction: TransformDirection;
  deltaEste?: number;
  deltaNorte?: number;
  showComparison: boolean;
  vertices: InputVertex[];
}

export default function PdfProjectionPreviewModal({
  open,
  onClose,
  parcelName,
  huso,
  method,
  direction,
  deltaEste,
  deltaNorte,
  showComparison,
  vertices,
}: PdfProjectionPreviewModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let active = true;
    let generatedUrl: string | null = null;

    const loadPdf = async () => {
      setLoading(true);
      setError(null);
      setPdfUrl(null);

      try {
        const res = await fetch('/api/geogis/preview-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parcelName,
            huso,
            method,
            direction,
            deltaEste,
            deltaNorte,
            showComparison,
            vertices,
          }),
        });

        if (!res.ok) {
          const json = await res.json().catch(() => null);
          throw new Error(json?.error || `Error ${res.status} al renderizar PDF vectorial.`);
        }

        const blob = await res.blob();
        generatedUrl = URL.createObjectURL(blob);
        if (active) {
          setPdfUrl(generatedUrl);
        } else {
          URL.revokeObjectURL(generatedUrl);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Error de conexión al generar el resultado gráfico.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      active = false;
      if (generatedUrl) URL.revokeObjectURL(generatedUrl);
    };
  }, [open, parcelName, huso, method, direction, deltaEste, deltaNorte, showComparison, vertices]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Resultado gráfico vectorial PDF de GeoGIS6"
    >
      <div className="relative w-full max-w-5xl h-[88vh] rounded-2xl bg-[#0D1724] border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden">
        {/* Header Modal */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-[#0B131E]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">
                Proyección Gráfica Vectorial PDF · {parcelName}
              </h3>
              <p className="text-[11px] font-mono-tabular text-slate-400 truncate">
                Estándar DXF sin cajetín de impresión · Retícula UTM TOP/LEFT · Vértices por bisectriz
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pdfUrl && (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                Abrir PDF en pestaña
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar vista previa PDF"
              className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Visor Embebido */}
        <div className="flex-1 bg-[#080F18] relative flex items-center justify-center overflow-hidden">
          {loading && (
            <div className="flex flex-col items-center gap-3 text-slate-300">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              <p className="text-xs font-mono-tabular">
                Calculando geometría vectorial DXF y retícula UTM en PDF...
              </p>
            </div>
          )}

          {!loading && error && (
            <div className="max-w-md mx-4 p-5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-center space-y-2">
              <ShieldAlert className="w-7 h-7 text-rose-400 mx-auto" />
              <p className="text-sm font-semibold text-white">No se pudo cargar la proyección PDF</p>
              <p className="text-xs text-rose-200">{error}</p>
            </div>
          )}

          {!loading && !error && pdfUrl && (
            <iframe
              src={`${pdfUrl}#toolbar=1&navpanes=0&view=Fit`}
              title={`Proyección gráfica PDF - ${parcelName}`}
              className="w-full h-full border-0 bg-white"
            />
          )}
        </div>

        {/* Footer informativo: Restriccion de entrega comercial */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-slate-800 bg-[#0B131E] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Vista previa exclusiva de demostración gráfica. La entrega de archivos editables (DXF,
            CivilCAD TXT, KML) está reservada para licencias GeoGIS6 activas.
          </span>
          <span className="font-mono-tabular text-emerald-400 font-semibold">
            {method === 'badekas' ? 'PATVEN-98 (10P)' : 'RIGIDA02'} · Huso {huso}N
          </span>
        </div>
      </div>
    </div>
  );
}
