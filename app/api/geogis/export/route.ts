import { NextResponse } from 'next/server';
import { z } from 'zod';
import { GeoEngine, type TransformDirection, type TransformMethod, type UtmZone } from '@/src/lib/geo-engine';

const ExportSchema = z.object({
  format: z.enum(['civilcad', 'dxf', 'geojson', 'gml']),
  projectName: z.string().min(1).max(80).default('GeoGIS6_Muestra'),
  huso: z.union([z.literal(18), z.literal(19), z.literal(20)]).default(19),
  method: z.enum(['badekas', 'rigida02']).default('badekas'),
  direction: z.enum(['canoa_regven', 'regven_canoa']).default('canoa_regven'),
  vertices: z
    .array(
      z.object({
        id: z.string().min(1).max(32),
        este: z.number().finite(),
        norte: z.number().finite(),
        z: z.number().finite().optional(),
      }),
    )
    .min(1)
    .max(20),
});

const MIME_BY_FORMAT: Record<'civilcad' | 'dxf' | 'geojson' | 'gml', { ext: string; mime: string }> = {
  civilcad: { ext: 'txt', mime: 'text/plain; charset=utf-8' },
  dxf: { ext: 'dxf', mime: 'application/dxf; charset=utf-8' },
  geojson: { ext: 'geojson', mime: 'application/geo+json; charset=utf-8' },
  gml: { ext: 'gml', mime: 'application/gml+xml; charset=utf-8' },
};

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = ExportSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Solicitud de exportación inválida' },
        { status: 400 },
      );
    }

    const { format, projectName, huso, method, direction, vertices } = parsed.data;
    const batch = GeoEngine.transformBatch(vertices, {
      huso: huso as UtmZone,
      method: method as TransformMethod,
      direction: direction as TransformDirection,
    });

    const safeBase = projectName.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'GeoGIS6_Muestra';
    const meta = MIME_BY_FORMAT[format];
    let content = '';

    if (format === 'civilcad') {
      content = GeoEngine.generateCivilCAD(batch.resultados);
    } else if (format === 'dxf') {
      content = GeoEngine.generateDXF(batch.resultados, {
        datum: direction === 'canoa_regven' ? 'SIRGAS-REGVEN (GRS80)' : 'LA CANOA (PSAD-56)',
        huso: huso as UtmZone,
        watermark: true,
      });
    } else if (format === 'geojson') {
      content = GeoEngine.generateGeoJSON(batch.resultados, {
        projectName: safeBase,
        targetCrs: batch.targetCrs,
        huso: huso as UtmZone,
        stats: batch.stats,
      });
    } else {
      content = GeoEngine.generateGML(batch.resultados, {
        projectName: safeBase,
        targetCrs: batch.targetCrs,
        huso: huso as UtmZone,
        stats: batch.stats,
      });
    }

    return new NextResponse(content, {
      status: 200,
      headers: {
        'Content-Type': meta.mime,
        'Content-Disposition': `attachment; filename="${safeBase}_${huso}N.${meta.ext}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error generando exportación';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
