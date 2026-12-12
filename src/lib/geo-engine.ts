/**
 * GeoEngine TS — Motor Geodésico Catastral Multipaís para GEOGIS_WEB
 * Transformaciones unidireccionales oficiales desde Datum Antiguo hacia
 * el Datum Catastral Legal Vigente de cada país (Venezuela + Global).
 */

export interface Ellipsoid {
  nombre: string;
  datum: string;
  a: number;
  f: number;
  b: number;
  e2: number;
  ep2: number;
}

function makeEllipsoid(nombre: string, datum: string, a: number, f: number): Ellipsoid {
  const b = a * (1 - f);
  const e2 = 2 * f - f * f;
  const ep2 = e2 / (1 - e2);
  return { nombre, datum, a, f, b, e2, ep2 };
}

export const GRS80 = makeEllipsoid(
  'GRS-80 (Geodetic Reference System 1980)',
  'SIRGAS / ETRS89 / NAD83 / ITRF',
  6378137.0,
  1 / 298.257222101,
);

export const HAYFORD = makeEllipsoid(
  'Internacional de Hayford 1924',
  'PSAD56 / ED50 / Bogotá 1975 / Campo Inchauspe / Datum 73',
  6378388.0,
  1 / 297.0,
);

export const CLARKE1866 = makeEllipsoid(
  'Clarke 1866',
  'NAD27 / Ocotepeque 1935',
  6378206.4,
  1 / 294.9786982138,
);

export const SAD69_EL = makeEllipsoid(
  'GRS-67 Sudamericano 1969',
  'SAD69 / Córrego Alegre',
  6378160.0,
  1 / 298.25,
);

export const PATVEN98 = {
  dx: -270.933,
  dy: 115.599,
  dz: -360.226,
  rx: -5.266,
  ry: -1.238,
  rz: 2.381,
  ds: -5.109,
  XM: 2464351.594,
  YM: -5783466.613,
  ZM: 974809.808,
} as const;

export interface HelmertParams {
  dx: number;
  dy: number;
  dz: number;
  rx?: number;
  ry?: number;
  rz?: number;
  ds?: number;
  XM?: number;
  YM?: number;
  ZM?: number;
}

export type UtmZone = number;

export interface DatumTransformationProfile {
  id: string;
  countryCode: string;
  countryName: string;
  shortLabel: string;
  name: string;
  methodSummary: string;
  authority: string;
  legacyShort: string;
  legacyDatumName: string;
  legalShort: string;
  legalDatumName: string;
  sourceEpsg: string;
  targetEpsg: string;
  defaultHuso: UtmZone;
  hemiSur: boolean;
  zoneLabel: string;
  sourceEllipsoid: Ellipsoid;
  targetEllipsoid: Ellipsoid;
  helmert: HelmertParams;
  cotaGeoidal: number;
}

export interface InputVertex {
  id: string;
  este: number;
  norte: number;
  z?: number;
  descripcion?: string;
}

export interface CadastralCountryDemo {
  code: string;
  name: string;
  parcelNombre: string;
  parcelLabel: string;
  sectorTag: string;
  estado: string;
  municipio: string;
  parroquia: string;
  legalAuthority: string;
  defaultProfileId: string;
  profileIds: string[];
  allowZoneSwitch?: boolean;
  availableZones?: number[];
  /** Coordenadas reales verificadas en el Datum Catastral Legal Vigente del país */
  legalSample: InputVertex[];
}

