"""
NEUROROUTE AI — AI Engines
Disruption Prediction, Self-Healing Routing, Modal Switch, Cluster Optimizer
"""

import math
import random
from typing import List, Dict, Any, Tuple, Optional

# ─────────────────────────────────────────────
# DISRUPTION PREDICTION ENGINE
# ─────────────────────────────────────────────

class DisruptionEngine:
    """Predicts disruptions BEFORE they happen using heuristic + pseudo-ML hybrid."""

    WEIGHTS = {
        "rain":        0.40,
        "traffic":     0.30,
        "road_block":  0.20,
        "time_of_day": 0.10,
    }

    def compute_risk_score(self, world_state: Dict) -> Dict[str, float]:
        """Returns risk score (0-1) per zone."""
        zone_risks = {}
        rain_level   = world_state.get("rain_level", 0)        # 0-3
        traffic_mult = world_state.get("traffic_multiplier", 1.0)
        active_events = world_state.get("active_events", [])
        hour = world_state.get("hour", 12)

        peak_factor = self._peak_hour_factor(hour)
        rain_factor = rain_level / 3.0

        for zone in world_state.get("zones", []):
            zone_id = zone["id"]
            base = 0.0
            base += rain_factor * self.WEIGHTS["rain"]
            base += min((traffic_mult - 1.0) / 3.0, 1.0) * self.WEIGHTS["traffic"]
            base += peak_factor * self.WEIGHTS["time_of_day"]

            # Road block events in zone proximity
            block_factor = 0.0
            for ev in active_events:
                if ev.get("type") == "road_block":
                    dist = _haversine(zone["lat"], zone["lng"], ev["lat"], ev["lng"])
                    if dist < 3.0:
                        block_factor = max(block_factor, 1.0 - dist / 3.0)
            base += block_factor * self.WEIGHTS["road_block"]

            # Zone-type modifiers
            if zone.get("type") == "flood_prone":
                base *= (1.0 + rain_factor * 0.8)
            elif zone.get("type") == "bottleneck":
                base *= (1.0 + (traffic_mult - 1.0) * 0.5)
            elif zone.get("type") == "narrow":
                base *= (1.0 + peak_factor * 0.3)

            zone_risks[zone_id] = round(min(base, 1.0), 3)

        return zone_risks

    def _peak_hour_factor(self, hour: int) -> float:
        if 8 <= hour <= 10:
            return 0.85
        elif 17 <= hour <= 20:
            return 0.95
        elif 22 <= hour or hour <= 5:
            return 0.05
        else:
            return 0.30

    def predict_disruptions(self, zone_risks: Dict[str, float], threshold: float = 0.45) -> List[Dict]:
        """Returns list of predicted disruption alerts."""
        alerts = []
        for zone_id, risk in zone_risks.items():
            if risk >= threshold:
                severity = "critical" if risk >= 0.75 else "high" if risk >= 0.60 else "medium"
                alerts.append({
                    "zone_id": zone_id,
                    "risk": risk,
                    "severity": severity,
                    "action": self._recommend_action(risk),
                })
        return alerts

    def _recommend_action(self, risk: float) -> str:
        if risk >= 0.80:
            return "immediate_reroute"
        elif risk >= 0.60:
            return "preemptive_reroute"
        elif risk >= 0.45:
            return "monitor_closely"
        return "none"


# ─────────────────────────────────────────────
# SELF-HEALING ROUTING ENGINE
# ─────────────────────────────────────────────

