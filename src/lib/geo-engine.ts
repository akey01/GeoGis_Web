/**
 * GeoEngine TS — Motor Geodésico Determinista para GEOGIS_WEB
 * Implementación tipada de IGVSB / PATVEN-98 (10 parámetros Molodensky-Badekas) y RIGIDA02.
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

export const HAYFORD = makeEllipsoid(
  'Internacional de Hayford 1924',
  'La Canoa (PSAD-56)',
  6378388.0,
  1 / 297.0,
);

export const GRS80 = makeEllipsoid(
  'GRS-80 (Geodetic Reference System 1980)',
  'SIRGAS-REGVEN',
  6378137.0,
  1 / 298.257222101,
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

export type UtmZone = 18 | 19 | 20;
export type TransformMethod = 'badekas' | 'rigida02';
export type TransformDirection = 'canoa_regven' | 'regven_canoa';

export const CRS_BY_ZONE: Record<
  UtmZone,
  { psad56: string; regven: string; region: string; centralMeridianDeg: number }
> = {
  18: {
    psad56: 'EPSG:24818',
    regven: 'EPSG:2201',
    region: 'Occidente (Zulia, Andes, Barinas, Apure)',
    centralMeridianDeg: -75,
  },
  19: {
    psad56: 'EPSG:24819',
    regven: 'EPSG:2202',
    region: 'Centro / Falcón (Adícora, Aragua, Carabobo, Caracas)',
    centralMeridianDeg: -69,
  },
  20: {
    psad56: 'EPSG:24820',
    regven: 'EPSG:2203',
    region: 'Oriente (Anzoátegui, Monagas, Sucre, Bolívar)',
    centralMeridianDeg: -63,
  },
};

export interface InputVertex {
  id: string;
  este: number;
  norte: number;
  z?: number;
  descripcion?: string;
}

export interface PresetConfig {
  id: string;
  nombre: string;
  parcelLabel: string;
  sectorTag: string;
  estado: string;
  municipio: string;
  parroquia: string;
  de: number;
  dn: number;
  cotaGeoidal: number;
  huso: UtmZone;
  sample: InputVertex[];
}

export const GEODETIC_PRESETS: Record<string, PresetConfig> = {
  al318: {
    id: 'al318',
    nombre: 'Adícora AL-318 (Hito Oficial IGVSB)',
    parcelLabel: 'Parcela Activa',
    sectorTag: 'Adícora AL-318 (19N)',
    estado: 'FALCÓN',
    municipio: 'FALCÓN',
    parroquia: 'ADÍCORA',
    de: -204.33,
    dn: -311.54,
    cotaGeoidal: -22.45,
    huso: 19,
    sample: [
      { id: 'P1', este: 409662.26, norte: 1327653.22, z: 0 },
      { id: 'P2', este: 409785.4, norte: 1327660.11, z: 0 },
      { id: 'P3', este: 409792.15, norte: 1327540.8, z: 0 },
      { id: 'P4', este: 409668.9, norte: 1327535.45, z: 0 },
    ],
  },
  buchuaco: {
    id: 'buchuaco',
    nombre: 'Sector Buchuaco (Paraguaná)',
    parcelLabel: 'Predio Buchuaco',
    sectorTag: 'Buchuaco (19N)',
    estado: 'FALCÓN',
    municipio: 'FALCÓN',
    parroquia: 'PUEBLO NUEVO',
    de: -217.52,
    dn: -320.13,
    cotaGeoidal: -22.45,
    huso: 19,
    sample: [
      { id: 'P1', este: 411195.122, norte: 1320300.764, z: 0 },
      { id: 'P2', este: 411280.45, norte: 1320315.9, z: 0 },
      { id: 'P3', este: 411292.11, norte: 1320210.44, z: 0 },
      { id: 'P4', este: 411201.3, norte: 1320198.2, z: 0 },
    ],
  },
  valencia: {
    id: 'valencia',
    nombre: 'Zona Industrial Carabobo (Lote 04)',
    parcelLabel: 'Lote Industrial 04',
    sectorTag: 'Carabobo (19N)',
    estado: 'CARABOBO',
    municipio: 'VALENCIA',
    parroquia: 'RAFAEL URDANETA',
    de: -204.33,
    dn: -311.54,
    cotaGeoidal: -21.8,
    huso: 19,
    sample: [
      { id: 'P1', este: 609320.44, norte: 1124592.12, z: 432.1 },
      { id: 'P2', este: 609445.19, norte: 1124610.76, z: 432.4 },
      { id: 'P3', este: 609470.88, norte: 1124510.2, z: 431.9 },
      { id: 'P4', este: 609342.12, norte: 1124495.48, z: 431.7 },
    ],
  },
  caracas: {
    id: 'caracas',
    nombre: 'Miranda / Oriente (Huso 20N)',
    parcelLabel: 'Parcela Chacao',
    sectorTag: 'Miranda (20N)',
    estado: 'MIRANDA',
    municipio: 'CHACAO',
    parroquia: 'CHACAO',
    de: -204.33,
    dn: -311.54,
    cotaGeoidal: -18.2,
    huso: 20,
    sample: [
      { id: 'P1', este: 190420.55, norte: 1162340.12, z: 895.4 },
      { id: 'P2', este: 190512.8, norte: 1162348.6, z: 896.1 },
      { id: 'P3', este: 190519.1, norte: 1162254.25, z: 894.8 },
      { id: 'P4', este: 190426.4, norte: 1162245.9, z: 894.2 },
    ],
  },
  maracaibo: {
    id: 'maracaibo',
    nombre: 'Zulia / Occidente (Huso 18N)',
    parcelLabel: 'Predio Maracaibo',
    sectorTag: 'Zulia (18N)',
    estado: 'ZULIA',
    municipio: 'MARACAIBO',
    parroquia: 'OLEGARIO VILLALOBOS',
    de: -204.33,
    dn: -311.54,
    cotaGeoidal: -15.6,
    huso: 18,
    sample: [
      { id: 'P1', este: 211450.25, norte: 1178410.8, z: 12.4 },
      { id: 'P2', este: 211562.4, norte: 1178418.15, z: 12.6 },
      { id: 'P3', este: 211568.9, norte: 1178312.5, z: 12.1 },
      { id: 'P4', este: 211454.1, norte: 1178306.9, z: 12.0 },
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
  sourceCrs: string;
  targetCrs: string;
  method: TransformMethod;
  direction: TransformDirection;
  huso: UtmZone;
  qaqcPasado: boolean;
  maxDistDiffMm: number;
  transpuestos: number;
  deltaPromedioM: number;
  azimutDesplazamientoDeg: number;
}

export class GeoEngine {
  static RIGIDA02_DELTA_ESTE = -204.33;
  static RIGIDA02_DELTA_NORTE = -311.54;
  static RIGIDA02_COTA_GEOIDAL = -22.45;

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

  static geoToUTM(latDeg: number, lngDeg: number, huso: UtmZone, el: Ellipsoid) {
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

    if (latDeg < 0) norte += 10000000.0;

    return {
      este: Math.round(este * 1000) / 1000,
      norte: Math.round(norte * 1000) / 1000,
      huso,
    };
  }

  static utmToGeo(este: number, norte: number, huso: UtmZone, hemiSur: boolean, el: Ellipsoid) {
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

  static badekas(X: number, Y: number, Z: number, inverso: boolean) {
    const p = PATVEN98;
    const rxR = this.toRad(p.rx / 3600);
    const ryR = this.toRad(p.ry / 3600);
    const rzR = this.toRad(p.rz / 3600);
    const s = 1 + p.ds * 1e-6;

    if (!inverso) {
      const dX = X - p.XM;
      const dY = Y - p.YM;
      const dZ = Z - p.ZM;
      return {
        X: s * (dX + rzR * dY - ryR * dZ) + p.XM + p.dx,
        Y: s * (-rzR * dX + dY + rxR * dZ) + p.YM + p.dy,
        Z: s * (ryR * dX - rxR * dY + dZ) + p.ZM + p.dz,
      };
    } else {
      const dX = X - p.XM - p.dx;
      const dY = Y - p.YM - p.dy;
      const dZ = Z - p.ZM - p.dz;
      const sI = 1 / s;
      return {
        X: sI * (dX - rzR * dY + ryR * dZ) + p.XM,
        Y: sI * (rzR * dX + dY - rxR * dZ) + p.YM,
        Z: sI * (-ryR * dX + rxR * dY + dZ) + p.ZM,
      };
    }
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
    const t = Math.tan(latR);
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

  static transformBatch(
    vertices: InputVertex[],
    options: {
      huso?: UtmZone;
      method?: TransformMethod;
      direction?: TransformDirection;
      deltaEste?: number;
      deltaNorte?: number;
      cotaGeoidal?: number;
    } = {},
  ): TransformBatchResult {
    const huso: UtmZone = options.huso ?? 19;
    const method: TransformMethod = options.method ?? 'badekas';
    const direction: TransformDirection = options.direction ?? 'canoa_regven';
    const inv = direction === 'regven_canoa';
    const cotaGeoidal = Number.isFinite(options.cotaGeoidal)
      ? (options.cotaGeoidal as number)
      : this.RIGIDA02_COTA_GEOIDAL;

    let transpuestos = 0;
    const normalizados = vertices.map((v, idx) => {
      let n = Number(v.norte);
      let e = Number(v.este);
      if (e > n && e > 1000000) {
        [n, e] = [e, n];
        transpuestos++;
      }
      return {
        id: v.id || `V-${String(idx + 1).padStart(2, '0')}`,
        esteOrig: Math.round(e * 1000) / 1000,
        norteOrig: Math.round(n * 1000) / 1000,
        zOrig: Number(v.z ?? 0),
        descripcion: v.descripcion || (inv ? 'VERTICE_PSAD56' : 'VERTICE_SANEADO_REGVEN'),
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

    const rawDe = Number.isFinite(options.deltaEste)
      ? (options.deltaEste as number)
      : this.RIGIDA02_DELTA_ESTE;
    const rawDn = Number.isFinite(options.deltaNorte)
      ? (options.deltaNorte as number)
      : this.RIGIDA02_DELTA_NORTE;
    const deltaEApplied = inv ? -rawDe : rawDe;
    const deltaNApplied = inv ? -rawDn : rawDn;
    const elDest = inv ? HAYFORD : GRS80;

    const resultados: TransformedVertex[] = normalizados.map((v) => {
      const cotaInyectada = v.zOrig === 0;
      const cota = Math.round((cotaInyectada ? cotaGeoidal : v.zOrig) * 1000) / 1000;

      if (method === 'rigida02') {
        const este = Math.round((v.esteOrig + deltaEApplied) * 1000) / 1000;
        const norte = Math.round((v.norteOrig + deltaNApplied) * 1000) / 1000;
        const geoD = this.utmToGeo(este, norte, huso, false, elDest);
        return {
          id: v.id,
          esteOrig: v.esteOrig,
          norteOrig: v.norteOrig,
          este,
          norte,
          cota,
          cotaInyectada,
          lat: geoD.lat,
          lng: geoD.lng,
          deltaE: Math.round(deltaEApplied * 1000) / 1000,
          deltaN: Math.round(deltaNApplied * 1000) / 1000,
          dLineal: Math.round(Math.hypot(deltaEApplied, deltaNApplied) * 1000) / 1000,
          descripcion: v.descripcion,
        };
      }

      const elO = inv ? GRS80 : HAYFORD;
      const geoO = this.utmToGeo(v.esteOrig, v.norteOrig, huso, false, elO);
      const cartO = this.geoToCart(geoO.lat, geoO.lng, cota, elO);
      const cartD = this.badekas(cartO.X, cartO.Y, cartO.Z, inv);
      const geoD = this.cartToGeo(cartD.X, cartD.Y, cartD.Z, elDest);
      const utmD = this.geoToUTM(geoD.lat, geoD.lng, huso, elDest);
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
    const crs = CRS_BY_ZONE[huso];

    return {
      resultados,
      stats,
      projection,
      sourceCrs: inv ? crs.regven : crs.psad56,
      targetCrs: inv ? crs.psad56 : crs.regven,
      method,
      direction,
      huso,
      qaqcPasado: maxDistDiffMm <= 1.5,
      maxDistDiffMm: Math.round(maxDistDiffMm * 100) / 100,
      transpuestos,
      deltaPromedioM,
      azimutDesplazamientoDeg,
    };
  }

  static generateCivilCAD(vertices: TransformedVertex[]): string {
    return vertices
      .map((v, i) => {
        const id = v.id || `P${i + 1}`;
        const e = v.este.toFixed(3);
        const n = v.norte.toFixed(3);
        const z = v.cota.toFixed(3);
        return `${id},${e},${n},${z},${v.descripcion || 'VERTICE_SANEADO_REGVEN'}`;
      })
      .join('\n');
  }

  static generateGeoJSON(
    vertices: TransformedVertex[],
    meta: { projectName?: string; targetCrs?: string; huso?: UtmZone; stats?: PolygonStats } = {},
  ): string {
    const stats = meta.stats ?? this.calculatePolygonStats(vertices);
    const ring = vertices.map((v) => [Number(v.lng.toFixed(8)), Number(v.lat.toFixed(8))]);
    if (ring.length >= 3) ring.push(ring[0]);

    const fc = {
      type: 'FeatureCollection',
      name: meta.projectName || 'GeoGIS6_Muestra',
      features: [
        ...(ring.length >= 4
          ? [
              {
                type: 'Feature',
                properties: {
                  nombre: meta.projectName || 'Parcela_GeoGIS6',
                  crs_utm: meta.targetCrs || 'EPSG:2202',
                  huso: `${meta.huso ?? 19}N`,
                  area_m2: stats.areaM2,
                  area_ha: stats.areaHa,
                  perimetro_m: stats.perimeter,
                },
                geometry: {
                  type: 'Polygon',
                  coordinates: [ring],
                },
              },
            ]
          : []),
        ...vertices.map((v) => ({
          type: 'Feature',
          properties: {
            id: v.id,
            este_utm: v.este,
            norte_utm: v.norte,
            cota_z: v.cota,
          },
          geometry: {
            type: 'Point',
            coordinates: [Number(v.lng.toFixed(8)), Number(v.lat.toFixed(8))],
          },
        })),
      ],
    };

    return JSON.stringify(fc, null, 2);
  }

  static generateGML(
    vertices: TransformedVertex[],
    meta: { projectName?: string; targetCrs?: string; huso?: UtmZone; stats?: PolygonStats } = {},
  ): string {
    const stats = meta.stats ?? this.calculatePolygonStats(vertices);
    const srs = meta.targetCrs || 'EPSG:2202';
    const ringPoints = vertices.length >= 3 ? [...vertices, vertices[0]] : vertices;
    const posList = ringPoints.map((v) => `${v.este.toFixed(3)} ${v.norte.toFixed(3)}`).join(' ');

    return `<?xml version="1.0" encoding="UTF-8"?>
<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2" gml:id="GeoGIS6_Export">
  <gml:name>${meta.projectName || 'Parcela_GeoGIS6'}</gml:name>
  <gml:featureMember>
    <GeoGIS6Parcel gml:id="P1">
      <gml:name>${meta.projectName || 'Parcela_GeoGIS6'}</gml:name>
      <areaM2>${stats.areaM2.toFixed(2)}</areaM2>
      <perimetroM>${stats.perimeter.toFixed(2)}</perimetroM>
      <huso>${meta.huso ?? 19}N</huso>
      <gml:geometryProperty>
        <gml:Polygon srsName="urn:ogc:def:crs:EPSG::${srs.replace('EPSG:', '')}" srsDimension="2">
          <gml:exterior>
            <gml:LinearRing>
              <gml:posList>${posList}</gml:posList>
            </gml:LinearRing>
          </gml:exterior>
        </gml:Polygon>
      </gml:geometryProperty>
    </GeoGIS6Parcel>
  </gml:featureMember>
</gml:FeatureCollection>`;
  }

  static generateDXF(
    vertices: TransformedVertex[],
    meta: { datum?: string; huso?: UtmZone; watermark?: boolean } = {},
  ): string {
    const datumLabel = meta.datum || 'SIRGAS-REGVEN (GRS80)';
    const huso = meta.huso || 19;
    const watermark = meta.watermark ?? true;
    const stats = this.calculatePolygonStats(vertices);

    const lines: string[] = [
      '0', 'SECTION',
      '2', 'HEADER',
      '9', '$ACADVER', '1', 'AC1009',
      '9', '$INSUNITS', '70', '6',
      '0', 'ENDSEC',
      '0', 'SECTION',
      '2', 'TABLES',
      '0', 'TABLE',
      '2', 'LAYER',
      '70', watermark ? '5' : '4',
      '0', 'LAYER', '2', 'LINDEROS', '70', '0', '62', '3', '6', 'CONTINUOUS',
      '0', 'LAYER', '2', 'VERTICES', '70', '0', '62', '4', '6', 'CONTINUOUS',
      '0', 'LAYER', '2', 'TEXTO', '70', '0', '62', '7', '6', 'CONTINUOUS',
      '0', 'LAYER', '2', 'CUADRO_CONSTRUCCION', '70', '0', '62', '2', '6', 'CONTINUOUS',
    ];

    if (watermark) {
      lines.push('0', 'LAYER', '2', 'DEMO_WATERMARK_GEOGIS6', '70', '0', '62', '1', '6', 'CONTINUOUS');
    }

    lines.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');

    if (vertices.length >= 2) {
      lines.push('0', 'POLYLINE', '8', 'LINDEROS', '66', '1', '70', vertices.length >= 3 ? '1' : '0');
      for (const v of vertices) {
        lines.push('0', 'VERTEX', '8', 'LINDEROS', '10', v.este.toFixed(3), '20', v.norte.toFixed(3), '30', v.cota.toFixed(3));
      }
      lines.push('0', 'SEQEND');
    }

    for (const v of vertices) {
      const e = v.este.toFixed(3);
      const n = v.norte.toFixed(3);
      const z = v.cota.toFixed(3);
      lines.push(
        '0', 'POINT', '8', 'VERTICES', '10', e, '20', n, '30', z,
        '0', 'CIRCLE', '8', 'VERTICES', '10', e, '20', n, '30', z, '40', '1.8',
        '0', 'TEXT', '8', 'TEXTO', '10', (v.este + 2.5).toFixed(3), '20', (v.norte + 2.5).toFixed(3), '30', z, '40', '3.0', '1', v.id,
      );
    }

    if (vertices.length > 0) {
      const maxE = Math.max(...vertices.map((v) => v.este));
      const maxN = Math.max(...vertices.map((v) => v.norte));
      const minE = Math.min(...vertices.map((v) => v.este));
      const minN = Math.min(...vertices.map((v) => v.norte));
      const baseX = maxE + 25;
      let curY = maxN;

      const addCadText = (txt: string, y: number, layer = 'CUADRO_CONSTRUCCION', x = baseX, height = 2.4) => {
        lines.push('0', 'TEXT', '8', layer, '10', x.toFixed(3), '20', y.toFixed(3), '30', '0.000', '40', String(height), '1', txt);
      };

      addCadText(`GEOGIS6 - CUADRO DE CONSTRUCCION (${datumLabel} HUSO ${huso}N)`, curY);
      curY -= 4.5;
      addCadText(`AREA: ${stats.areaM2.toFixed(2)} m2 (${stats.areaHa.toFixed(4)} ha) | PERIMETRO: ${stats.perimeter.toFixed(2)} m`, curY);
      curY -= 5.0;

      vertices.forEach((v, idx) => {
        const leg = stats.legs[idx];
        const legTxt = leg ? ` | RUMBO: ${leg.rumbo} | DIST: ${leg.distancia.toFixed(3)} m` : '';
        addCadText(`${v.id}: E=${v.este.toFixed(3)} N=${v.norte.toFixed(3)}${legTxt}`, curY);
        curY -= 3.8;
      });

      if (watermark) {
        addCadText('MUESTRA DEMO - GEOGIS6', (minN + maxN) / 2, 'DEMO_WATERMARK_GEOGIS6', (minE + maxE) / 2 - 20, 4.0);
      }
    }

    lines.push('0', 'ENDSEC', '0', 'EOF');
    return lines.join('\n');
  }
}
