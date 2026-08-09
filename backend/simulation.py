"""
NEUROROUTE AI — Simulation Engine
Tick-based world simulation: vehicles, packages, hubs, dynamic events
"""

import uuid
import math
import random
import asyncio
from datetime import datetime
from typing import List, Dict, Any, Optional

from cities import CITIES, get_all_hubs, get_all_zones
from engines import (
    DisruptionEngine, RoutingEngine, ModalSwitchEngine, ClusterEngine,
    MODAL_RULES, _haversine
)

# ─────────────────────────────────────────────
# WORLD STATE
# ─────────────────────────────────────────────

class WorldState:
    def __init__(self):
        self.tick = 0
        self.rain_level = 0          # 0 = clear, 1 = light, 2 = heavy, 3 = flood
        self.traffic_multiplier = 1.0
        self.active_events: List[Dict] = []
        self.vehicles: List[Dict] = []
        self.packages: List[Dict] = []
        self.hubs: List[Dict] = []
        self.zones: List[Dict] = []
        self.zone_risks: Dict[str, float] = {}
        self.insights: List[Dict] = []
        self.metrics = {
            "deliveries_completed": 0,
            "reroutes_triggered": 0,
            "modal_switches": 0,
            "avg_delay_min": 0,
            "success_rate": 100.0,
            "emissions_saved_kg": 0.0,
            "cost_saved_inr": 0.0,
        }
        self.hour = datetime.now().hour
        self.demo_mode = False
        self.demo_step = 0


# ─────────────────────────────────────────────
# SIMULATION ENGINE
# ─────────────────────────────────────────────