export const DATUM_PROFILES: Record<string, DatumTransformationProfile> = {
  // ── VENEZUELA (Múltiples marcos históricos hacia SIRGAS-REGVEN IGVSB / SUNAC) ──
  ve_canoa_patven98: {
    id: 've_canoa_patven98',
    countryCode: 'VE',
    countryName: 'Venezuela',
    shortLabel: 'La Canoa / PSAD56 → REGVEN (10P)',
    name: 'La Canoa / PSAD56 → SIRGAS-REGVEN (PATVEN-98 · 10P)',
    methodSummary: 'Molodensky-Badekas 10P Oficial IGVSB',
    authority: 'IGVSB / SUNAC Venezuela',
    legacyShort: 'PSAD56',
    legacyDatumName: 'La Canoa / PSAD56 (Hayford 1924)',
    legalShort: 'REGVEN',
    legalDatumName: 'SIRGAS-REGVEN (GRS80)',
    sourceEpsg: 'EPSG:24819',
    targetEpsg: 'EPSG:2202',
    defaultHuso: 19,
    hemiSur: false,
    zoneLabel: '19N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: PATVEN98,
    cotaGeoidal: -22.45,
  },
  ve_psad56_helmert7: {
    id: 've_psad56_helmert7',
    countryCode: 'VE',
    countryName: 'Venezuela',
    shortLabel: 'PSAD56 Nacional → REGVEN (7P)',
    name: 'PSAD56 Red Nacional → SIRGAS-REGVEN (Bursa-Wolf 7P)',
    methodSummary: 'Helmert Bursa-Wolf 7 Parámetros IGVSB',
    authority: 'IGVSB / SUNAC Venezuela',
    legacyShort: 'PSAD56',
    legacyDatumName: 'PSAD56 Red Nacional (Hayford 1924)',
    legalShort: 'REGVEN',
    legalDatumName: 'SIRGAS-REGVEN (GRS80)',
    sourceEpsg: 'EPSG:24819',
    targetEpsg: 'EPSG:2202',
    defaultHuso: 19,
    hemiSur: false,
    zoneLabel: '19N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: {
      dx: -197.4328,
      dy: 139.3852,
      dz: -192.8019,
      rx: -5.266,
      ry: -1.238,
      rz: 2.381,
      ds: -5.109,
    },
    cotaGeoidal: -22.45,
  },
  ve_dma_molodensky3: {
    id: 've_dma_molodensky3',
    countryCode: 'VE',
    countryName: 'Venezuela',
    shortLabel: 'PSAD56 DMA/NIMA → REGVEN (3P)',
    name: 'PSAD56 Cartografía DMA/NIMA → SIRGAS-REGVEN (3P)',
    methodSummary: 'Molodensky Geocéntrico Estándar 3P',
    authority: 'IGVSB / SUNAC Venezuela',
    legacyShort: 'PSAD56-DMA',
    legacyDatumName: 'PSAD56 Cartografía DMA / NIMA',
    legalShort: 'REGVEN',
    legalDatumName: 'SIRGAS-REGVEN (GRS80)',
    sourceEpsg: 'EPSG:24879',
    targetEpsg: 'EPSG:2202',
    defaultHuso: 19,
    hemiSur: false,
    zoneLabel: '19N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -270.0, dy: 115.0, dz: -360.0 },
    cotaGeoidal: -22.45,
  },
  ve_loma_quintana: {
    id: 've_loma_quintana',
    countryCode: 'VE',
    countryName: 'Venezuela',
    shortLabel: 'Loma Quintana 1911 → REGVEN',
    name: 'Loma Quintana 1911 → SIRGAS-REGVEN',
    methodSummary: 'Red Geodésica Clásica 1911 (3P)',
    authority: 'IGVSB / SUNAC Venezuela',
    legacyShort: 'LQ-1911',
    legacyDatumName: 'Datum Loma Quintana 1911 (Hayford)',
    legalShort: 'REGVEN',
    legalDatumName: 'SIRGAS-REGVEN (GRS80)',
    sourceEpsg: 'EPSG:4288',
    targetEpsg: 'EPSG:2202',
    defaultHuso: 19,
    hemiSur: false,
    zoneLabel: '19N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -283.0, dy: 132.0, dz: -371.0 },
    cotaGeoidal: -22.45,
  },
  ve_sad69_regven: {
    id: 've_sad69_regven',
    countryCode: 'VE',
    countryName: 'Venezuela',
    shortLabel: 'SAD69 → REGVEN',
    name: 'SAD69 Sudamericano → SIRGAS-REGVEN',
    methodSummary: 'Homologación Fronteriza SAD69 (3P)',
    authority: 'IGVSB / SUNAC Venezuela',
    legacyShort: 'SAD69',
    legacyDatumName: 'SAD69 (GRS-67 Sudamericano)',
    legalShort: 'REGVEN',
    legalDatumName: 'SIRGAS-REGVEN (GRS80)',
    sourceEpsg: 'EPSG:29189',
    targetEpsg: 'EPSG:2202',
    defaultHuso: 19,
    hemiSur: false,
    zoneLabel: '19N',
    sourceEllipsoid: SAD69_EL,
    targetEllipsoid: GRS80,
    helmert: { dx: -67.35, dy: 3.88, dz: -38.22 },
    cotaGeoidal: -20.0,
  },

  // ── COLOMBIA ──
  co_bogota_magna: {
    id: 'co_bogota_magna',
    countryCode: 'CO',
    countryName: 'Colombia',
    shortLabel: 'Bogotá 1975 → MAGNA-SIRGAS',
    name: 'Datum Bogotá 1975 → MAGNA-SIRGAS',
    methodSummary: 'Parámetros Oficiales IGAC (3P)',
    authority: 'IGAC Catastro Multipropósito',
    legacyShort: 'BOGOTA75',
    legacyDatumName: 'Datum Observatorio de Bogotá 1975',
    legalShort: 'MAGNA-SIRGAS',
    legalDatumName: 'MAGNA-SIRGAS (GRS80)',
    sourceEpsg: 'EPSG:4218',
    targetEpsg: 'EPSG:3116',
    defaultHuso: 18,
    hemiSur: false,
    zoneLabel: '18N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: 307.0, dy: 304.0, dz: -318.0 },
    cotaGeoidal: 14.5,
  },
  co_psad56_magna: {
    id: 'co_psad56_magna',
    countryCode: 'CO',
    countryName: 'Colombia',
    shortLabel: 'PSAD56 → MAGNA-SIRGAS',
    name: 'PSAD56 Colombia → MAGNA-SIRGAS',
    methodSummary: 'Traslación Geocéntrica PSAD56 (3P)',
    authority: 'IGAC Catastro Multipropósito',
    legacyShort: 'PSAD56',
    legacyDatumName: 'PSAD56 (Hayford 1924)',
    legalShort: 'MAGNA-SIRGAS',
    legalDatumName: 'MAGNA-SIRGAS (GRS80)',
    sourceEpsg: 'EPSG:24878',
    targetEpsg: 'EPSG:3116',
    defaultHuso: 18,
    hemiSur: false,
    zoneLabel: '18N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -279.0, dy: 175.0, dz: -379.0 },
    cotaGeoidal: 14.5,
  },

  // ── ECUADOR ──
  ec_psad56_sirgas: {
    id: 'ec_psad56_sirgas',
    countryCode: 'EC',
    countryName: 'Ecuador',
    shortLabel: 'PSAD56 → SIRGAS-ECU',
    name: 'PSAD56 → SIRGAS-ECU (UTM 17S)',
    methodSummary: 'Transformación IGM Ecuador (3P)',
    authority: 'IGM / Catastro Municipal GAD',
    legacyShort: 'PSAD56',
    legacyDatumName: 'PSAD56 (Hayford 1924)',
    legalShort: 'SIRGAS-ECU',
    legalDatumName: 'SIRGAS-ECU / WGS84 (GRS80)',
    sourceEpsg: 'EPSG:24877',
    targetEpsg: 'EPSG:32717',
    defaultHuso: 17,
    hemiSur: true,
    zoneLabel: '17S',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -278.0, dy: 171.0, dz: -367.0 },
    cotaGeoidal: 24.0,
  },
  ec_sad69_sirgas: {
    id: 'ec_sad69_sirgas',
    countryCode: 'EC',
    countryName: 'Ecuador',
    shortLabel: 'SAD69 → SIRGAS-ECU',
    name: 'SAD69 → SIRGAS-ECU (UTM 17S)',
    methodSummary: 'Homologación SAD69 IGM (3P)',
    authority: 'IGM / Catastro Municipal GAD',
    legacyShort: 'SAD69',
    legacyDatumName: 'SAD69 (GRS-67)',
    legalShort: 'SIRGAS-ECU',
    legalDatumName: 'SIRGAS-ECU / WGS84 (GRS80)',
    sourceEpsg: 'EPSG:29177',
    targetEpsg: 'EPSG:32717',
    defaultHuso: 17,
    hemiSur: true,
    zoneLabel: '17S',
    sourceEllipsoid: SAD69_EL,
    targetEllipsoid: GRS80,
    helmert: { dx: -48.0, dy: 3.0, dz: -44.0 },
    cotaGeoidal: 24.0,
  },

  // ── PERU ──
  pe_psad56_sirgas: {
    id: 'pe_psad56_sirgas',
    countryCode: 'PE',
    countryName: 'Perú',
    shortLabel: 'PSAD56 → SIRGAS-Perú',
    name: 'PSAD56 → SIRGAS-Perú / WGS84 (UTM 18S)',
    methodSummary: 'Parámetros Oficiales IGN / SNCP (3P)',
    authority: 'IGN / SUNARP SNCP Perú',
    legacyShort: 'PSAD56',
    legacyDatumName: 'PSAD56 Perú (Hayford 1924)',
    legalShort: 'SIRGAS-PE',
    legalDatumName: 'SIRGAS-Perú / WGS84 (GRS80)',
    sourceEpsg: 'EPSG:24878',
    targetEpsg: 'EPSG:32718',
    defaultHuso: 18,
    hemiSur: true,
    zoneLabel: '18S',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -279.0, dy: 175.0, dz: -379.0 },
    cotaGeoidal: 19.0,
  },

  // ── CHILE ──
  cl_psad56_sirgas: {
    id: 'cl_psad56_sirgas',
    countryCode: 'CL',
    countryName: 'Chile',
    shortLabel: 'PSAD56 → SIRGAS-Chile',
    name: 'PSAD56 → SIRGAS-Chile (UTM 19S)',
    methodSummary: 'Parámetros Oficiales IGM / SII (3P)',
    authority: 'IGM / SII Catastro Chile',
    legacyShort: 'PSAD56',
    legacyDatumName: 'PSAD56 Chile Central (Hayford)',
    legalShort: 'SIRGAS-CL',
    legalDatumName: 'SIRGAS-Chile (GRS80)',
    sourceEpsg: 'EPSG:24879',
    targetEpsg: 'EPSG:5361',
    defaultHuso: 19,
    hemiSur: true,
    zoneLabel: '19S',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -270.0, dy: 183.0, dz: -390.0 },
    cotaGeoidal: 29.0,
  },
  cl_sad69_sirgas: {
    id: 'cl_sad69_sirgas',
    countryCode: 'CL',
    countryName: 'Chile',
    shortLabel: 'SAD69 → SIRGAS-Chile',
    name: 'SAD69 → SIRGAS-Chile (UTM 19S)',
    methodSummary: 'Transformación SAD69 IGM Chile (3P)',
    authority: 'IGM / SII Catastro Chile',
    legacyShort: 'SAD69',
    legacyDatumName: 'SAD69 (GRS-67)',
    legalShort: 'SIRGAS-CL',
    legalDatumName: 'SIRGAS-Chile (GRS80)',
    sourceEpsg: 'EPSG:29179',
    targetEpsg: 'EPSG:5361',
    defaultHuso: 19,
    hemiSur: true,
    zoneLabel: '19S',
    sourceEllipsoid: SAD69_EL,
    targetEllipsoid: GRS80,
    helmert: { dx: -75.0, dy: -1.0, dz: -44.0 },
    cotaGeoidal: 29.0,
  },

  // ── ARGENTINA ──
  ar_inchauspe_posgar: {
    id: 'ar_inchauspe_posgar',
    countryCode: 'AR',
    countryName: 'Argentina',
    shortLabel: 'Campo Inchauspe 69 → POSGAR 2007',
    name: 'Campo Inchauspe 1969 → POSGAR 2007',
    methodSummary: 'Parámetros Oficiales IGN Argentina (3P)',
    authority: 'IGN / Catastros Provinciales',
    legacyShort: 'INCHAUSPE69',
    legacyDatumName: 'Campo Inchauspe 1969 (Hayford)',
    legalShort: 'POSGAR07',
    legalDatumName: 'POSGAR 2007 / SIRGAS (GRS80)',
    sourceEpsg: 'EPSG:4221',
    targetEpsg: 'EPSG:5348',
    defaultHuso: 21,
    hemiSur: true,
    zoneLabel: '21S',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -148.0, dy: 136.0, dz: 90.0 },
    cotaGeoidal: 16.0,
  },

  // ── BRASIL ──
  br_sad69_sirgas: {
    id: 'br_sad69_sirgas',
    countryCode: 'BR',
    countryName: 'Brasil',
    shortLabel: 'SAD69 → SIRGAS 2000',
    name: 'SAD69 → SIRGAS 2000 (UTM 23S)',
    methodSummary: 'Parámetros Oficiales IBGE / INCRA (3P)',
    authority: 'IBGE / INCRA Catastro Brasil',
    legacyShort: 'SAD69',
    legacyDatumName: 'SAD69 IBGE (GRS-67)',
    legalShort: 'SIRGAS2000',
    legalDatumName: 'SIRGAS 2000 (GRS80)',
    sourceEpsg: 'EPSG:29193',
    targetEpsg: 'EPSG:31983',
    defaultHuso: 23,
    hemiSur: true,
    zoneLabel: '23S',
    sourceEllipsoid: SAD69_EL,
    targetEllipsoid: GRS80,
    helmert: { dx: -67.35, dy: 3.88, dz: -38.22 },
    cotaGeoidal: -3.5,
  },
  br_corrego_sirgas: {
    id: 'br_corrego_sirgas',
    countryCode: 'BR',
    countryName: 'Brasil',
    shortLabel: 'Córrego Alegre 1970 → SIRGAS 2000',
    name: 'Córrego Alegre 1970 → SIRGAS 2000',
    methodSummary: 'Homologación IBGE Córrego Alegre (3P)',
    authority: 'IBGE / INCRA Catastro Brasil',
    legacyShort: 'CORREGO70',
    legacyDatumName: 'Córrego Alegre 1970 (Hayford)',
    legalShort: 'SIRGAS2000',
    legalDatumName: 'SIRGAS 2000 (GRS80)',
    sourceEpsg: 'EPSG:22523',
    targetEpsg: 'EPSG:31983',
    defaultHuso: 23,
    hemiSur: true,
    zoneLabel: '23S',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: { dx: -205.57, dy: 168.77, dz: -4.12 },
    cotaGeoidal: -3.5,
  },

  // ── MEXICO ──
  mx_nad27_itrf08: {
    id: 'mx_nad27_itrf08',
    countryCode: 'MX',
    countryName: 'México',
    shortLabel: 'NAD27 México → ITRF2008',
    name: 'NAD27 México → ITRF2008 (UTM 14N)',
    methodSummary: 'Transformación Oficial INEGI (3P)',
    authority: 'INEGI / Catastro Municipal México',
    legacyShort: 'NAD27-MX',
    legacyDatumName: 'NAD27 México (Clarke 1866)',
    legalShort: 'ITRF2008',
    legalDatumName: 'ITRF2008 / ITRF92 (GRS80)',
    sourceEpsg: 'EPSG:26714',
    targetEpsg: 'EPSG:6369',
    defaultHuso: 14,
    hemiSur: false,
    zoneLabel: '14N',
    sourceEllipsoid: CLARKE1866,
    targetEllipsoid: GRS80,
    helmert: { dx: -12.0, dy: 130.0, dz: 190.0 },
    cotaGeoidal: -7.5,
  },

  // ── COSTA RICA ──
  cr_ocotepeque_crsirgas: {
    id: 'cr_ocotepeque_crsirgas',
    countryCode: 'CR',
    countryName: 'Costa Rica',
    shortLabel: 'Ocotepeque 1935 → CR-SIRGAS',
    name: 'Ocotepeque 1935 → CR-SIRGAS (UTM 16N)',
    methodSummary: 'Transformación Catastral IGN (3P)',
    authority: 'IGN / Registro Inmobiliario CR',
    legacyShort: 'OCOTEPEQUE',
    legacyDatumName: 'Ocotepeque 1935 (Clarke 1866)',
    legalShort: 'CR-SIRGAS',
    legalDatumName: 'CR-SIRGAS (GRS80)',
    sourceEpsg: 'EPSG:5456',
    targetEpsg: 'EPSG:8907',
    defaultHuso: 16,
    hemiSur: false,
    zoneLabel: '16N',
    sourceEllipsoid: CLARKE1866,
    targetEllipsoid: GRS80,
    helmert: { dx: 205.0, dy: 96.0, dz: -298.0 },
    cotaGeoidal: 7.0,
  },

  // ── ESPAÑA ──
  es_ed50_etrs89: {
    id: 'es_ed50_etrs89',
    countryCode: 'ES',
    countryName: 'España',
    shortLabel: 'ED50 → ETRS89 (7P DGC)',
    name: 'ED50 Península → ETRS89 (R.D. 1071/2007)',
    methodSummary: 'Helmert 7P Oficial IGN / Catastro',
    authority: 'IGN / D.G. del Catastro España',
    legacyShort: 'ED50',
    legacyDatumName: 'ED50 Península Ibérica (Hayford)',
    legalShort: 'ETRS89',
    legalDatumName: 'ETRS89 (GRS80)',
    sourceEpsg: 'EPSG:23030',
    targetEpsg: 'EPSG:25830',
    defaultHuso: 30,
    hemiSur: false,
    zoneLabel: '30N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: {
      dx: -131.032,
      dy: -100.251,
      dz: -163.354,
      rx: 1.2438,
      ry: 0.0195,
      rz: 1.1436,
      ds: 9.39,
    },
    cotaGeoidal: 50.0,
  },

  // ── PORTUGAL ──
  pt_d73_etrs89: {
    id: 'pt_d73_etrs89',
    countryCode: 'PT',
    countryName: 'Portugal',
    shortLabel: 'Datum 73 → ETRS89 (7P DGT)',
    name: 'Datum 73 → ETRS89 (DGT Cadastro)',
    methodSummary: 'Bursa-Wolf 7P Oficial DGT',
    authority: 'DGT Cadastro Predial Portugal',
    legacyShort: 'DATUM73',
    legacyDatumName: 'Datum 73 Lisboa (Hayford 1924)',
    legalShort: 'ETRS89',
    legalDatumName: 'ETRS89 / PT-TM06 (GRS80)',
    sourceEpsg: 'EPSG:27493',
    targetEpsg: 'EPSG:25829',
    defaultHuso: 29,
    hemiSur: false,
    zoneLabel: '29N',
    sourceEllipsoid: HAYFORD,
    targetEllipsoid: GRS80,
    helmert: {
      dx: -231.0,
      dy: 102.6,
      dz: 29.8,
      rx: -0.615,
      ry: 0.198,
      rz: -0.881,
      ds: 1.79,
    },
    cotaGeoidal: 53.0,
  },

  // ── ESTADOS UNIDOS ──
  us_nad27_nad83: {
    id: 'us_nad27_nad83',
    countryCode: 'US',
    countryName: 'EE. UU.',
    shortLabel: 'NAD27 → NAD83 (2011)',
    name: 'NAD27 CONUS → NAD83 (2011) UTM 17N',
    methodSummary: 'Parámetros Oficiales NGS / County GIS',
    authority: 'NGS / County Cadastral GIS',
    legacyShort: 'NAD27',
    legacyDatumName: 'NAD27 CONUS (Clarke 1866)',
    legalShort: 'NAD83',
    legalDatumName: 'NAD83 (2011) (GRS80)',
    sourceEpsg: 'EPSG:26717',
    targetEpsg: 'EPSG:26917',
    defaultHuso: 17,
    hemiSur: false,
    zoneLabel: '17N',
    sourceEllipsoid: CLARKE1866,
    targetEllipsoid: GRS80,
    helmert: { dx: -8.0, dy: 160.0, dz: 176.0 },
    cotaGeoidal: -26.0,
  },
};

