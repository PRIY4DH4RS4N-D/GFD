"use client";

import { motion } from "framer-motion";
import type { Metrics } from "../hooks/useNeuroRoute";

interface AnalyticsPanelProps {
  metrics: Metrics;
  tick: number;
  vehicleCount: number;
  packageCount: number;
}

const METRIC_CARDS = [
  {
    key: "deliveries_completed",
    label: "Delivered",
    icon: "DLV",
    color: "#10b981",
    format: (v: number) => v.toString(),
  },
  {
    key: "success_rate",
    label: "Success Rate",
    icon: "RATE",
    color: "#3b82f6",
    format: (v: number) => `${v}%`,
  },
  {
    key: "reroutes_triggered",
    label: "Auto Reroutes",
    icon: "RTE",
    color: "#f59e0b",
    format: (v: number) => v.toString(),
  },
  {
    key: "modal_switches",
    label: "Modal Switches",
    icon: "MOD",
    color: "#06b6d4",
    format: (v: number) => v.toString(),
  },
  {
    key: "avg_delay_min",
    label: "Avg Delay",
    icon: "DLY",
    color: "#f43f5e",
    format: (v: number) => `${v} min`,
  },
  {
    key: "emissions_saved_kg",
    label: "CO₂ Saved",
    icon: "CO2",
    color: "#10b981",
    format: (v: number) => `${v} kg`,
  },
  {
    key: "cost_saved_inr",
    label: "Cost Saved",
    icon: "INR",
    color: "#f59e0b",
    format: (v: number) => `₹${v.toLocaleString("en-IN")}`,
  },
];

export default function AnalyticsPanel({
  metrics,
  tick,
  vehicleCount,
  packageCount,
}: AnalyticsPanelProps) {
  return (
    <div className="glass-card p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-glass)" }}>
        <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "16px", fontWeight: 700, letterSpacing: "-0.5px" }}>
          SYSTEM METRICS
        </h2>
        <div
          style={{
            fontSize: "11px",
            color: "var(--text-muted)",
            fontFamily: "var(--font-mono)",
          }}
        >
          Tick #{tick}
        </div>
      </div>

      {/* Fleet Summary */}
      <div className="flex gap-3">
        <div
          className="flex-1 text-center rounded-xl py-3"
          style={{
            background: "rgba(99, 102, 241, 0.08)",
            border: "1px solid rgba(99, 102, 241, 0.15)",
          }}
        >
          <div className="metric-value gradient-text">{vehicleCount}</div>
          <div className="metric-label">Vehicles</div>
        </div>
        <div
          className="flex-1 text-center rounded-xl py-3"
          style={{
            background: "rgba(6, 182, 212, 0.08)",
            border: "1px solid rgba(6, 182, 212, 0.15)",
          }}
        >
          <div
            className="metric-value"
            style={{ color: "var(--accent-cyan)" }}
          >
            {packageCount}
          </div>
          <div className="metric-label">Packages</div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-2">
        {METRIC_CARDS.map((card, i) => {
          const value =
            metrics[card.key as keyof Metrics] ?? 0;
          return (
            <motion.div
              key={card.key}
              className="rounded-xl p-3"
              style={{
                background: `${card.color}08`,
                border: `1px solid ${card.color}18`,
              }}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.04 }}
            >
              <div className="flex items-center gap-3">
                <span style={{ fontSize: "10px", fontWeight: 800, color: card.color, fontFamily: "var(--font-mono)", background: "rgba(255,255,255,0.05)", padding: "2px 4px", borderRadius: "4px" }}>
                  {card.icon}
                </span>
                <div>
                  <div
                    style={{
                      fontSize: "18px",
                      fontWeight: 800,
                      color: card.color,
                      letterSpacing: "-0.5px",
                      lineHeight: 1,
                    }}
                  >
                    {card.format(value as number)}
                  </div>
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 600,
                      color: "var(--text-muted)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      marginTop: "2px",
                    }}
                  >
                    {card.label}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
