import { NextResponse } from 'next/server';
import { z } from 'zod';
import { GeoEngine, type TransformDirection, type TransformMethod, type UtmZone } from '@/src/lib/geo-engine';

const TransformSchema = z.object({
  huso: z.union([z.literal(18), z.literal(19), z.literal(20)]).default(19),
  method: z.enum(['badekas', 'rigida02']).default('badekas'),
  direction: z.enum(['canoa_regven', 'regven_canoa']).default('canoa_regven'),
  deltaEste: z.number().finite().optional(),
  deltaNorte: z.number().finite().optional(),
  cotaGeoidal: z.number().finite().optional(),
  vertices: z
    .array(
      z.object({
        id: z.string().min(1).max(32),
        este: z.number().finite(),
        norte: z.number().finite(),
        z: z.number().finite().optional(),
        descripcion: z.string().max(120).optional(),
      }),
    )
    .min(1)
    .max(20, 'La vía sandbox pública permite hasta 20 vértices (paridad con rol demo).'),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = TransformSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Parámetros inválidos' },
        { status: 400 },
      );
    }

    const { huso, method, direction, deltaEste, deltaNorte, cotaGeoidal, vertices } = parsed.data;
    const batch = GeoEngine.transformBatch(vertices, {
      huso: huso as UtmZone,
      method: method as TransformMethod,
      direction: direction as TransformDirection,
      deltaEste,
      deltaNorte,
      cotaGeoidal,
    });

    return NextResponse.json({
      ok: true,
      mode: 'sandbox_deterministic',
      ...batch,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error interno en transformación geodésica';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