export const CADASTRAL_COUNTRIES: Record<string, CadastralCountryDemo> = {
  VE: {
    code: 'VE',
    name: 'Venezuela',
    parcelNombre: 'Parcela Catastral ED-020 · El Supí, Adícora',
    parcelLabel: 'Parcela ED-020',
    sectorTag: 'Venezuela (Real)',
    estado: 'FALCÓN',
    municipio: 'FALCÓN',
    parroquia: 'ADÍCORA',
    legalAuthority: 'IGVSB / SUNAC',
    defaultProfileId: 've_canoa_patven98',
    profileIds: [
      've_canoa_patven98',
      've_psad56_helmert7',
      've_dma_molodensky3',
      've_loma_quintana',
      've_sad69_regven',
    ],
    allowZoneSwitch: true,
    availableZones: [18, 19, 20],
    // Parcela real verificada ED020_(Adícora) (EDICTOS-MELIAN-2026-12-10.json · 825.27 m² · 115.25 m)
    legalSample: [
      { id: 'P1', este: 409808.28, norte: 1326935.44, z: 0 },
      { id: 'P2', este: 409808.32, norte: 1326908.92, z: 0 },
      { id: 'P3', este: 409776.08, norte: 1326910.05, z: 0 },
      { id: 'P4', este: 409779.33, norte: 1326937.32, z: 0 },
    ],
  },
  CO: {
    code: 'CO',
    name: 'Colombia',
    parcelNombre: 'Predio Urbano Chapinero · Bogotá',
    parcelLabel: 'Predio Chapinero',
    sectorTag: 'Colombia',
    estado: 'CUNDINAMARCA',
    municipio: 'BOGOTÁ D.C.',
    parroquia: 'CHAPINERO',
    legalAuthority: 'IGAC Catastro',
    defaultProfileId: 'co_bogota_magna',
    profileIds: ['co_bogota_magna', 'co_psad56_magna'],
    legalSample: [
      { id: 'P1', este: 604210.0, norte: 514320.0, z: 2560 },
      { id: 'P2', este: 604252.0, norte: 514318.5, z: 2560 },
      { id: 'P3', este: 604250.2, norte: 514284.0, z: 2560 },
      { id: 'P4', este: 604208.5, norte: 514285.5, z: 2560 },
    ],
  },
  EC: {
    code: 'EC',
    name: 'Ecuador',
    parcelNombre: 'Lote Catastral La Carolina · Quito',
    parcelLabel: 'Lote La Carolina',
    sectorTag: 'Ecuador',
    estado: 'PICHINCHA',
    municipio: 'QUITO',
    parroquia: 'IÑAQUITO',
    legalAuthority: 'IGM / GAD',
    defaultProfileId: 'ec_psad56_sirgas',
    profileIds: ['ec_psad56_sirgas', 'ec_sad69_sirgas'],
    legalSample: [
      { id: 'P1', este: 780540.0, norte: 9980020.0, z: 2780 },
      { id: 'P2', este: 780582.5, norte: 9980018.2, z: 2780 },
      { id: 'P3', este: 780580.1, norte: 9979976.4, z: 2780 },
      { id: 'P4', este: 780537.8, norte: 9979978.1, z: 2780 },
    ],
  },
  PE: {
    code: 'PE',
    name: 'Perú',
    parcelNombre: 'Predio San Isidro · Lima',
    parcelLabel: 'Predio San Isidro',
    sectorTag: 'Perú',
    estado: 'LIMA',
    municipio: 'SAN ISIDRO',
    parroquia: 'SAN ISIDRO',
    legalAuthority: 'IGN / SUNARP',
    defaultProfileId: 'pe_psad56_sirgas',
    profileIds: ['pe_psad56_sirgas'],
    legalSample: [
      { id: 'P1', este: 279050.0, norte: 8662420.0, z: 105 },
      { id: 'P2', este: 279092.4, norte: 8662417.8, z: 105 },
      { id: 'P3', este: 279090.1, norte: 8662381.2, z: 105 },
      { id: 'P4', este: 279047.6, norte: 8662383.5, z: 105 },
    ],
  },
  CL: {
    code: 'CL',
    name: 'Chile',
    parcelNombre: 'Rol Providencia · Santiago',
    parcelLabel: 'Rol Providencia',
    sectorTag: 'Chile',
    estado: 'METROPOLITANA',
    municipio: 'PROVIDENCIA',
    parroquia: 'PROVIDENCIA',
    legalAuthority: 'IGM / SII',
    defaultProfileId: 'cl_psad56_sirgas',
    profileIds: ['cl_psad56_sirgas', 'cl_sad69_sirgas'],
    legalSample: [
      { id: 'P1', este: 350220.0, norte: 6300620.0, z: 610 },
      { id: 'P2', este: 350262.0, norte: 6300616.5, z: 610 },
      { id: 'P3', este: 350258.5, norte: 6300578.0, z: 610 },
      { id: 'P4', este: 350216.5, norte: 6300581.5, z: 610 },
    ],
  },
  AR: {
    code: 'AR',
    name: 'Argentina',
    parcelNombre: 'Parcela Palermo · Buenos Aires',
    parcelLabel: 'Parcela Palermo',
    sectorTag: 'Argentina',
    estado: 'CABA',
    municipio: 'BUENOS AIRES',
    parroquia: 'PALERMO',
    legalAuthority: 'IGN / Catastro',
    defaultProfileId: 'ar_inchauspe_posgar',
    profileIds: ['ar_inchauspe_posgar'],
    legalSample: [
      { id: 'P1', este: 369660.0, norte: 6172620.0, z: 22 },
      { id: 'P2', este: 369698.0, norte: 6172617.0, z: 22 },
      { id: 'P3', este: 369695.0, norte: 6172579.0, z: 22 },
      { id: 'P4', este: 369657.0, norte: 6172582.0, z: 22 },
    ],
  },
  BR: {
    code: 'BR',
    name: 'Brasil',
    parcelNombre: 'Lote Jardins · São Paulo',
    parcelLabel: 'Lote Jardins',
    sectorTag: 'Brasil',
    estado: 'SÃO PAULO',
    municipio: 'SÃO PAULO',
    parroquia: 'JARDIM PAULISTA',
    legalAuthority: 'IBGE / INCRA',
    defaultProfileId: 'br_sad69_sirgas',
    profileIds: ['br_sad69_sirgas', 'br_corrego_sirgas'],
    legalSample: [
      { id: 'P1', este: 330060.0, norte: 7393020.0, z: 785 },
      { id: 'P2', este: 330098.5, norte: 7393018.0, z: 785 },
      { id: 'P3', este: 330096.2, norte: 7392979.0, z: 785 },
      { id: 'P4', este: 330057.8, norte: 7392981.0, z: 785 },
    ],
  },
  MX: {
    code: 'MX',
    name: 'México',
    parcelNombre: 'Predio Roma Norte · CDMX',
    parcelLabel: 'Predio Roma Norte',
    sectorTag: 'México',
    estado: 'CIUDAD DE MÉXICO',
    municipio: 'CUAUHTÉMOC',
    parroquia: 'ROMA NORTE',
    legalAuthority: 'INEGI / Catastro',
    defaultProfileId: 'mx_nad27_itrf08',
    profileIds: ['mx_nad27_itrf08'],
    legalSample: [
      { id: 'P1', este: 483210.0, norte: 2147120.0, z: 2240 },
      { id: 'P2', este: 483252.0, norte: 2147119.0, z: 2240 },
      { id: 'P3', este: 483251.0, norte: 2147082.0, z: 2240 },
      { id: 'P4', este: 483209.0, norte: 2147083.0, z: 2240 },
    ],
  },
  CR: {
    code: 'CR',
    name: 'Costa Rica',
    parcelNombre: 'Finca Sabana · San José',
    parcelLabel: 'Finca Sabana',
    sectorTag: 'Costa Rica',
    estado: 'SAN JOSÉ',
    municipio: 'CENTRAL',
    parroquia: 'MATA REDONDA',
    legalAuthority: 'IGN / Registro',
    defaultProfileId: 'cr_ocotepeque_crsirgas',
    profileIds: ['cr_ocotepeque_crsirgas'],
    legalSample: [
      { id: 'P1', este: 817820.0, norte: 1099320.0, z: 1140 },
      { id: 'P2', este: 817858.0, norte: 1099318.0, z: 1140 },
      { id: 'P3', este: 817856.0, norte: 1099282.0, z: 1140 },
      { id: 'P4', este: 817818.0, norte: 1099284.0, z: 1140 },
    ],
  },
  ES: {
    code: 'ES',
    name: 'España',
    parcelNombre: 'Parcela Catastral Salamanca · Madrid',
    parcelLabel: 'Parcela Salamanca',
    sectorTag: 'España',
    estado: 'MADRID',
    municipio: 'MADRID',
    parroquia: 'SALAMANCA',
    legalAuthority: 'IGN / D.G. Catastro',
    defaultProfileId: 'es_ed50_etrs89',
    profileIds: ['es_ed50_etrs89'],
    legalSample: [
      { id: 'P1', este: 441920.0, norte: 4475120.0, z: 660 },
      { id: 'P2', este: 441958.0, norte: 4475118.0, z: 660 },
      { id: 'P3', este: 441956.0, norte: 4475081.0, z: 660 },
      { id: 'P4', este: 441918.0, norte: 4475083.0, z: 660 },
    ],
  },
  PT: {
    code: 'PT',
    name: 'Portugal',
    parcelNombre: 'Prédio Avenidas Novas · Lisboa',
    parcelLabel: 'Prédio Lisboa',
    sectorTag: 'Portugal',
    estado: 'LISBOA',
    municipio: 'LISBOA',
    parroquia: 'AVENIDAS NOVAS',
    legalAuthority: 'DGT Cadastro',
    defaultProfileId: 'pt_d73_etrs89',
    profileIds: ['pt_d73_etrs89'],
    legalSample: [
      { id: 'P1', este: 487310.0, norte: 4287720.0, z: 85 },
      { id: 'P2', este: 487348.0, norte: 4287718.0, z: 85 },
      { id: 'P3', este: 487346.0, norte: 4287681.0, z: 85 },
      { id: 'P4', este: 487308.0, norte: 4287683.0, z: 85 },
    ],
  },
  US: {
    code: 'US',
    name: 'EE. UU.',
    parcelNombre: 'Parcel Brickell · Miami FL',
    parcelLabel: 'Parcel Brickell',
    sectorTag: 'EE. UU.',
    estado: 'FLORIDA',
    municipio: 'MIAMI-DADE',
    parroquia: 'BRICKELL',
    legalAuthority: 'NGS / County GIS',
    defaultProfileId: 'us_nad27_nad83',
    profileIds: ['us_nad27_nad83'],
    legalSample: [
      { id: 'P1', este: 581020.0, norte: 2849620.0, z: 3 },
      { id: 'P2', este: 581058.0, norte: 2849619.0, z: 3 },
      { id: 'P3', este: 581057.0, norte: 2849582.0, z: 3 },
      { id: 'P4', este: 581019.0, norte: 2849583.0, z: 3 },
    ],
  },
};

