import { motion } from "framer-motion";
import type { Vehicle } from "../hooks/useNeuroRoute";

interface Props {
  vehicles: Vehicle[];
}

export default function LiveDeliveryPanel({ vehicles }: Props) {
  // Sort by highest risk first (DISRUPTED -> DELAY RISK -> ON TIME)
  const sortedVehicles = [...vehicles]
    .filter(v => v.status !== "idle") // Only show active deliveries
    .sort((a, b) => {
      const riskA = a.route_status === "DISRUPTED" ? 2 : a.route_status === "DELAY RISK" ? 1 : 0;
      const riskB = b.route_status === "DISRUPTED" ? 2 : b.route_status === "DELAY RISK" ? 1 : 0;
      return riskB - riskA;
    });

  return (
    <div className="glass-card flex flex-col h-full overflow-hidden">
      <div className="px-5 py-4 border-b" style={{ borderColor: "var(--border-glass)" }}>
        <h2 style={{ fontFamily: "var(--font-heading)", fontSize: "16px", fontWeight: 700, letterSpacing: "-0.5px" }}>
          LIVE DELIVERIES
        </h2>
        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
          Active Fleet Timeline
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 scroll-container">
        {sortedVehicles.map((v, i) => {
          const isDisrupted = v.route_status === "DISRUPTED";
          const isRisk = v.route_status === "DELAY RISK";
          const statusColor = isDisrupted ? "var(--accent-rose)" : isRisk ? "var(--accent-amber)" : "var(--accent-emerald)";
          
          return (
            <motion.div
              key={v.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="insight-item flex flex-col gap-2"
              style={{ borderLeftColor: statusColor }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div style={{
                    background: isDisrupted ? "rgba(244,63,94,0.1)" : isRisk ? "rgba(245,158,11,0.1)" : "rgba(16,185,129,0.1)",
                    color: statusColor,
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    fontWeight: 700,
                    fontFamily: "var(--font-mono)",
                  }}>
                    {v.id.toUpperCase()}
                  </div>
                  <span style={{ fontSize: "11px", color: "var(--text-secondary)", fontWeight: 500 }}>
                    {v.type.toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: "10px", fontWeight: 700, color: statusColor }}>
                  {v.route_status}
                </div>
              </div>

              {v.status !== "delivered" ? (
                <div className="flex flex-col gap-1.5 mt-1" style={{ fontSize: "11px" }}>
                  <div className="flex justify-between">
                    <span style={{ color: "var(--text-muted)" }}>Started at:</span>
                    <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{v.start_time}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "var(--text-muted)" }}>Est. Delivery:</span>
                    <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                      {/* Calculate estimated time string based on start time + eta_base + delay */}
                      +{v.remaining_min} mins
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-1">
                    <span style={{ color: "var(--text-muted)" }}>Remaining:</span>
                    <div style={{
                      background: "rgba(255,255,255,0.05)",
                      padding: "3px 8px",
                      borderRadius: "12px",
                      color: statusColor,
                      fontWeight: 700,
                      fontFamily: "var(--font-mono)",
                      fontSize: "12px",
                    }}>
                      {v.remaining_min} min
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-2 text-center" style={{ fontSize: "11px", color: "var(--accent-emerald)", fontWeight: 600 }}>
                  DELIVERED SUCCESSFULLY
                </div>
              )}
            </motion.div>
          );
        })}
        {sortedVehicles.length === 0 && (
          <div className="text-center py-10" style={{ color: "var(--text-muted)", fontSize: "12px" }}>
            No active deliveries
          </div>
        )}
      </div>
    </div>
  );
}
