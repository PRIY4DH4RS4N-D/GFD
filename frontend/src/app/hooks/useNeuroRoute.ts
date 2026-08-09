"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export interface Vehicle {
  id: string;
  type: "truck" | "van" | "bike" | "drone";
  status: "en_route" | "idle" | "delivered";
  lat: number;
  lng: number;
  speed_kmh: number;
  destination_hub: string;
  dest_lat: number;
  dest_lng: number;
  city: string;
  route_waypoints: number[][];
  waypoint_index: number;
  rerouted: boolean;
  modal_switched: boolean;
  reroute_reason: string | null;
  packages: string[];
  agent_name: string;
  delay_min: number;
  distance_km: number;
  start_time: string;
  eta_base: number;
  remaining_min: number;
  route_status: string;
}

export interface Package {
  id: string;
  status: "pending" | "in_transit" | "delivered";
  origin_hub: string;
  dest_lat: number;
  dest_lng: number;
  city: string;
  priority: "standard" | "express" | "premium";
  weight_kg: number;
  vehicle_id: string | null;
  eta_min: number;
}

export interface Hub {
  id: string;
  name: string;
  lat: number;
  lng: number;
  capacity: number;
  city: string;
}

export interface Zone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radius: number;
  type: string;
  bike_advantage: number;
  risk: number;
}

export interface Insight {
  id: string;
  level: "info" | "warning" | "critical" | "success";
  title: string;
  detail: string;
  tick: number;
}

export interface Metrics {
  deliveries_completed: number;
  reroutes_triggered: number;
  modal_switches: number;
  avg_delay_min: number;
  success_rate: number;
  emissions_saved_kg: number;
  cost_saved_inr: number;
}

export interface ActiveEvent {
  type: string;
  lat: number;
  lng: number;
  ttl: number;
}

export interface WorldState {
  tick: number;
  rain_level: number;
  traffic_multiplier: number;
  hour: number;
  demo_mode: boolean;
  demo_step: number;
  vehicles: Vehicle[];
  packages: Package[];
  hubs: Hub[];
  zones: Zone[];
  active_events: ActiveEvent[];
  insights: Insight[];
  metrics: Metrics;
  zone_risks: Record<string, number>;
}

const WS_URL = "ws://localhost:8000/ws";
const API_URL = "http://localhost:8000";

const DEFAULT_STATE: WorldState = {
  tick: 0,
  rain_level: 0,
  traffic_multiplier: 1.0,
  hour: 12,
  demo_mode: false,
  demo_step: 0,
  vehicles: [],
  packages: [],
  hubs: [],
  zones: [],
  active_events: [],
  insights: [],
  metrics: {
    deliveries_completed: 0,
    reroutes_triggered: 0,
    modal_switches: 0,
    avg_delay_min: 0,
    success_rate: 100,
    emissions_saved_kg: 0,
    cost_saved_inr: 0,
  },
  zone_risks: {},
};

export function useNeuroRoute() {
  const [state, setState] = useState<WorldState>(DEFAULT_STATE);
  const [connected, setConnected] = useState(false);
  const [chatMessages, setChatMessages] = useState<
    { role: "user" | "ai"; text: string }[]
  >([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        setConnected(true);
        console.log("[NEUROROUTE] WebSocket connected");
      };

      ws.onmessage = (event) => {
        try {
          const data: WorldState = JSON.parse(event.data);
          setState(data);
        } catch (e) {
          console.warn("[NEUROROUTE] Parse error:", e);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        console.log("[NEUROROUTE] WebSocket disconnected, reconnecting...");
        reconnectTimer.current = setTimeout(connect, 2000);
      };

      ws.onerror = () => {
        ws.close();
      };

      wsRef.current = ws;
    } catch {
      reconnectTimer.current = setTimeout(connect, 2000);
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const triggerEvent = useCallback(
    (event: string, params: Record<string, unknown> = {}) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "trigger_event", event, params })
        );
      } else {
        fetch(`${API_URL}/api/event`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event, params }),
        }).catch(console.error);
      }
    },
    []
  );

  const startDemo = useCallback(async () => {
    try {
      await fetch(`${API_URL}/api/demo/start`, { method: "POST" });
    } catch (e) {
      console.error("[NEUROROUTE] Demo start failed:", e);
    }
  }, []);

  const stopDemo = useCallback(async () => {
    try {
      await fetch(`${API_URL}/api/demo/stop`, { method: "POST" });
    } catch (e) {
      console.error("[NEUROROUTE] Demo stop failed:", e);
    }
  }, []);

  const sendChat = useCallback(async (message: string) => {
    setChatMessages((prev) => [...prev, { role: "user", text: message }]);
    try {
      const res = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      setChatMessages((prev) => [
        ...prev,
        { role: "ai", text: data.reply || "Unable to process query." },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "ai", text: "⚠ Connection error. Backend may be offline." },
      ]);
    }
  }, []);

  return {
    state,
    connected,
    triggerEvent,
    startDemo,
    stopDemo,
    sendChat,
    chatMessages,
  };
}