export interface TransformedVertex {
  id: string;
  esteOrig: number;
  norteOrig: number;
  este: number;
  norte: number;
  cota: number;
  cotaInyectada: boolean;
  lat: number;
  lng: number;
  deltaE: number;
  deltaN: number;
  dLineal: number;
  descripcion: string;
}

export interface PolygonLeg {
  from: string;
  to: string;
  distancia: number;
  rumbo: string;
  azimut: string;
}

export interface PolygonStats {
  areaM2: number;
  areaHa: number;
  perimeter: number;
  legs: PolygonLeg[];
}

export interface ProjectionMetrics {
  scaleFactorK: number;
  convergenceDeg: number;
  convergenceDms: string;
}

export interface TransformBatchResult {
  resultados: TransformedVertex[];
  stats: PolygonStats;
  projection: ProjectionMetrics;
  profileId: string;
  profileName: string;
  countryCode: string;
  countryName: string;
  authority: string;
  legacyShort: string;
  legacyDatumName: string;
  legalShort: string;
  legalDatumName: string;
  sourceCrs: string;
  targetCrs: string;
  huso: UtmZone;
  hemiSur: boolean;
  zoneLabel: string;
  qaqcPasado: boolean;
  maxDistDiffMm: number;
  transpuestos: number;
  deltaPromedioM: number;
  azimutDesplazamientoDeg: number;
}

