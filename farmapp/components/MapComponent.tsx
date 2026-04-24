"use client";

import { useEffect, useRef, useCallback, useState, memo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap,
  Tooltip,
  Polygon,
  Circle,
  LayersControl,
  FeatureGroup,
} from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import L from "leaflet";
import type { GeoJSON } from "geojson";
import FieldInsightsPanel, { type FieldInsight } from "./FieldInsightsPanel";

// ── Fix Leaflet default icon in Next.js ──────────────────────────────────────
const markerIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  shadowSize: [41, 41],
});

// ── Types ─────────────────────────────────────────────────────────────────────
export interface DrawnField {
  id: string;
  name: string;
  geojson: GeoJSON.Polygon;
  positions: [number, number][];
}

interface FarmMapProps {
  onLocationSelect?: (lat: number, lon: number) => void;
  onFieldDrawn?: (field: DrawnField) => void;
  markerCoords: { lat: number; lon: number } | null;
  farmLocations?: { id: string; lat: number; lon: number; name: string }[];
  weatherTooltip?: React.ReactNode;
  enableDrawing?: boolean;
  resetCenter?: [number, number] | null;
}

// ── Mock data for data layers ─────────────────────────────────────────────────
const MOCK_RISK_ZONES: { positions: [number, number][]; risk: "Low" | "Medium" | "High"; label: string }[] = [
  {
    positions: [[30.02, 79.02], [30.025, 79.03], [30.015, 79.035], [30.01, 79.025]],
    risk: "Low",
    label: "Zone A",
  },
  {
    positions: [[30.03, 79.05], [30.035, 79.06], [30.025, 79.065], [30.02, 79.055]],
    risk: "Medium",
    label: "Zone B",
  },
  {
    positions: [[30.005, 79.01], [30.01, 79.02], [30.0, 79.025], [29.995, 79.015]],
    risk: "High",
    label: "Zone C",
  },
];

const MOCK_MOISTURE_POINTS: { lat: number; lon: number; value: number }[] = [
  { lat: 30.01, lon: 79.01, value: 80 },
  { lat: 30.02, lon: 79.03, value: 55 },
  { lat: 30.03, lon: 79.02, value: 30 },
  { lat: 30.015, lon: 79.045, value: 70 },
  { lat: 30.025, lon: 79.015, value: 45 },
];

const MOCK_NDVI_POINTS: { lat: number; lon: number; value: number }[] = [
  { lat: 30.012, lon: 79.012, value: 0.82 },
  { lat: 30.022, lon: 79.032, value: 0.61 },
  { lat: 30.032, lon: 79.022, value: 0.35 },
  { lat: 30.018, lon: 79.048, value: 0.74 },
];

const MOCK_FIELD_INSIGHTS: Record<string, FieldInsight> = {
  "Zone A": { id: "a", name: "Zone A", healthScore: 88, soilMoisture: 72, ndvi: 0.82, riskLevel: "Low", recommendation: "Optimal conditions. Maintain current irrigation schedule. Consider applying potassium supplement in 7 days." },
  "Zone B": { id: "b", name: "Zone B", healthScore: 61, soilMoisture: 48, ndvi: 0.61, riskLevel: "Medium", recommendation: "Soil moisture dropping. Increase irrigation frequency. Monitor for early blight symptoms over next 48 hours." },
  "Zone C": { id: "c", name: "Zone C", healthScore: 34, soilMoisture: 22, ndvi: 0.35, riskLevel: "High", recommendation: "Critical moisture deficit detected. Immediate irrigation required. Possible pest activity — schedule field inspection today." },
};

const riskColors = { Low: "#10b981", Medium: "#f59e0b", High: "#ef4444" };

function moistureToColor(value: number): string {
  if (value >= 70) return "#0566d9";
  if (value >= 40) return "#60a5fa";
  return "#fbbf24";
}

function ndviToColor(value: number): string {
  if (value >= 0.7) return "#16a34a";
  if (value >= 0.5) return "#84cc16";
  return "#dc2626";
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

const MapController = memo(function MapController({
  center,
  zoom,
}: {
  center: [number, number] | null;
  zoom: number;
}) {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom);
  }, [center, zoom, map]);
  return null;
});

