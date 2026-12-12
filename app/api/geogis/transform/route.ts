import { NextResponse } from 'next/server';
import { z } from 'zod';
import { DATUM_PROFILES, GeoEngine } from '@/src/lib/geo-engine';

const TransformSchema = z.object({
  profileId: z
    .string()
    .refine((id) => Boolean(DATUM_PROFILES[id]), 'Perfil geodésico no válido')
    .default('ve_canoa_patven98'),
  huso: z.number().int().min(1).max(60).optional(),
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

    const { profileId, huso, vertices } = parsed.data;
    const batch = GeoEngine.transformBatch(vertices, {
      profileId,
      huso,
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
