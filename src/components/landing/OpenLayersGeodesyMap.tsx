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
import { fromLonLat, toLonLat } from 'ol/proj';
import VectorSource from 'ol/source/Vector';
import XYZ from 'ol/source/XYZ';
import CircleStyle from 'ol/style/Circle';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import OlText from 'ol/style/Text';
import {
  Crosshair,
  Globe,
  Grid3x3,
  Layers,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  Route,
  Ruler,
  Satellite,
  X,
} from 'lucide-react';
import {
  computeOutwardEdgeNormal,
  computeOutwardVertexBisector,
  computeSegmentTicks45,
  findInteriorCentroid,
  normalizeVertexId,
  type Point2D,
} from '@/src/lib/cad-geometry';
import {
  DATUM_PROFILES,
  GeoEngine,
  GRS80,
  type TransformBatchResult,
} from '@/src/lib/geo-engine';

export type BaseLayerType = 'satellite' | 'hybrid' | 'esri' | 'streets' | 'cad_dark';

const BASE_LAYER_SHORT: Record<BaseLayerType, string> = {
  satellite: 'SAT',
  hybrid: 'HÍB',
  esri: 'ESRI',
  streets: 'VIAL',
  cad_dark: 'CAD',
};

const LAYER_OPTIONS: Array<{
  id: BaseLayerType;
  label: string;
  desc: string;
  Icon: typeof Satellite;
}> = [
  { id: 'satellite', label: 'Google Satélite', desc: 'Ortofoto pura HD', Icon: Satellite },
  { id: 'hybrid', label: 'Google Híbrido', desc: 'Satélite + vialidad', Icon: Layers },
  { id: 'esri', label: 'Esri Satélite', desc: 'Alternativo sin nubes', Icon: Globe },
  { id: 'streets', label: 'Calles', desc: 'Mapa vectorial vial', Icon: MapIcon },
  { id: 'cad_dark', label: 'CAD Oscuro (Offline)', desc: 'Retícula técnica oscura', Icon: Grid3x3 },
];

const VERTEX_POINT_STYLE = new Style({
  image: new CircleStyle({
    radius: 4.2,
    fill: new Fill({ color: '#ffffff' }),
    stroke: new Stroke({ color: '#0f172a', width: 1.8 }),
  }),
});

interface OpenLayersGeodesyMapProps {
  projectName: string;
  parcelLabel: string;
  batch: TransformBatchResult;
  showComparison?: boolean;
  onToggleComparison?: (next: boolean) => void;
}

