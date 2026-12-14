import { NextResponse } from 'next/server';
import { PUBLIC_CONFIG } from '@/src/config/env';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'geogis6-web',
    engine: 'AkeyGIS6 Global Cadastral Geodesy Engine (3P/7P/10P)',
    endpoints: {
      transform: '/api/geogis/transform',
      previewPdf: '/api/geogis/preview-pdf',
      export: '/api/geogis/export',
      lead: '/api/geogis/lead',
    },
    ecosystem: {
      desktopUrl: PUBLIC_CONFIG.desktopUrl,
      adminUrl: PUBLIC_CONFIG.adminUrl,
      apkDownloadUrl: PUBLIC_CONFIG.apkDownloadUrl,
    },
  });
}
