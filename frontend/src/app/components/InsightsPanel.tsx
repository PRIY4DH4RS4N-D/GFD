"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { Insight } from "../hooks/useNeuroRoute";

interface InsightsPanelProps {
  insights: Insight[];
  zoneRisks: Record<string, number>;
}

const LEVEL_STYLES: Record<string, { border: string; icon: string; bg: string }> = {
  info: { border: "#3b82f6", icon: "INFO", bg: "rgba(59,130,246,0.06)" },
  warning: { border: "#f59e0b", icon: "WARN", bg: "rgba(245,158,11,0.06)" },
  critical: { border: "#f43f5e", icon: "CRIT", bg: "rgba(244,63,94,0.06)" },
  success: { border: "#10b981", icon: "OK", bg: "rgba(16,185,129,0.06)" },
};

export default function InsightsPanel({ insights, zoneRisks }: InsightsPanelProps) {
  const highRiskZones = Object.entries(zoneRisks)
    .filter(([, r]) => r > 0.45)
    .sort(([, a], [, b]) => b - a);

  return (
    <div className="glass-card p-5 flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-glass)" }}>
        <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "16px", fontWeight: 700, letterSpacing: "-0.5px" }}>
          AI INSIGHTS
        </h2>
        <span className="live-badge">LIVE ENGINE</span>
      </div>

      {/* Risk Zones Summary */}
      {highRiskZones.length > 0 && (
        <div className="rounded-xl p-3" style={{ background: "rgba(244,63,94,0.06)", border: "1px solid rgba(244,63,94,0.15)" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#f43f5e", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px", fontFamily: "var(--font-heading)" }}>
            ACTIVE RISK ZONES ({highRiskZones.length})
          </div>
          <div className="flex flex-col gap-2">
            {highRiskZones.slice(0, 4).map(([zoneId, risk]) => {
              const name = zoneId.replace("zone_", "").replace(/_/g, " ");
              const pct = Math.round(risk * 100);
              const color = risk > 0.7 ? "#f43f5e" : risk > 0.55 ? "#f59e0b" : "#06b6d4";
              return (
                <div key={zoneId}>
                  <div className="flex justify-between items-center" style={{ fontSize: "12px" }}>
                    <span style={{ color: "var(--text-secondary)", textTransform: "capitalize" }}>{name}</span>
                    <span style={{ color, fontWeight: 700, fontFamily: "var(--font-mono)", fontSize: "11px" }}>{pct}%</span>
                  </div>
                  <div className="risk-bar mt-1">
                    <div className="risk-bar-fill" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insights Feed */}
      <div className="scroll-container flex flex-col gap-2 flex-1" style={{ maxHeight: "320px" }}>
        <AnimatePresence mode="popLayout">
          {insights.map((insight) => {
            const style = LEVEL_STYLES[insight.level] || LEVEL_STYLES.info;
            return (
              <motion.div
                key={insight.id}
                className={`insight-item ${insight.level}`}
                initial={{ opacity: 0, x: -20, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 20, height: 0 }}
                transition={{ duration: 0.3 }}
                style={{ background: style.bg }}
              >
                <div className="flex items-start gap-3">
                  <div style={{ fontSize: "9px", fontWeight: 800, marginTop: "2px", color: style.border, background: "rgba(255,255,255,0.05)", padding: "2px 6px", borderRadius: "4px", fontFamily: "var(--font-mono)" }}>
                    {style.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.3 }}>
                      {insight.title}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px", lineHeight: 1.4 }}>
                      {insight.detail}
                    </div>
                    <div style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "4px", fontFamily: "var(--font-mono)" }}>
                      Tick #{insight.tick}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {insights.length === 0 && (
          <div className="text-center py-8" style={{ color: "var(--text-muted)", fontSize: "13px" }}>
            No insights yet. Trigger an event to see AI predictions.
          </div>
        )}
      </div>
    </div>
  );
}
