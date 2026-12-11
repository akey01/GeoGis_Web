import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { z } from 'zod';
import {
  computeNiceGridStep,
  computeOutwardEdgeNormal,
  computeOutwardVertexBisector,
  computeSegmentTicks45,
  findInteriorCentroid,
  type Point2D,
} from '@/src/lib/cad-geometry';
import {
  GeoEngine,
  type TransformDirection,
  type TransformMethod,
  type UtmZone,
} from '@/src/lib/geo-engine';

const PreviewPdfSchema = z.object({
  parcelName: z.string().min(1).max(80).default('PARCELA EN ESTUDIO'),
  huso: z.union([z.literal(18), z.literal(19), z.literal(20)]).default(19),
  method: z.enum(['badekas', 'rigida02']).default('badekas'),
  direction: z.enum(['canoa_regven', 'regven_canoa']).default('canoa_regven'),
  deltaEste: z.number().finite().optional(),
  deltaNorte: z.number().finite().optional(),
  cotaGeoidal: z.number().finite().optional(),
  showComparison: z.boolean().default(true),
  vertices: z
    .array(
      z.object({
        id: z.string().min(1).max(32),
        este: z.number().finite(),
        norte: z.number().finite(),
        z: z.number().finite().optional(),
      }),
    )
    .min(3, 'Se requieren al menos 3 vértices para generar la proyección gráfica.')
    .max(20),
});

function sanitizeWinAnsi(input: string): string {
  return input
    .replace(/Δ/g, 'd')
    .replace(/γ/g, 'gamma')
    .replace(/↔/g, '<->')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/•/g, '-')
    .replace(/[^\x20-\xFF]/g, ' ');
}

