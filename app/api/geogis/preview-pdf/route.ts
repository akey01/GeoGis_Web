import { NextResponse } from 'next/server';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, degrees, rgb } from 'pdf-lib';
import { z } from 'zod';
import {
  computeOutwardEdgeNormal,
  computeOutwardVertexBisector,
  computePrintScaleA3,
  computeRenderGridStep,
  computeSegmentTicks45,
  findInteriorCentroid,
  formatBearingVenezuela,
  normalizeVertexId,
  type Point2D,
} from '@/src/lib/cad-geometry';
import {
  GeoEngine,
  type TransformDirection,
  type TransformMethod,
  type UtmZone,
} from '@/src/lib/geo-engine';

const PreviewPdfSchema = z.object({
  parcelName: z.string().min(1).max(80).default('PARCELA ACTIVA'),
  huso: z.union([z.literal(18), z.literal(19), z.literal(20)]).default(19),
  method: z.enum(['badekas', 'rigida02']).default('badekas'),
  direction: z.enum(['canoa_regven', 'regven_canoa']).default('canoa_regven'),
  deltaEste: z.number().finite().optional(),
  deltaNorte: z.number().finite().optional(),
  cotaGeoidal: z.number().finite().optional(),
  estado: z.string().max(60).optional(),
  municipio: z.string().max(60).optional(),
  parroquia: z.string().max(60).optional(),
  vertices: z
    .array(
      z.object({
        id: z.string().min(1).max(32),
        este: z.number().finite(),
        norte: z.number().finite(),
        z: z.number().finite().optional(),
      }),
    )
    .min(3, 'Se requieren al menos 3 vértices para generar el plano PDF.')
    .max(38),
});

// Paleta CTB monocromatica exacta de GeoGis_Desktop (dxf_to_pdf.py)
const CTB_BLACK = rgb(0, 0, 0);
const CTB_HATCH = rgb(0.902, 0.902, 0.902); // #e6e6e6
const CTB_GRID = rgb(0.467, 0.467, 0.467); // #777777
const CTB_COTA = rgb(0.067, 0.067, 0.067); // #111111
const CTB_WATERMARK = rgb(0.6, 0.6, 0.6); // #999999
const CTB_COPY = rgb(0.333, 0.333, 0.333); // #555555
const WHITE = rgb(1, 1, 1);

function sanitizeWinAnsi(input: string): string {
  return input
    .normalize('NFC')
    .replace(/Δ/g, 'd')
    .replace(/γ/g, 'gamma')
    .replace(/↔/g, '<->')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/•/g, '-')
    .replace(/[^\x20-\xFF]/g, ' ');
}

function drawFittedCenteredText(
  page: PDFPage,
  font: PDFFont,
  text: string,
  cx: number,
  cy: number,
  maxW: number,
  preferredSize: number,
  color = CTB_BLACK,
) {
  const safe = sanitizeWinAnsi(text);
  if (!safe) return;
  let size = Math.max(4.5, preferredSize);
  const availW = Math.max(8, maxW * 0.88);
  const w0 = font.widthOfTextAtSize(safe, size);
  if (w0 > availW) {
    size = Math.max(4.2, size * (availW / w0));
  }
  const tw = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, {
    x: cx - tw / 2,
    y: cy - size * 0.34,
    size,
    font,
    color,
  });
}