function DrawControls({ onCreated }: { onCreated: (e: any) => void }) {
  return (
    <FeatureGroup>
      <EditControl
        position="topleft"
        onCreated={onCreated}
        draw={{
          rectangle: false,
          circle: false,
          circlemarker: false,
          marker: false,
          polyline: false,
          polygon: {
            allowIntersection: false,
            shapeOptions: { color: "#4edea3", fillColor: "#4edea3", fillOpacity: 0.15, weight: 2 },
          },
        }}
      />
    </FeatureGroup>
  );
}

function SoilMoistureLayer() {
  return (
    <>
      {MOCK_MOISTURE_POINTS.map((p, i) => (
        <Circle
          key={i}
          center={[p.lat, p.lon]}
          radius={400}
          pathOptions={{ color: moistureToColor(p.value), fillColor: moistureToColor(p.value), fillOpacity: 0.35, weight: 1 }}
        >
          <Tooltip direction="top" permanent={false}>
            <span className="text-xs font-bold">Moisture: {p.value}%</span>
          </Tooltip>
        </Circle>
      ))}
    </>
  );
}

function NdviLayer() {
  return (
    <>
      {MOCK_NDVI_POINTS.map((p, i) => (
        <Circle
          key={i}
          center={[p.lat, p.lon]}
          radius={350}
          pathOptions={{ color: ndviToColor(p.value), fillColor: ndviToColor(p.value), fillOpacity: 0.4, weight: 1 }}
        >
          <Tooltip direction="top" permanent={false}>
            <span className="text-xs font-bold">NDVI: {p.value}</span>
          </Tooltip>
        </Circle>
      ))}
    </>
  );
}

function RiskZoneLayer({ onZoneClick }: { onZoneClick: (label: string) => void }) {
  return (
    <>
      {MOCK_RISK_ZONES.map((zone, i) => (
        <Polygon
          key={i}
          positions={zone.positions}
          pathOptions={{
            color: riskColors[zone.risk],
            fillColor: riskColors[zone.risk],
            fillOpacity: 0.2,
            weight: 2,
          }}
          eventHandlers={{ click: () => onZoneClick(zone.label) }}
        >
          <Tooltip direction="center" permanent>
            <span className="text-xs font-bold" style={{ color: riskColors[zone.risk] }}>
              {zone.label} · {zone.risk}
            </span>
          </Tooltip>
        </Polygon>
      ))}
    </>
  );
}

// ── Layer toggle UI (outside map) ─────────────────────────────────────────────
interface LayerState {
  moisture: boolean;
  ndvi: boolean;
  risk: boolean;
}

