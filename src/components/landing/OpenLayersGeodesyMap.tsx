'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'ol/ol.css';
import Feature from 'ol/Feature';
import Map from 'ol/Map';
import View from 'ol/View';
import { defaults as defaultControls } from 'ol/control';
import LineString from 'ol/geom/LineString';
import MultiLineString from 'ol/geom/MultiLineString';
import Point from 'ol/geom/Point';
import Polygon from 'ol/geom/Polygon';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import { get as getProjection } from 'ol/proj';
import { register } from 'ol/proj/proj4';
import VectorSource from 'ol/source/Vector';
import XYZ from 'ol/source/XYZ';
import CircleStyle from 'ol/style/Circle';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import OlText from 'ol/style/Text';
import proj4 from 'proj4';
import { Compass, Layers, LocateFixed, Minus, Plus } from 'lucide-react';
import {
  computeNiceGridStep,
  computeOutwardEdgeNormal,
  computeOutwardVertexBisector,
  computeSegmentTicks45,
  findInteriorCentroid,
  type Point2D,
} from '@/src/lib/cad-geometry';
import type { TransformBatchResult } from '@/src/lib/geo-engine';

let projInitialized = false;

function ensureVenezuelaProj4() {
  if (projInitialized) return;
  proj4.defs('EPSG:4161', '+proj=longlat +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +no_defs');
  proj4.defs('EPSG:2201', '+proj=utm +zone=18 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  proj4.defs('EPSG:2202', '+proj=utm +zone=19 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  proj4.defs('EPSG:2203', '+proj=utm +zone=20 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  proj4.defs('EPSG:2204', '+proj=utm +zone=21 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');
  proj4.defs(
    'EPSG:24818',
    '+proj=utm +zone=18 +ellps=intl +towgs84=-197.4328,139.3852,-192.8019,5.266,1.238,-2.381,-5.109 +units=m +no_defs',
  );
  proj4.defs(
    'EPSG:24819',
    '+proj=utm +zone=19 +ellps=intl +towgs84=-197.4328,139.3852,-192.8019,5.266,1.238,-2.381,-5.109 +units=m +no_defs',
  );
  proj4.defs(
    'EPSG:24820',
    '+proj=utm +zone=20 +ellps=intl +towgs84=-197.4328,139.3852,-192.8019,5.266,1.238,-2.381,-5.109 +units=m +no_defs',
  );
  proj4.defs(
    'EPSG:24821',
    '+proj=utm +zone=21 +ellps=intl +towgs84=-197.4328,139.3852,-192.8019,5.266,1.238,-2.381,-5.109 +units=m +no_defs',
  );
  proj4.defs('EPSG:32618', '+proj=utm +zone=18 +datum=WGS84 +units=m +no_defs');
  proj4.defs('EPSG:32619', '+proj=utm +zone=19 +datum=WGS84 +units=m +no_defs');
  proj4.defs('EPSG:32620', '+proj=utm +zone=20 +datum=WGS84 +units=m +no_defs');
  proj4.defs('EPSG:32621', '+proj=utm +zone=21 +datum=WGS84 +units=m +no_defs');

  register(proj4);

  const utmExtent: [number, number, number, number] = [160000, 0, 840000, 1800000];
  ['EPSG:2201', 'EPSG:2202', 'EPSG:2203', 'EPSG:2204', 'EPSG:24818', 'EPSG:24819', 'EPSG:24820', 'EPSG:24821'].forEach(
    (code) => {
      getProjection(code)?.setExtent(utmExtent);
    },
  );
  projInitialized = true;
}

export type BaseMapId = 'google_hybrid' | 'google_sat' | 'esri_sat' | 'streets' | 'cad_dark';

interface BaseMapOption {
  id: BaseMapId;
  label: string;
}

const BASE_MAPS: BaseMapOption[] = [
  { id: 'google_hybrid', label: 'Google Híbrido' },
  { id: 'google_sat', label: 'Google Satélite' },
  { id: 'esri_sat', label: 'Esri Satélite' },
  { id: 'streets', label: 'Calles' },
  { id: 'cad_dark', label: 'Fondo CAD Oscuro' },
];

function createHatchFill(): CanvasPattern | string {
  if (typeof document === 'undefined') return 'rgba(16, 185, 129, 0.14)';
  const canvas = document.createElement('canvas');
  canvas.width = 14;
  canvas.height = 14;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'rgba(16, 185, 129, 0.14)';
  ctx.fillStyle = 'rgba(16, 185, 129, 0.13)';
  ctx.fillRect(0, 0, 14, 14);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.30)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-2, 14);
  ctx.lineTo(14, -2);
  ctx.moveTo(0, 16);
  ctx.lineTo(16, 0);
  ctx.stroke();
  return ctx.createPattern(canvas, 'repeat') || 'rgba(16, 185, 129, 0.14)';
}

