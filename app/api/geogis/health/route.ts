import { NextResponse } from 'next/server';
import { PUBLIC_CONFIG } from '@/src/config/env';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'geogis6-web',
    engine: 'PATVEN-98 (10P) + RIGIDA02',
    endpoints: {
      transform: '/api/geogis/transform',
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
