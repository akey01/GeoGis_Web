import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildMailtoUrl, buildWhatsappUrl } from '@/src/config/env';

const LeadSchema = z.object({
  nombre: z.string().trim().min(2, 'Ingresa tu nombre completo').max(120),
  empresa: z.string().trim().min(2, 'Ingresa tu firma, empresa o alcaldía').max(140),
  tipoCliente: z.enum([
    'Topógrafo Independiente',
    'Firma de Ingeniería',
    'Constructora',
    'Alcaldía / Catastro',
  ]),
  necesidad: z.string().trim().min(8, 'Describe brevemente tu flujo o requerimiento').max(1500),
  whatsapp: z.string().trim().min(7, 'Ingresa un número WhatsApp de contacto').max(30),
  planInteres: z.string().trim().max(80).optional(),
  roiResumen: z.string().trim().max(180).optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = LeadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Verifica los campos del formulario' },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const ticketId = `GG6-${Date.now().toString(36).toUpperCase()}`;

    const summaryLines = [
      `Solicitud Comercial AkeyGIS6 [${ticketId}]`,
      `Nombre: ${d.nombre}`,
      `Empresa / Institución: ${d.empresa}`,
      `Tipo de Cliente: ${d.tipoCliente}`,
      `WhatsApp Cliente: ${d.whatsapp}`,
      ...(d.planInteres ? [`Interés: ${d.planInteres}`] : []),
      ...(d.roiResumen ? [`Estimación ROI: ${d.roiResumen}`] : []),
      `Requerimiento: ${d.necesidad}`,
    ];
    const summaryText = summaryLines.join('\n');

    return NextResponse.json({
      ok: true,
      ticketId,
      summaryText,
      whatsappUrl: buildWhatsappUrl(summaryText),
      mailtoUrl: buildMailtoUrl(
        `Cotización AkeyGIS6 (${d.tipoCliente}) - ${d.empresa} [${ticketId}]`,
        summaryText,
      ),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'No se pudo procesar la solicitud';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