function formatAreaEs(areaM2: number): string {
  return `${areaM2.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} m²`;
}

interface OpenLayersGeodesyMapProps {
  parcelName: string;
  batch: TransformBatchResult;
  showComparison?: boolean;
  onToggleComparison?: (next: boolean) => void;
}

export default function OpenLayersGeodesyMap({
  parcelName,
  batch,
  showComparison = true,
  onToggleComparison,
}: OpenLayersGeodesyMapProps) {
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const vectorSourceRef = useRef<VectorSource | null>(null);
  const gridSourceRef = useRef<VectorSource | null>(null);
  const layersRef = useRef<Record<BaseMapId, TileLayer<XYZ> | null> | null>(null);
  const activeCrsRef = useRef<string>(batch.targetCrs);
  const parcelExtentRef = useRef<[number, number, number, number] | null>(null);

  const [baseMap, setBaseMap] = useState<BaseMapId>('google_hybrid');
  const [cursorCoords, setCursorCoords] = useState<{ e: number; n: number } | null>(null);

  const datumBadge = useMemo(() => {
    const label = batch.direction === 'canoa_regven' ? 'Regven' : 'PSAD56';
    return `${label} ${batch.huso}N · ${batch.targetCrs}`;
  }, [batch.direction, batch.huso, batch.targetCrs]);

  useEffect(() => {
    activeCrsRef.current = batch.targetCrs;
  }, [batch.targetCrs]);

  // Inicializa OpenLayers una sola vez
  useEffect(() => {
    if (!mapHostRef.current || mapRef.current) return;
    ensureVenezuelaProj4();

    const googleSatLayer = new TileLayer({
      visible: true,
      source: new XYZ({
        url: 'https://mt{0-3}.google.com/vt/lyrs=s&hl=es&x={x}&y={y}&z={z}',
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const googleLabelsLayer = new TileLayer({
      visible: true,
      source: new XYZ({
        url: 'https://mt{0-3}.google.com/vt/lyrs=h&hl=es&x={x}&y={y}&z={z}',
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const esriSatLayer = new TileLayer({
      visible: false,
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        crossOrigin: 'anonymous',
        maxZoom: 19,
      }),
    });

    const streetsLayer = new TileLayer({
      visible: false,
      source: new XYZ({
        url: 'https://mt{0-3}.google.com/vt/lyrs=m&hl=es&x={x}&y={y}&z={z}',
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const gridSource = new VectorSource();
    gridSourceRef.current = gridSource;
    const gridLayer = new VectorLayer({
      source: gridSource,
      zIndex: 4,
      style: (feature) => {
        const kind = feature.get('kind');
        const label = feature.get('label') as string | undefined;
        if (kind === 'grid_line') {
          return new Style({
            stroke: new Stroke({
              color: 'rgba(148, 163, 184, 0.16)',
              width: 1,
              lineDash: [4, 5],
            }),
          });
        }
        if (kind === 'grid_label' && label) {
          return new Style({
            text: new OlText({
              text: label,
              font: '600 10px ui-monospace, SFMono-Regular, monospace',
              fill: new Fill({ color: 'rgba(148, 163, 184, 0.72)' }),
              stroke: new Stroke({ color: 'rgba(5, 12, 18, 0.9)', width: 3 }),
            }),
          });
        }
        return undefined;
      },
    });

    const hatchFill = createHatchFill();
    const vectorSource = new VectorSource();
    vectorSourceRef.current = vectorSource;

    const vectorLayer = new VectorLayer({
      source: vectorSource,
      zIndex: 10,
      style: (feature, resolution) => {
        const kind = feature.get('kind');

        if (kind === 'orig_poly') {
          return new Style({
            fill: new Fill({ color: 'rgba(245, 158, 11, 0.08)' }),
            stroke: new Stroke({
              color: '#F59E0B',
              width: 1.8,
              lineDash: [6, 5],
            }),
          });
        }

        if (kind === 'orig_label') {
          return new Style({
            text: new OlText({
              text: feature.get('label'),
              font: '700 10px ui-monospace, SFMono-Regular, monospace',
              fill: new Fill({ color: '#FBBF24' }),
              stroke: new Stroke({ color: 'rgba(5, 12, 18, 0.92)', width: 3.5 }),
            }),
          });
        }

        if (kind === 'shift_vector') {
          return new Style({
            stroke: new Stroke({
              color: '#F59E0B',
              width: 1.8,
              lineDash: [3, 4],
            }),
            text: new OlText({
              text: feature.get('label'),
              placement: 'point',
              font: '700 10px ui-monospace, SFMono-Regular, monospace',
              offsetY: -10,
              fill: new Fill({ color: '#FDE68A' }),
              backgroundFill: new Fill({ color: 'rgba(11, 19, 30, 0.85)' }),
              padding: [2, 5, 2, 5],
              stroke: new Stroke({ color: '#0B131E', width: 2 }),
            }),
          });
        }

        if (kind === 'target_poly') {
          const polyPts = feature.get('polyPts') as Point2D[];
          const styles: Style[] = [
            new Style({
              fill: new Fill({ color: hatchFill }),
              stroke: new Stroke({
                color: '#22D3EE',
                width: 2.4,
              }),
            }),
          ];

          // Ticks de esquina rotados a 45 deg como cad_geometry.py
          if (polyPts && polyPts.length >= 3) {
            const tickHalfM = Math.max(1.2, resolution * 6.5);
            const tickSegments: Array<[number, number][]> = [];
            for (let i = 0; i < polyPts.length; i++) {
              const p1 = polyPts[i];
              const p2 = polyPts[(i + 1) % polyPts.length];
              const pairs = computeSegmentTicks45(p1, p2, tickHalfM);
              for (const [ta, tb] of pairs) {
                tickSegments.push([
                  [ta.x, ta.y],
                  [tb.x, tb.y],
                ]);
              }
            }
            styles.push(
              new Style({
                geometry: new MultiLineString(tickSegments),
                stroke: new Stroke({
                  color: '#34D399',
                  width: 1.7,
                }),
              }),
            );
          }
          return styles;
        }

        if (kind === 'vertex_pt') {
          const vId = feature.get('label') as string;
          const bx = Number(feature.get('bx') ?? 0);
          const by = Number(feature.get('by') ?? 1);
          const coord = (feature.getGeometry() as Point).getCoordinates();
          const outDist = resolution * 18;
          const labelGeom = new Point([coord[0] + bx * outDist, coord[1] + by * outDist]);

          return [
            new Style({
              image: new CircleStyle({
                radius: 4.5,
                fill: new Fill({ color: '#10B981' }),
                stroke: new Stroke({ color: '#FFFFFF', width: 1.6 }),
              }),
            }),
            new Style({
              geometry: labelGeom,
              text: new OlText({
                text: vId,
                font: '800 11px ui-monospace, SFMono-Regular, monospace',
                fill: new Fill({ color: '#ECFEFF' }),
                stroke: new Stroke({ color: 'rgba(5, 12, 18, 0.96)', width: 4 }),
                overflow: true,
              }),
            }),
          ];
        }

        if (kind === 'edge_label') {
          const mx = Number(feature.get('mx'));
          const my = Number(feature.get('my'));
          const nx = Number(feature.get('nx'));
          const ny = Number(feature.get('ny'));
          const rotation = Number(feature.get('rotation') ?? 0);
          const outDist = resolution * 16;
          return new Style({
            geometry: new Point([mx + nx * outDist, my + ny * outDist]),
            text: new OlText({
              text: feature.get('label'),
              rotation,
              font: '700 10px ui-monospace, SFMono-Regular, monospace',
              fill: new Fill({ color: '#FFFFFF' }),
              stroke: new Stroke({ color: 'rgba(5, 12, 18, 0.94)', width: 3.8 }),
              overflow: true,
            }),
          });
        }

        if (kind === 'centroid_label') {
          return new Style({
            text: new OlText({
              text: feature.get('label'),
              font: '800 12px Inter, system-ui, sans-serif',
              fill: new Fill({ color: '#FFFFFF' }),
              stroke: new Stroke({ color: 'rgba(5, 12, 18, 0.96)', width: 4.2 }),
              overflow: true,
            }),
          });
        }

        return undefined;
      },
    });

    layersRef.current = {
      google_hybrid: googleSatLayer,
      google_sat: googleSatLayer,
      esri_sat: esriSatLayer,
      streets: streetsLayer,
      cad_dark: null,
    };

    const map = new Map({
      target: mapHostRef.current,
      controls: defaultControls({ zoom: false, rotate: false, attribution: true }),
      layers: [googleSatLayer, googleLabelsLayer, esriSatLayer, streetsLayer, gridLayer, vectorLayer],
      view: new View({
        center: proj4('EPSG:4326', 'EPSG:3857', [-69.826, 12.008]),
        zoom: 17,
        maxZoom: 20,
        minZoom: 4,
      }),
    });

    // Guardamos referencia auxiliar para capas compuestas Google Hibrido
    map.set('googleSatLayer', googleSatLayer);
    map.set('googleLabelsLayer', googleLabelsLayer);
    map.set('esriSatLayer', esriSatLayer);
    map.set('streetsLayer', streetsLayer);
    map.set('gridLayer', gridLayer);

    map.on('pointermove', (evt) => {
      try {
        const [e, n] = proj4('EPSG:3857', activeCrsRef.current, evt.coordinate);
        if (Number.isFinite(e) && Number.isFinite(n)) {
          setCursorCoords({ e, n });
        }
      } catch {
        // ignorar coordenadas fuera de banda
      }
    });

    mapRef.current = map;

    return () => {
      map.setTarget(undefined);
      mapRef.current = null;
    };
  }, []);

  // Alterna capa base al estilo GeoGis_Desktop
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const googleSat = map.get('googleSatLayer') as TileLayer<XYZ>;
    const googleLabels = map.get('googleLabelsLayer') as TileLayer<XYZ>;
    const esriSat = map.get('esriSatLayer') as TileLayer<XYZ>;
    const streets = map.get('streetsLayer') as TileLayer<XYZ>;
    const gridLayer = map.get('gridLayer') as VectorLayer<VectorSource>;

    googleSat?.setVisible(baseMap === 'google_hybrid' || baseMap === 'google_sat');
    googleLabels?.setVisible(baseMap === 'google_hybrid');
    esriSat?.setVisible(baseMap === 'esri_sat');
    streets?.setVisible(baseMap === 'streets');
    gridLayer?.setVisible(true);
  }, [baseMap]);

  // Proyecta poligonal, ticks CAD, etiquetas DXF y vector de desplazamiento real al actualizar batch
  useEffect(() => {
    const map = mapRef.current;
    const vectorSource = vectorSourceRef.current;
    const gridSource = gridSourceRef.current;
    if (!map || !vectorSource || !gridSource) return;

    ensureVenezuelaProj4();
    vectorSource.clear();
    gridSource.clear();

    const results = batch.resultados;
    if (results.length < 3) return;

    const targetCrs = batch.targetCrs;
    const toMerc = (e: number, n: number): Point2D => {
      const [mx, my] = proj4(targetCrs, 'EPSG:3857', [e, n]);
      return { x: mx, y: my };
    };

    const targetMercPts: Point2D[] = results.map((r) => toMerc(r.este, r.norte));
    const targetRing = [...targetMercPts.map((p) => [p.x, p.y]), [targetMercPts[0].x, targetMercPts[0].y]];

    // 1. Poligonal de origen sin transformar (en el CRS activo para mostrar desplazamiento real ΔD en terreno)
    const origMercPts: Point2D[] = results.map((r) => toMerc(r.esteOrig, r.norteOrig));
    const origRing = [...origMercPts.map((p) => [p.x, p.y]), [origMercPts[0].x, origMercPts[0].y]];
    const origCenter = findInteriorCentroid(origMercPts);
    const targetCenter = findInteriorCentroid(targetMercPts);

    if (showComparison) {
      const origPolyFeat = new Feature({
        geometry: new Polygon([origRing]),
        kind: 'orig_poly',
      });
      vectorSource.addFeature(origPolyFeat);

      vectorSource.addFeature(
        new Feature({
          geometry: new Point([origCenter.x, origCenter.y]),
          kind: 'orig_label',
          label: batch.direction === 'canoa_regven' ? 'PSAD56 sin ajuste' : 'REGVEN origen',
        }),
      );

      if (Math.hypot(targetCenter.x - origCenter.x, targetCenter.y - origCenter.y) > 0.5) {
        vectorSource.addFeature(
          new Feature({
            geometry: new LineString([
              [origCenter.x, origCenter.y],
              [targetCenter.x, targetCenter.y],
            ]),
            kind: 'shift_vector',
            label: `ΔD ${batch.deltaPromedioM.toFixed(2)} m · Az ${batch.azimutDesplazamientoDeg.toFixed(1)}°`,
          }),
        );
      }
    }

    // 2. Poligonal destino + ticks 45 deg
    const targetPolyFeat = new Feature({
      geometry: new Polygon([targetRing]),
      kind: 'target_poly',
      polyPts: targetMercPts,
    });
    vectorSource.addFeature(targetPolyFeat);

    // 3. Vertices con bisectriz saliente estricta al EXTERIOR
    for (let i = 0; i < targetMercPts.length; i++) {
      const prev = targetMercPts[(i - 1 + targetMercPts.length) % targetMercPts.length];
      const curr = targetMercPts[i];
      const next = targetMercPts[(i + 1) % targetMercPts.length];
      const bis = computeOutwardVertexBisector(prev, curr, next, targetMercPts);

      vectorSource.addFeature(
        new Feature({
          geometry: new Point([curr.x, curr.y]),
          kind: 'vertex_pt',
          label: results[i].id,
          bx: bis.x,
          by: bis.y,
        }),
      );
    }

    // 4. Linderos paralelos exteriores (Rumbo · Distancia)
    for (let i = 0; i < targetMercPts.length; i++) {
      const p1 = targetMercPts[i];
      const p2 = targetMercPts[(i + 1) % targetMercPts.length];
      const leg = batch.stats.legs[i];
      if (!leg) continue;

      const normalOut = computeOutwardEdgeNormal(p1, p2, targetMercPts);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      let rot = -Math.atan2(p2.y - p1.y, p2.x - p1.x);
      if (rot > Math.PI / 2) rot -= Math.PI;
      if (rot < -Math.PI / 2) rot += Math.PI;

      vectorSource.addFeature(
        new Feature({
          geometry: new Point([mx, my]),
          kind: 'edge_label',
          label: `${leg.rumbo} · ${leg.distancia.toFixed(2)} m`,
          mx,
          my,
          nx: normalOut.x,
          ny: normalOut.y,
          rotation: rot,
        }),
      );
    }

    // 5. Unica etiqueta interior: Nombre + Area (m2)
    vectorSource.addFeature(
      new Feature({
        geometry: new Point([targetCenter.x, targetCenter.y]),
        kind: 'centroid_label',
        label: `${parcelName.split('(')[0].trim()}\n${formatAreaEs(batch.stats.areaM2)}`,
      }),
    );

    // 6. Reticula UTM vectorial alrededor de la escena activa
    const utmAllE = showComparison
      ? results.flatMap((r) => [r.este, r.esteOrig])
      : results.map((r) => r.este);
    const utmAllN = showComparison
      ? results.flatMap((r) => [r.norte, r.norteOrig])
      : results.map((r) => r.norte);
    const minE = Math.min(...utmAllE);
    const maxE = Math.max(...utmAllE);
    const minN = Math.min(...utmAllN);
    const maxN = Math.max(...utmAllN);
    const padE = Math.max(120, (maxE - minE) * 1.4);
    const padN = Math.max(120, (maxN - minN) * 1.4);
    const step = computeNiceGridStep(Math.max(maxE - minE + padE * 2, maxN - minN + padN * 2), 6);

    const gMinE = Math.floor((minE - padE) / step) * step;
    const gMaxE = Math.ceil((maxE + padE) / step) * step;
    const gMinN = Math.floor((minN - padN) / step) * step;
    const gMaxN = Math.ceil((maxN + padN) / step) * step;

    for (let e = gMinE; e <= gMaxE; e += step) {
      const a = toMerc(e, gMinN);
      const b = toMerc(e, gMaxN);
      gridSource.addFeature(
        new Feature({
          geometry: new LineString([
            [a.x, a.y],
            [b.x, b.y],
          ]),
          kind: 'grid_line',
        }),
      );
    }
    for (let n = gMinN; n <= gMaxN; n += step) {
      const a = toMerc(gMinE, n);
      const b = toMerc(gMaxE, n);
      gridSource.addFeature(
        new Feature({
          geometry: new LineString([
            [a.x, a.y],
            [b.x, b.y],
          ]),
          kind: 'grid_line',
        }),
      );
    }

    // 7. Encuadra el View exactamente sobre la escena (o poligonal activa)
    const extentPts = showComparison ? [...targetMercPts, ...origMercPts] : targetMercPts;
    const extMinX = Math.min(...extentPts.map((p) => p.x));
    const extMaxX = Math.max(...extentPts.map((p) => p.x));
    const extMinY = Math.min(...extentPts.map((p) => p.y));
    const extMaxY = Math.max(...extentPts.map((p) => p.y));
    const extent: [number, number, number, number] = [extMinX, extMinY, extMaxX, extMaxY];
    parcelExtentRef.current = extent;

    map.getView().fit(extent, {
      padding: [60, 60, 60, 60],
      maxZoom: 18.5,
      duration: 380,
    });
  }, [batch, parcelName, showComparison]);

  const handleZoom = (delta: number) => {
    const view = mapRef.current?.getView();
    if (!view) return;
    const z = view.getZoom() ?? 16;
    view.animate({ zoom: z + delta, duration: 200 });
  };

  const handleRecenter = () => {
    const view = mapRef.current?.getView();
    if (!view || !parcelExtentRef.current) return;
    view.fit(parcelExtentRef.current, {
      padding: [60, 60, 60, 60],
      maxZoom: 18.5,
      duration: 320,
    });
  };

  return (
    <div
      className={`relative w-full h-[390px] sm:h-[430px] rounded-xl border border-slate-800 overflow-hidden select-none ${
        baseMap === 'cad_dark' ? 'bg-[#050C12]' : 'bg-[#060D15]'
      }`}
    >
      {/* Canvas OpenLayers Real */}
      <div ref={mapHostRef} className="w-full h-full" />

      {/* HUD Superior Izquierdo: Badge Oficial EPSG / Datum + Selector de Capas Base */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 z-10">
        <div className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B131E]/90 border border-slate-700/80 backdrop-blur-md shadow-lg">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono-tabular text-[11px] font-bold text-emerald-300">
            {datumBadge}
          </span>
          <span className="hidden sm:inline text-slate-500">·</span>
          <span className="hidden sm:inline font-mono-tabular text-[10px] text-slate-300">
            DXF Poligonal Activa
          </span>
        </div>

        {/* Selector de Capas Base identico a GeoGis_Desktop */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B131E]/90 border border-slate-700/80 backdrop-blur-md shadow-lg">
          <Layers className="w-3.5 h-3.5 text-slate-400 mx-1 hidden sm:block" />
          {BASE_MAPS.map((item) => {
            const active = baseMap === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setBaseMap(item.id)}
                className={`px-2 py-1 rounded text-[10px] font-semibold transition-colors ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controles Laterales Derecho: Comparativa ΔD + Encuadre + Zoom */}
      <div className="absolute right-2.5 bottom-12 flex flex-col items-end gap-1.5 z-10">
        {onToggleComparison && (
          <button
            type="button"
            onClick={() => onToggleComparison(!showComparison)}
            title="Mostrar u ocultar poligonal origen sin transformar y vector ΔD"
            className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-mono-tabular font-bold backdrop-blur-md transition-all shadow-md ${
              showComparison
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-[#0B131E]/90 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            {showComparison ? 'ΔD PSAD56 Visible' : 'Solo REGVEN'}
          </button>
        )}

        <div className="flex flex-col rounded-lg bg-[#0B131E]/90 border border-slate-700/80 backdrop-blur-md overflow-hidden shadow-lg">
          <button
            type="button"
            onClick={() => handleZoom(1)}
            aria-label="Acercar mapa"
            className="p-1.5 text-slate-200 hover:bg-slate-800 border-b border-slate-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            aria-label="Alejar mapa"
            className="p-1.5 text-slate-200 hover:bg-slate-800 border-b border-slate-800 transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRecenter}
            aria-label="Encuadrar poligonal"
            title="Encuadrar parcela"
            className="p-1.5 text-emerald-400 hover:bg-slate-800 transition-colors"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* HUD Inferior Izquierdo: Telemetria de Cursor UTM en Tiempo Real */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap items-center gap-2 z-10">
        <div className="px-2.5 py-1 rounded-md bg-[#0B131E]/90 border border-slate-700/80 backdrop-blur-md font-mono-tabular text-[10px] text-slate-200 flex items-center gap-2">
          <Compass className="w-3 h-3 text-cyan-400 shrink-0" />
          {cursorCoords ? (
            <span>
              E {cursorCoords.e.toFixed(2)} m · N {cursorCoords.n.toFixed(2)} m
            </span>
          ) : (
            <span>Mueve el cursor sobre el mapa para leer UTM reales ({batch.targetCrs})</span>
          )}
        </div>
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0B131E]/90 border border-slate-700/80 backdrop-blur-md font-mono-tabular text-[10px]">
          <span className="text-cyan-300 font-bold">― Poligonal {batch.direction === 'canoa_regven' ? 'REGVEN' : 'PSAD56'}</span>
          {showComparison && <span className="text-amber-300 font-bold">-- Origen sin ajuste</span>}
        </div>
      </div>
    </div>
  );
}
