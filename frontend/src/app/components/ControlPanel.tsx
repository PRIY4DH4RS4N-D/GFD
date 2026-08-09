"use client";

import { motion } from "framer-motion";

interface ControlPanelProps {
  onTrigger: (event: string, params?: Record<string, unknown>) => void;
  onStartDemo: () => void;
  onStopDemo: () => void;
  demoMode: boolean;
  rainLevel: number;
  trafficMultiplier: number;
}

const EVENTS = [
  {
    id: "rain_light",
    label: "Light Rain",
    icon: "L-RAIN",
    color: "#3b82f6",
    desc: "15% speed reduction",
  },
  {
    id: "rain_heavy",
    label: "Heavy Rain",
    icon: "H-RAIN",
    color: "#06b6d4",
    desc: "Flood risk elevated",
  },
  {
    id: "monsoon_flood",
    label: "Monsoon Flood",
    icon: "FLOOD",
    color: "#f43f5e",
    desc: "Critical — bikes only",
  },
  {
    id: "traffic_spike",
    label: "Traffic Spike",
    icon: "TRAFFIC",
    color: "#f59e0b",
    desc: "Major congestion",
  },
  {
    id: "road_block",
    label: "Road Block",
    icon: "BLOCK",
    color: "#f97316",
    desc: "Route obstruction",
  },
  {
    id: "clear_all",
    label: "Clear All",
    icon: "CLEAR",
    color: "#10b981",
    desc: "Normalize conditions",
  },
];

export default function ControlPanel({
  onTrigger,
  onStartDemo,
  onStopDemo,
  demoMode,
  rainLevel,
  trafficMultiplier,
}: ControlPanelProps) {
  const weatherLabel = ["CLEAR", "LIGHT RAIN", "HEAVY RAIN", "FLOOD"][
    rainLevel
  ];
  const weatherColor =
    rainLevel === 0
      ? "#10b981"
      : rainLevel === 1
      ? "#3b82f6"
      : rainLevel === 2
      ? "#6366f1"
      : "#f43f5e";

  return (
    <div className="glass-card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-glass)" }}>
        <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "16px", fontWeight: 700, letterSpacing: "-0.5px" }}>
          CONTROL PANEL
        </h2>
        <button
          onClick={demoMode ? onStopDemo : onStartDemo}
          className={`btn-glow text-xs px-4 py-2 ${demoMode ? "btn-danger" : ""}`}
          style={{ fontSize: "11px" }}
        >
          {demoMode ? "⏹ STOP DEMO" : "▶ RUN DEMO"}
        </button>
      </div>

      {/* Status Indicators */}
      <div className="flex gap-3">
        <div
          className="flex-1 rounded-xl p-3"
          style={{
            background: `${weatherColor}15`,
            border: `1px solid ${weatherColor}30`,
          }}
        >
          <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
            Weather
          </div>
          <div
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: weatherColor,
              marginTop: "2px",
            }}
          >
            {weatherLabel}
          </div>
        </div>
        <div
          className="flex-1 rounded-xl p-3"
          style={{
            background:
              trafficMultiplier > 2
                ? "rgba(244,63,94,0.1)"
                : "rgba(16,185,129,0.1)",
            border: `1px solid ${trafficMultiplier > 2 ? "rgba(244,63,94,0.3)" : "rgba(16,185,129,0.3)"}`,
          }}
        >
          <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
            Traffic
          </div>
          <div
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: trafficMultiplier > 2 ? "#f43f5e" : "#10b981",
              marginTop: "2px",
            }}
          >
            {trafficMultiplier.toFixed(1)}x
          </div>
        </div>
      </div>

      {/* Event Buttons */}
      <div className="grid grid-cols-3 gap-2">
        {EVENTS.map((evt, i) => (
          <motion.button
            key={evt.id}
            onClick={() => onTrigger(evt.id)}
            className="control-btn"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div style={{ fontSize: "9px", fontWeight: 800, fontFamily: "var(--font-mono)", color: evt.color, marginBottom: "4px" }}>{evt.icon}</div>
            <span style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}>{evt.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Demo mode indicator */}
      {demoMode && (
        <motion.div
          className="demo-banner"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "rgba(6,182,212,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
             <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          </div>
          <div>
            <div
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "var(--accent-blue)",
              }}
            >
              DEMO MODE ACTIVE
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Simulating Indian logistics scenario
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
