import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      code: 'PUBLIC_FILE_EXPORT_DISABLED',
      error:
        'Las descargas de archivos CAD/SIG (DXF, CivilCAD TXT, KML, GeoJSON y GML) están deshabilitadas en la demostración pública. Utiliza el botón "Ver Resultado Gráfico (PDF)" en /api/geogis/preview-pdf o inicia sesión con una licencia activa en AkeyGIS6.',
    },
    { status: 403 },
  );
}

export async function GET() {
  return NextResponse.json(
    {
      ok: false,
      code: 'PUBLIC_FILE_EXPORT_DISABLED',
      error: 'Endpoint bloqueado en entorno web público. Disponible vista previa gráfica PDF.',
    },
    { status: 403 },
  );
}