function LayerToggleBar({ layers, onChange }: { layers: LayerState; onChange: (k: keyof LayerState) => void }) {
  const items: { key: keyof LayerState; label: string; color: string }[] = [
    { key: "moisture", label: "Soil Moisture", color: "#0566d9" },
    { key: "ndvi", label: "NDVI", color: "#16a34a" },
    { key: "risk", label: "Risk Zones", color: "#ef4444" },
  ];
  return (
    <div className="absolute bottom-4 left-4 z-[1000] flex flex-col gap-1.5">
      {items.map(({ key, label, color }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all backdrop-blur-md ${
            layers[key]
              ? "bg-[#0d1322]/90 border-[#3c4a42] text-white"
              : "bg-[#0d1322]/50 border-[#3c4a42]/40 text-zinc-500"
          }`}
        >
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: layers[key] ? color : "#4b5563" }}
          />
          {label}
        </button>
      ))}
    </div>
  );
}

// ── Tile toggle ───────────────────────────────────────────────────────────────
type TileStyle = "dark" | "osm";

function TileToggle({ tile, onChange }: { tile: TileStyle; onChange: (t: TileStyle) => void }) {
  return (
    <div className="absolute top-4 left-4 z-[1000] flex gap-1 bg-[#0d1322]/90 border border-[#3c4a42]/60 rounded-lg p-1 backdrop-blur-md">
      {(["dark", "osm"] as TileStyle[]).map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
            tile === t ? "bg-[#4edea3]/20 text-[#4edea3] border border-[#4edea3]/40" : "text-zinc-400 hover:text-white"
          }`}
        >
          {t === "dark" ? "Dark" : "OSM"}
        </button>
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function FarmMap({
  onLocationSelect,
  onFieldDrawn,
  markerCoords,
  resetCenter,
  weatherTooltip,
  enableDrawing = false,
  farmLocations = [],
}: FarmMapProps) {
  const [layers, setLayers] = useState<LayerState>({ moisture: false, ndvi: false, risk: false });
  const [tile, setTile] = useState<TileStyle>("dark");
  const [fieldInsight, setFieldInsight] = useState<FieldInsight | null>(null);
  const drawnFieldsRef = useRef<DrawnField[]>([]);

  const toggleLayer = useCallback((key: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleDrawCreated = useCallback(
    (e: any) => {
      const layer = e.layer as L.Polygon;
      const latlngs = (layer.getLatLngs()[0] as L.LatLng[]).map(
        (ll) => [ll.lat, ll.lng] as [number, number]
      );
      const geojson: GeoJSON.Polygon = {
        type: "Polygon",
        coordinates: [[...latlngs.map(([lat, lng]) => [lng, lat]), [latlngs[0][1], latlngs[0][0]]]],
      };
      const field: DrawnField = {
        id: `field-${Date.now()}`,
        name: `Field ${drawnFieldsRef.current.length + 1}`,
        geojson,
        positions: latlngs,
      };
      drawnFieldsRef.current.push(field);
      onFieldDrawn?.(field);
    },
    [onFieldDrawn]
  );

  const tileUrl =
    tile === "dark"
      ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

  const tileAttribution =
    tile === "dark"
      ? '&copy; <a href="https://carto.com/attributions">CARTO</a>'
      : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

    const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div className="relative w-full h-full min-h-[400px]" />;
  }

  return (
    <div className="relative w-full h-full min-h-[400px]">
      <MapContainer key={isMounted ? "map" : "placeholder"}
        center={markerCoords ? [markerCoords.lat, markerCoords.lon] : [30, 79]}
        zoom={markerCoords ? 14 : 6}
        style={{ height: "100%", width: "100%" }}
        zoomControl={true}
      >
        <TileLayer attribution={tileAttribution} url={tileUrl} />

        {onLocationSelect && <ClickHandler onMapClick={onLocationSelect} />}

        {markerCoords && (
          <Marker position={[markerCoords.lat, markerCoords.lon]} icon={markerIcon}>
            {weatherTooltip && (
              <Tooltip direction="top" offset={[0, -20]} opacity={1} permanent>
                {weatherTooltip}
              </Tooltip>
            )}
          </Marker>
        )}

        {markerCoords && <MapController center={[markerCoords.lat, markerCoords.lon]} zoom={14} />}
        {resetCenter && <MapController center={resetCenter} zoom={14} />}

        {/* Individual Farm Markers */}
        {farmLocations.map((loc) => (
          <Marker 
            key={loc.id} 
            position={[loc.lat, loc.lon]} 
            icon={markerIcon}
          >
            <Tooltip direction="top" offset={[0, -20]} opacity={0.9}>
              <div className="p-1">
                <p className="font-bold text-[#10b981]">{loc.name}</p>
                <p className="text-[10px] text-zinc-500">Farm Location</p>
              </div>
            </Tooltip>
          </Marker>
        ))}

        {/* Data Layers */}
        {layers.moisture && <SoilMoistureLayer />}
        {layers.ndvi && <NdviLayer />}
        {layers.risk && <RiskZoneLayer onZoneClick={(label) => setFieldInsight(MOCK_FIELD_INSIGHTS[label] ?? null)} />}

        {/* Drawing Controls */}
        {enableDrawing && <DrawControls onCreated={handleDrawCreated} />}
      </MapContainer>

      {/* Overlay UI (outside MapContainer to avoid z-index conflicts) */}
      <TileToggle tile={tile} onChange={setTile} />
      <LayerToggleBar layers={layers} onChange={toggleLayer} />
      <FieldInsightsPanel insight={fieldInsight} onClose={() => setFieldInsight(null)} />
    </div>
  );
}
