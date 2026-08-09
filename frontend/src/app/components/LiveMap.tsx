"use client";

import { useEffect, useRef } from "react";
import type { Vehicle, Hub, Zone, ActiveEvent } from "../hooks/useNeuroRoute";
import L from "leaflet";

const STATUS_COLORS: Record<string, string> = {
  en_route: "#10b981",
  idle: "#64748b",
  delivered: "#6366f1",
};

const ZONE_COLORS: Record<string, string> = {
  narrow: "#f59e0b",
  flood_prone: "#3b82f6",
  bottleneck: "#f43f5e",
  highway: "#8b5cf6",
  dense_market: "#f97316",
  commercial: "#06b6d4",
};

const CITY_CENTERS: Record<string, [number, number]> = {
  chennai: [13.0827, 80.2707],
  bengaluru: [12.9716, 77.5946],
  mumbai: [19.076, 72.8777],
};

interface LiveMapProps {
  vehicles: Vehicle[];
  hubs: Hub[];
  zones: Zone[];
  activeEvents: ActiveEvent[];
  rainLevel: number;
  selectedCity: string;
}

export default function LiveMap({
  vehicles,
  hubs,
  zones,
  activeEvents,
  rainLevel,
  selectedCity,
}: LiveMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const vehicleMarkersRef = useRef<Map<string, { marker: L.Marker, target: [number, number] }>>(new Map());
  const hubMarkersRef = useRef<L.Marker[]>([]);
  const zoneCirclesRef = useRef<L.Circle[]>([]);
  const eventMarkersRef = useRef<L.Marker[]>([]);
  const routeLinesRef = useRef<L.Polyline[]>([]);
  const animationFrameRef = useRef<number>();

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CITY_CENTERS[selectedCity] || [13.0827, 80.2707],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }
    ).addTo(map);

    mapRef.current = map;

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pan to selected city
  useEffect(() => {
    if (!mapRef.current) return;
    const center = CITY_CENTERS[selectedCity];
    if (center) {
      mapRef.current.flyTo(center, 12, { duration: 1.2 });
    }
  }, [selectedCity]);

  // Update hubs
  useEffect(() => {
    if (!mapRef.current) return;

    hubMarkersRef.current.forEach((m) => m.remove());
    hubMarkersRef.current = [];

    const cityHubs =
      selectedCity === "all"
        ? hubs
        : hubs.filter((h) => h.city === selectedCity);

    cityHubs.forEach((hub) => {
      const icon = L.divIcon({
        html: `<div style="width:12px;height:12px;background:#10b981;border:2px solid #fff;border-radius:50%;box-shadow:0 0 10px #10b981;"></div>`,
        className: "hub-marker",
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      const marker = L.marker([hub.lat, hub.lng], { icon })
        .addTo(mapRef.current!)
        .bindPopup(
          `<div style="background:#0B0F1A;color:#f8fafc;padding:10px;border-radius:8px;border:1px solid #1e293b;font-family:var(--font-inter);min-width:140px;">
            <div style="font-weight:700;font-size:12px;">${hub.name}</div>
            <div style="font-size:10px;color:#cbd5e1;">Capacity: ${hub.capacity}</div>
          </div>`
        );
      hubMarkersRef.current.push(marker);
    });
  }, [hubs, selectedCity]);

  // Update zones
  useEffect(() => {
    if (!mapRef.current) return;
    zoneCirclesRef.current.forEach((c) => c.remove());
    zoneCirclesRef.current = [];

    const cityZones =
      selectedCity === "all"
        ? zones
        : zones.filter((z) => z.id.includes(selectedCity.substring(0, 3)));

    cityZones.forEach((zone) => {
      const risk = zone.risk || 0;
      const baseColor = ZONE_COLORS[zone.type] || "#3b82f6";
      const opacity = 0.1 + risk * 0.35;
      const radiusMeters = (zone.radius || 0.015) * 111000;

      const circle = L.circle([zone.lat, zone.lng], {
        radius: radiusMeters,
        color: risk > 0.6 ? "#f43f5e" : baseColor,
        fillColor: risk > 0.6 ? "#f43f5e" : baseColor,
        fillOpacity: opacity,
        weight: risk > 0.5 ? 2 : 1,
        dashArray: risk > 0.5 ? "" : "4 4",
      }).addTo(mapRef.current!);
      zoneCirclesRef.current.push(circle);
    });
  }, [zones, selectedCity]);

  // Update vehicles and routes
  useEffect(() => {
    if (!mapRef.current) return;

    const cityVehicles =
      selectedCity === "all"
        ? vehicles
        : vehicles.filter((v) => v.city === selectedCity);

    // Remove old routes
    routeLinesRef.current.forEach((l) => l.remove());
    routeLinesRef.current = [];

    // Remove old markers
    const currentIds = new Set(cityVehicles.map((v) => v.id));
    for (const [id, data] of Array.from(vehicleMarkersRef.current.entries())) {
      if (!currentIds.has(id)) {
        data.marker.remove();
        vehicleMarkersRef.current.delete(id);
      }
    }

    cityVehicles.forEach((vehicle) => {
      // Draw Polylines
      if (vehicle.status === "en_route" && vehicle.route_waypoints && vehicle.route_waypoints.length > 1) {
        const isDisrupted = vehicle.route_status === "DISRUPTED";
        const isRisk = vehicle.route_status === "DELAY RISK";
        const color = isDisrupted ? "#f43f5e" : isRisk ? "#f59e0b" : "#3b82f6";
        const line = L.polyline(
          vehicle.route_waypoints.map((wp) => [wp[0], wp[1]] as [number, number]),
          { color, weight: 3, opacity: 0.6, dashArray: "4 4" }
        ).addTo(mapRef.current!);
        routeLinesRef.current.push(line);
      }

      // Marker Icon
      const vColor = vehicle.route_status === "DISRUPTED" ? "#f43f5e" : vehicle.route_status === "DELAY RISK" ? "#f59e0b" : "#10b981";
      const iconHtml = `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
          ${vehicle.status !== "delivered" ? `
          <div style="
            background: ${vColor};
            color: white;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: bold;
            white-space: nowrap;
            box-shadow: 0 2px 4px rgba(0,0,0,0.5);
            font-family: var(--font-space);
            margin-bottom: 4px;
          ">
            ${vehicle.route_status || "ON TIME"}
          </div>
          ` : ""}
          <div style="width:16px;height:16px;background:${vColor};border:2px solid #fff;border-radius:50%;box-shadow:0 0 10px ${vColor};"></div>
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: "vehicle-marker",
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      let data = vehicleMarkersRef.current.get(vehicle.id);
      if (!data) {
        const marker = L.marker([vehicle.lat, vehicle.lng], { icon }).addTo(mapRef.current!);
        vehicleMarkersRef.current.set(vehicle.id, { marker, target: [vehicle.lat, vehicle.lng] });
      } else {
        data.target = [vehicle.lat, vehicle.lng];
        data.marker.setIcon(icon);
      }
    });

  }, [vehicles, selectedCity]);

  // Smooth Interpolation Loop
  useEffect(() => {
    let lastTime = performance.now();
    const animate = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      for (const [id, data] of Array.from(vehicleMarkersRef.current.entries())) {
        const current = data.marker.getLatLng();
        const target = data.target;
        
        // Simple linear interpolation
        const speed = 2.0; // Interp speed factor
        const dLat = target[0] - current.lat;
        const dLng = target[1] - current.lng;
        
        if (Math.abs(dLat) > 0.00001 || Math.abs(dLng) > 0.00001) {
            data.marker.setLatLng([
                current.lat + dLat * Math.min(dt * speed, 1),
                current.lng + dLng * Math.min(dt * speed, 1)
            ]);
        }
      }
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animationFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-2xl overflow-hidden relative"
      style={{ zIndex: 0 }}
    >
        {/* Map Skeleton Loader is handled via Next dynamic import fallback, but we can add a simple background color here */}
    </div>
  );
}
