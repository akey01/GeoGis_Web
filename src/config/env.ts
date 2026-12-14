export const PUBLIC_CONFIG = {
  desktopUrl: (
    process.env.NEXT_PUBLIC_DESKTOP_URL || 'https://geotransformer-monolith-fniu.onrender.com'
  ).replace(/\/+$/, ''),
  adminUrl: (
    process.env.NEXT_PUBLIC_ADMIN_URL || 'https://geotransformer-admin-panel.onrender.com'
  ).replace(/\/+$/, ''),
  apkDownloadUrl:
    process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL || '/downloads/GeoGis6_Android.apk',
  salesWhatsapp: (process.env.NEXT_PUBLIC_SALES_WHATSAPP || '').replace(/\D+/g, ''),
  salesEmail: (process.env.NEXT_PUBLIC_SALES_EMAIL || '').trim(),
} as const;

export function getDesktopAuthUrl(
  intent: 'login' | 'demo' | 'register' | 'trial' | 'dashboard',
  utmSource = 'geocerm6_web',
): string {
  const base = PUBLIC_CONFIG.desktopUrl;
  switch (intent) {
    case 'demo':
      return `${base}/login?role=demo&source=${encodeURIComponent(utmSource)}`;
    case 'trial':
      return `${base}/register?plan=profesional&trial=14&source=${encodeURIComponent(utmSource)}`;
    case 'register':
      return `${base}/register?source=${encodeURIComponent(utmSource)}`;
    case 'dashboard':
      return `${base}/dashboard`;
    case 'login':
    default:
      return `${base}/login?source=${encodeURIComponent(utmSource)}`;
  }
}

export function buildWhatsappUrl(message: string): string | null {
  if (!PUBLIC_CONFIG.salesWhatsapp) return null;
  return `https://wa.me/${PUBLIC_CONFIG.salesWhatsapp}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(subject: string, body: string): string | null {
  if (!PUBLIC_CONFIG.salesEmail) return null;
  return `mailto:${PUBLIC_CONFIG.salesEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