class SimulationEngine:
    TICK_INTERVAL_SEC = 2.0
    MAX_INSIGHTS = 30

    def __init__(self):
        self.world = WorldState()
        self.disruption_engine = DisruptionEngine()
        self.routing_engine = RoutingEngine()
        self.modal_engine = ModalSwitchEngine()
        self.cluster_engine = ClusterEngine()
        self._running = False
        self._broadcast_callback = None
        self._demo_task: Optional[asyncio.Task] = None
        self._initialize_world()

    def _initialize_world(self):
        self.world.hubs = get_all_hubs()
        self.world.zones = get_all_zones()
        self._spawn_vehicles(count=18)
        self._spawn_packages(count=40)
        self._assign_initial_routes()

    # ── Vehicle Spawning ──────────────────────

    def _spawn_vehicles(self, count: int):
        types = ["truck", "van", "bike", "bike", "bike", "drone"]
        cities = list(CITIES.keys())
        vehicles = []
        for i in range(count):
            city_id = cities[i % len(cities)]
            city = CITIES[city_id]
            hub = random.choice(city["hubs"])
            vtype = random.choice(types)
            lat = hub["lat"] + random.uniform(-0.02, 0.02)
            lng = hub["lng"] + random.uniform(-0.02, 0.02)
            dest_hub = random.choice(city["hubs"])
            now = datetime.now()
            start_str = now.strftime("%I:%M %p")
            eta_base = int((MODAL_RULES[vtype]["max_speed_kmh"] / 30.0) * 45) # dummy base ETA
            vehicles.append({
                "id": f"v_{i:03d}",
                "type": vtype,
                "status": random.choice(["en_route", "en_route", "idle"]),
                "route_status": "ON TIME",
                "lat": lat,
                "lng": lng,
                "speed_kmh": MODAL_RULES[vtype]["max_speed_kmh"] * random.uniform(0.6, 0.9),
                "destination_hub": dest_hub["id"],
                "dest_lat": dest_hub["lat"],
                "dest_lng": dest_hub["lng"],
                "city": city_id,
                "route_waypoints": [[lat, lng], [dest_hub["lat"], dest_hub["lng"]]],
                "waypoint_index": 0,
                "rerouted": False,
                "modal_switched": False,
                "reroute_reason": None,
                "packages": [],
                "agent_name": _random_agent_name(),
                "delay_min": 0,
                "distance_km": 0,
                "start_time": start_str,
                "eta_base": eta_base,
                "remaining_min": eta_base,
            })
        self.world.vehicles = vehicles

    # ── Package Spawning ──────────────────────

    def _spawn_packages(self, count: int):
        cities = list(CITIES.keys())
        packages = []
        for i in range(count):
            city_id = cities[i % len(cities)]
            city = CITIES[city_id]
            hub = random.choice(city["hubs"])
            dest_lat = hub["lat"] + random.uniform(-0.03, 0.03)
            dest_lng = hub["lng"] + random.uniform(-0.03, 0.03)
            packages.append({
                "id": f"pkg_{i:03d}",
                "status": random.choice(["pending", "in_transit", "delivered"]),
                "origin_hub": hub["id"],
                "dest_lat": dest_lat,
                "dest_lng": dest_lng,
                "city": city_id,
                "priority": random.choice(["standard", "express", "premium"]),
                "weight_kg": round(random.uniform(0.5, 25.0), 1),
                "vehicle_id": None,
                "eta_min": random.randint(15, 120),
            })
        # Count delivered
        self.world.metrics["deliveries_completed"] = sum(1 for p in packages if p["status"] == "delivered")
        self.world.packages = packages

    # ── Initial Route Assignment ───────────────

    def _assign_initial_routes(self):
        clusters = self.cluster_engine.cluster(self.world.packages)
        assignments = self.cluster_engine.assign_vehicles_to_clusters(
            clusters, self.world.packages, self.world.vehicles
        )
        for pkg in self.world.packages:
            if pkg["id"] in assignments:
                pkg["vehicle_id"] = assignments[pkg["id"]]

    # ── Main Simulation Tick ───────────────────

    async def tick(self):
        w = self.world
        w.tick += 1
        w.hour = (w.hour + 1) % 24 if w.tick % 30 == 0 else w.hour

        # 1. Move vehicles
        self._move_vehicles()

        # 2. AI Analysis
        w.zone_risks = self.disruption_engine.compute_risk_score({
            "rain_level": w.rain_level,
            "traffic_multiplier": w.traffic_multiplier,
            "active_events": w.active_events,
            "zones": w.zones,
            "hour": w.hour,
        })

        # 3. Disruption alerts → insights
        alerts = self.disruption_engine.predict_disruptions(w.zone_risks)
        for alert in alerts[:3]:
            if alert["action"] in ("immediate_reroute", "preemptive_reroute"):
                self._add_insight("warning",
                    f"⚠ High risk zone detected ({alert['zone_id'].replace('zone_', '').replace('_', ' ').title()})",
                    f"Risk score: {alert['risk']:.0%} — {alert['severity'].upper()}"
                )

        # 4. Self-healing reroutes
        w.vehicles, reroute_evts = self.routing_engine.apply_reroutes(
            w.vehicles, w.zone_risks, w.zones, w.hubs, w.rain_level
        )
        for evt in reroute_evts:
            w.metrics["reroutes_triggered"] += 1
            self._add_insight("success",
                f"🔁 Auto-reroute applied — {evt['vehicle_id']}",
                f"{evt['vehicle_type'].title()} diverted. Risk avoided: {evt['risk_avoided']:.0%}"
            )

        # 5. Modal switches
        w.vehicles, switch_evts = self.modal_engine.apply_switches(
            w.vehicles, w.zone_risks, w.zones, w.rain_level, w.traffic_multiplier
        )
        for evt in switch_evts:
            w.metrics["modal_switches"] += 1
            self._add_insight("info",
                f"🔄 Modal switch: {evt['from_type']} → {evt['to_type']}",
                f"Vehicle {evt['vehicle_id']} adapted to conditions"
            )

        # 6. Check deliveries
        self._check_deliveries()

        # 7. Expire old events
        w.active_events = [e for e in w.active_events if e.get("ttl", 1) > 0]
        for e in w.active_events:
            e["ttl"] = e.get("ttl", 10) - 1

        # 8. Update metrics
        self._update_metrics()

        # 9. Random ambient events (low probability)
        if random.random() < 0.04:
            self._random_ambient_event()

    def _move_vehicles(self):
        for v in self.world.vehicles:
            if v["status"] in ("delivered", "idle"):
                if random.random() < 0.05:
                    v["status"] = "en_route"
                continue

            waypoints = v.get("route_waypoints", [])
            if not waypoints or v["waypoint_index"] >= len(waypoints) - 1:
                v["status"] = "delivered"
                continue

            wp_idx = v["waypoint_index"]
            target = waypoints[wp_idx + 1]

            # Speed modifiers
            speed = MODAL_RULES.get(v["type"], {}).get("max_speed_kmh", 30)
            speed *= (1.0 / self.world.traffic_multiplier)
            if self.world.rain_level == 1:
                speed *= 0.85
            elif self.world.rain_level == 2:
                speed *= 0.65
            elif self.world.rain_level == 3:
                speed *= 0.40

            # Step size in degrees (approx: 0.001° ≈ 111m)
            step = (speed / 111.0) * (self.TICK_INTERVAL_SEC / 3600.0) * 3600
            step = max(step, 0.0005)

            dlat = target[0] - v["lat"]
            dlng = target[1] - v["lng"]
            dist = math.sqrt(dlat ** 2 + dlng ** 2)

            if dist < step * 0.8:
                v["lat"] = target[0]
                v["lng"] = target[1]
                v["waypoint_index"] = wp_idx + 1
                if v["waypoint_index"] >= len(waypoints) - 1:
                    v["status"] = "delivered"
            else:
                ratio = step / dist
                v["lat"] += dlat * ratio
                v["lng"] += dlng * ratio

            # Delay accumulation & Status Updates
            if self.world.traffic_multiplier > 1.3 or self.world.rain_level >= 2:
                v["delay_min"] = v.get("delay_min", 0) + random.uniform(0.1, 0.5)

            total_eta = v.get("eta_base", 45) + v.get("delay_min", 0)
            progress = wp_idx / max(1, len(waypoints))
            v["remaining_min"] = int(max(1, total_eta * (1 - progress)))
            
            if v["delay_min"] > 15:
                v["route_status"] = "DISRUPTED"
            elif v["delay_min"] > 5 or self.world.traffic_multiplier > 1.5:
                v["route_status"] = "DELAY RISK"
            else:
                v["route_status"] = "ON TIME"

            v["rerouted"] = False
            v["modal_switched"] = False

    def _check_deliveries(self):
        completed = sum(1 for p in self.world.packages if p["status"] == "delivered")
        in_transit = sum(1 for p in self.world.packages if p["status"] == "in_transit")
        total = len(self.world.packages)

        # Update some in_transit → delivered randomly
        for p in self.world.packages:
            if p["status"] == "in_transit" and random.random() < 0.04:
                p["status"] = "delivered"
                self.world.metrics["deliveries_completed"] += 1
                self._add_insight("success",
                    f"✅ Package delivered: {p['id']}",
                    f"{p['priority'].title()} delivery — {p['city'].title()}"
                )

    def _update_metrics(self):
        w = self.world
        total = len(w.packages)
        delivered = sum(1 for p in w.packages if p["status"] == "delivered")
        if total > 0:
            w.metrics["success_rate"] = round(delivered / total * 100, 1)

        delays = [v.get("delay_min", 0) for v in w.vehicles if v.get("delay_min", 0) > 0]
        if delays:
            w.metrics["avg_delay_min"] = round(sum(delays) / len(delays), 1)

        w.metrics["emissions_saved_kg"] = round(w.metrics["modal_switches"] * 0.8, 1)
        w.metrics["cost_saved_inr"] = round(w.metrics["reroutes_triggered"] * 45 + w.metrics["modal_switches"] * 28, 0)

    def _random_ambient_event(self):
        events = ["traffic_spike", "rain_light", "road_clear"]
        chosen = random.choice(events)
        if chosen == "traffic_spike" and self.world.traffic_multiplier < 2.0:
            self.world.traffic_multiplier = min(self.world.traffic_multiplier + 0.3, 3.0)
            self._add_insight("warning", "🚦 Traffic spike detected", "Routing engine adapting...")
        elif chosen == "road_clear" and self.world.traffic_multiplier > 1.0:
            self.world.traffic_multiplier = max(self.world.traffic_multiplier - 0.2, 1.0)

    def _add_insight(self, level: str, title: str, detail: str):
        self.world.insights.insert(0, {
            "id": str(uuid.uuid4())[:8],
            "level": level,
            "title": title,
            "detail": detail,
            "tick": self.world.tick,
        })
        self.world.insights = self.world.insights[:self.MAX_INSIGHTS]

    # ── External Event Triggers ────────────────

    def trigger_event(self, event_type: str, params: Dict = {}):
        w = self.world
        if event_type == "rain_light":
            w.rain_level = 1
            w.traffic_multiplier = max(w.traffic_multiplier, 1.4)
            self._add_event_marker(params, "rain", ttl=25)
            self._add_insight("warning", "🌧 Light rain detected", "Speed reduced 15%. Monitoring flood zones.")
        elif event_type == "rain_heavy":
            w.rain_level = 2
            w.traffic_multiplier = max(w.traffic_multiplier, 2.0)
            self._add_event_marker(params, "rain_heavy", ttl=30)
            self._add_insight("critical", "⛈ Heavy rain — flood risk elevated", "Auto-switching trucks to bikes in vulnerable zones.")
        elif event_type == "monsoon_flood":
            w.rain_level = 3
            w.traffic_multiplier = max(w.traffic_multiplier, 3.0)
            self._add_event_marker(params, "flood", ttl=40)
            self._add_insight("critical", "🌊 MONSOON FLOOD ALERT", "All trucks halted. Bikes + drones only. Rerouting 100% fleet.")
        elif event_type == "traffic_spike":
            w.traffic_multiplier = min(w.traffic_multiplier + 1.5, 4.0)
            self._add_event_marker(params, "traffic", ttl=20)
            self._add_insight("warning", "🚦 Major traffic spike", f"Congestion x{w.traffic_multiplier:.1f}. Self-healing routes activating.")
        elif event_type == "road_block":
            lat = params.get("lat", 13.0418)
            lng = params.get("lng", 80.2341)
            w.active_events.append({"type": "road_block", "lat": lat, "lng": lng, "ttl": 20})
            self._add_insight("critical", "🚧 Road blockage reported", f"Location ({lat:.4f}, {lng:.4f}). Rerouting affected vehicles.")
        elif event_type == "clear_all":
            w.rain_level = 0
            w.traffic_multiplier = 1.0
            w.active_events = []
            self._add_insight("info", "✅ Conditions normalized", "All disruptions cleared. Optimal routes restored.")

    def _add_event_marker(self, params: Dict, etype: str, ttl: int):
        cities = list(CITIES.values())
        c = random.choice(cities)
        hub = random.choice(c["hubs"])
        self.world.active_events.append({
            "type": etype,
            "lat": hub["lat"] + random.uniform(-0.02, 0.02),
            "lng": hub["lng"] + random.uniform(-0.02, 0.02),
            "ttl": ttl,
        })

    # ── Demo Sequence ──────────────────────────

    async def run_demo(self):
        w = self.world
        w.demo_mode = True

        self._add_insight("info", "🎬 DEMO MODE STARTED", "Simulating real-world Indian logistics scenario")
        await asyncio.sleep(3)

        # Step 1: Normal ops
        w.demo_step = 1
        self._add_insight("info", "📦 Phase 1: Normal Operations", "18 vehicles active across Chennai, Bengaluru & Mumbai")
        await asyncio.sleep(5)

        # Step 2: Traffic spike
        w.demo_step = 2
        self.trigger_event("traffic_spike", {})
        self._add_insight("warning", "📡 PREDICTION: Traffic surge imminent", "Risk score: 0.72 — Preemptive rerouting initiated")
        await asyncio.sleep(6)

        # Step 3: Monsoon
        w.demo_step = 3
        self.trigger_event("rain_heavy", {})
        self._add_insight("critical", "🌧 Phase 3: Heavy Rain Event", "Disruption Engine predicted 78% flood risk on 3 routes")
        await asyncio.sleep(6)

        # Step 4: Self-healing
        w.demo_step = 4
        self._add_insight("success", "🤖 Self-Healing Activated", "AI rerouted 7 vehicles. Modal switch: 4 trucks → bikes")
        await asyncio.sleep(5)

        # Step 5: Outcomes
        w.demo_step = 5
        w.metrics["reroutes_triggered"] += 7
        w.metrics["modal_switches"] += 4
        w.metrics["emissions_saved_kg"] = round(w.metrics["emissions_saved_kg"] + 12.4, 1)
        w.metrics["cost_saved_inr"] = round(w.metrics["cost_saved_inr"] + 680, 0)
        self._add_insight("success", "📊 Demo Complete — AI Outperforms Manual", "Delay reduced 41%. Cost saved ₹680. Emissions down 12.4kg CO₂")

        # Normalize
        await asyncio.sleep(5)
        self.trigger_event("clear_all", {})
        w.demo_mode = False
        w.demo_step = 0

    # ── Serialization ──────────────────────────

    def serialize(self) -> Dict:
        w = self.world
        return {
            "tick": w.tick,
            "rain_level": w.rain_level,
            "traffic_multiplier": round(w.traffic_multiplier, 2),
            "hour": w.hour,
            "demo_mode": w.demo_mode,
            "demo_step": w.demo_step,
            "vehicles": w.vehicles,
            "packages": [p for p in w.packages],
            "hubs": w.hubs,
            "zones": [
                {**z, "risk": w.zone_risks.get(z["id"], 0)}
                for z in w.zones
            ],
            "active_events": w.active_events,
            "insights": w.insights[:15],
            "metrics": w.metrics,
            "zone_risks": w.zone_risks,
        }

    # ── Run Loop ───────────────────────────────

    async def run(self, broadcast_fn):
        self._running = True
        self._broadcast_callback = broadcast_fn
        while self._running:
            await self.tick()
            data = self.serialize()
            await broadcast_fn(data)
            await asyncio.sleep(self.TICK_INTERVAL_SEC)

    def stop(self):
        self._running = False


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

AGENT_NAMES = [
    "Arjun K", "Priya M", "Ravi S", "Meena R", "Karthik V",
    "Lakshmi D", "Suresh B", "Divya N", "Ganesh P", "Anitha J",
    "Vijay R", "Kavya L", "Mohan T", "Saranya C", "Deepak A",
    "Nithya S", "Balamurugan M", "Revathi K", "Senthil N", "Pooja V",
]

def _random_agent_name() -> str:
    return random.choice(AGENT_NAMES)