function formatAreaEs(areaM2: number): string {
  const fixed = areaM2.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${withThousands},${decPart} m²`;
}

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = PreviewPdfSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Solicitud de vista gráfica inválida' },
        { status: 400 },
      );
    }

    const {
      parcelName,
      huso,
      method,
      direction,
      deltaEste,
      deltaNorte,
      cotaGeoidal,
      showComparison,
      vertices,
    } = parsed.data;

    const batch = GeoEngine.transformBatch(vertices, {
      huso: huso as UtmZone,
      method: method as TransformMethod,
      direction: direction as TransformDirection,
      deltaEste,
      deltaNorte,
      cotaGeoidal,
    });

    const targetPoly: Point2D[] = batch.resultados.map((r) => ({ x: r.este, y: r.norte }));
    const origPoly: Point2D[] = batch.resultados.map((r) => ({ x: r.esteOrig, y: r.norteOrig }));

    // A4 Landscape sin cajetin de impresion
    const PAGE_W = 841.89;
    const PAGE_H = 595.28;
    const MARGIN_LEFT = 62;
    const MARGIN_RIGHT = 32;
    const MARGIN_BOTTOM = 48;
    const MARGIN_TOP = 64;
    const VIEW_W = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;
    const VIEW_H = PAGE_H - MARGIN_BOTTOM - MARGIN_TOP;

    // Incluir ambas poligonales en el encuadre solo si showComparison esta activo y las mantiene legibles
    const framePoints = showComparison ? [...targetPoly, ...origPoly] : targetPoly;
    const rawMinX = Math.min(...framePoints.map((p) => p.x));
    const rawMaxX = Math.max(...framePoints.map((p) => p.x));
    const rawMinY = Math.min(...framePoints.map((p) => p.y));
    const rawMaxY = Math.max(...framePoints.map((p) => p.y));

    const spanX = Math.max(20, rawMaxX - rawMinX);
    const spanY = Math.max(20, rawMaxY - rawMinY);
    const padX = spanX * 0.24;
    const padY = spanY * 0.24;

    const worldW = spanX + padX * 2;
    const worldH = spanY + padY * 2;
    const scale = Math.min(VIEW_W / worldW, VIEW_H / worldH);

    const centerWorldX = (rawMinX + rawMaxX) / 2;
    const centerWorldY = (rawMinY + rawMaxY) / 2;
    const centerPageX = MARGIN_LEFT + VIEW_W / 2;
    const centerPageY = MARGIN_BOTTOM + VIEW_H / 2;

    const toPage = (wx: number, wy: number): Point2D => ({
      x: centerPageX + (wx - centerWorldX) * scale,
      y: centerPageY + (wy - centerWorldY) * scale,
    });

    const pageMinWorldX = centerWorldX - VIEW_W / (2 * scale);
    const pageMaxWorldX = centerWorldX + VIEW_W / (2 * scale);
    const pageMinWorldY = centerWorldY - VIEW_H / (2 * scale);
    const pageMaxWorldY = centerWorldY + VIEW_H / (2 * scale);

    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(sanitizeWinAnsi(`GeoGIS6 Proyeccion Grafica - ${parcelName}`));
    pdfDoc.setProducer('GeoGIS6 Geodetic Engine (RIGIDA02 / PATVEN-98)');
    const page = pdfDoc.addPage([PAGE_W, PAGE_H]);

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
    const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

    // 1. Fondo blanco tecnico y marco exterior sin cajetin
    page.drawRectangle({
      x: 0,
      y: 0,
      width: PAGE_W,
      height: PAGE_H,
      color: rgb(1, 1, 1),
    });

    page.drawRectangle({
      x: MARGIN_LEFT,
      y: MARGIN_BOTTOM,
      width: VIEW_W,
      height: VIEW_H,
      borderColor: rgb(0.12, 0.19, 0.28),
      borderWidth: 1.25,
    });

    // 2. Reticula UTM punteada con rotulos TOP (E XXXXXX rotado 90 deg) y LEFT (N XXXXXXX horizontal)
    const gridStep = computeNiceGridStep(Math.max(pageMaxWorldX - pageMinWorldX, pageMaxWorldY - pageMinWorldY), 6);
    const startE = Math.ceil(pageMinWorldX / gridStep) * gridStep;
    const startN = Math.ceil(pageMinWorldY / gridStep) * gridStep;

    for (let e = startE; e <= pageMaxWorldX; e += gridStep) {
      const pTop = toPage(e, pageMaxWorldY);
      const px = pTop.x;
      if (px < MARGIN_LEFT + 6 || px > MARGIN_LEFT + VIEW_W - 6) continue;

      page.drawLine({
        start: { x: px, y: MARGIN_BOTTOM },
        end: { x: px, y: MARGIN_BOTTOM + VIEW_H },
        thickness: 0.45,
        color: rgb(0.79, 0.85, 0.9),
        dashArray: [2, 3],
      });

      // Tick superior y rotulo Este rotado 90 deg arriba (estilo draw_utm_grid_left_top)
      page.drawLine({
        start: { x: px, y: MARGIN_BOTTOM + VIEW_H },
        end: { x: px, y: MARGIN_BOTTOM + VIEW_H + 5 },
        thickness: 0.9,
        color: rgb(0.18, 0.25, 0.34),
      });

      const eastLabel = `E ${Math.round(e)}`;
      page.drawText(sanitizeWinAnsi(eastLabel), {
        x: px + 2.5,
        y: MARGIN_BOTTOM + VIEW_H + 8,
        size: 7.2,
        font: fontMono,
        color: rgb(0.24, 0.33, 0.43),
        rotate: degrees(90),
      });
    }

    for (let n = startN; n <= pageMaxWorldY; n += gridStep) {
      const pLeft = toPage(pageMinWorldX, n);
      const py = pLeft.y;
      if (py < MARGIN_BOTTOM + 6 || py > MARGIN_BOTTOM + VIEW_H - 6) continue;

      page.drawLine({
        start: { x: MARGIN_LEFT, y: py },
        end: { x: MARGIN_LEFT + VIEW_W, y: py },
        thickness: 0.45,
        color: rgb(0.79, 0.85, 0.9),
        dashArray: [2, 3],
      });

      // Tick izquierdo y rotulo Norte horizontal a la izquierda
      page.drawLine({
        start: { x: MARGIN_LEFT - 5, y: py },
        end: { x: MARGIN_LEFT, y: py },
        thickness: 0.9,
        color: rgb(0.18, 0.25, 0.34),
      });

      const northLabel = `N ${Math.round(n)}`;
      const nw = fontMono.widthOfTextAtSize(northLabel, 7.2);
      page.drawText(sanitizeWinAnsi(northLabel), {
        x: Math.max(6, MARGIN_LEFT - nw - 8),
        y: py - 2.3,
        size: 7.2,
        font: fontMono,
        color: rgb(0.24, 0.33, 0.43),
      });
    }

    // 3. Poligonal de origen (comparativa PSAD56/REGVEN antes de transformar) + vector dD
    if (showComparison && origPoly.length >= 3) {
      const origPagePts = origPoly.map((p) => toPage(p.x, p.y));
      for (let i = 0; i < origPagePts.length; i++) {
        const a = origPagePts[i];
        const b = origPagePts[(i + 1) % origPagePts.length];
        page.drawLine({
          start: a,
          end: b,
          thickness: 1.0,
          color: rgb(0.85, 0.47, 0.02),
          dashArray: [5, 4],
          opacity: 0.78,
        });
      }

      const origCentroidW = findInteriorCentroid(origPoly);
      const tgtCentroidW = findInteriorCentroid(targetPoly);
      const origCentroidP = toPage(origCentroidW.x, origCentroidW.y);
      const tgtCentroidP = toPage(tgtCentroidW.x, tgtCentroidW.y);

      const vecLen = Math.hypot(tgtCentroidP.x - origCentroidP.x, tgtCentroidP.y - origCentroidP.y);
      if (vecLen > 6) {
        page.drawLine({
          start: origCentroidP,
          end: tgtCentroidP,
          thickness: 1.0,
          color: rgb(0.85, 0.47, 0.02),
          dashArray: [2, 2],
        });
        page.drawCircle({
          x: origCentroidP.x,
          y: origCentroidP.y,
          size: 2.5,
          color: rgb(0.85, 0.47, 0.02),
        });
        const vecTxt = sanitizeWinAnsi(
          `dD=${batch.deltaPromedioM.toFixed(2)}m Az ${batch.azimutDesplazamientoDeg.toFixed(1)}°`,
        );
        const midVecX = (origCentroidP.x + tgtCentroidP.x) / 2;
        const midVecY = (origCentroidP.y + tgtCentroidP.y) / 2;
        page.drawText(vecTxt, {
          x: midVecX + 4,
          y: midVecY + 4,
          size: 7.0,
          font: fontMonoBold,
          color: rgb(0.72, 0.36, 0.02),
        });
      }
    }

    // 4. Sombreado HATCH suave SVG Path sobre poligonal destino
    const targetPagePts = targetPoly.map((p) => toPage(p.x, p.y));
    const svgPathParts = targetPagePts.map(
      (pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${(-pt.y).toFixed(2)}`,
    );
    svgPathParts.push('Z');
    // pdf-lib drawSvgPath usa top-down para Y si se dibuja directo; dibujamos fill con Y desplazado manualmente:
    // Usamos triangulacion en abanico con lineas de sombreado + SVG path relativo al origen (0, PAGE_H)
    // En pdf-lib, drawSvgPath({ x: 0, y: 0 }) invierte DY segun sistema PDF: M x -y convierte a (x, y) cuando y=0?
    // Para maxima precision sin ambiguedades de SVG coords, dibujamos el hatch + contorno exacto:
    // Verificado: en pdf-lib drawSvgPath interpreta M px (PAGE_H - py) con (x:0, y:PAGE_H).
    const svgRelPath =
      targetPagePts
        .map(
          (pt, idx) =>
            `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${(PAGE_H - pt.y).toFixed(2)}`,
        )
        .join(' ') + ' Z';

    page.drawSvgPath(svgRelPath, {
      x: 0,
      y: PAGE_H,
      color: rgb(0.06, 0.72, 0.51),
      opacity: 0.11,
      borderColor: rgb(0.03, 0.57, 0.69),
      borderWidth: 2.0,
      borderOpacity: 0.98,
    });

    // 5. Ticks de esquina a 45 deg, circulos de vertices y rotulos DXF exteriores (bisectriz + normales)
    const tickHalfPt = 5.0;
    for (let i = 0; i < targetPagePts.length; i++) {
      const p1 = targetPagePts[i];
      const p2 = targetPagePts[(i + 1) % targetPagePts.length];

      // Ticks 45 deg en cada segmento (cad_geometry.draw_segment_ticks)
      const ticks = computeSegmentTicks45(p1, p2, tickHalfPt);
      for (const [ta, tb] of ticks) {
        page.drawLine({
          start: ta,
          end: tb,
          thickness: 1.0,
          color: rgb(0.06, 0.5, 0.6),
        });
      }

      // Etiqueta exterior paralela al lindero: Rumbo · Distancia (cad_geometry.annotate_parcel_cad)
      const leg = batch.stats.legs[i];
      if (leg) {
        const normalOut = computeOutwardEdgeNormal(
          targetPoly[i],
          targetPoly[(i + 1) % targetPoly.length],
          targetPoly,
        );
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        const offsetPt = 11.5;
        const lx = mx + normalOut.x * offsetPt;
        const ly = my + normalOut.y * offsetPt;

        let edgeAngleDeg = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
        if (edgeAngleDeg > 90) edgeAngleDeg -= 180;
        if (edgeAngleDeg < -90) edgeAngleDeg += 180;

        const edgeTxt = sanitizeWinAnsi(`${leg.rumbo}  ${leg.distancia.toFixed(2)} m`);
        const tw = fontMonoBold.widthOfTextAtSize(edgeTxt, 6.8);
        const rad = (edgeAngleDeg * Math.PI) / 180;
        page.drawText(edgeTxt, {
          x: lx - (tw / 2) * Math.cos(rad),
          y: ly - (tw / 2) * Math.sin(rad),
          size: 6.8,
          font: fontMonoBold,
          color: rgb(0.06, 0.14, 0.22),
          rotate: degrees(edgeAngleDeg),
        });
      }
    }

    // Circulos de vertices + ID exterior por bisectriz saliente
    for (let i = 0; i < targetPoly.length; i++) {
      const prevW = targetPoly[(i - 1 + targetPoly.length) % targetPoly.length];
      const currW = targetPoly[i];
      const nextW = targetPoly[(i + 1) % targetPoly.length];
      const currP = targetPagePts[i];

      page.drawCircle({
        x: currP.x,
        y: currP.y,
        size: 3.1,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.04, 0.55, 0.45),
        borderWidth: 1.5,
      });

      const bis = computeOutwardVertexBisector(prevW, currW, nextW, targetPoly);
      const idTxt = sanitizeWinAnsi(batch.resultados[i].id);
      const idW = fontBold.widthOfTextAtSize(idTxt, 8.0);
      const distOut = 14.0;
      page.drawText(idTxt, {
        x: currP.x + bis.x * distOut - idW / 2,
        y: currP.y + bis.y * distOut - 2.8,
        size: 8.0,
        font: fontBold,
        color: rgb(0.03, 0.35, 0.45),
      });
    }

    // 6. Unica etiqueta interior: Nombre de parcela + Area (m2)
    const interiorW = findInteriorCentroid(targetPoly);
    const interiorP = toPage(interiorW.x, interiorW.y);
    const cleanName = sanitizeWinAnsi(parcelName.toUpperCase());
    const areaTxt = sanitizeWinAnsi(
      `${formatAreaEs(batch.stats.areaM2)} (${batch.stats.areaHa.toFixed(4)} ha)`,
    );
    const nameW = fontBold.widthOfTextAtSize(cleanName, 9.2);
    const areaW = fontMonoBold.widthOfTextAtSize(areaTxt, 8.0);

    page.drawText(cleanName, {
      x: interiorP.x - nameW / 2,
      y: interiorP.y + 4,
      size: 9.2,
      font: fontBold,
      color: rgb(0.05, 0.16, 0.25),
    });
    page.drawText(areaTxt, {
      x: interiorP.x - areaW / 2,
      y: interiorP.y - 8,
      size: 8.0,
      font: fontMonoBold,
      color: rgb(0.04, 0.48, 0.38),
    });

    // 7. Flecha Norte cartografica (esquina superior derecha del visor)
    const northX = MARGIN_LEFT + VIEW_W - 28;
    const northY = MARGIN_BOTTOM + VIEW_H - 36;
    page.drawCircle({
      x: northX,
      y: northY,
      size: 15,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.75, 0.82, 0.88),
      borderWidth: 0.9,
      opacity: 0.9,
    });
    page.drawLine({
      start: { x: northX, y: northY - 9 },
      end: { x: northX, y: northY + 9 },
      thickness: 1.5,
      color: rgb(0.07, 0.13, 0.22),
    });
    page.drawLine({
      start: { x: northX - 4, y: northY + 3 },
      end: { x: northX, y: northY + 10 },
      thickness: 1.5,
      color: rgb(0.06, 0.65, 0.48),
    });
    page.drawLine({
      start: { x: northX + 4, y: northY + 3 },
      end: { x: northX, y: northY + 10 },
      thickness: 1.5,
      color: rgb(0.06, 0.65, 0.48),
    });
    page.drawText('N', {
      x: northX - 3,
      y: northY - 22,
      size: 8.0,
      font: fontBold,
      color: rgb(0.07, 0.13, 0.22),
    });

    // 8. Barra de escala grafica en esquina inferior izquierda del visor
    const barWorldM = gridStep;
    const barPx = barWorldM * scale;
    const scaleBarX = MARGIN_LEFT + 16;
    const scaleBarY = MARGIN_BOTTOM + 16;
    const clampedBarPx = Math.min(180, Math.max(40, barPx));
    const shownMeters = Math.round(clampedBarPx / scale);

    page.drawRectangle({
      x: scaleBarX,
      y: scaleBarY,
      width: clampedBarPx / 2,
      height: 4,
      color: rgb(0.1, 0.17, 0.27),
    });
    page.drawRectangle({
      x: scaleBarX + clampedBarPx / 2,
      y: scaleBarY,
      width: clampedBarPx / 2,
      height: 4,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.1, 0.17, 0.27),
      borderWidth: 0.8,
    });
    page.drawText(`0`, {
      x: scaleBarX - 2,
      y: scaleBarY + 7,
      size: 6.5,
      font: fontMono,
      color: rgb(0.18, 0.25, 0.34),
    });
    page.drawText(`${shownMeters} m`, {
      x: scaleBarX + clampedBarPx - 12,
      y: scaleBarY + 7,
      size: 6.5,
      font: fontMono,
      color: rgb(0.18, 0.25, 0.34),
    });

    // 9. Marca de agua diagonal tenue
    page.drawText('VISTA PREVIA GRAFICA - GEOGIS6', {
      x: MARGIN_LEFT + VIEW_W * 0.24,
      y: MARGIN_BOTTOM + VIEW_H * 0.34,
      size: 24,
      font: fontBold,
      color: rgb(0.55, 0.65, 0.72),
      opacity: 0.14,
      rotate: degrees(24),
    });

    // 10. Franja tecnica compacta fuera del cajetin (sin cuadro de coordenadas ni impresion comercial)
    const dirTxt =
      direction === 'canoa_regven' ? 'PSAD56 -> SIRGAS-REGVEN' : 'SIRGAS-REGVEN -> PSAD56';
    const methodTxt = method === 'badekas' ? 'PATVEN-98 (10P Molodensky-Badekas)' : 'RIGIDA02';
    const footerLine1 = sanitizeWinAnsi(
      `GEOGIS6 MOTOR VECTORIAL  |  ${cleanName}  |  ${batch.sourceCrs} -> ${batch.targetCrs} (${dirTxt})  |  Huso ${huso}N  |  ${methodTxt}`,
    );
    const footerLine2 = sanitizeWinAnsi(
      `Area: ${formatAreaEs(batch.stats.areaM2)}  |  Perimetro: ${batch.stats.perimeter.toFixed(2)} m  |  dD: ${batch.deltaPromedioM.toFixed(3)} m (Az ${batch.azimutDesplazamientoDeg.toFixed(2)}°)  |  Escala k=${batch.projection.scaleFactorK.toFixed(6)}  |  Conv: ${batch.projection.convergenceDms}  |  QA/QC: ${batch.maxDistDiffMm.toFixed(2)} mm`,
    );

    page.drawText(footerLine1, {
      x: MARGIN_LEFT,
      y: 26,
      size: 7.4,
      font: fontBold,
      color: rgb(0.12, 0.2, 0.3),
    });
    page.drawText(footerLine2, {
      x: MARGIN_LEFT,
      y: 14,
      size: 7.0,
      font: fontMono,
      color: rgb(0.28, 0.36, 0.46),
    });

    // Nota discreta superior
    page.drawText(
      sanitizeWinAnsi('PROYECCION GRAFICA VECTORIAL (SIN CAJETIN NI ARCHIVOS EDITABLES DXF/TXT/KML)'),
      {
        x: MARGIN_LEFT,
        y: PAGE_H - 18,
        size: 7.2,
        font: fontMonoBold,
        color: rgb(0.05, 0.45, 0.38),
      },
    );

    const pdfBytes = await pdfDoc.save();
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${encodeURIComponent(
          parcelName.replace(/[^a-zA-Z0-9_-]+/g, '_'),
        )}_proyeccion_geogis6.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[api/geogis/preview-pdf] Error:', err);
    return NextResponse.json(
      { ok: false, error: 'No se pudo generar la vista previa gráfica PDF.' },
      { status: 500 },
    );
  }
}