class RoutingEngine:
    """Dynamically reroutes vehicles away from high-risk zones. No manual trigger."""

    REROUTE_THRESHOLD = 0.50

    def should_reroute(self, vehicle: Dict, zone_risks: Dict[str, float], zones: List[Dict]) -> bool:
        if vehicle.get("status") in ("delivered", "idle"):
            return False
        for zone in zones:
            risk = zone_risks.get(zone["id"], 0)
            if risk >= self.REROUTE_THRESHOLD:
                dist = _haversine(vehicle["lat"], vehicle["lng"], zone["lat"], zone["lng"])
                if dist < 5.0:
                    return True
        return False

    def compute_alternate_route(
        self,
        vehicle: Dict,
        destination: Dict,
        zones: List[Dict],
        zone_risks: Dict[str, float],
        rain_level: int,
    ) -> List[List[float]]:
        """Returns waypoints list avoiding high-risk zones."""
        start = [vehicle["lat"], vehicle["lng"]]
        end   = [destination["lat"], destination["lng"]]

        # Find highest-risk zone along direct path and deflect around it
        worst_zone = None
        worst_risk = 0
        for zone in zones:
            risk = zone_risks.get(zone["id"], 0)
            if risk >= self.REROUTE_THRESHOLD:
                if _point_near_segment(start, end, [zone["lat"], zone["lng"]], radius_km=3.0):
                    if risk > worst_risk:
                        worst_risk = risk
                        worst_zone = zone

        waypoints = [start]
        if worst_zone:
            # Deflect waypoint perpendicular to path
            mid_lat = (start[0] + end[0]) / 2
            mid_lng = (start[1] + end[1]) / 2
            offset_lat = mid_lat + random.choice([-1, 1]) * 0.018
            offset_lng = mid_lng + random.choice([-1, 1]) * 0.018
            waypoints.append([offset_lat, offset_lng])

        waypoints.append(end)
        return waypoints

    def apply_reroutes(
        self,
        vehicles: List[Dict],
        zone_risks: Dict[str, float],
        zones: List[Dict],
        hubs: List[Dict],
        rain_level: int,
    ) -> Tuple[List[Dict], List[Dict]]:
        """Returns (updated_vehicles, reroute_events)."""
        reroute_events = []
        for v in vehicles:
            if self.should_reroute(v, zone_risks, zones):
                dest_hub = next((h for h in hubs if h["id"] == v.get("destination_hub")), None)
                if dest_hub:
                    new_route = self.compute_alternate_route(v, dest_hub, zones, zone_risks, rain_level)
                    old_route = v.get("route_waypoints", [])
                    if new_route != old_route:
                        v["route_waypoints"] = new_route
                        v["rerouted"] = True
                        v["reroute_reason"] = "high_risk_zone_detected"
                        reroute_events.append({
                            "vehicle_id": v["id"],
                            "vehicle_type": v["type"],
                            "reason": "auto_reroute",
                            "risk_avoided": max(zone_risks.values()) if zone_risks else 0,
                        })
        return vehicles, reroute_events


# ─────────────────────────────────────────────
# MULTI-MODAL SWITCH ENGINE
# ─────────────────────────────────────────────

MODAL_RULES = {
    "truck": {
        "max_speed_kmh": 60,
        "blocked_zone_types": ["narrow", "flood_prone"],
        "weather_blocked_rain": 3,
        "cost_per_km": 12.0,
        "emissions_per_km": 2.5,
        "capacity": 500,
        "can_switch_to": ["van", "bike"],
    },
    "van": {
        "max_speed_kmh": 45,
        "blocked_zone_types": ["flood_prone"],
        "weather_blocked_rain": 3,
        "cost_per_km": 7.0,
        "emissions_per_km": 1.4,
        "capacity": 150,
        "can_switch_to": ["bike"],
    },
    "bike": {
        "max_speed_kmh": 35,
        "blocked_zone_types": [],
        "weather_blocked_rain": 99,
        "cost_per_km": 2.0,
        "emissions_per_km": 0.1,
        "capacity": 20,
        "can_switch_to": ["drone"],
    },
    "drone": {
        "max_speed_kmh": 80,
        "blocked_zone_types": [],
        "weather_blocked_rain": 2,
        "cost_per_km": 15.0,
        "emissions_per_km": 0.3,
        "capacity": 5,
        "can_switch_to": [],
    },
}