const VE_ZONE_META: Record<number, { psad56: string; regven: string; label: string }> = {
  18: { psad56: 'EPSG:24818', regven: 'EPSG:2201', label: '18N' },
  19: { psad56: 'EPSG:24819', regven: 'EPSG:2202', label: '19N' },
  20: { psad56: 'EPSG:24820', regven: 'EPSG:2203', label: '20N' },
};

export class GeoEngine {
  static toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }

  static toDeg(rad: number): number {
    return (rad * 180) / Math.PI;
  }

  static _N(latR: number, el: Ellipsoid): number {
    const sinLat = Math.sin(latR);
    return el.a / Math.sqrt(1 - el.e2 * sinLat * sinLat);
  }

  static geoToCart(latDeg: number, lngDeg: number, h: number, el: Ellipsoid) {
    const lat = this.toRad(latDeg);
    const lng = this.toRad(lngDeg);
    const N = this._N(lat, el);
    return {
      X: (N + h) * Math.cos(lat) * Math.cos(lng),
      Y: (N + h) * Math.cos(lat) * Math.sin(lng),
      Z: (N * (1 - el.e2) + h) * Math.sin(lat),
    };
  }

  static cartToGeo(X: number, Y: number, Z: number, el: Ellipsoid) {
    const p = Math.sqrt(X * X + Y * Y);
    let lat = Math.atan2(Z, p * (1 - el.e2));
    for (let i = 0; i < 15; i++) {
      const N = this._N(lat, el);
      const newLat = Math.atan2(Z + el.e2 * N * Math.sin(lat), p);
      if (Math.abs(newLat - lat) < 1e-14) break;
      lat = newLat;
    }
    const lng = Math.atan2(Y, X);
    const N = this._N(lat, el);
    const h = Math.cos(lat) !== 0 ? p / Math.cos(lat) - N : Z / Math.sin(lat) - N * (1 - el.e2);
    return { lat: this.toDeg(lat), lng: this.toDeg(lng), h };
  }

  static geoToUTM(
    latDeg: number,
    lngDeg: number,
    huso: UtmZone,
    el: Ellipsoid = GRS80,
    hemiSur?: boolean,
  ) {
    const a = el.a;
    const e2 = el.e2;
    const ep2 = el.ep2;
    const k0 = 0.9996;
    const lon0 = huso * 6 - 183;
    const latR = this.toRad(latDeg);
    const lngR = this.toRad(lngDeg);
    const lng0R = this.toRad(lon0);

    const N = this._N(latR, el);
    const T = Math.tan(latR) ** 2;
    const C = ep2 * Math.cos(latR) ** 2;
    const A = Math.cos(latR) * (lngR - lng0R);

    const e4 = e2 * e2;
    const e6 = e4 * e2;
    const M =
      a *
      ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * latR -
        ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * latR) +
        ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * latR) -
        ((35 * e6) / 3072) * Math.sin(6 * latR));

    const A2 = A * A;
    const A3 = A2 * A;
    const A4 = A3 * A;
    const A5 = A4 * A;
    const A6 = A5 * A;

    const este =
      k0 *
        N *
        (A +
          ((1 - T + C) * A3) / 6 +
          ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A5) / 120) +
      500000.0;

    let norte =
      k0 *
      (M +
        N *
          Math.tan(latR) *
          (A2 / 2 +
            ((5 - T + 9 * C + 4 * C * C) * A4) / 24 +
            ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A6) / 720));

    const isSouth = hemiSur ?? latDeg < 0;
    if (isSouth && latDeg < 0) norte += 10000000.0;

    return {
      este: Math.round(este * 1000) / 1000,
      norte: Math.round(norte * 1000) / 1000,
    };
  }

  static utmToGeo(
    este: number,
    norte: number,
    huso: UtmZone,
    hemiSur = false,
    el: Ellipsoid = GRS80,
  ) {
    const k0 = 0.9996;
    const a = el.a;
    const e2 = el.e2;
    const ep2 = el.ep2;
    const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    const lon0 = this.toRad(huso * 6 - 183);

    const x = este - 500000.0;
    let y = norte;
    if (hemiSur) y -= 10000000.0;

    const e4 = e2 * e2;
    const e6 = e4 * e2;
    const M0 = y / k0;
    const mu = M0 / (a * (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));

    const e12 = e1 * e1;
    const e13 = e12 * e1;
    const e14 = e13 * e1;
    const phi1 =
      mu +
      ((3 * e1) / 2 - (27 * e13) / 32) * Math.sin(2 * mu) +
      ((21 * e12) / 16 - (55 * e14) / 32) * Math.sin(4 * mu) +
      ((151 * e13) / 96) * Math.sin(6 * mu) +
      ((1097 * e14) / 512) * Math.sin(8 * mu);

    const N1 = this._N(phi1, el);
    const T1 = Math.tan(phi1) ** 2;
    const C1 = ep2 * Math.cos(phi1) ** 2;
    const R1 = (a * (1 - e2)) / Math.pow(1 - e2 * Math.sin(phi1) ** 2, 1.5);
    const D = x / (N1 * k0);
    const D2 = D * D;
    const D3 = D2 * D;
    const D4 = D3 * D;
    const D5 = D4 * D;
    const D6 = D5 * D;

    const lat =
      phi1 -
      ((N1 * Math.tan(phi1)) / R1) *
        (D2 / 2 -
          ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * ep2) * D4) / 24 +
          ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * ep2 - 3 * C1 * C1) * D6) / 720);

    const lng =
      lon0 +
      (1 / Math.cos(phi1)) *
        (D -
          ((1 + 2 * T1 + C1) * D3) / 6 +
          ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * ep2 + 24 * T1 * T1) * D5) / 120);

    return { lat: this.toDeg(lat), lng: this.toDeg(lng) };
  }

  /**
   * Transformación Helmert 3D generalizada (3P geocéntrica, 7P Bursa-Wolf, 10P Molodensky-Badekas).
   */
  static helmert3D(X: number, Y: number, Z: number, p: HelmertParams, inverso = false) {
    const rxR = this.toRad((p.rx ?? 0) / 3600);
    const ryR = this.toRad((p.ry ?? 0) / 3600);
    const rzR = this.toRad((p.rz ?? 0) / 3600);
    const s = 1 + (p.ds ?? 0) * 1e-6;
    const xm = p.XM ?? 0;
    const ym = p.YM ?? 0;
    const zm = p.ZM ?? 0;

    if (!inverso) {
      const dX = X - xm;
      const dY = Y - ym;
      const dZ = Z - zm;
      return {
        X: s * (dX + rzR * dY - ryR * dZ) + xm + p.dx,
        Y: s * (-rzR * dX + dY + rxR * dZ) + ym + p.dy,
        Z: s * (ryR * dX - rxR * dY + dZ) + zm + p.dz,
      };
    }

    const dX = X - xm - p.dx;
    const dY = Y - ym - p.dy;
    const dZ = Z - zm - p.dz;
    const sI = 1 / s;
    return {
      X: sI * (dX - rzR * dY + ryR * dZ) + xm,
      Y: sI * (rzR * dX + dY - rxR * dZ) + ym,
      Z: sI * (-ryR * dX + rxR * dY + dZ) + zm,
    };
  }

  static computeProjectionMetrics(
    latDeg: number,
    lngDeg: number,
    huso: UtmZone,
    el: Ellipsoid = GRS80,
  ): ProjectionMetrics {
    const lon0 = huso * 6 - 183;
    const latR = this.toRad(latDeg);
    const dLonR = this.toRad(lngDeg - lon0);
    const k0 = 0.9996;
    const cosPhi = Math.cos(latR);
    const sinPhi = Math.sin(latR);
    const C = el.ep2 * cosPhi * cosPhi;

    const k = k0 * (1 + ((1 + C) * cosPhi * cosPhi * dLonR * dLonR) / 2);
    const convRad =
      dLonR * sinPhi * (1 + ((1 + 3 * C + 2 * C * C) * cosPhi * cosPhi * dLonR * dLonR) / 3);
    const convDeg = this.toDeg(convRad);

    const sign = convDeg < 0 ? '-' : '+';
    const abs = Math.abs(convDeg);
    const d = Math.floor(abs);
    const mFloat = (abs - d) * 60;
    const m = Math.floor(mFloat);
    const s = Math.round((mFloat - m) * 60);

    return {
      scaleFactorK: Number(k.toFixed(6)),
      convergenceDeg: Number(convDeg.toFixed(6)),
      convergenceDms: `${sign}${d}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`,
    };
  }

  static formatRumbo(dE: number, dN: number) {
    const azRad = Math.atan2(dE, dN);
    let azDeg = (azRad * 180) / Math.PI;
    if (azDeg < 0) azDeg += 360;

    let ns = 'N';
    let ew = 'E';
    let rDeg = azDeg;

    if (azDeg >= 0 && azDeg <= 90) {
      ns = 'N';
      ew = 'E';
      rDeg = azDeg;
    } else if (azDeg > 90 && azDeg <= 180) {
      ns = 'S';
      ew = 'E';
      rDeg = 180 - azDeg;
    } else if (azDeg > 180 && azDeg <= 270) {
      ns = 'S';
      ew = 'W';
      rDeg = azDeg - 180;
    } else {
      ns = 'N';
      ew = 'W';
      rDeg = 360 - azDeg;
    }

    const d = Math.floor(rDeg);
    const mFloat = (rDeg - d) * 60;
    const m = Math.floor(mFloat);
    const s = Math.round((mFloat - m) * 60);
    return {
      azimut: `${azDeg.toFixed(2)}°`,
      rumbo: `${ns} ${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}" ${ew}`,
    };
  }

  static calculatePolygonStats(vertices: Array<{ id: string; este: number; norte: number }>): PolygonStats {
    if (!vertices || vertices.length < 2) {
      return { areaM2: 0, areaHa: 0, perimeter: 0, legs: [] };
    }
    let area = 0;
    let perimeter = 0;
    const legs: PolygonLeg[] = [];

    for (let i = 0; i < vertices.length; i++) {
      const p1 = vertices[i];
      const p2 = vertices[(i + 1) % vertices.length];
      area += p1.este * p2.norte - p2.este * p1.norte;
      const dE = p2.este - p1.este;
      const dN = p2.norte - p1.norte;
      const dist = Math.hypot(dE, dN);
      perimeter += dist;
      const { rumbo, azimut } = this.formatRumbo(dE, dN);
      legs.push({
        from: p1.id,
        to: p2.id,
        distancia: Math.round(dist * 1000) / 1000,
        rumbo,
        azimut,
      });
    }

    const areaM2 = Math.round((Math.abs(area) / 2) * 100) / 100;
    return {
      areaM2,
      areaHa: Math.round((areaM2 / 10000) * 10000) / 10000,
      perimeter: Math.round(perimeter * 100) / 100,
      legs,
    };
  }

  /**
   * Construye los vértices de entrada en el Datum Antiguo del perfil seleccionado
   * proyectando hacia atrás las coordenadas legales verificadas de la parcela del país,
   * para luego demostrar en vivo la transformación oficial Antiguo -> Legal Vigente.
   */
  static buildDemoVerticesForProfile(profileId: string): InputVertex[] {
    const profile = DATUM_PROFILES[profileId] || DATUM_PROFILES.ve_canoa_patven98;
    const country = CADASTRAL_COUNTRIES[profile.countryCode] || CADASTRAL_COUNTRIES.VE;

    return country.legalSample.map((v) => {
      const zVal = Number(v.z ?? 0);
      const hCalc = zVal === 0 ? profile.cotaGeoidal : zVal;
      const geoLegal = this.utmToGeo(
        v.este,
        v.norte,
        profile.defaultHuso,
        profile.hemiSur,
        profile.targetEllipsoid,
      );
      const cartLegal = this.geoToCart(geoLegal.lat, geoLegal.lng, hCalc, profile.targetEllipsoid);
      const cartLegacy = this.helmert3D(
        cartLegal.X,
        cartLegal.Y,
        cartLegal.Z,
        profile.helmert,
        true,
      );
      const geoLegacy = this.cartToGeo(
        cartLegacy.X,
        cartLegacy.Y,
        cartLegacy.Z,
        profile.sourceEllipsoid,
      );
      const utmLegacy = this.geoToUTM(
        geoLegacy.lat,
        geoLegacy.lng,
        profile.defaultHuso,
        profile.sourceEllipsoid,
        profile.hemiSur,
      );
      return {
        id: v.id,
        este: utmLegacy.este,
        norte: utmLegacy.norte,
        z: zVal,
        descripcion: `VERTICE_${profile.legacyShort}`,
      };
    });
  }

  /**
   * Ejecuta la transformación oficial unidireccional:
   * Datum Antiguo -> Datum Catastral Legal Vigente del país.
   */
  static transformBatch(
    vertices: InputVertex[],
    options: {
      profileId?: string;
      huso?: UtmZone;
    } = {},
  ): TransformBatchResult {
    const profile =
      DATUM_PROFILES[options.profileId || 've_canoa_patven98'] ||
      DATUM_PROFILES.ve_canoa_patven98;
    const huso: UtmZone = options.huso ?? profile.defaultHuso;
    const hemiSur = profile.hemiSur;
    const elSrc = profile.sourceEllipsoid;
    const elDest = profile.targetEllipsoid;

    let transpuestos = 0;
    const normalizados = vertices.map((v, idx) => {
      let n = Number(v.norte);
      let e = Number(v.este);
      if (e > n && e > 1000000) {
        [n, e] = [e, n];
        transpuestos++;
      }
      return {
        id: v.id || `P${idx + 1}`,
        esteOrig: Math.round(e * 1000) / 1000,
        norteOrig: Math.round(n * 1000) / 1000,
        zOrig: Number(v.z ?? 0),
        descripcion: v.descripcion || `VERTICE_${profile.legalShort}`,
      };
    });

    const distOrig = new Map<string, number>();
    for (let i = 0; i < normalizados.length; i++) {
      for (let j = i + 1; j < normalizados.length; j++) {
        const a = normalizados[i];
        const b = normalizados[j];
        distOrig.set(`${i}_${j}`, Math.hypot(a.esteOrig - b.esteOrig, a.norteOrig - b.norteOrig));
      }
    }

    const resultados: TransformedVertex[] = normalizados.map((v) => {
      const cotaInyectada = v.zOrig === 0;
      const cota = Math.round((cotaInyectada ? profile.cotaGeoidal : v.zOrig) * 1000) / 1000;

      const geoO = this.utmToGeo(v.esteOrig, v.norteOrig, huso, hemiSur, elSrc);
      const cartO = this.geoToCart(geoO.lat, geoO.lng, cota, elSrc);
      const cartD = this.helmert3D(cartO.X, cartO.Y, cartO.Z, profile.helmert, false);
      const geoD = this.cartToGeo(cartD.X, cartD.Y, cartD.Z, elDest);
      const utmD = this.geoToUTM(geoD.lat, geoD.lng, huso, elDest, hemiSur);
      const dE = Math.round((utmD.este - v.esteOrig) * 1000) / 1000;
      const dN = Math.round((utmD.norte - v.norteOrig) * 1000) / 1000;

      return {
        id: v.id,
        esteOrig: v.esteOrig,
        norteOrig: v.norteOrig,
        este: utmD.este,
        norte: utmD.norte,
        cota,
        cotaInyectada,
        lat: geoD.lat,
        lng: geoD.lng,
        deltaE: dE,
        deltaN: dN,
        dLineal: Math.round(Math.hypot(dE, dN) * 1000) / 1000,
        descripcion: v.descripcion,
      };
    });

    let maxDistDiffMm = 0;
    for (let i = 0; i < resultados.length; i++) {
      for (let j = i + 1; j < resultados.length; j++) {
        const d0 = distOrig.get(`${i}_${j}`) ?? 0;
        const d1 = Math.hypot(
          resultados[i].este - resultados[j].este,
          resultados[i].norte - resultados[j].norte,
        );
        const diffMm = Math.abs(d0 - d1) * 1000;
        if (diffMm > maxDistDiffMm) maxDistDiffMm = diffMm;
      }
    }

    const stats = this.calculatePolygonStats(resultados);
    const avgLat = resultados.reduce((acc, r) => acc + r.lat, 0) / Math.max(1, resultados.length);
    const avgLng = resultados.reduce((acc, r) => acc + r.lng, 0) / Math.max(1, resultados.length);
    const avgDeltaE = resultados.reduce((acc, r) => acc + r.deltaE, 0) / Math.max(1, resultados.length);
    const avgDeltaN = resultados.reduce((acc, r) => acc + r.deltaN, 0) / Math.max(1, resultados.length);
    const deltaPromedioM = Math.round(Math.hypot(avgDeltaE, avgDeltaN) * 1000) / 1000;
    const rawAzDeg = (Math.atan2(avgDeltaE, avgDeltaN) * 180) / Math.PI;
    const azimutDesplazamientoDeg =
      Math.round((((rawAzDeg % 360) + 360) % 360) * 100) / 100;
    const projection = this.computeProjectionMetrics(avgLat, avgLng, huso, elDest);

    let sourceCrs = profile.sourceEpsg;
    let targetCrs = profile.targetEpsg;
    let zoneLabel = profile.zoneLabel;
    if (profile.countryCode === 'VE' && VE_ZONE_META[huso]) {
      sourceCrs = VE_ZONE_META[huso].psad56;
      targetCrs = VE_ZONE_META[huso].regven;
      zoneLabel = VE_ZONE_META[huso].label;
    }

    return {
      resultados,
      stats,
      projection,
      profileId: profile.id,
      profileName: profile.name,
      countryCode: profile.countryCode,
      countryName: profile.countryName,
      authority: profile.authority,
      legacyShort: profile.legacyShort,
      legacyDatumName: profile.legacyDatumName,
      legalShort: profile.legalShort,
      legalDatumName: profile.legalDatumName,
      sourceCrs,
      targetCrs,
      huso,
      hemiSur,
      zoneLabel,
      qaqcPasado: maxDistDiffMm <= 1.5,
      maxDistDiffMm: Math.round(maxDistDiffMm * 100) / 100,
      transpuestos,
      deltaPromedioM,
      azimutDesplazamientoDeg,
    };
  }
}
