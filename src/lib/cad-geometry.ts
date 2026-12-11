/**
 * Utilidades geometricas CAD compartidas entre el visor OpenLayers y el motor PDF vectorial.
 * Replica la logica topologica del exportador DXF nativo de GeoGIS6 (`cad_geometry.py`):
 *  - Identificadores de vertices proyectados hacia el EXTERIOR por bisectriz saliente.
 *  - Normales exteriores por lado para rotulos paralelos (Rumbo · Distancia).
 *  - Ticks de esquina rotados a 45 grados.
 *  - Centroide interior garantizado (inclusive para poligonos no convexos).
 *  - Intervalos limpios para reticulas UTM.
 */

export interface Point2D {
  x: number;
  y: number;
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
 * la etiqueta central de la parcela (Nombre + Area).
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
  for (const p of polygon) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const cx = polygon.reduce((s, p) => s + p.x, 0) / polygon.length;
  const cy = polygon.reduce((s, p) => s + p.y, 0) / polygon.length;
  if (isPointInPolygon(cx, cy, polygon)) {
    return { x: cx, y: cy };
  }

  const spanX = Math.max(1e-6, maxX - minX);
  const spanY = Math.max(1e-6, maxY - minY);
  const steps = 12;
  let bestPoint: Point2D = { x: cx, y: cy };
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
  // En poligono CCW (E, N), el interior queda a la izquierda (-dy, dx),
  // luego el exterior inicial es (dy, -dx). Se verifica numericamente con rayo corto.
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
 * Bisectriz unitaria en el vertice `curr` garantizada hacia el EXTERIOR del poligono
 * para posicionar los identificadores P-01..Pn fuera del lindero sin solapes internos.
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
 * Genera los 2 pares de segmentos para ticks de esquina rotados a 45 grados
 * sobre ambos extremos del tramo p1->p2, replicando `draw_segment_ticks` en `cad_geometry.py`.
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

  const angle = Math.atan2(dy, dx) + Math.PI / 4;
  const tx = Math.cos(angle) * tickHalfLen;
  const ty = Math.sin(angle) * tickHalfLen;

  return [
    [
      { x: p1.x - tx, y: p1.y - ty },
      { x: p1.x + tx, y: p1.y + ty },
    ],
    [
      { x: p2.x - tx, y: p2.y - ty },
      { x: p2.x + tx, y: p2.y + ty },
    ],
  ];
}

/**
 * Selecciona un paso limpio y legible (1, 2, 2.5, 5 x 10^n) para la reticula UTM.
 */
export function computeNiceGridStep(span: number, targetDivisions = 6): number {
  const safeSpan = Math.max(1e-3, Math.abs(span));
  const rawStep = safeSpan / Math.max(1, targetDivisions);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;

  const niceNorm = norm <= 1.2 ? 1 : norm <= 2.2 ? 2 : norm <= 3.0 ? 2.5 : norm <= 6.0 ? 5 : 10;
  return niceNorm * mag;
}
