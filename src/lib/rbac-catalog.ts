export interface RbacPlanTier {
  id: 'demo' | 'operador_campo' | 'revisor_catastral' | 'admin';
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
  ctaType: 'demo' | 'quote';
}

/**
 * Sincronizado estrictamente con GeoGis_Desktop/src/types/auth.ts (ROLE_PERMISSIONS_MATRIX).
 */
export const RBAC_PLANS: RbacPlanTier[] = [
  {
    id: 'operador_campo',
    name: 'Campo',
    subtitle: 'Ideal para topógrafos en levantamientos GNSS y replanteo en campo.',
    monthlyLabel: 'Consultar',
    annualLabel: 'Consultar (2 meses gratis)',
    maxVerticesLabel: 'Hasta 2.000 vértices por cálculo',
    maxDevicesLabel: '1 equipo activo (Device Binding)',
    features: [
      'Hasta 2.000 vértices por cálculo/proyecto',
      'App Android con Replanteo AR (cámara y sensores ENU)',
      'Exportación CSV / CivilCAD y DXF sin marca de agua',
      '1 equipo vinculado mediante Device Binding',
    ],
    ctaLabel: 'Solicitar cotización',
    ctaType: 'quote',
  },
  {
    id: 'revisor_catastral',
    name: 'Profesional QA/QC',
    badge: 'MÁS POPULAR',
    popular: true,
    subtitle: 'Para ingenieros geodestas y firmas que entregan expedientes aprobados.',
    monthlyLabel: 'Consultar',
    annualLabel: 'Consultar (2 meses gratis)',
    maxVerticesLabel: 'Hasta 10.000 vértices por cálculo',
    maxDevicesLabel: 'Device Binding + Visor OpenLayers completo',
    features: [
      'Hasta 10.000 vértices por cálculo',
      'Planos PDF A3 vectoriales, DXF, GeoJSON y GML',
      'Escáner IA multiparcela de documentos y planos',
      'Análisis de solapamientos y Generador de Aclaratorias',
    ],
    ctaLabel: 'Cotizar Profesional QA/QC',
    ctaType: 'quote',
  },
  {
    id: 'admin',
    name: 'Institucional / A Medida',
    subtitle: 'Para alcaldías, sindicaturas, constructoras y oficinas de catastro.',
    monthlyLabel: 'A Medida',
    annualLabel: 'A Medida',
    maxVerticesLabel: 'Vértices ilimitados',
    maxDevicesLabel: 'Hasta 10+ dispositivos con auditoría IP',
    features: [
      'Vértices ilimitados y calibración local por sector',
      'Panel Admin centralizado (GEOGIS_Admin) y roles RBAC',
      'Hasta 10+ equipos y control anti-abuso (>2 IPs)',
      'Plantillas DXF/PDF con cajetín institucional propio',
    ],
    ctaLabel: 'Hablar con ingeniería',
    ctaType: 'quote',
  },
];

export const DEMO_TIER_NOTE = {
  role: 'demo',
  maxVertices: 20,
  summary:
    'Incluye Demo gratuita de hasta 20 vértices por cálculo (Visor OpenLayers y exportación DXF con marca de agua) para validar tu flujo con datos reales.',
} as const;
