/**
 * Utilidades geométricas CAD y normativa topográfica venezolana (GeoGIS6).
 * Replica exactamente `cad_geometry.py` y `render.py` de GeoGis_Desktop:
 *  - Identificadores normalizados P1, P2, ... proyectados al EXTERIOR por bisectriz saliente.
 *  - Normales exteriores por lado para cotas de distancia solas (sin rumbos sobre el polígono).
 *  - Ticks topográficos de 45° en ambos extremos de cada segmento (`draw_segment_ticks`).
 *  - Punto interior garantizado (centroide o polo de inaccesibilidad).
 *  - Formato de rumbo geodésico venezolano (`N 86°47'50.25" E`) para cuadros de construcción.
 *  - Escala de impresión ISO A3 horizontal (420x297 mm) y paso limpio de grilla UTM.
 */

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Formatea identificador de vértice según norma topográfica GeoGIS6 (`P1`, `P2`, ...).
 * Convierte `P-01` -> `P1`, dígitos puros `1` -> `P1`.
 */
export function normalizeVertexId(rawId: string | number | undefined, fallbackIdx: number): string {
  const s = String(rawId ?? '').trim().toUpperCase();
  if (!s) return `P${fallbackIdx}`;
  if (/^\d+$/.test(s)) return `P${parseInt(s, 10)}`;
  const dashMatch = s.match(/^([A-Z])-0*(\d+)$/);
  if (dashMatch) return `${dashMatch[1]}${parseInt(dashMatch[2], 10)}`;
  return s;
}

/**
 * Rumbo geodésico venezolano con dos decimales en los segundos (`N 86°47'50.25" E`),
 * idéntico a `render.py:get_bearing`.
 */
export function formatBearingVenezuela(dx: number, dy: number): string {
  const angleRad = Math.atan2(Math.abs(dx), Math.abs(dy));
  const angleDeg = (angleRad * 180) / Math.PI;
  const d = Math.floor(angleDeg);
  const mFloat = (angleDeg - d) * 60.0;
  const m = Math.floor(mFloat);
  let s = (mFloat - m) * 60.0;
  let mAdj = m;
  let dAdj = d;
  if (s >= 59.995) {
    s = 0;
    mAdj += 1;
    if (mAdj >= 60) {
      mAdj = 0;
      dAdj += 1;
    }
  }
  const ns = dy >= 0 ? 'N' : 'S';
  const ew = dx >= 0 ? 'E' : 'W';
  return `${ns} ${String(dAdj).padStart(2, '0')}°${String(mAdj).padStart(2, '0')}'${s.toFixed(2).padStart(5, '0')}" ${ew}`;
}

export function isPointInPolygon(px: number, py: number, polygon: Point2D[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-18) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function signedArea(polygon: Point2D[]): number {
  if (polygon.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  return area / 2;
}

export function isPolygonCCW(polygon: Point2D[]): boolean {
  return signedArea(polygon) > 0;
}

function pointToSegmentDistSq(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return (p.x - projX) ** 2 + (p.y - projY) ** 2;
}

/**
 * Encuentra un punto estrictamente interior alejado de los bordes para ubicar
 * la etiqueta central del predio (`find_guaranteed_interior_point`).
 */
export function findInteriorCentroid(polygon: Point2D[]): Point2D {
  if (polygon.length === 0) return { x: 0, y: 0 };
  if (polygon.length < 3) {
    const sx = polygon.reduce((s, p) => s + p.x, 0) / polygon.length;
    const sy = polygon.reduce((s, p) => s + p.y, 0) / polygon.length;
    return { x: sx, y: sy };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let signedA = 0;
  let cxArea = 0;
  let cyArea = 0;

  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];
    if (p1.x < minX) minX = p1.x;
    if (p1.x > maxX) maxX = p1.x;
    if (p1.y < minY) minY = p1.y;
    if (p1.y > maxY) maxY = p1.y;
    const cross = p1.x * p2.y - p2.x * p1.y;
    signedA += cross;
    cxArea += (p1.x + p2.x) * cross;
    cyArea += (p1.y + p2.y) * cross;
  }

  const fallbackX = polygon.reduce((s, p) => s + p.x, 0) / polygon.length;
  const fallbackY = polygon.reduce((s, p) => s + p.y, 0) / polygon.length;

  if (Math.abs(signedA) > 1e-9) {
    const areaCx = cxArea / (3 * signedA);
    const areaCy = cyArea / (3 * signedA);
    if (isPointInPolygon(areaCx, areaCy, polygon)) {
      return { x: areaCx, y: areaCy };
    }
  }

  if (isPointInPolygon(fallbackX, fallbackY, polygon)) {
    return { x: fallbackX, y: fallbackY };
  }

  const spanX = Math.max(1e-6, maxX - minX);
  const spanY = Math.max(1e-6, maxY - minY);
  const steps = 12;
  let bestPoint: Point2D = { x: fallbackX, y: fallbackY };
  let bestDistSq = -1;

  for (let ix = 1; ix < steps; ix++) {
    for (let iy = 1; iy < steps; iy++) {
      const candidate = {
        x: minX + (spanX * ix) / steps,
        y: minY + (spanY * iy) / steps,
      };
      if (!isPointInPolygon(candidate.x, candidate.y, polygon)) continue;

      let minEdgeSq = Infinity;
      for (let i = 0; i < polygon.length; i++) {
        const dSq = pointToSegmentDistSq(
          candidate,
          polygon[i],
          polygon[(i + 1) % polygon.length],
        );
        if (dSq < minEdgeSq) minEdgeSq = dSq;
      }
      if (minEdgeSq > bestDistSq) {
        bestDistSq = minEdgeSq;
        bestPoint = candidate;
      }
    }
  }

  return bestPoint;
}

/**
 * Normal unitaria perpendicular al lado p1->p2 garantizada hacia el EXTERIOR.
 */
export function computeOutwardEdgeNormal(
  p1: Point2D,
  p2: Point2D,
  polygon: Point2D[],
): Point2D {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-9) return { x: 0, y: 1 };

  const ccw = isPolygonCCW(polygon);
  let nx = ccw ? dy / len : -dy / len;
  let ny = ccw ? -dx / len : dx / len;

  const spanX = Math.max(1, Math.max(...polygon.map((p) => p.x)) - Math.min(...polygon.map((p) => p.x)));
  const spanY = Math.max(1, Math.max(...polygon.map((p) => p.y)) - Math.min(...polygon.map((p) => p.y)));
  const probeDist = Math.max(0.05, Math.min(spanX, spanY) * 0.015);
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;

  if (isPointInPolygon(mx + nx * probeDist, my + ny * probeDist, polygon)) {
    nx = -nx;
    ny = -ny;
  }

  return { x: nx, y: ny };
}

