"use client";

import { useState, useMemo, Suspense } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { useNeuroRoute } from "./hooks/useNeuroRoute";
import ControlPanel from "./components/ControlPanel";
import AnalyticsPanel from "./components/AnalyticsPanel";
import InsightsPanel from "./components/InsightsPanel";
import ChatCopilot from "./components/ChatCopilot";
import LiveDeliveryPanel from "./components/LiveDeliveryPanel";

const LiveMap = dynamic(() => import("./components/LiveMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center rounded-2xl" style={{ background: "var(--bg-secondary)" }}>
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "var(--accent-blue)", borderTopColor: "transparent" }} />
        <span style={{ color: "var(--text-muted)", fontSize: "13px", fontFamily: "var(--font-heading)" }}>INITIALIZING MAP ENGINE...</span>
      </div>
    </div>
  ),
});

const CITIES = [
  { id: "all", label: "All Cities" },
  { id: "chennai", label: "Chennai" },
  { id: "bengaluru", label: "Bengaluru" },
  { id: "mumbai", label: "Mumbai" },
];

export default function Dashboard() {
  const { state, connected, triggerEvent, startDemo, stopDemo, sendChat, chatMessages } = useNeuroRoute();
  const [selectedCity, setSelectedCity] = useState("chennai");

  const fleetSummary = useMemo(() => {
    const v = state.vehicles;
    return {
      total: v.length,
      enRoute: v.filter((x) => x.status === "en_route").length,
      idle: v.filter((x) => x.status === "idle").length,
      delivered: v.filter((x) => x.status === "delivered").length,
    };
  }, [state.vehicles]);

  const systemStatus = state.rain_level >= 2 || state.traffic_multiplier > 2.5 ? "alert" : "nominal";

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ background: "var(--bg-primary)" }}>
      {/* ═══ Top Bar ═══ */}
      <header
        className="flex items-center justify-between px-6 py-3 shrink-0"
        style={{
          background: "rgba(11, 15, 26, 0.8)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(6, 182, 212, 0.1)",
          zIndex: 40,
        }}
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                background: "var(--gradient-brand)",
                color: "white",
                fontFamily: "var(--font-heading)",
                fontWeight: 800,
                fontSize: "14px"
              }}
            >
              NR
            </div>
            <div>
              <h1 className="gradient-text" style={{ fontFamily: "var(--font-heading)", fontSize: "18px", fontWeight: 800, letterSpacing: "-0.5px", lineHeight: 1 }}>
                NEUROROUTE AI
              </h1>
              <p style={{ fontSize: "10px", color: "var(--accent-blue)", fontWeight: 600, letterSpacing: "1px" }}>
                CLOUD LOGISTICS TOWER
              </p>
            </div>
          </div>

          {/* City Selector */}
          <div className="flex items-center gap-1 ml-6 rounded-lg p-1" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(6,182,212,0.1)" }}>
            {CITIES.map((city) => (
              <button
                key={city.id}
                onClick={() => setSelectedCity(city.id)}
                className={`tab-btn ${selectedCity === city.id ? "active" : ""}`}
                style={{ fontFamily: "var(--font-sans)" }}
              >
                {city.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`status-dot ${connected ? "active" : "critical"}`} />
            <span style={{ fontSize: "12px", color: connected ? "var(--accent-emerald)" : "var(--accent-rose)", fontWeight: 600, fontFamily: "var(--font-mono)" }}>
              {connected ? "SYS.CONNECTED" : "SYS.OFFLINE"}
            </span>
          </div>

          <div className="h-6" style={{ width: "1px", background: "rgba(6,182,212,0.15)" }} />

          {/* System Status */}
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
            style={{
              background: systemStatus === "alert" ? "rgba(244,63,94,0.1)" : "rgba(16,185,129,0.1)",
              border: `1px solid ${systemStatus === "alert" ? "rgba(244,63,94,0.2)" : "rgba(16,185,129,0.2)"}`,
            }}
          >
            <div className={`status-dot ${systemStatus === "alert" ? "critical" : "active"}`} />
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: systemStatus === "alert" ? "#f43f5e" : "#10b981",
                letterSpacing: "0.5px",
                fontFamily: "var(--font-heading)"
              }}
            >
              {systemStatus === "alert" ? "ALERT STATUS" : "NOMINAL"}
            </span>
          </div>
        </div>
      </header>

      {/* ═══ Main Grid (80/20 Layout) ═══ */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">
        
        {/* MAP SECTION (80%) */}
        <motion.div
          className="flex-1 flex flex-col gap-3 min-w-0"
          style={{ flexBasis: "75%" }}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Demo Banner */}
          {state.demo_mode && (
            <motion.div
              className="demo-banner shrink-0"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex-1">
                <span style={{ fontFamily: "var(--font-heading)", fontSize: "14px", fontWeight: 700, color: "var(--accent-cyan)" }}>
                  DEMO MODE — Phase {state.demo_step}/5
                </span>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", marginLeft: "12px", fontFamily: "var(--font-sans)" }}>
                  {state.demo_step === 1 && "Normal operations"}
                  {state.demo_step === 2 && "Traffic spike injected"}
                  {state.demo_step === 3 && "Heavy rain event"}
                  {state.demo_step === 4 && "AI Self-healing activated"}
                  {state.demo_step === 5 && "Results comparison generated"}
                </span>
              </div>
              <button onClick={stopDemo} className="btn-outline" style={{ fontSize: "11px", fontFamily: "var(--font-mono)" }}>
                ABORT DEMO
              </button>
            </motion.div>
          )}

          {/* Map */}
          <div className="glass-card-static flex-1 overflow-hidden p-1 relative" style={{ minHeight: 0 }}>
            <Suspense fallback={<div className="w-full h-full flex items-center justify-center" style={{ color: "var(--text-muted)", fontFamily: "var(--font-heading)" }}>INITIALIZING MAP...</div>}>
              <LiveMap
                vehicles={state.vehicles}
                hubs={state.hubs}
                zones={state.zones}
                activeEvents={state.active_events}
                rainLevel={state.rain_level}
                selectedCity={selectedCity}
              />
            </Suspense>
            
            {/* Map Overlay Controls inside the map area */}
            <div className="absolute top-4 right-4 flex flex-col gap-3" style={{ zIndex: 1000, width: "260px" }}>
              <ControlPanel
                onTrigger={triggerEvent}
                onStartDemo={startDemo}
                onStopDemo={stopDemo}
                demoMode={state.demo_mode}
                rainLevel={state.rain_level}
                trafficMultiplier={state.traffic_multiplier}
              />
            </div>
            
            {/* Analytics overlay at bottom of map */}
            <div className="absolute bottom-4 left-4" style={{ zIndex: 1000 }}>
               <AnalyticsPanel
                  metrics={state.metrics}
                  tick={state.tick}
                  vehicleCount={state.vehicles.length}
                  packageCount={state.packages.length}
                />
            </div>
          </div>
        </motion.div>

        {/* SIDE PANEL SECTION (20%) */}
        <motion.div
          className="shrink-0 flex flex-col gap-3 overflow-hidden"
          style={{ flexBasis: "25%", minWidth: "320px", maxWidth: "400px" }}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          {/* AI Insights replaces top half */}
          <div className="flex-1 min-h-[40%] overflow-hidden">
             <InsightsPanel insights={state.insights} zoneRisks={state.zone_risks} />
          </div>
          
          {/* Live Delivery Timeline replaces bottom half */}
          <div className="flex-1 min-h-[50%] overflow-hidden">
             <LiveDeliveryPanel vehicles={state.vehicles} />
          </div>
        </motion.div>
      </div>

      {/* Chat Copilot (floating) */}
      <ChatCopilot messages={chatMessages} onSend={sendChat} />
    </div>
  );
}