export default function OpenLayersGeodesyMap({
  projectName,
  parcelLabel,
  batch,
  showComparison = false,
  onToggleComparison,
}: OpenLayersGeodesyMapProps) {
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const vectorSourceRef = useRef<VectorSource | null>(null);
  const activeBatchRef = useRef<TransformBatchResult>(batch);
  const parcelExtentRef = useRef<[number, number, number, number] | null>(null);

  const [baseLayer, setBaseLayer] = useState<BaseLayerType>('hybrid');
  const [showRoads, setShowRoads] = useState<boolean>(true);
  const [showPlaces, setShowPlaces] = useState<boolean>(false);
  const [layersPopoverOpen, setLayersPopoverOpen] = useState<boolean>(false);
  const [showCadCotas, setShowCadCotas] = useState<boolean>(true);
  const [mapZoom, setMapZoom] = useState<number>(17.6);
  const [scaleInfo, setScaleInfo] = useState<{ denom: number; meters: number }>({
    denom: 1200,
    meters: 25,
  });
  const [cursorCoords, setCursorCoords] = useState<{ e: number; n: number } | null>(null);

  const showCadCotasRef = useRef(showCadCotas);

  useEffect(() => {
    showCadCotasRef.current = showCadCotas;
    vectorSourceRef.current?.changed();
  }, [showCadCotas]);

  useEffect(() => {
    activeBatchRef.current = batch;
  }, [batch]);

  const datumShort = useMemo(() => {
    return `${batch.legalShort} ${batch.zoneLabel}`;
  }, [batch.legalShort, batch.zoneLabel]);

  // Inicialización única de OpenLayers siguiendo MapViewer.tsx
  useEffect(() => {
    if (!mapHostRef.current || mapRef.current) return;

    const satelliteLayer = new TileLayer({
      visible: true,
      preload: 1,
      source: new XYZ({
        urls: [
          'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
          'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
          'https://mt2.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
          'https://mt3.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        ],
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const roadsLayer = new TileLayer({
      visible: true,
      zIndex: 2,
      source: new XYZ({
        urls: [
          'https://mt0.google.com/vt/lyrs=h&hl=es&apistyle=s.t:2%7Cp.v:off&x={x}&y={y}&z={z}',
          'https://mt1.google.com/vt/lyrs=h&hl=es&apistyle=s.t:2%7Cp.v:off&x={x}&y={y}&z={z}',
        ],
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const placesLayer = new TileLayer({
      visible: false,
      zIndex: 3,
      source: new XYZ({
        urls: [
          'https://mt0.google.com/vt/lyrs=h&hl=es&apistyle=s.t:3%7Cp.v:off&x={x}&y={y}&z={z}',
          'https://mt1.google.com/vt/lyrs=h&hl=es&apistyle=s.t:3%7Cp.v:off&x={x}&y={y}&z={z}',
        ],
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const esriLayer = new TileLayer({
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
        urls: [
          'https://mt0.google.com/vt/lyrs=m&hl=es&x={x}&y={y}&z={z}',
          'https://mt1.google.com/vt/lyrs=m&hl=es&x={x}&y={y}&z={z}',
        ],
        crossOrigin: 'anonymous',
        maxZoom: 20,
      }),
    });

    const vectorSource = new VectorSource();
    vectorSourceRef.current = vectorSource;

    const vectorLayer = new VectorLayer({
      source: vectorSource,
      zIndex: 10,
      style: (feature, resolution) => {
        const kind = feature.get('kind');
        const showCotas = showCadCotasRef.current;

        if (kind === 'orig_poly') {
          return new Style({
            fill: new Fill({ color: 'rgba(245, 158, 11, 0.10)' }),
            stroke: new Stroke({
              color: '#f59e0b',
              width: 2.2,
              lineDash: [6, 4],
            }),
          });
        }

        if (kind === 'orig_label') {
          return new Style({
            text: new OlText({
              text: feature.get('label'),
              font: '700 10px ui-monospace, SFMono-Regular, monospace',
              fill: new Fill({ color: '#ffb95f' }),
              stroke: new Stroke({ color: 'rgba(8, 14, 29, 0.94)', width: 3.2 }),
            }),
          });
        }

        if (kind === 'shift_vector') {
          return new Style({
            stroke: new Stroke({
              color: '#ffb95f',
              width: 2.0,
              lineDash: [4, 4],
            }),
            text: new OlText({
              text: feature.get('label'),
              placement: 'point',
              font: '700 10px ui-monospace, SFMono-Regular, monospace',
              offsetY: -11,
              fill: new Fill({ color: '#ffb95f' }),
              backgroundFill: new Fill({ color: 'rgba(21, 27, 43, 0.92)' }),
              padding: [2, 6, 2, 6],
              stroke: new Stroke({ color: '#080e1d', width: 2 }),
            }),
          });
        }

        if (kind === 'target_poly') {
          const polyPts = feature.get('polyPts') as Point2D[] | undefined;
          const styles: Style[] = [
            new Style({
              fill: new Fill({ color: 'rgba(56, 189, 248, 0.25)' }),
              stroke: new Stroke({
                color: '#38bdf8',
                width: 3.2,
                lineDash: [8, 4],
              }),
            }),
          ];

          if (showCotas && polyPts && polyPts.length >= 3) {
            const tickHalfM = Math.max(0.8, resolution * 5.8);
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
                  color: '#dde2f8',
                  width: 1.5,
                }),
              }),
            );
          }

          return styles;
        }

        if (kind === 'vertex_pt') {
          if (!showCotas) return VERTEX_POINT_STYLE;

          const vId = feature.get('label') as string;
          const bx = Number(feature.get('bx') ?? 0);
          const by = Number(feature.get('by') ?? 1);
          const coord = (feature.getGeometry() as Point).getCoordinates();
          const outDist = resolution * 15.5;

          return [
            VERTEX_POINT_STYLE,
            new Style({
              geometry: new Point([coord[0] + bx * outDist, coord[1] + by * outDist]),
              text: new OlText({
                text: vId,
                font: '700 10.5px system-ui, -apple-system, sans-serif',
                fill: new Fill({ color: '#ffffff' }),
                stroke: new Stroke({ color: 'rgba(8, 14, 29, 0.94)', width: 3.2 }),
                overflow: true,
              }),
            }),
          ];
        }

        // SOLO distancia numérica (ej. 19.86), CERO etiquetas de rumbo sobre el polígono
        if (kind === 'edge_distance') {
          if (!showCotas) return undefined;
          const mx = Number(feature.get('mx'));
          const my = Number(feature.get('my'));
          const nx = Number(feature.get('nx'));
          const ny = Number(feature.get('ny'));
          const rotation = Number(feature.get('rotation') ?? 0);
          const outDist = resolution * 14.0;

          return new Style({
            geometry: new Point([mx + nx * outDist, my + ny * outDist]),
            text: new OlText({
              text: feature.get('label'),
              rotation,
              font: '700 10px ui-monospace, SFMono-Regular, monospace',
              fill: new Fill({ color: '#dde2f8' }),
              stroke: new Stroke({ color: 'rgba(8, 14, 29, 0.94)', width: 3.2 }),
              overflow: true,
            }),
          });
        }

        if (kind === 'centroid_label') {
          return new Style({
            text: new OlText({
              text: feature.get('label'),
              font: 'bold 11px system-ui, -apple-system, sans-serif',
              fill: new Fill({ color: '#ffffff' }),
              stroke: new Stroke({ color: '#000000', width: 3.0 }),
              textAlign: 'center',
              overflow: false,
            }),
          });
        }

        return undefined;
      },
    });

    const map = new Map({
      target: mapHostRef.current,
      controls: defaultControls({ zoom: false, rotate: false, attribution: false }),
      layers: [satelliteLayer, esriLayer, streetsLayer, roadsLayer, placesLayer, vectorLayer],
      view: new View({
        center: fromLonLat([-69.826, 12.008]),
        zoom: 17.8,
        maxZoom: 20,
        minZoom: 3,
      }),
    });

    map.set('satelliteLayer', satelliteLayer);
    map.set('roadsLayer', roadsLayer);
    map.set('placesLayer', placesLayer);
    map.set('esriLayer', esriLayer);
    map.set('streetsLayer', streetsLayer);

    const updateTelemetry = () => {
      const view = map.getView();
      const z = view.getZoom() ?? 17;
      const res = view.getResolution() ?? 1;
      const center = view.getCenter();
      let latRad = 0.17;
      if (center) {
        try {
          const [, lat] = toLonLat(center);
          latRad = (lat * Math.PI) / 180;
        } catch {
          // ignore
        }
      }
      const groundMetersPerPx = res * Math.cos(latRad);
      const rawDenom = groundMetersPerPx / 0.0002645833;
      const denom = Math.max(50, Math.round(rawDenom / 50) * 50);
      const barMeters = Math.max(5, Math.round((groundMetersPerPx * 40) / 5) * 5);
      setMapZoom(z);
      setScaleInfo({ denom, meters: barMeters });
    };

    map.on('moveend', updateTelemetry);

    map.on('pointermove', (evt) => {
      try {
        const b = activeBatchRef.current;
        const prof = DATUM_PROFILES[b.profileId];
        const [lng, lat] = toLonLat(evt.coordinate);
        const utm = GeoEngine.geoToUTM(lat, lng, b.huso, prof?.targetEllipsoid || GRS80, b.hemiSur);
        if (Number.isFinite(utm.este) && Number.isFinite(utm.norte)) {
          setCursorCoords({ e: utm.este, n: utm.norte });
        }
      } catch {
        // ignore
      }
    });

    mapRef.current = map;

    return () => {
      map.setTarget(undefined);
      mapRef.current = null;
    };
  }, []);

  // Sincroniza capas base + Vialidad/Sitios exactamente como MapViewer.tsx
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sat = map.get('satelliteLayer') as TileLayer<XYZ>;
    const roads = map.get('roadsLayer') as TileLayer<XYZ>;
    const places = map.get('placesLayer') as TileLayer<XYZ>;
    const esri = map.get('esriLayer') as TileLayer<XYZ>;
    const streets = map.get('streetsLayer') as TileLayer<XYZ>;

    const isCad = baseLayer === 'cad_dark';
    sat?.setVisible(baseLayer === 'satellite' || baseLayer === 'hybrid');
    esri?.setVisible(baseLayer === 'esri');
    streets?.setVisible(baseLayer === 'streets');
    roads?.setVisible(!isCad && baseLayer !== 'streets' && (baseLayer === 'hybrid' || showRoads));
    places?.setVisible(!isCad && baseLayer !== 'streets' && showPlaces);
  }, [baseLayer, showRoads, showPlaces]);

  // Proyecta polígono transformado en cualquier zona UTM mundial (Norte o Sur) hacia EPSG:3857
  useEffect(() => {
    const map = mapRef.current;
    const vectorSource = vectorSourceRef.current;
    if (!map || !vectorSource) return;

    vectorSource.clear();

    const results = batch.resultados;
    if (results.length < 3) return;

    const prof = DATUM_PROFILES[batch.profileId];
    const targetEl = prof?.targetEllipsoid || GRS80;

    const toMerc = (lat: number, lng: number): Point2D => {
      const [mx, my] = fromLonLat([lng, lat]);
      return { x: mx, y: my };
    };

    const targetMercPts: Point2D[] = results.map((r) => toMerc(r.lat, r.lng));
    const targetRing = [...targetMercPts.map((p) => [p.x, p.y]), [targetMercPts[0].x, targetMercPts[0].y]];
    const targetCenter = findInteriorCentroid(targetMercPts);

    const origMercPts: Point2D[] = results.map((r) => {
      const gOrig = GeoEngine.utmToGeo(r.esteOrig, r.norteOrig, batch.huso, batch.hemiSur, targetEl);
      return toMerc(gOrig.lat, gOrig.lng);
    });
    const origRing = [...origMercPts.map((p) => [p.x, p.y]), [origMercPts[0].x, origMercPts[0].y]];
    const origCenter = findInteriorCentroid(origMercPts);

    if (showComparison) {
      vectorSource.addFeature(
        new Feature({
          geometry: new Polygon([origRing]),
          kind: 'orig_poly',
        }),
      );

      vectorSource.addFeature(
        new Feature({
          geometry: new Point([origCenter.x, origCenter.y]),
          kind: 'orig_label',
          label: `${batch.legacyShort} (Sin ajuste)`,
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

    // 1. Poligonal activa (relleno #38bdf8 0.25 + trazo cian discontinuo [8,4] + ticks 45°)
    vectorSource.addFeature(
      new Feature({
        geometry: new Polygon([targetRing]),
        kind: 'target_poly',
        polyPts: targetMercPts,
      }),
    );

    // 2. Vértices con círculo blanco/borde oscuro + IDs normalizados P1..Pn por bisectriz saliente
    for (let i = 0; i < targetMercPts.length; i++) {
      const prev = targetMercPts[(i - 1 + targetMercPts.length) % targetMercPts.length];
      const curr = targetMercPts[i];
      const next = targetMercPts[(i + 1) % targetMercPts.length];
      const bis = computeOutwardVertexBisector(prev, curr, next, targetMercPts);

      vectorSource.addFeature(
        new Feature({
          geometry: new Point([curr.x, curr.y]),
          kind: 'vertex_pt',
          label: normalizeVertexId(results[i].id, i + 1),
          bx: bis.x,
          by: bis.y,
        }),
      );
    }

    // 3. Cotas de distancia SOLAS paralelas por fuera de cada lado (CERO rumbos)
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
          kind: 'edge_distance',
          label: leg.distancia.toFixed(2),
          mx,
          my,
          nx: normalOut.x,
          ny: normalOut.y,
          rotation: rot,
        }),
      );
    }

    // 4. Única etiqueta interior: Nombre + Área m²
    vectorSource.addFeature(
      new Feature({
        geometry: new Point([targetCenter.x, targetCenter.y]),
        kind: 'centroid_label',
        label: `${parcelLabel}\n${batch.stats.areaM2.toFixed(2)} m²`,
      }),
    );

    const extentPts = showComparison ? [...targetMercPts, ...origMercPts] : targetMercPts;
    const extMinX = Math.min(...extentPts.map((p) => p.x));
    const extMaxX = Math.max(...extentPts.map((p) => p.x));
    const extMinY = Math.min(...extentPts.map((p) => p.y));
    const extMaxY = Math.max(...extentPts.map((p) => p.y));
    const extent: [number, number, number, number] = [extMinX, extMinY, extMaxX, extMaxY];
    parcelExtentRef.current = extent;

    setCursorCoords({ e: results[0].este, n: results[0].norte });

    map.getView().fit(extent, {
      padding: showComparison ? [60, 75, 60, 60] : [75, 85, 75, 75],
      maxZoom: 18.8,
      duration: 360,
    });
  }, [batch, parcelLabel, showComparison]);

  const handleZoomBy = (delta: number) => {
    const view = mapRef.current?.getView();
    if (!view) return;
    view.animate({ zoom: (view.getZoom() ?? 17) + delta, duration: 220 });
  };

  const handleFitParcel = () => {
    const view = mapRef.current?.getView();
    if (!view || !parcelExtentRef.current) return;
    view.fit(parcelExtentRef.current, {
      padding: showComparison ? [60, 75, 60, 60] : [75, 85, 75, 75],
      maxZoom: 18.8,
      duration: 320,
    });
  };

  const handleSelectLayer = (id: BaseLayerType) => {
    setBaseLayer(id);
    if (id === 'hybrid') setShowRoads(true);
    setLayersPopoverOpen(false);
  };

  const roadsActive = baseLayer === 'hybrid' || (showRoads && baseLayer !== 'streets' && baseLayer !== 'cad_dark');

  return (
    <div className="relative w-full h-[430px] sm:h-[480px] rounded-xl border border-[#242a3a] overflow-hidden bg-[#080e1d] select-none">
      {/* Canvas OpenLayers */}
      <div
        ref={mapHostRef}
        className="w-full h-full"
        style={
          baseLayer === 'cad_dark'
            ? {
                backgroundColor: '#080e1d',
                backgroundImage:
                  'radial-gradient(rgba(134, 147, 151, 0.25) 1px, transparent 1px), linear-gradient(to right, rgba(76, 215, 246, 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(76, 215, 246, 0.05) 1px, transparent 1px)',
                backgroundSize: '36px 36px, 72px 72px, 72px 72px',
              }
            : undefined
        }
      />

      {/* 1. HUD Superior Izquierdo */}
      <div className="absolute top-2.5 left-2.5 z-10 max-w-[60%] pointer-events-none">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#151b2b]/92 border border-[#242a3a] backdrop-blur-md text-[11px] text-[#bcc9cd] shadow-lg">
          <div className="w-1.5 h-1.5 rounded-full bg-[#4edea3] shrink-0 shadow-[0_0_6px_rgba(78,222,163,0.8)]" />
          <span className="font-semibold text-[#dde2f8] truncate">{projectName}</span>
          <span className="text-[#3d494c]">|</span>
          <span className="font-mono text-[9.5px] bg-[#06b6d4]/20 text-[#4cd7f6] px-1.5 py-0.5 rounded font-bold shrink-0 tabular-nums">
            1 parcela
          </span>
          <span className="text-[#3d494c]">|</span>
          <span className="text-[#4edea3] font-mono text-[10px] font-semibold shrink-0 tabular-nums">
            {batch.resultados.length} pts
          </span>
        </div>
      </div>

      {/* 2. Micro-HUD Táctico Superior Derecho Compacto */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-20 pointer-events-auto">
        <div className="bg-[#191f2f]/90 backdrop-blur-md px-2 py-1 rounded-lg flex items-center gap-2 shadow-md border border-[#242a3a]">
          <span className="font-mono text-[9px] text-[#bcc9cd] tabular-nums">
            1:{scaleInfo.denom.toLocaleString('en-US')}
          </span>
          <span className="font-mono text-[9px] text-[#4cd7f6] font-bold tabular-nums">
            Z{mapZoom.toFixed(1)} · {BASE_LAYER_SHORT[baseLayer]}
          </span>
        </div>

        <button
          type="button"
          onClick={() => mapRef.current?.getView().animate({ rotation: 0, duration: 240 })}
          title="Restablecer Norte Geodésico (Az 0°)"
          className="w-7 h-7 rounded-full bg-[#191f2f]/90 backdrop-blur-md flex flex-col items-center justify-center shadow-md active:scale-95 transition-transform border border-[#2f3445] hover:border-[#4cd7f6]/60"
        >
          <span className="font-mono text-[7.5px] font-bold text-[#ffb4ab] leading-none">N</span>
          <Navigation className="w-3 h-3 text-[#4cd7f6]" />
        </button>
      </div>

      {/* 3. Paleta Táctica Vertical Derecha Compacta (6 controles esenciales) */}
      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 flex items-center">
        {layersPopoverOpen && (
          <div className="mr-2 w-56 bg-[#151b2b]/95 backdrop-blur-xl border border-[#2f3445] rounded-xl shadow-2xl shadow-black/70 overflow-hidden">
            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#242a3a] bg-[#191f2f]">
              <div className="flex items-center gap-1.5">
                <Satellite className="w-3 h-3 text-[#4cd7f6]" />
                <span className="text-[10px] font-bold text-[#dde2f8] uppercase tracking-wide">
                  Capas Base
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLayersPopoverOpen(false)}
                className="text-[#869397] hover:text-[#dde2f8] transition-colors"
                title="Cerrar"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="p-1.5 space-y-1">
              {LAYER_OPTIONS.map(({ id, label, desc, Icon }) => {
                const active = baseLayer === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectLayer(id)}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg border text-left transition-all ${
                      active
                        ? id === 'cad_dark'
                          ? 'bg-[#ffb95f]/20 border-[#ffb95f] text-[#ffb95f]'
                          : 'bg-[#06b6d4]/20 border-[#4cd7f6] text-[#dde2f8]'
                        : 'bg-[#0d1322] border-[#242a3a] text-[#bcc9cd] hover:text-[#dde2f8]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Icon className="w-3 h-3 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10.5px] font-semibold truncate">{label}</div>
                        <div className="text-[8.5px] text-[#869397] truncate">{desc}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-1.5 pb-1.5 pt-1 border-t border-[#242a3a] grid grid-cols-2 gap-1">
              <button
                type="button"
                disabled={baseLayer === 'streets' || baseLayer === 'cad_dark'}
                onClick={() => setShowRoads((v) => !v)}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded-md border text-[9.5px] font-semibold disabled:opacity-40 ${
                  roadsActive
                    ? 'bg-[#06b6d4]/20 border-[#4cd7f6] text-[#4cd7f6]'
                    : 'bg-[#0d1322] border-[#242a3a] text-[#bcc9cd]'
                }`}
              >
                <span className="flex items-center gap-1">
                  <Route className="w-2.5 h-2.5" />
                  Vialidad
                </span>
              </button>
              <button
                type="button"
                disabled={baseLayer === 'streets' || baseLayer === 'cad_dark'}
                onClick={() => setShowPlaces((v) => !v)}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded-md border text-[9.5px] font-semibold disabled:opacity-40 ${
                  showPlaces && baseLayer !== 'streets' && baseLayer !== 'cad_dark'
                    ? 'bg-[#00a572]/25 border-[#4edea3] text-[#4edea3]'
                    : 'bg-[#0d1322] border-[#242a3a] text-[#bcc9cd]'
                }`}
              >
                <span className="flex items-center gap-1">
                  <MapPin className="w-2.5 h-2.5" />
                  Sitios
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center gap-0.5 p-1 rounded-xl bg-[#151b2b]/90 backdrop-blur-xl border border-[#2f3445] shadow-xl">
          <button
            type="button"
            onClick={() => setLayersPopoverOpen((o) => !o)}
            title="Capas Base y Satélite"
            className={`w-[26px] h-[26px] rounded-md flex items-center justify-center transition-colors ${
              layersPopoverOpen
                ? 'bg-[#06b6d4]/25 text-[#4cd7f6] border border-[#4cd7f6]/60'
                : 'text-[#bcc9cd] hover:text-[#dde2f8] hover:bg-[#191f2f]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleFitParcel}
            title="Centrar y encuadrar parcela"
            className="w-[26px] h-[26px] rounded-md flex items-center justify-center text-[#bcc9cd] hover:text-[#4edea3] hover:bg-[#191f2f] transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <div className="w-4 h-px bg-[#242a3a] my-0.5" />

          <button
            type="button"
            onClick={() => handleZoomBy(1)}
            title="Acercar (+)"
            className="w-[26px] h-[26px] rounded-md flex items-center justify-center text-[#bcc9cd] hover:text-[#dde2f8] hover:bg-[#191f2f] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomBy(-1)}
            title="Alejar (-)"
            className="w-[26px] h-[26px] rounded-md flex items-center justify-center text-[#bcc9cd] hover:text-[#dde2f8] hover:bg-[#191f2f] transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <div className="w-4 h-px bg-[#242a3a] my-0.5" />

          <button
            type="button"
            onClick={() => setShowCadCotas((v) => !v)}
            title="Mostrar/ocultar cotas de distancia, ticks 45° y P1..Pn"
            className={`w-[26px] h-[26px] rounded-md flex items-center justify-center transition-colors ${
              showCadCotas
                ? 'bg-[#06b6d4]/20 text-[#4cd7f6] border border-[#4cd7f6]/45'
                : 'text-[#869397] hover:text-[#dde2f8] hover:bg-[#191f2f]'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
          </button>

          {onToggleComparison && (
            <button
              type="button"
              onClick={() => onToggleComparison(!showComparison)}
              title={
                showComparison
                  ? `Ocultar ${batch.legacyShort} sin ajustar (vector ΔD)`
                  : `Comparar ${batch.legacyShort} vs ${batch.legalShort} (vector ΔD)`
              }
              className={`w-[26px] h-[26px] rounded-md flex items-center justify-center transition-colors ${
                showComparison
                  ? 'bg-[#ffb95f]/25 text-[#ffb95f] border border-[#ffb95f]/60'
                  : 'text-[#bcc9cd] hover:text-[#ffb95f] hover:bg-[#191f2f]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4. HUD Inferior Izquierdo */}
      <div className="absolute bottom-2.5 left-2.5 z-10 pointer-events-none">
        <div className="flex items-center gap-2.5 px-2.5 py-1 rounded-lg bg-[#151b2b]/92 border border-[#242a3a] backdrop-blur-md text-[11px] font-mono text-[#bcc9cd] shadow-lg tabular-nums">
          <span className="text-[#869397] font-bold">{datumShort}</span>
          <span className="text-[#4cd7f6]">
            E {cursorCoords ? cursorCoords.e.toFixed(2) : '---.-'} m
          </span>
          <span className="text-[#4edea3]">
            N {cursorCoords ? cursorCoords.n.toFixed(2) : '---.-'} m
          </span>
        </div>
      </div>

      {/* 5. Copyright discreto */}
      <div className="absolute bottom-2.5 right-2.5 z-10 pointer-events-none px-2 py-0.5 rounded bg-[#080e1d]/75 border border-[#242a3a]/80 backdrop-blur-sm font-mono text-[9.5px] text-[#869397]">
        © 2026 GeoCerm6 by PCRM C.A.
      </div>
    </div>
  );
}