function drawCellRect(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
  borderWidth = 0.55,
  fillWhite = false,
) {
  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: fillWhite ? WHITE : undefined,
    borderColor: CTB_BLACK,
    borderWidth,
  });
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = sanitizeWinAnsi(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    if (!curr) {
      curr = w;
    } else if (curr.length + 1 + w.length <= maxChars) {
      curr += ` ${w}`;
    } else {
      lines.push(curr);
      curr = w;
    }
  }
  if (curr) lines.push(curr);
  return lines;
}

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null);
    const parsed = PreviewPdfSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || 'Solicitud de plano PDF inválida' },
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
      estado,
      municipio,
      parroquia,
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

    const ptsWorld: Point2D[] = batch.resultados.map((r) => ({ x: r.este, y: r.norte }));
    const idsNormalized = batch.resultados.map((r, idx) => normalizeVertexId(r.id, idx + 1));

    const minE = Math.min(...ptsWorld.map((p) => p.x));
    const maxE = Math.max(...ptsWorld.map((p) => p.x));
    const minN = Math.min(...ptsWorld.map((p) => p.y));
    const maxN = Math.max(...ptsWorld.map((p) => p.y));
    const dataW = Math.max(10, maxE - minE);
    const dataH = Math.max(10, maxN - minN);
    const cxWorld = (minE + maxE) / 2;
    const cyWorld = (minN + maxN) / 2;

    // 1. Dimensiones ISO A3 Horizontal (420 x 297 mm) identicas a dxf_to_pdf.py + render.py
    const PT_PER_MM = 72 / 25.4;
    const PAGE_W = 420.0 * PT_PER_MM; // 1190.55 pt
    const PAGE_H = 297.0 * PT_PER_MM; // 841.89 pt

    const printScale = computePrintScaleA3(dataW, dataH);
    const sheetW_m = 0.42 * printScale;
    const sheetH_m = 0.297 * printScale;
    const margin_m = sheetH_m * 0.02;
    const ptPerM = PAGE_W / sheetW_m;

    const marginPt = margin_m * ptPerM; // ~16.84 pt
    const inner = {
      x: marginPt,
      y: marginPt,
      w: PAGE_W - 2 * marginPt,
      h: PAGE_H - 2 * marginPt,
    };

    const mapBox = {
      x: inner.x,
      y: inner.y,
      w: inner.w * 0.49,
      h: inner.h,
    };
    const middleBox = {
      x: mapBox.x + mapBox.w,
      y: inner.y,
      w: inner.w * 0.31,
      h: inner.h,
    };
    const sideBox = {
      x: middleBox.x + middleBox.w,
      y: inner.y,
      w: inner.w * 0.2,
      h: inner.h,
    };

    const mapBoxW_m = mapBox.w / ptPerM;
    const mapBoxH_m = mapBox.h / ptPerM;
    const plotBoxM = {
      minE: cxWorld - mapBoxW_m / 2,
      maxE: cxWorld + mapBoxW_m / 2,
      minN: cyWorld - mapBoxH_m / 2,
      maxN: cyWorld + mapBoxH_m / 2,
    };

    const worldToPage = (wx: number, wy: number): Point2D => ({
      x: mapBox.x + (wx - plotBoxM.minE) * ptPerM,
      y: mapBox.y + (wy - plotBoxM.minN) * ptPerM,
    });

    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(sanitizeWinAnsi(`Plano Mensura ISO A3 - ${parcelName}`));
    pdfDoc.setProducer('GeoGIS6 Geodesic Engine (IGVSB / SUNAC CTB)');
    const page = pdfDoc.addPage([PAGE_W, PAGE_H]);

    const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // 2. Fondo blanco papel A3 y doble marco CAD (MARCO)
    page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: WHITE });
    drawCellRect(page, 2, 2, PAGE_W - 4, PAGE_H - 4, 0.45);
    drawCellRect(page, inner.x, inner.y, inner.w, inner.h, 1.15);

    // Divisores verticales de columnas (map_box | middle_box | side_box)
    page.drawLine({
      start: { x: middleBox.x, y: inner.y },
      end: { x: middleBox.x, y: inner.y + inner.h },
      thickness: 0.9,
      color: CTB_BLACK,
    });
    page.drawLine({
      start: { x: sideBox.x, y: inner.y },
      end: { x: sideBox.x, y: inner.y + inner.h },
      thickness: 0.9,
      color: CTB_BLACK,
    });

    // Dimensiones del cuadro de datos inferior izquierdo (render.py Paso 7)
    const textH_pt = 0.003 * printScale * ptPerM; // ~8.50 pt (3.0 mm A3)
    const infoBoxW = Math.min(mapBox.w * 0.54, textH_pt * 28.0);
    const infoBoxH = textH_pt * 8.4;
    const infoBoxX = mapBox.x + marginPt;
    const infoBoxY = mapBox.y + marginPt;

    // 3. Grilla UTM punteada con rotulos SOLO en bordes SUPERIOR (rotado 90 deg) e IZQUIERDO (horizontal)
    const gridStep = computeRenderGridStep(Math.max(dataW, dataH));
    const gridStartE = Math.ceil(plotBoxM.minE / gridStep) * gridStep;
    const gridStartN = Math.ceil(plotBoxM.minN / gridStep) * gridStep;

    for (let eg = gridStartE; eg <= plotBoxM.maxE; eg += gridStep) {
      const pPt = worldToPage(eg, plotBoxM.minN);
      const px = pPt.x;
      if (px <= mapBox.x + 2 || px >= mapBox.x + mapBox.w - 2) continue;
      page.drawLine({
        start: { x: px, y: mapBox.y },
        end: { x: px, y: mapBox.y + mapBox.h },
        thickness: 0.35,
        color: CTB_GRID,
        dashArray: [2.2, 2.8],
      });

      if (px >= mapBox.x + textH_pt * 2.2 && px <= mapBox.x + mapBox.w - textH_pt * 2.2) {
        const lbl = `E ${Math.round(eg)}`;
        const lblW = fontReg.widthOfTextAtSize(lbl, 6.8);
        page.drawText(lbl, {
          x: px - 2.2,
          y: mapBox.y + mapBox.h - lblW - textH_pt * 1.6,
          size: 6.8,
          font: fontReg,
          color: CTB_BLACK,
          rotate: degrees(90),
        });
      }
    }

    const minLeftY = infoBoxY + infoBoxH + 10;
    const maxLeftY = mapBox.y + mapBox.h - textH_pt * 1.8;
    for (let ng = gridStartN; ng <= plotBoxM.maxN; ng += gridStep) {
      const pPt = worldToPage(plotBoxM.minE, ng);
      const py = pPt.y;
      if (py <= mapBox.y + 2 || py >= mapBox.y + mapBox.h - 2) continue;
      page.drawLine({
        start: { x: mapBox.x, y: py },
        end: { x: mapBox.x + mapBox.w, y: py },
        thickness: 0.35,
        color: CTB_GRID,
        dashArray: [2.2, 2.8],
      });

      if (py >= minLeftY && py <= maxLeftY) {
        const lbl = `N ${Math.round(ng)}`;
        page.drawText(lbl, {
          x: mapBox.x + textH_pt * 0.7,
          y: py + 2.5,
          size: 6.8,
          font: fontReg,
          color: CTB_BLACK,
        });
      }
    }

    // 4. Poligono con HATCH (#e6e6e6), POLIGONO (#000000), Ticks 45 deg, Circulos huecos,
    //    IDs P1..Pn exteriores y SOLO cotas de distancia (123.33) paralelas por fuera (sin rumbos)
    const polyPtsPage = ptsWorld.map((p) => worldToPage(p.x, p.y));
    const svgRelPath =
      polyPtsPage
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${(PAGE_H - pt.y).toFixed(2)}`)
        .join(' ') + ' Z';

    page.drawSvgPath(svgRelPath, {
      x: 0,
      y: PAGE_H,
      color: CTB_HATCH,
      opacity: 0.65,
      borderColor: CTB_BLACK,
      borderWidth: 1.35,
    });

    const vIdSize = 7.4;
    const cotaSize = 6.8;
    const tickHalfPt = 4.2;
    const vertexRadiusPt = vIdSize * 0.3;

    // 4A. Ticks 45 deg y cotas de distancia solas por fuera de cada lindero (CERO rumbos)
    for (let i = 0; i < polyPtsPage.length; i++) {
      const p1 = polyPtsPage[i];
      const p2 = polyPtsPage[(i + 1) % polyPtsPage.length];
      const ticks = computeSegmentTicks45(p1, p2, tickHalfPt);
      for (const [ta, tb] of ticks) {
        page.drawLine({
          start: ta,
          end: tb,
          thickness: 0.55,
          color: CTB_COTA,
        });
      }

      const leg = batch.stats.legs[i];
      if (!leg) continue;
      const normalOut = computeOutwardEdgeNormal(
        ptsWorld[i],
        ptsWorld[(i + 1) % ptsWorld.length],
        ptsWorld,
      );
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const outOffPt = 9.8;
      const lx = mx + normalOut.x * outOffPt;
      const ly = my + normalOut.y * outOffPt;

      let rotDeg = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      if (rotDeg > 90) rotDeg -= 180;
      if (rotDeg < -90) rotDeg += 180;

      const distTxt = leg.distancia.toFixed(2);
      const dw = fontReg.widthOfTextAtSize(distTxt, cotaSize);
      const rad = (rotDeg * Math.PI) / 180;
      page.drawText(distTxt, {
        x: lx - (dw / 2) * Math.cos(rad) + (cotaSize * 0.32) * Math.sin(rad),
        y: ly - (dw / 2) * Math.sin(rad) - (cotaSize * 0.32) * Math.cos(rad),
        size: cotaSize,
        font: fontReg,
        color: CTB_COTA,
        rotate: degrees(rotDeg),
      });
    }

    // 4B. Vertices con circulo hueco negro + IDs P1..Pn estrictamente exteriores por bisectriz
    for (let i = 0; i < ptsWorld.length; i++) {
      const prevW = ptsWorld[(i - 1 + ptsWorld.length) % ptsWorld.length];
      const currW = ptsWorld[i];
      const nextW = ptsWorld[(i + 1) % ptsWorld.length];
      const currP = polyPtsPage[i];

      page.drawCircle({
        x: currP.x,
        y: currP.y,
        size: vertexRadiusPt,
        color: WHITE,
        borderColor: CTB_BLACK,
        borderWidth: 0.7,
      });

      const bis = computeOutwardVertexBisector(prevW, currW, nextW, ptsWorld);
      const vTxt = sanitizeWinAnsi(idsNormalized[i]);
      const vw = fontBold.widthOfTextAtSize(vTxt, vIdSize);
      const outDistPt = 12.2;
      page.drawText(vTxt, {
        x: currP.x + bis.x * outDistPt - vw / 2,
        y: currP.y + bis.y * outDistPt - vIdSize * 0.34,
        size: vIdSize,
        font: fontBold,
        color: CTB_BLACK,
      });
    }

    // 4C. Unica etiqueta interior: Nombre del predio centrado en punto interior garantizado
    const interiorW = findInteriorCentroid(ptsWorld);
    const interiorP = worldToPage(interiorW.x, interiorW.y);
    const cleanPredioName = sanitizeWinAnsi(parcelName.split('(')[0].trim().toUpperCase());
    drawFittedCenteredText(
      page,
      fontBold,
      cleanPredioName || 'PARCELA',
      interiorP.x,
      interiorP.y,
      dataW * ptPerM * 0.72,
      8.6,
      CTB_BLACK,
    );

    // 5. Esquina inferior izquierda de map_box: Cuadro de Datos + Barra de Escala Grafica
    drawCellRect(page, infoBoxX, infoBoxY, infoBoxW, infoBoxH, 0.75, true);
    const zonaLabel = `${huso}N`;
    const datumStr = `REGVEN (SIRGAS) / UTM ZONA ${zonaLabel}`;
    const areaTotalTxt =
      batch.stats.areaM2 >= 10000
        ? `AREA TOTAL: ${batch.stats.areaM2.toFixed(2)} m² (${batch.stats.areaHa.toFixed(4)} ha)`
        : `AREA TOTAL: ${batch.stats.areaM2.toFixed(2)} m²`;

    const infoLines = [
      `PROYECTO: ${sanitizeWinAnsi(parcelName.slice(0, 32).toUpperCase())}`,
      areaTotalTxt,
      `PERIMETRO TOTAL: ${batch.stats.perimeter.toFixed(2)} m`,
      `ESCALA DE DIBUJO: 1:${Math.round(printScale)}`,
      `DATUM: ${datumStr}`,
    ];
    const lineStep = infoBoxH / 5.7;
    infoLines.forEach((line, idx) => {
      const ly = infoBoxY + infoBoxH - (idx + 1) * lineStep;
      page.drawText(sanitizeWinAnsi(line), {
        x: infoBoxX + 7,
        y: ly,
        size: idx === 0 || idx === 3 ? 6.8 : 6.4,
        font: idx === 0 ? fontBold : fontReg,
        color: CTB_BLACK,
      });
    });

    // Barra de escala grafica a la derecha del Cuadro de Datos (render.py draw_scale_bar)
    const barX = infoBoxX + infoBoxW + 14;
    const barAvailPt = mapBox.x + mapBox.w - marginPt - barX;
    if (barAvailPt > 85) {
      const targetM = (barAvailPt / ptPerM) * 0.68;
      const mag = Math.pow(10, Math.floor(Math.log10(Math.max(targetM, 0.1))));
      const norm = targetM / mag;
      const niceM = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
      const barPt = Math.min(barAvailPt - 10, niceM * ptPerM);
      const segPt = barPt / 4;
      const barY = infoBoxY + 18;
      const tickH = 5.5;

      // Fondo blanco limpio para la barra
      page.drawRectangle({
        x: barX - 6,
        y: infoBoxY,
        width: barPt + 22,
        height: 38,
        color: WHITE,
      });

      for (let s = 0; s < 4; s++) {
        page.drawRectangle({
          x: barX + s * segPt,
          y: barY,
          width: segPt,
          height: tickH,
          color: s % 2 === 0 ? CTB_BLACK : WHITE,
          borderColor: CTB_BLACK,
          borderWidth: 0.6,
        });
      }
      const midLbl = niceM * 0.5 === Math.floor(niceM * 0.5) ? `${Math.floor(niceM * 0.5)}m` : `${(niceM * 0.5).toFixed(1)}m`;
      const endLbl = niceM === Math.floor(niceM) ? `${Math.floor(niceM)}m` : `${niceM.toFixed(1)}m`;
      page.drawText('0', { x: barX - 2, y: barY + 8, size: 5.5, font: fontReg, color: CTB_COTA });
      drawFittedCenteredText(page, fontReg, midLbl, barX + barPt * 0.5, barY + 10.5, 34, 5.5, CTB_COTA);
      drawFittedCenteredText(page, fontReg, endLbl, barX + barPt, barY + 10.5, 36, 5.5, CTB_COTA);
      drawFittedCenteredText(
        page,
        fontBold,
        `ESCALA GRAFICA 1:${Math.round(printScale)}`,
        barX + barPt * 0.5,
        barY - 9,
        barPt + 20,
        5.8,
        CTB_COTA,
      );
    }

    // 6. COLUMNA CENTRAL (middle_box 31%): 4 Tablas Clasicas Venezolanas (_draw_level1_classic_tables)
    const tblW = middleBox.w - marginPt * 0.9;
    const tblX = middleBox.x + (middleBox.w - tblW) / 2;
    let curTopY = inner.y + inner.h - marginPt * 0.55;
    const tblGap = 8.5;
    const nPts = batch.resultados.length;
    const nLegs = batch.stats.legs.length;
    const availTblH = inner.h - marginPt * 1.1 - 3 * tblGap;
    const totalRows = 2 + 1 + nLegs + nPts;
    const hdrH = Math.min(20, availTblH / (7.4 + totalRows * 0.85));
    const subHdrH = hdrH * 0.84;
    const rowH = Math.min(
      17.5,
      Math.max(8.5, (availTblH - (hdrH * 4 + subHdrH * 4)) / Math.max(1, totalRows)),
    );

    // 6.1 BALANCE DE SUPERFICIE
    {
      const balH = hdrH + 2 * rowH;
      const bY = curTopY - balH;
      drawCellRect(page, tblX, bY, tblW, balH, 0.7);
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH }, end: { x: tblX + tblW, y: curTopY - hdrH }, thickness: 0.55, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH - rowH }, end: { x: tblX + tblW, y: curTopY - hdrH - rowH }, thickness: 0.5, color: CTB_BLACK });
      const c1 = tblW * 0.58;
      page.drawLine({ start: { x: tblX + c1, y: curTopY - hdrH }, end: { x: tblX + c1, y: bY }, thickness: 0.5, color: CTB_BLACK });

      drawFittedCenteredText(page, fontBold, 'BALANCE DE SUPERFICIE', tblX + tblW / 2, curTopY - hdrH / 2, tblW, 7.2);
      const areaTxt = `${batch.stats.areaM2.toFixed(2)} m²`;
      page.drawText('AREA SEGUN DOCUMENTO', { x: tblX + 5, y: curTopY - hdrH - rowH * 0.64, size: 5.8, font: fontReg, color: CTB_BLACK });
      drawFittedCenteredText(page, fontBold, areaTxt, tblX + c1 + (tblW - c1) / 2, curTopY - hdrH - rowH / 2, tblW - c1, 7.0);
      page.drawText('AREA SEGUN MENSURA', { x: tblX + 5, y: curTopY - hdrH - rowH * 1.64, size: 5.8, font: fontReg, color: CTB_BLACK });
      drawFittedCenteredText(page, fontBold, areaTxt, tblX + c1 + (tblW - c1) / 2, curTopY - hdrH - rowH * 1.5, tblW - c1, 7.0);
      curTopY = bY - tblGap;
    }

    // 6.2 PUNTO DE APOYO (RED GEODESICA)
    {
      const paH = hdrH + subHdrH * 2 + rowH;
      const bY = curTopY - paH;
      drawCellRect(page, tblX, bY, tblW, paH, 0.7);
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH }, end: { x: tblX + tblW, y: curTopY - hdrH }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH - subHdrH }, end: { x: tblX + tblW, y: curTopY - hdrH - subHdrH }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH - subHdrH * 2 }, end: { x: tblX + tblW, y: curTopY - hdrH - subHdrH * 2 }, thickness: 0.5, color: CTB_BLACK });

      drawFittedCenteredText(page, fontBold, 'PUNTO DE APOYO (RED GEODESICA)', tblX + tblW / 2, curTopY - hdrH / 2, tblW, 7.0);
      drawFittedCenteredText(
        page,
        fontBold,
        direction === 'canoa_regven' ? 'COORDENADAS REGVEN (UTM)' : 'COORDENADAS PSAD56 (UTM)',
        tblX + tblW / 2,
        curTopY - hdrH - subHdrH / 2,
        tblW,
        6.4,
      );

      const c1 = tblW * 0.18;
      const c2 = tblW * 0.41;
      const c3 = tblW - c1 - c2;
      page.drawLine({ start: { x: tblX + c1, y: curTopY - hdrH - subHdrH }, end: { x: tblX + c1, y: bY }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX + c1 + c2, y: curTopY - hdrH - subHdrH }, end: { x: tblX + c1 + c2, y: bY }, thickness: 0.5, color: CTB_BLACK });

      const chY = curTopY - hdrH - subHdrH * 1.5;
      drawFittedCenteredText(page, fontBold, 'PUNTO', tblX + c1 / 2, chY, c1, 6.2);
      drawFittedCenteredText(page, fontBold, 'NORTE', tblX + c1 + c2 / 2, chY, c2, 6.2);
      drawFittedCenteredText(page, fontBold, 'ESTE', tblX + c1 + c2 + c3 / 2, chY, c3, 6.2);

      const rY = curTopY - hdrH - subHdrH * 2 - rowH / 2;
      const paPt = batch.resultados[0];
      drawFittedCenteredText(page, fontBold, 'V.P.', tblX + c1 / 2, rY, c1, 7.0);
      drawFittedCenteredText(page, fontReg, paPt.norte.toFixed(3), tblX + c1 + c2 / 2, rY, c2, 7.2);
      drawFittedCenteredText(page, fontReg, paPt.este.toFixed(3), tblX + c1 + c2 + c3 / 2, rY, c3, 7.2);
      curTopY = bY - tblGap;
    }

    // 6.3 CUADRO DE RUMBOS Y DISTANCIAS (EST | PV | RUMBO (GEODESICO) | DISTANCIA (m))
    {
      const rbH = hdrH + subHdrH + nLegs * rowH;
      const bY = curTopY - rbH;
      drawCellRect(page, tblX, bY, tblW, rbH, 0.7);
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH }, end: { x: tblX + tblW, y: curTopY - hdrH }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH - subHdrH }, end: { x: tblX + tblW, y: curTopY - hdrH - subHdrH }, thickness: 0.5, color: CTB_BLACK });

      const cEst = tblW * 0.12;
      const cPv = tblW * 0.12;
      const cLado = cEst + cPv;
      const cRumbo = tblW * 0.48;
      const cDist = tblW - cLado - cRumbo;
      page.drawLine({ start: { x: tblX + cEst, y: curTopY - hdrH }, end: { x: tblX + cEst, y: bY }, thickness: 0.45, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX + cLado, y: curTopY }, end: { x: tblX + cLado, y: bY }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX + cLado + cRumbo, y: curTopY }, end: { x: tblX + cLado + cRumbo, y: bY }, thickness: 0.5, color: CTB_BLACK });

      drawFittedCenteredText(page, fontBold, 'LADO', tblX + cLado / 2, curTopY - hdrH / 2, cLado, 6.8);
      drawFittedCenteredText(page, fontBold, 'RUMBO', tblX + cLado + cRumbo / 2, curTopY - hdrH / 2, cRumbo, 6.8);
      drawFittedCenteredText(page, fontBold, 'DISTANCIA', tblX + cLado + cRumbo + cDist / 2, curTopY - hdrH / 2, cDist, 6.4);

      const subY = curTopY - hdrH - subHdrH / 2;
      drawFittedCenteredText(page, fontBold, 'EST', tblX + cEst / 2, subY, cEst, 6.0);
      drawFittedCenteredText(page, fontBold, 'PV', tblX + cEst + cPv / 2, subY, cPv, 6.0);
      drawFittedCenteredText(page, fontReg, '(GEODESICO)', tblX + cLado + cRumbo / 2, subY, cRumbo, 5.8);
      drawFittedCenteredText(page, fontReg, '(m)', tblX + cLado + cRumbo + cDist / 2, subY, cDist, 5.8);

      for (let i = 0; i < nLegs; i++) {
        const p1 = batch.resultados[i];
        const nextIdx = (i + 1) % nPts;
        const p2 = batch.resultados[nextIdx];
        const yRowTop = curTopY - hdrH - subHdrH - i * rowH;
        const yMid = yRowTop - rowH / 2;
        if (i > 0) {
          page.drawLine({ start: { x: tblX, y: yRowTop }, end: { x: tblX + tblW, y: yRowTop }, thickness: 0.4, color: CTB_BLACK });
        }
        const dx = p2.este - p1.este;
        const dy = p2.norte - p1.norte;
        const dist = Math.hypot(dx, dy);
        const rumboVe = formatBearingVenezuela(dx, dy);

        drawFittedCenteredText(page, fontBold, idsNormalized[i], tblX + cEst / 2, yMid, cEst, 6.8);
        drawFittedCenteredText(page, fontBold, idsNormalized[nextIdx], tblX + cEst + cPv / 2, yMid, cPv, 6.8);
        drawFittedCenteredText(page, fontReg, rumboVe, tblX + cLado + cRumbo / 2, yMid, cRumbo, 6.8);
        drawFittedCenteredText(page, fontReg, dist.toFixed(2), tblX + cLado + cRumbo + cDist / 2, yMid, cDist, 6.8);
      }
      curTopY = bY - tblGap;
    }

    // 6.4 COORDENADAS (U.T.M)
    {
      const cooH = hdrH + subHdrH + nPts * rowH;
      const bY = curTopY - cooH;
      drawCellRect(page, tblX, bY, tblW, cooH, 0.7);
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH }, end: { x: tblX + tblW, y: curTopY - hdrH }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX, y: curTopY - hdrH - subHdrH }, end: { x: tblX + tblW, y: curTopY - hdrH - subHdrH }, thickness: 0.5, color: CTB_BLACK });

      const c1 = tblW * 0.16;
      const c2 = tblW * 0.42;
      const c3 = tblW - c1 - c2;
      page.drawLine({ start: { x: tblX + c1, y: curTopY - hdrH }, end: { x: tblX + c1, y: bY }, thickness: 0.5, color: CTB_BLACK });
      page.drawLine({ start: { x: tblX + c1 + c2, y: curTopY - hdrH }, end: { x: tblX + c1 + c2, y: bY }, thickness: 0.5, color: CTB_BLACK });

      drawFittedCenteredText(page, fontBold, 'COORDENADAS (U.T.M)', tblX + tblW / 2, curTopY - hdrH / 2, tblW, 7.0);
      const subY = curTopY - hdrH - subHdrH / 2;
      drawFittedCenteredText(page, fontBold, 'PUNTO', tblX + c1 / 2, subY, c1, 6.2);
      drawFittedCenteredText(page, fontBold, 'NORTE', tblX + c1 + c2 / 2, subY, c2, 6.2);
      drawFittedCenteredText(page, fontBold, 'ESTE', tblX + c1 + c2 + c3 / 2, subY, c3, 6.2);

      for (let i = 0; i < nPts; i++) {
        const pt = batch.resultados[i];
        const yRowTop = curTopY - hdrH - subHdrH - i * rowH;
        const yMid = yRowTop - rowH / 2;
        if (i > 0) {
          page.drawLine({ start: { x: tblX, y: yRowTop }, end: { x: tblX + tblW, y: yRowTop }, thickness: 0.4, color: CTB_BLACK });
        }
        drawFittedCenteredText(page, fontBold, idsNormalized[i], tblX + c1 / 2, yMid, c1, 7.0);
        drawFittedCenteredText(page, fontReg, pt.norte.toFixed(3), tblX + c1 + c2 / 2, yMid, c2, 7.2);
        drawFittedCenteredText(page, fontReg, pt.este.toFixed(3), tblX + c1 + c2 + c3 / 2, yMid, c3, 7.2);
      }
    }

    // 7. COLUMNA DERECHA (side_box 20% = 231.37 pt): Bloques legales + Croquis + Rosa + Membrete
    const sUnit = inner.h / 88;
    let sY = inner.y + inner.h;
    const sx = sideBox.x;
    const sw = sideBox.w;
    const estTxt = sanitizeWinAnsi((estado || 'FALCÓN').toUpperCase());
    const munTxt = sanitizeWinAnsi((municipio || 'FALCÓN').toUpperCase());
    const parTxt = sanitizeWinAnsi((parroquia || 'ADÍCORA').toUpperCase());

    // 7.1 MENSURA DE TERRENO (7 units)
    sY -= sUnit * 7;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    drawFittedCenteredText(page, fontBold, 'MENSURA DE TERRENO', sx + sw / 2, sY + sUnit * 5.6, sw - 8, 7.4);
    page.drawText(`ESTADO: ${estTxt}`, { x: sx + 12, y: sY + sUnit * 3.7, size: 6.2, font: fontReg, color: CTB_BLACK });
    page.drawText(`MUNICIPIO: ${munTxt}`, { x: sx + 12, y: sY + sUnit * 2.2, size: 6.2, font: fontReg, color: CTB_BLACK });
    page.drawText(`PARROQUIA: ${parTxt}`, { x: sx + 12, y: sY + sUnit * 0.7, size: 6.2, font: fontReg, color: CTB_BLACK });

    // 7.2 AMPARADA POR EL DOCUMENTO (7.5 units)
    sY -= sUnit * 7.5;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    drawFittedCenteredText(page, fontBold, 'AMPARADA POR EL DOCUMENTO', sx + sw / 2, sY + sUnit * 6.0, sw - 8, 6.6);
    const regLines = wrapLines(
      `OFICINA SUBALTERNA DE REGISTRO DEL MUNICIPIO ${munTxt} DEL ESTADO ${estTxt}, BAJO EL NRO. ____, FOLIOS ____ AL ___, PROTOCOLO: ________ TRIMESTRE ______, ANO: ______`,
      44,
    );
    regLines.slice(0, 4).forEach((ln, idx) => {
      page.drawText(ln, { x: sx + 7, y: sY + sUnit * 4.5 - idx * 7.8, size: 5.0, font: fontReg, color: CTB_BLACK });
    });

    // 7.3 ANTECEDENTES Y OBSERVACIONES (10.5 units)
    sY -= sUnit * 10.5;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    page.drawText('ANTECEDENTES Y OBSERVACIONES', { x: sx + 7, y: sY + sUnit * 9.0, size: 6.4, font: fontBold, color: CTB_BLACK });
    const obsLines = wrapLines(
      `TRANSFORMACION GEODESICA ${batch.sourceCrs} -> ${batch.targetCrs} METODO ${
        method === 'badekas' ? 'PATVEN-98 (10P)' : 'RIGIDA02 IGVSB'
      }. DELTA LINEAL dD=${batch.deltaPromedioM.toFixed(3)} m (AZ ${batch.azimutDesplazamientoDeg.toFixed(
        2,
      )}°). FACTOR ESCALA k=${batch.projection.scaleFactorK.toFixed(6)}. INVARIANZA QA/QC=${batch.maxDistDiffMm.toFixed(2)} mm.`,
      44,
    );
    obsLines.slice(0, 6).forEach((ln, idx) => {
      page.drawText(ln, { x: sx + 7, y: sY + sUnit * 7.3 - idx * 8.2, size: 5.2, font: fontReg, color: CTB_BLACK });
    });

    // 7.4 PLANO DE UBICACION LOCAL + ZONIFICACION + ROSA DE LOS VIENTOS (20 units)
    const block74H = sUnit * 20;
    sY -= block74H;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: sx + sw * 0.6, y: sY }, end: { x: sx + sw * 0.6, y: sY + block74H }, thickness: 0.55, color: CTB_BLACK });
    page.drawLine({ start: { x: sx + sw * 0.6, y: sY + sUnit * 17 }, end: { x: sx + sw, y: sY + sUnit * 17 }, thickness: 0.5, color: CTB_BLACK });

    page.drawText('PLANO DE UBICACION LOCAL:', { x: sx + 7, y: sY + sUnit * 18.4, size: 6.2, font: fontBold, color: CTB_BLACK });
    const croqCx = sx + sw * 0.3;
    const croqCy = sY + sUnit * 7.6;
    drawFittedCenteredText(page, fontBold, 'CROQUIS DE UBICACION', croqCx, sY + sUnit * 16.5, sw * 0.56, 5.8);
    drawFittedCenteredText(page, fontReg, 'ESC. 1:5000', croqCx, sY + sUnit * 15.0, sw * 0.56, 5.4);

    // Mini poligono croquis de ubicacion + vertices + cruz de ejes
    const croqScale = Math.min((sw * 0.36) / dataW, (sUnit * 10.5) / dataH);
    const croqPts = ptsWorld.map((p) => ({
      x: croqCx + (p.x - cxWorld) * croqScale,
      y: croqCy + (p.y - cyWorld) * croqScale,
    }));
    for (let i = 0; i < croqPts.length; i++) {
      const a = croqPts[i];
      const b = croqPts[(i + 1) % croqPts.length];
      page.drawLine({ start: a, end: b, thickness: 0.9, color: CTB_BLACK });
      page.drawCircle({ x: a.x, y: a.y, size: 1.5, color: WHITE, borderColor: CTB_BLACK, borderWidth: 0.6 });
    }
    page.drawLine({ start: { x: croqCx - 10, y: croqCy }, end: { x: croqCx + 10, y: croqCy }, thickness: 0.4, color: CTB_GRID });
    page.drawLine({ start: { x: croqCx, y: croqCy - 10 }, end: { x: croqCx, y: croqCy + 10 }, thickness: 0.4, color: CTB_GRID });

    page.drawText('ZONIFICACION', { x: sx + sw * 0.62, y: sY + sUnit * 18.0, size: 5.8, font: fontBold, color: CTB_BLACK });
    page.drawText('ZONA: URB/RUR', { x: sx + sw * 0.62, y: sY + sUnit * 15.0, size: 5.2, font: fontReg, color: CTB_BLACK });
    page.drawText(`HUSO: ${huso}N`, { x: sx + sw * 0.62, y: sY + sUnit * 13.5, size: 5.2, font: fontReg, color: CTB_BLACK });
    page.drawText('CATASTRAL: S/N', { x: sx + sw * 0.62, y: sY + sUnit * 12.0, size: 5.2, font: fontReg, color: CTB_BLACK });

    // Rosa de los vientos geometrica (draw_compass_rose en render.py)
    const roseCx = sx + sw * 0.8;
    const roseCy = sY + sUnit * 5.6;
    const roseR = 16;
    page.drawCircle({ x: roseCx, y: roseCy, size: roseR * 0.5, borderColor: CTB_BLACK, borderWidth: 0.55 });
    page.drawCircle({ x: roseCx, y: roseCy, size: roseR * 0.38, borderColor: CTB_BLACK, borderWidth: 0.45 });
    const tipOff = roseR * 0.16;
    page.drawLine({ start: { x: roseCx, y: roseCy + roseR }, end: { x: roseCx + tipOff, y: roseCy + tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx, y: roseCy + roseR }, end: { x: roseCx - tipOff, y: roseCy + tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx, y: roseCy - roseR }, end: { x: roseCx + tipOff, y: roseCy - tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx, y: roseCy - roseR }, end: { x: roseCx - tipOff, y: roseCy - tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx + roseR, y: roseCy }, end: { x: roseCx + tipOff, y: roseCy + tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx + roseR, y: roseCy }, end: { x: roseCx + tipOff, y: roseCy - tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx - roseR, y: roseCy }, end: { x: roseCx - tipOff, y: roseCy + tipOff }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: roseCx - roseR, y: roseCy }, end: { x: roseCx - tipOff, y: roseCy - tipOff }, thickness: 0.6, color: CTB_BLACK });
    drawFittedCenteredText(page, fontBold, 'N', roseCx, roseCy + roseR + 5.5, 12, 6.2);
    drawFittedCenteredText(page, fontBold, 'S', roseCx, roseCy - roseR - 5.5, 12, 5.8);
    drawFittedCenteredText(page, fontBold, 'E', roseCx + roseR + 5.5, roseCy, 12, 5.8);
    drawFittedCenteredText(page, fontBold, 'O', roseCx - roseR - 5.5, roseCy, 12, 5.8);

    // 7.5 PROPIETARIO / DOMICILIO (8 units)
    const block75H = sUnit * 8;
    sY -= block75H;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: sx + sw * 0.6, y: sY }, end: { x: sx + sw * 0.6, y: sY + block75H }, thickness: 0.55, color: CTB_BLACK });
    page.drawText('PROPIETARIO:', { x: sx + 7, y: sY + sUnit * 6.4, size: 6.0, font: fontBold, color: CTB_BLACK });
    page.drawText('EVALUACION TECNICA', { x: sx + 7, y: sY + sUnit * 4.0, size: 5.8, font: fontReg, color: CTB_BLACK });
    page.drawText('C.I / RIF: N/D', { x: sx + 7, y: sY + sUnit * 1.4, size: 5.5, font: fontReg, color: CTB_BLACK });
    page.drawText('DOMICILIO:', { x: sx + sw * 0.62, y: sY + sUnit * 6.4, size: 6.0, font: fontBold, color: CTB_BLACK });
    page.drawText(parTxt.slice(0, 14), { x: sx + sw * 0.62, y: sY + sUnit * 4.0, size: 5.5, font: fontReg, color: CTB_BLACK });

    // 7.6 FECHA / ESCALA / PROFESIONAL (7.5 units)
    const block76H = sUnit * 7.5;
    sY -= block76H;
    const todayStr = new Date().toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: sx + sw * 0.6, y: sY }, end: { x: sx + sw * 0.6, y: sY + block76H }, thickness: 0.55, color: CTB_BLACK });
    page.drawText('FECHA DE MENSURA', { x: sx + 7, y: sY + sUnit * 6.0, size: 5.8, font: fontBold, color: CTB_BLACK });
    page.drawText(todayStr, { x: sx + 7, y: sY + sUnit * 4.3, size: 6.0, font: fontReg, color: CTB_BLACK });
    page.drawText('ESCALA', { x: sx + 7, y: sY + sUnit * 2.5, size: 5.8, font: fontBold, color: CTB_BLACK });
    page.drawText(`1:${Math.round(printScale)}`, { x: sx + 7, y: sY + sUnit * 0.9, size: 6.0, font: fontReg, color: CTB_BLACK });
    page.drawText('PROFESIONAL', { x: sx + sw * 0.62, y: sY + sUnit * 6.0, size: 5.8, font: fontBold, color: CTB_BLACK });
    page.drawText('ING. GEODESTA', { x: sx + sw * 0.62, y: sY + sUnit * 4.0, size: 5.6, font: fontReg, color: CTB_BLACK });
    page.drawText('REG: CIV-N/D', { x: sx + sw * 0.62, y: sY + sUnit * 1.2, size: 5.5, font: fontReg, color: CTB_BLACK });

    // 7.7 REVISADO / LEVANTAMIENTO (5.5 units)
    const block77H = sUnit * 5.5;
    sY -= block77H;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: sx + sw * 0.6, y: sY }, end: { x: sx + sw * 0.6, y: sY + block77H }, thickness: 0.55, color: CTB_BLACK });
    page.drawText('REVISADO', { x: sx + 7, y: sY + sUnit * 4.0, size: 5.8, font: fontBold, color: CTB_BLACK });
    page.drawText('LEVANTAMIENTO', { x: sx + sw * 0.62, y: sY + sUnit * 4.0, size: 5.6, font: fontBold, color: CTB_BLACK });
    page.drawText('FIRMA:', { x: sx + sw * 0.62, y: sY + sUnit * 1.0, size: 5.4, font: fontReg, color: CTB_BLACK });

    // 7.8 REGISTRADO / DIGITALIZACION (5.5 units)
    const block78H = sUnit * 5.5;
    sY -= block78H;
    page.drawLine({ start: { x: sx, y: sY }, end: { x: sx + sw, y: sY }, thickness: 0.6, color: CTB_BLACK });
    page.drawLine({ start: { x: sx + sw * 0.6, y: sY }, end: { x: sx + sw * 0.6, y: sY + block78H }, thickness: 0.55, color: CTB_BLACK });
    page.drawText('REGISTRADO', { x: sx + 7, y: sY + sUnit * 4.0, size: 5.8, font: fontBold, color: CTB_BLACK });
    drawFittedCenteredText(page, fontBold, 'JEFE DE CATASTRO', sx + sw * 0.3, sY + sUnit * 1.4, sw * 0.56, 5.6);
    page.drawText('DIGITALIZACION', { x: sx + sw * 0.62, y: sY + sUnit * 4.0, size: 5.6, font: fontBold, color: CTB_BLACK });
    page.drawText('FIRMA:', { x: sx + sw * 0.62, y: sY + sUnit * 1.0, size: 5.4, font: fontReg, color: CTB_BLACK });

    // 7.9 MEMBRETE PROFESIONAL VENEZOLANO en el espacio inferior restante (render.py draw_membrete)
    const memY = inner.y + marginPt * 0.4;
    const memH = sY - marginPt * 0.4 - memY;
    if (memH > 40) {
      const memW = sw - marginPt * 0.6;
      const memX = sx + marginPt * 0.3;
      drawCellRect(page, memX, memY, memW, memH, 0.7);
      const memRows: Array<[string, string]> = [
        ['N DE PLANO', 'DEMO-01'],
        ['ESCALA', `1:${Math.round(printScale)}`],
        ['FECHA', todayStr],
        ['REVISION', '0'],
        ['PROFESIONAL', 'ING. GEODESTA'],
        ['C.I.V.', 'GEOGIS6'],
        ['MUNICIPIO', munTxt],
        ['ESTADO', estTxt],
      ];
      const mRowH = memH / memRows.length;
      const mLblW = memW * 0.42;
      page.drawLine({ start: { x: memX + mLblW, y: memY }, end: { x: memX + mLblW, y: memY + memH }, thickness: 0.5, color: CTB_BLACK });
      memRows.forEach(([k, v], idx) => {
        const ry = memY + memH - (idx + 1) * mRowH;
        if (idx > 0) {
          page.drawLine({ start: { x: memX, y: ry + mRowH }, end: { x: memX + memW, y: ry + mRowH }, thickness: 0.45, color: CTB_BLACK });
        }
        drawFittedCenteredText(page, fontBold, k, memX + mLblW / 2, ry + mRowH / 2, mLblW, 5.4);
        page.drawText(sanitizeWinAnsi(v), {
          x: memX + mLblW + 5,
          y: ry + mRowH / 2 - 2.0,
          size: 5.4,
          font: fontReg,
          color: CTB_BLACK,
        });
      });
    }

    // 8. Marca de agua DEMO oficial (capa DEMO_WATERMARK_GEOTRANSFORMER)
    const wmMain = 'VERSION DEMO - GEOGIS6 - SIN VALIDEZ CATASTRAL OFICIAL';
    const wmSub = 'DOCUMENTO DE EVALUACION TECNICA - PROHIBIDA SU REPRODUCCION COMERCIAL';
    page.drawText(wmMain, {
      x: mapBox.x + 55,
      y: mapBox.y + mapBox.h * 0.38,
      size: 13.5,
      font: fontBold,
      color: CTB_WATERMARK,
      opacity: 0.35,
      rotate: degrees(30),
    });
    page.drawText(wmSub, {
      x: mapBox.x + 70,
      y: mapBox.y + mapBox.h * 0.33,
      size: 9.0,
      font: fontBold,
      color: CTB_WATERMARK,
      opacity: 0.35,
      rotate: degrees(30),
    });
    page.drawText('VERSION DEMO - SIN VALIDEZ OFICIAL', {
      x: middleBox.x + 75,
      y: inner.y + inner.h * 0.38,
      size: 13.0,
      font: fontBold,
      color: CTB_WATERMARK,
      opacity: 0.32,
      rotate: degrees(30),
    });

    // 9. Copyright oficial entre marcos inferior derecho
    const copyTxt = sanitizeWinAnsi('© 2026 GeoGIS v.6');
    const copyW = fontReg.widthOfTextAtSize(copyTxt, 6.2);
    page.drawText(copyTxt, {
      x: inner.x + inner.w - copyW,
      y: marginPt * 0.4,
      size: 6.2,
      font: fontReg,
      color: CTB_COPY,
    });

    const pdfBytes = await pdfDoc.save();
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${encodeURIComponent(
          parcelName.replace(/[^a-zA-Z0-9_-]+/g, '_'),
        )}_plano_a3_geogis6.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[api/geogis/preview-pdf] Error:', err);
    return NextResponse.json(
      { ok: false, error: 'No se pudo generar el plano vectorial PDF A3.' },
      { status: 500 },
    );
  }
}