class ModalSwitchEngine:
    """Switches transport types dynamically based on real-time conditions."""

    def evaluate_switch(
        self,
        vehicle: Dict,
        zone_risks: Dict[str, float],
        zones: List[Dict],
        rain_level: int,
        traffic_multiplier: float,
    ) -> Optional[str]:
        """Returns new modal type if switch is needed, else None."""
        current_type = vehicle.get("type", "bike")
        rules = MODAL_RULES.get(current_type, {})

        # Check weather block
        if rain_level >= rules.get("weather_blocked_rain", 99):
            candidates = rules.get("can_switch_to", [])
            for candidate in candidates:
                if rain_level < MODAL_RULES[candidate].get("weather_blocked_rain", 99):
                    return candidate

        # Check zone restrictions near vehicle
        for zone in zones:
            dist = _haversine(vehicle["lat"], vehicle["lng"], zone["lat"], zone["lng"])
            if dist < 2.0 and zone.get("type") in rules.get("blocked_zone_types", []):
                candidates = rules.get("can_switch_to", [])
                for candidate in candidates:
                    if zone.get("type") not in MODAL_RULES[candidate].get("blocked_zone_types", []):
                        return candidate

        # Narrow zone: prefer bikes
        if current_type in ("truck", "van"):
            for zone in zones:
                dist = _haversine(vehicle["lat"], vehicle["lng"], zone["lat"], zone["lng"])
                if dist < 1.5 and zone.get("type") == "narrow":
                    bike_adv = zone.get("bike_advantage", 0)
                    if bike_adv >= 0.55:
                        return "bike"

        return None

    def apply_switches(
        self,
        vehicles: List[Dict],
        zone_risks: Dict[str, float],
        zones: List[Dict],
        rain_level: int,
        traffic_multiplier: float,
    ) -> Tuple[List[Dict], List[Dict]]:
        switch_events = []
        for v in vehicles:
            if v.get("status") in ("delivered", "idle"):
                continue
            new_type = self.evaluate_switch(v, zone_risks, zones, rain_level, traffic_multiplier)
            if new_type and new_type != v["type"]:
                old_type = v["type"]
                v["type"] = new_type
                v["modal_switched"] = True
                switch_events.append({
                    "vehicle_id": v["id"],
                    "from_type": old_type,
                    "to_type": new_type,
                    "reason": "environmental_conditions",
                })
        return vehicles, switch_events


# ─────────────────────────────────────────────
# DELIVERY CLUSTERING ENGINE
# ─────────────────────────────────────────────

class ClusterEngine:
    """Groups deliveries spatially for optimal last-mile batching."""

    def cluster(self, packages: List[Dict], max_radius_km: float = 2.5) -> List[List[str]]:
        """Returns list of clusters (each cluster = list of package IDs)."""
        unassigned = [p for p in packages if p.get("status") == "pending"]
        clusters = []
        visited = set()

        for pkg in unassigned:
            if pkg["id"] in visited:
                continue
            cluster = [pkg["id"]]
            visited.add(pkg["id"])
            for other in unassigned:
                if other["id"] in visited:
                    continue
                dist = _haversine(pkg["dest_lat"], pkg["dest_lng"], other["dest_lat"], other["dest_lng"])
                if dist <= max_radius_km:
                    cluster.append(other["id"])
                    visited.add(other["id"])
            clusters.append(cluster)

        return clusters

    def assign_vehicles_to_clusters(
        self,
        clusters: List[List[str]],
        packages: List[Dict],
        vehicles: List[Dict],
    ) -> Dict[str, str]:
        """Returns mapping of package_id → vehicle_id."""
        pkg_map = {p["id"]: p for p in packages}
        idle_vehicles = [v for v in vehicles if v.get("status") == "idle"]
        assignments = {}

        for cluster in clusters:
            if not idle_vehicles:
                break
            # Pick best vehicle for cluster size
            cluster_size = len(cluster)
            best_vehicle = None
            for v in idle_vehicles:
                cap = MODAL_RULES.get(v["type"], {}).get("capacity", 10)
                if cap >= cluster_size:
                    best_vehicle = v
                    break
            if not best_vehicle:
                best_vehicle = idle_vehicles[0]

            for pkg_id in cluster:
                assignments[pkg_id] = best_vehicle["id"]
            idle_vehicles.remove(best_vehicle)

        return assignments


# ─────────────────────────────────────────────
# UTILITIES
# ─────────────────────────────────────────────

def _haversine(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Returns distance in km between two lat/lng points."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

def _point_near_segment(
    seg_start: List[float],
    seg_end: List[float],
    point: List[float],
    radius_km: float,
) -> bool:
    """Check if a point is within radius_km of a line segment."""
    # Simplified: check distance from midpoint of segment
    mid_lat = (seg_start[0] + seg_end[0]) / 2
    mid_lng = (seg_start[1] + seg_end[1]) / 2
    dist = _haversine(mid_lat, mid_lng, point[0], point[1])
    return dist < radius_km
