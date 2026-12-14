export interface RbacPlanTier {
  id: 'personal' | 'profesional' | 'corporativo';
  name: string;
  badge?: string;
  popular?: boolean;
  subtitle: string;
  monthlyLabel: string;
  annualLabel: string;
  maxVerticesLabel: string;
  maxDevicesLabel: string;
  features: string[];
  ctaLabel: string;
  ctaType: 'trial' | 'quote';
}

export interface SaasComparisonRow {
  feature: string;
  personal: string;
  profesional: string;
  corporativo: string;
  highlight?: boolean;
}

/**
 * Catálogo comercial SaaS GeoCerm6 by PCRM C.A. sincronizado con GeoGis_Desktop/src/lib/saas/plans.ts.
 */
export const RBAC_PLANS: RbacPlanTier[] = [
  {
    id: 'personal',
    name: 'Personal',
    subtitle: 'Profesionales independientes (Topógrafos e Ingenieros Geodestas).',
    monthlyLabel: '$19 / mes',
    annualLabel: '$190 / año',
    maxVerticesLabel: 'Hasta 10 proyectos · 50 parcelas',
    maxDevicesLabel: '1 usuario · 1 equipo Android (1 cambio/30d)',
    features: [
      '1 usuario y 1 dispositivo Android (1 cambio cada 30 días)',
      'Hasta 10 proyectos / 50 parcelas activas',
      'Transformación PATVEN-98 estándar y proyecciones UTM',
      'Exportación CivilCAD (P,E,N,Z,D), DXF base y ZIP portable',
    ],
    ctaLabel: 'Probar gratis 14 días',
    ctaType: 'trial',
  },
  {
    id: 'profesional',
    name: 'Profesional',
    badge: 'MÁS POPULAR · 14 DÍAS GRATIS',
    popular: true,
    subtitle: 'Empresas de ingeniería, cuadrillas de campo y consultoras.',
    monthlyLabel: '$49 / mes',
    annualLabel: '$490 / año',
    maxVerticesLabel: 'Proyectos y parcelas ilimitados',
    maxDevicesLabel: 'Hasta 5 usuarios · 3 equipos Android',
    features: [
      'Hasta 5 usuarios en cuadrilla y 3 dispositivos Android',
      'Proyectos y parcelas ilimitados en la nube',
      'Calibraciones locales (RIGIDA02) + Ortofotos GeoTIFF en OpenLayers',
      'Escáner IA (OCR / Aclaratoria) y logotipo empresarial propio en salidas',
    ],
    ctaLabel: 'Probar gratis 14 días',
    ctaType: 'trial',
  },
  {
    id: 'corporativo',
    name: 'Corporativo',
    subtitle: 'Alcaldías, oficinas de catastro, entes públicos y grandes firmas.',
    monthlyLabel: '$129 / mes',
    annualLabel: '$1.290 / año',
    maxVerticesLabel: 'Ilimitado + Redes geodésicas propias',
    maxDevicesLabel: 'Usuarios y dispositivos ilimitados',
    features: [
      'Usuarios, cuadrillas y dispositivos Android ilimitados',
      'Redes geodésicas propias, exportación por lotes y auditoría completa',
      'Formatos institucionales con doble logotipo (Institución + Ejecutora)',
      'Panel GeoCerm6 Admin centralizado y portabilidad total sin vendor lock-in',
    ],
    ctaLabel: 'Solicitar implementación',
    ctaType: 'quote',
  },
];

export const SAAS_COMPARISON_ROWS: SaasComparisonRow[] = [
  {
    feature: 'Usuarios por organización',
    personal: '1 usuario',
    profesional: 'Hasta 5 usuarios',
    corporativo: 'Ilimitados',
  },
  {
    feature: 'Dispositivos Android vinculados',
    personal: '1 equipo (1 cambio/30d)',
    profesional: 'Hasta 3 equipos',
    corporativo: 'Ilimitados',
  },
  {
    feature: 'Proyectos y parcelas',
    personal: '10 proy / 50 parcelas',
    profesional: 'Ilimitados',
    corporativo: 'Ilimitados',
  },
  {
    feature: 'Motor PATVEN-98 + TXT CivilCAD (P,E,N,Z,D) + DXF',
    personal: 'Incluido',
    profesional: 'Incluido',
    corporativo: 'Incluido',
  },
  {
    feature: 'Ortofotos GeoTIFF en OpenLayers + RIGIDA02',
    personal: '—',
    profesional: 'Incluido',
    corporativo: 'Incluido',
  },
  {
    feature: 'Escáner OCR IA & Aclaratorias DOCX',
    personal: '—',
    profesional: 'Incluido',
    corporativo: 'Incluido',
  },
  {
    feature: 'Logotipo empresarial propio en salidas (DXF / DOCX / Excel)',
    personal: 'Marca GeoCerm6',
    profesional: 'Logo Propio',
    corporativo: 'Logo Propio + Institucional',
    highlight: true,
  },
  {
    feature: 'Formatos institucionales personalizados (Alcaldías / Entes)',
    personal: '—',
    profesional: '—',
    corporativo: 'Plantillas A Medida',
    highlight: true,
  },
  {
    feature: 'Exportación por lotes, redes propias y auditoría completa',
    personal: 'ZIP Portable',
    profesional: 'ZIP Portable + Calibraciones',
    corporativo: 'Lotes + Auditoría Full',
  },
];

export const DEMO_TIER_NOTE = {
  role: 'trial',
  maxVertices: 20,
  summary:
    'Todas las cuentas nuevas inician con 14 días de prueba gratuita del Plan Profesional y un Proyecto Demo UTM 19N listo para explorar.',
} as const;