/**
 * Bisectriz unitaria en el vértice `curr` garantizada hacia el EXTERIOR del polígono.
 */
export function computeOutwardVertexBisector(
  prev: Point2D,
  curr: Point2D,
  next: Point2D,
  polygon: Point2D[],
): Point2D {
  const n1 = computeOutwardEdgeNormal(prev, curr, polygon);
  const n2 = computeOutwardEdgeNormal(curr, next, polygon);

  let bx = n1.x + n2.x;
  let by = n1.y + n2.y;
  let bLen = Math.hypot(bx, by);

  if (bLen < 1e-6) {
    bx = n1.x;
    by = n1.y;
    bLen = Math.hypot(bx, by) || 1;
  }

  bx /= bLen;
  by /= bLen;

  const span = Math.max(
    1,
    ...polygon.map((p) => Math.hypot(p.x - curr.x, p.y - curr.y)),
  );
  const probe = Math.max(0.05, span * 0.012);
  if (isPointInPolygon(curr.x + bx * probe, curr.y + by * probe, polygon)) {
    bx = -bx;
    by = -by;
  }

  return { x: bx, y: by };
}

/**
 * Genera los 2 pares de segmentos para ticks de esquina de 45°
 * idénticos a `draw_segment_ticks` en `cad_geometry.py`:
 *   ux = dx / len, uy = dy / len; px = -uy, py = ux
 *   d45x = (ux + px) / sqrt(2), d45y = (uy + py) / sqrt(2)
 */
export function computeSegmentTicks45(
  p1: Point2D,
  p2: Point2D,
  tickHalfLen: number,
): Array<[Point2D, Point2D]> {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-9) return [];

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const d45x = ((ux + px) / Math.SQRT2) * tickHalfLen;
  const d45y = ((uy + py) / Math.SQRT2) * tickHalfLen;

  return [
    [
      { x: p1.x - d45x, y: p1.y - d45y },
      { x: p1.x + d45x, y: p1.y + d45y },
    ],
    [
      { x: p2.x - d45x, y: p2.y - d45y },
      { x: p2.x + d45x, y: p2.y + d45y },
    ],
  ];
}

/**
 * Calcula la escala de impresión ISO A3 horizontal replicando exactamente `render.py`.
 */
export function computePrintScaleA3(dataW: number, dataH: number): number {
  const padding = 1.35;
  const scaleW = (Math.max(dataW, 1) * padding) / (0.42 * 0.51);
  const scaleH = (Math.max(dataH, 1) * padding) / (0.297 * 0.9);
  const rawScale = Math.max(scaleW, scaleH, 250.0);

  const power = Math.pow(10, Math.floor(Math.log10(rawScale)));
  const norm = rawScale / power;
  const snap = norm <= 1.0 ? 1.0 : norm <= 2.0 ? 2.0 : norm <= 2.5 ? 2.5 : norm <= 5.0 ? 5.0 : 10.0;
  return snap * power;
}

/**
 * Paso limpio de grilla UTM idéntico a `render.py:nice_step` (`raw = valueRange / 3.0`).
 */
export function computeRenderGridStep(valueRange: number): number {
  if (!Number.isFinite(valueRange) || valueRange <= 0) return 10;
  const raw = valueRange / 3.0;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / power;
  const mul = norm <= 1.0 ? 1.0 : norm <= 2.0 ? 2.0 : norm <= 5.0 ? 5.0 : 10.0;
  return mul * power;
}

export function computeNiceGridStep(span: number, targetDivisions = 6): number {
  const safeSpan = Math.max(1e-3, Math.abs(span));
  const rawStep = safeSpan / Math.max(1, targetDivisions);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;

  const niceNorm = norm <= 1.2 ? 1 : norm <= 2.2 ? 2 : norm <= 3.0 ? 2.5 : norm <= 6.0 ? 5 : 10;
  return niceNorm * mag;
}
