import { useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl';
import type { Leg, LngLat, NetworkResponse, TrafficLevel, TravelMode } from '../../shared/types';
import { hopPaperStyle, lagosMapStyle, PAPER } from '../lib/mapStyle';
import { loadMapLibre } from '../lib/maplibre';
import { MODE_META } from '../lib/ui';
import { useApi } from './api';
import { lagosNow } from './format';
import { arc, cumulative, slicePath } from './geo';
import type { MapPadding } from './MapLayout';
import { useDark } from './store';
import { Check, Layers as LayersIcon } from 'lucide-react';

export interface MapPoint {
  lngLat: LngLat;
  kind: 'from' | 'to' | 'stop';
}

type LayerKey = 'traffic' | 'brt' | 'rail' | 'danfo' | 'stations' | 'landmarks';
type Layers = Record<LayerKey, boolean>;

const TRAFFIC_COLORS: Record<TrafficLevel, string> = { clear: '#2E9D68', moderate: '#E9A23B', heavy: '#E5484D', gridlock: '#8E1B1B' };
const TRAFFIC_LABEL: Record<TrafficLevel, string> = { clear: 'Clear', moderate: 'Slow', heavy: 'Heavy', gridlock: 'Jammed' };

const LAYER_GROUPS: Record<LayerKey, string[]> = {
  traffic: ['traffic'],
  brt: ['net-brt-casing', 'net-brt', 'net-brt-lane', 'net-brt-label'],
  rail: ['net-rail', 'net-rail-ties'],
  danfo: ['net-danfo'],
  stations: ['stations', 'station-labels'],
  landmarks: ['landmarks', 'landmark-labels'],
};

/** A few fixed views instead of a wall of checkboxes, so the map never shows every colour at once. */
export type MapView = 'clean' | 'traffic' | 'transit' | 'all';
const VIEWS: { id: MapView; label: string; layers: Layers }[] = [
  { id: 'clean', label: 'Map', layers: { traffic: false, brt: false, rail: false, danfo: false, stations: false, landmarks: true } },
  { id: 'traffic', label: 'Traffic', layers: { traffic: true, brt: false, rail: false, danfo: false, stations: false, landmarks: true } },
  { id: 'transit', label: 'Buses', layers: { traffic: false, brt: true, rail: true, danfo: false, stations: true, landmarks: false } },
  { id: 'all', label: 'All', layers: { traffic: true, brt: true, rail: true, danfo: true, stations: true, landmarks: true } },
];

const LAGOS: [LngLat, LngLat] = [[3.29, 6.42], [3.6, 6.66]];
const NO_LEGS: Leg[] = [];
const NO_POINTS: MapPoint[] = [];
const NO_PATH: LngLat[] = [];
const EDGE: MapPadding = { top: 40, right: 40, bottom: 40, left: 40 };
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fc = <T,>(features: T[]) => ({ type: 'FeatureCollection' as const, features });
const lineFeature = (path: LngLat[], properties: Record<string, unknown>) => ({ type: 'Feature' as const, properties, geometry: { type: 'LineString' as const, coordinates: path } });
const pointFeature = (p: LngLat, properties: Record<string, unknown>) => ({ type: 'Feature' as const, properties, geometry: { type: 'Point' as const, coordinates: p } });

/** Colours that change with the theme. Map paint can't read CSS variables. */
const tone = (dark: boolean) => ({
  halo: dark ? '#161613' : PAPER.land,
  casing: dark ? '#0B0B0A' : '#FFFFFF',
  stationFill: dark ? '#1C1C1A' : '#FFFFFF',
  label: dark ? '#ECEAE4' : '#0E0F0C',
  landmark: dark ? '#A9A79F' : '#5A564C',
  ties: dark ? '#161613' : '#FFFFFF',
  legLine: (mode: TravelMode) => (dark && (mode === 'ride' || mode === 'rental') ? '#EDEBE6' : dark && mode === 'walk' ? '#A9A79F' : MODE_META[mode].line),
});

/** Rounded to 15 minutes so traffic requests are shared and cached. */
function quarterHour(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${String(h).padStart(2, '0')}:${String(Math.floor(m / 15) * 15).padStart(2, '0')}`;
}

function pinElement(kind: MapPoint['kind']) {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText =
    kind === 'from'
      ? 'width:18px;height:18px;border-radius:999px;background:#fff;border:5px solid #0E0F0C;box-shadow:0 2px 8px rgb(14 15 12/.35)'
      : kind === 'stop'
      ? 'width:16px;height:16px;border-radius:999px;background:#fff;border:4px solid #FF5A1F;box-shadow:0 2px 8px rgb(14 15 12/.3)'
      : 'width:24px;height:24px;border-radius:999px;background:#FF5A1F;border:4px solid #fff;box-shadow:0 3px 12px rgb(14 15 12/.4)';
  return el;
}

function markerElement(className: string) {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.className = className;
  return el;
}

type LineFeature = ReturnType<typeof lineFeature>;

/** Sets line data, drawing it from the first point to the last over about a second. */
type Frames = { route: number; preview: number; proposal: number };

function drawLines(source: GeoJSONSource, features: LineFeature[], frames: Frames, key: keyof Frames) {
  cancelAnimationFrame(frames[key]);
  if (reduced() || features.length === 0) {
    source.setData(fc(features));
    return;
  }
  const cums = features.map((f) => cumulative(f.geometry.coordinates as LngLat[]));
  const total = cums.reduce((sum, c) => sum + c[c.length - 1], 0);
  const ms = Math.min(1400, 650 + total * 22);
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    let left = (1 - (1 - t) ** 3) * total; // ease out
    const partial: LineFeature[] = [];
    features.forEach((f, i) => {
      if (left <= 0) return;
      const len = cums[i][cums[i].length - 1];
      partial.push(left >= len ? f : { ...f, geometry: { ...f.geometry, coordinates: slicePath(f.geometry.coordinates as LngLat[], cums[i], 0, left) } });
      left -= len;
    });
    source.setData(fc(partial));
    if (t < 1) frames[key] = requestAnimationFrame(step);
  };
  frames[key] = requestAnimationFrame(step);
}

interface Props {
  legs?: Leg[];
  points?: MapPoint[];
  /** Leave time ("08:00") for the traffic layer. Defaults to now in Lagos. */
  time?: string;
  /** Space covered by the sheet or panel, so routes are framed in the visible part. */
  padding?: MapPadding;
  /** Which view the map opens in. */
  view?: MapView;
  /** Show every view as a switch on the map, instead of behind the layers button. */
  switcher?: boolean;
  /** With two points and no route yet, draw an arc between them. */
  connect?: boolean;
  /** The part of the trip already travelled, drawn grey over the route. */
  trail?: LngLat[];
  /** A route you left behind (after a reroute), drawn faint and dashed. */
  ghost?: LngLat[];
  /** A suggested new route, drawn dashed in Hop orange until you take it. */
  proposal?: LngLat[];
  /** Where you are on a live trip. */
  vehicle?: LngLat | null;
  /** A reported jam. */
  jam?: LngLat | null;
}

/** Pass stable arrays (from state or useMemo): the map refits whenever they change. */
export function HopMap(props: Props) {
  const dark = useDark();
  // A new style means new layers, so the map is rebuilt when the theme changes
  return <MapCanvas key={dark ? 'dark' : 'light'} dark={dark} {...props} />;
}

function MapCanvas({ legs = NO_LEGS, points = NO_POINTS, time, padding = EDGE, dark, view: initialView = 'traffic', switcher = false, connect = false, trail = NO_PATH, ghost = NO_PATH, proposal = NO_PATH, vehicle = null, jam = null }: Props & { dark: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const mlRef = useRef<typeof import('maplibre-gl') | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const paddingRef = useRef(padding);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<MapView>(initialView);
  const layers = VIEWS.find((v) => v.id === view)!.layers;
  // Animation frames for the route and the preview arc; one object so cleanup sees the live ids
  const framesRef = useRef<Frames>({ route: 0, preview: 0, proposal: 0 });
  const vehicleRef = useRef<Marker | null>(null);
  const jamRef = useRef<Marker | null>(null);
  const [nowTime] = useState(() => lagosNow());
  const at = quarterHour(time ?? nowTime);
  const { data: net } = useApi<NetworkResponse>(`/api/network?t=${at}`);

  useEffect(() => {
    paddingRef.current = padding;
  }, [padding]);

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;
    const T = tone(dark);
    const frames = framesRef.current;
    loadMapLibre()
      .then((ml) => {
        if (cancelled || !containerRef.current) return;
        mlRef.current = ml;
        map = new ml.Map({
          container: containerRef.current,
          style: dark ? lagosMapStyle() : hopPaperStyle(),
          bounds: LAGOS,
          fitBoundsOptions: { padding: paddingRef.current },
          minZoom: 9,
          maxZoom: 17.5,
          // Generous to the south: with a bottom sheet the camera centre sits below the city
          maxBounds: [[2.7, 5.7], [4.2, 7.1]],
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: { compact: true },
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new ml.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, fitBoundsOptions: { maxZoom: 14 } }), 'top-right');
        // Phones pinch or double-tap to zoom, so only bigger screens get the buttons
        if (window.matchMedia('(min-width: 1024px)').matches) map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');

        const m = map;
        m.on('load', () => {
          for (const id of ['traffic', 'net', 'stations', 'landmarks', 'route', 'changes', 'preview', 'trail', 'ghost', 'proposal']) m.addSource(id, { type: 'geojson', data: fc([]) });
          const round = { 'line-cap': 'round' as const, 'line-join': 'round' as const };
          const z = (a: number, b: number) => ['interpolate', ['linear'], ['zoom'], 10, a, 15, b] as never;

          m.addLayer({ id: 'traffic', type: 'line', source: 'traffic', layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(3, 9), 'line-opacity': 0.75 } });
          m.addLayer({ id: 'net-danfo', type: 'line', source: 'net', filter: ['==', ['get', 'mode'], 'danfo'], layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(1.2, 3), 'line-dasharray': [2, 1.5] } });
          m.addLayer({ id: 'net-brt-casing', type: 'line', source: 'net', filter: ['==', ['get', 'mode'], 'brt'], layout: round, paint: { 'line-color': T.casing, 'line-width': z(4.5, 9) } });
          m.addLayer({ id: 'net-brt', type: 'line', source: 'net', filter: ['==', ['get', 'mode'], 'brt'], layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(2.5, 5.5) } });
          m.addLayer({ id: 'net-rail', type: 'line', source: 'net', filter: ['==', ['get', 'mode'], 'rail'], layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(3, 6.5) } });
          m.addLayer({ id: 'net-rail-ties', type: 'line', source: 'net', filter: ['==', ['get', 'mode'], 'rail'], paint: { 'line-color': T.ties, 'line-width': z(1, 2), 'line-dasharray': [1, 2.5] } });

          m.addLayer({ id: 'ghost', type: 'line', source: 'ghost', layout: round, paint: { 'line-color': T.landmark, 'line-width': z(2.5, 5), 'line-opacity': 0.6, 'line-dasharray': [1, 1.6] } });
          m.addLayer({ id: 'preview', type: 'line', source: 'preview', layout: round, paint: { 'line-color': T.label, 'line-width': z(2.5, 4), 'line-dasharray': [1.2, 1.6] } });
          m.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: round, paint: { 'line-color': T.casing, 'line-width': z(9, 15) } });
          m.addLayer({ id: 'route-walk', type: 'line', source: 'route', filter: ['==', ['get', 'mode'], 'walk'], layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(3, 5), 'line-dasharray': [0.2, 1.8] } });
          m.addLayer({ id: 'route-line', type: 'line', source: 'route', filter: ['!=', ['get', 'mode'], 'walk'], layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': z(5, 9) } });
          // The BRT-only lane: a dashed white centre line and "BRT ONLY" along it
          const lane = { 'line-color': '#FFFFFF', 'line-width': z(1, 2), 'line-dasharray': [2, 2] };
          const laneText = (filter: unknown) => ({
            type: 'symbol' as const,
            filter: filter as never,
            minzoom: 11,
            layout: { 'symbol-placement': 'line' as const, 'symbol-spacing': 160, 'text-field': 'BRT ONLY', 'text-font': ['Noto Sans Bold'], 'text-size': 10.5, 'text-letter-spacing': 0.08, 'text-keep-upright': true, 'text-allow-overlap': true },
            paint: { 'text-color': '#FFFFFF', 'text-halo-color': '#C93C0A', 'text-halo-width': 2.2 },
          });
          m.addLayer({ id: 'route-lane', type: 'line', source: 'route', filter: ['==', ['get', 'ownLane'], true], paint: lane });
          m.addLayer({ id: 'route-lane-label', source: 'route', ...laneText(['==', ['get', 'ownLane'], true]) });
          m.addLayer({ id: 'net-brt-lane', type: 'line', source: 'net', filter: ['==', ['get', 'mode'], 'brt'], paint: lane });
          m.addLayer({ id: 'net-brt-label', source: 'net', ...laneText(['==', ['get', 'mode'], 'brt']) });
          m.addLayer({ id: 'trail', type: 'line', source: 'trail', layout: round, paint: { 'line-color': dark ? '#55534D' : '#B9B6AD', 'line-width': z(5.5, 9.5) } });
          m.addLayer({ id: 'proposal', type: 'line', source: 'proposal', layout: round, paint: { 'line-color': '#FF5A1F', 'line-width': z(4, 7), 'line-dasharray': [1.2, 1.2] } });
          m.addLayer({ id: 'changes', type: 'circle', source: 'changes', paint: { 'circle-radius': z(4.5, 7), 'circle-color': T.stationFill, 'circle-stroke-color': T.label, 'circle-stroke-width': 2.5 } });

          m.addLayer({ id: 'landmarks', type: 'circle', source: 'landmarks', minzoom: 10.5, paint: { 'circle-radius': 3, 'circle-color': T.landmark, 'circle-stroke-color': T.halo, 'circle-stroke-width': 1.5 } });
          m.addLayer({
            id: 'landmark-labels',
            type: 'symbol',
            source: 'landmarks',
            minzoom: 11.5,
            layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 11.5, 'text-anchor': 'left', 'text-offset': [0.7, 0], 'text-max-width': 9, 'text-optional': true },
            paint: { 'text-color': T.landmark, 'text-halo-color': T.halo, 'text-halo-width': 1.6 },
          });
          m.addLayer({ id: 'stations', type: 'circle', source: 'stations', paint: { 'circle-radius': z(3.5, 7), 'circle-color': T.stationFill, 'circle-stroke-color': ['get', 'color'], 'circle-stroke-width': z(2, 3) } });
          m.addLayer({
            id: 'station-labels',
            type: 'symbol',
            source: 'stations',
            minzoom: 11,
            layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 0.9], 'text-optional': true },
            paint: { 'text-color': T.label, 'text-halo-color': T.halo, 'text-halo-width': 1.8 },
          });

          mapRef.current = m;
          if (import.meta.env.DEV) (window as unknown as { hopMap?: MapLibreMap }).hopMap = m; // for browser tests
          setReady(true);
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      cancelAnimationFrame(frames.route);
      cancelAnimationFrame(frames.preview);
      cancelAnimationFrame(frames.proposal);
      markersRef.current.forEach((mk) => mk.remove());
      markersRef.current = [];
      map?.remove();
      mapRef.current = null;
    };
  }, [dark]);

  // Network, stations, landmarks and traffic for the chosen hour
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !net) return;
    (map.getSource('traffic') as GeoJSONSource).setData(fc(net.traffic.map((s) => lineFeature(s.path, { color: TRAFFIC_COLORS[s.level] }))));
    (map.getSource('net') as GeoJSONSource).setData(fc(net.lines.map((l) => lineFeature(l.path, { mode: l.mode, color: l.color }))));
    const both = dark ? '#ECEAE4' : '#0E0F0C';
    (map.getSource('stations') as GeoJSONSource).setData(
      fc(net.stations.map((s) => pointFeature(s.lngLat, { name: s.name, color: s.modes.length > 1 ? both : s.modes[0] === 'brt' ? '#FF5A1F' : '#D7263D' }))),
    );
    (map.getSource('landmarks') as GeoJSONSource).setData(fc(net.landmarks.map((l) => pointFeature(l.lngLat, { name: l.name }))));
  }, [ready, net, dark]);

  // Layer filters
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const key of Object.keys(LAYER_GROUPS) as LayerKey[]) {
      for (const id of LAYER_GROUPS[key]) map.setLayoutProperty(id, 'visibility', layers[key] ? 'visible' : 'none');
    }
  }, [ready, layers]);

  // The trip: route, change points and pins. The network fades back so the route reads first.
  useEffect(() => {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!ready || !map || !ml) return;
    const T = tone(dark);
    // The route draws itself from start to finish
    drawLines(map.getSource('route') as GeoJSONSource, legs.map((l) => lineFeature(l.path, { mode: l.mode, ownLane: !!l.ownLane, color: l.color ?? T.legLine(l.mode) })), framesRef.current, 'route');
    (map.getSource('changes') as GeoJSONSource).setData(fc(legs.slice(0, -1).map((l) => pointFeature(l.path[l.path.length - 1], {}))));
    const fade = legs.length > 0;
    map.setPaintProperty('traffic', 'line-opacity', fade ? 0.22 : 0.75);
    for (const id of ['net-danfo', 'net-brt', 'net-rail', 'net-brt-casing', 'net-rail-ties', 'net-brt-lane']) map.setPaintProperty(id, 'line-opacity', fade ? 0.15 : 1);
    map.setPaintProperty('net-brt-label', 'text-opacity', fade ? 0 : 1);
    map.setPaintProperty('stations', 'circle-opacity', fade ? 0.35 : 1);
    map.setPaintProperty('stations', 'circle-stroke-opacity', fade ? 0.35 : 1);

    // Before there's a route, an arc joins start and destination
    const from = points.find((p) => p.kind === 'from');
    const to = points.find((p) => p.kind === 'to');
    drawLines(map.getSource('preview') as GeoJSONSource, connect && !fade && from && to ? [lineFeature(arc(from.lngLat, to.lngLat), {})] : [], framesRef.current, 'preview');

    markersRef.current.forEach((mk) => mk.remove());
    markersRef.current = points.map((p) => new ml.Marker({ element: pinElement(p.kind) }).setLngLat(p.lngLat).addTo(map));

    const coords = [...legs.flatMap((l) => l.path), ...points.map((p) => p.lngLat)];
    if (coords.length >= 2) {
      const bounds = new ml.LngLatBounds(coords[0], coords[0]);
      for (const c of coords) bounds.extend(c);
      map.fitBounds(bounds, { padding: paddingRef.current, maxZoom: 14.5, duration: reduced() ? 0 : 900 });
    } else if (coords.length === 1) {
      map.easeTo({ center: coords[0], zoom: 13, padding: paddingRef.current, duration: reduced() ? 0 : 900 });
    }
  }, [ready, legs, points, dark, connect]);

  // Live trip: the travelled part, the route left behind, you, and the jam
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource('trail') as GeoJSONSource).setData(fc(trail.length >= 2 ? [lineFeature(trail, {})] : []));
  }, [ready, trail]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    drawLines(map.getSource('proposal') as GeoJSONSource, proposal.length >= 2 ? [lineFeature(proposal, {})] : [], framesRef.current, 'proposal');
  }, [ready, proposal]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource('ghost') as GeoJSONSource).setData(fc(ghost.length >= 2 ? [lineFeature(ghost, {})] : []));
  }, [ready, ghost]);

  useEffect(() => {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!ready || !map || !ml) return;
    if (!vehicle) {
      vehicleRef.current?.remove();
      vehicleRef.current = null;
      return;
    }
    if (!vehicleRef.current) vehicleRef.current = new ml.Marker({ element: markerElement('hop-vehicle') }).setLngLat(vehicle).addTo(map);
    else vehicleRef.current.setLngLat(vehicle);
  }, [ready, vehicle]);
  useEffect(
    () => () => {
      vehicleRef.current?.remove();
      vehicleRef.current = null;
    },
    [],
  );

  useEffect(() => {
    const map = mapRef.current;
    const ml = mlRef.current;
    if (!ready || !map || !ml || !jam) return;
    const marker = new ml.Marker({ element: markerElement('hop-jam') }).setLngLat(jam).addTo(map);
    jamRef.current = marker;
    return () => {
      marker.remove();
    };
  }, [ready, jam]);

  // With nothing to show, frame Lagos in the part of the map the sheet or panel leaves visible
  const empty = legs.length === 0 && points.length === 0;
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !empty) return;
    map.fitBounds(LAGOS, { padding: { top: padding.top, right: padding.right, bottom: padding.bottom, left: padding.left }, duration: 0 });
  }, [ready, empty, padding.top, padding.right, padding.bottom, padding.left]);

  return (
    <div className="hop-paper relative h-full w-full overflow-hidden" style={{ background: dark ? '#161613' : PAPER.land }}>
      <div ref={containerRef} className="h-full w-full" />

      {failed ? (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-[14px] text-muted">The map needs WebGL, which this browser has turned off.</p>
      ) : (
        <>
          {switcher ? (
            <div className="absolute top-3 right-3 z-10 flex h-11 items-center rounded-full bg-surface p-1 shadow-[0_2px_14px_rgb(14_15_12/0.1)]" role="group" aria-label="Map view">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={view === v.id}
                  onClick={() => setView(v.id)}
                  className={`relative h-9 min-w-11 rounded-full px-3 text-[13.5px] transition-colors after:absolute after:inset-x-0 after:-inset-y-1 ${view === v.id ? 'bg-ink/8 font-semibold text-ink' : 'text-muted hover:text-ink'}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          ) : (
            <ViewMenu view={view} onView={setView} />
          )}
          {view !== 'clean' && (
            <div className="pointer-events-none absolute top-[68px] right-[64px] z-[5] flex h-9 items-center gap-3 rounded-full bg-surface px-3.5 text-[12px] text-ink shadow-[0_2px_14px_rgb(14_15_12/0.1)]">
              {view === 'transit'
                ? TRANSIT_KEY.map(([color, label]) => <Key key={label} color={color} label={label} />)
                : (Object.keys(TRAFFIC_COLORS) as TrafficLevel[]).map((lvl) => <Key key={lvl} color={TRAFFIC_COLORS[lvl]} label={TRAFFIC_LABEL[lvl]} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const TRANSIT_KEY = [['#FF5A1F', 'BRT'], ['#D7263D', 'Red Line'], ['#2563EB', 'Blue Line']] as const;

function Key({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

/** One quiet button on the map; the views open beside it. */
function ViewMenu({ view, onView }: { view: MapView; onView: (v: MapView) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="absolute top-3 right-3 z-10">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Choose what the map shows"
        className={`hop-press grid h-11 w-11 place-items-center rounded-full bg-surface shadow-[0_2px_14px_rgb(14_15_12/0.1)] ${view === 'clean' ? '' : 'text-signal-deep'}`}
      >
        <LayersIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute top-0 right-[52px] w-44 rounded-[22px] bg-surface p-1.5 shadow-[0_8px_32px_rgb(14_15_12/0.16)]" role="group" aria-label="Map view">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => {
                onView(v.id);
                setOpen(false);
              }}
              className="flex min-h-11 w-full items-center justify-between rounded-2xl px-3.5 text-left text-[15px] hover:bg-ink/4"
            >
              {v.label}
              {view === v.id && <Check className="h-4 w-4 text-signal-deep" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
