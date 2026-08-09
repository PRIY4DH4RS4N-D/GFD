"""
NEUROROUTE AI — City Data Module
India-specific topology for Chennai, Bengaluru, Mumbai
"""

from typing import List, Dict, Any

CITIES = {
    "chennai": {
        "name": "Chennai",
        "center": [13.0827, 80.2707],
        "hubs": [
            {"id": "hub_che_1", "name": "T. Nagar Hub", "lat": 13.0418, "lng": 80.2341, "capacity": 200, "city": "chennai"},
            {"id": "hub_che_2", "name": "Anna Nagar Hub", "lat": 13.0850, "lng": 80.2101, "capacity": 150, "city": "chennai"},
            {"id": "hub_che_3", "name": "OMR Tech Hub", "lat": 12.9010, "lng": 80.2279, "capacity": 180, "city": "chennai"},
            {"id": "hub_che_4", "name": "Tambaram Hub", "lat": 12.9249, "lng": 80.1000, "capacity": 120, "city": "chennai"},
        ],
        "zones": [
            {"id": "zone_che_narrow", "name": "T. Nagar Dense", "lat": 13.0418, "lng": 80.2341, "radius": 0.015, "type": "narrow", "bike_advantage": 0.6},
            {"id": "zone_che_highway", "name": "ECR Highway", "lat": 12.9700, "lng": 80.2450, "radius": 0.025, "type": "highway", "bike_advantage": -0.3},
            {"id": "zone_che_flood", "name": "Adyar Flood Zone", "lat": 13.0012, "lng": 80.2565, "radius": 0.012, "type": "flood_prone", "bike_advantage": 0.2},
            {"id": "zone_che_market", "name": "Koyambedu Market", "lat": 13.0727, "lng": 80.1940, "radius": 0.018, "type": "dense_market", "bike_advantage": 0.5},
        ],
        "flood_zones": [[13.0012, 80.2565], [13.0150, 80.2700]],
    },
    "bengaluru": {
        "name": "Bengaluru",
        "center": [12.9716, 77.5946],
        "hubs": [
            {"id": "hub_blr_1", "name": "Silk Board Hub", "lat": 12.9175, "lng": 77.6229, "capacity": 220, "city": "bengaluru"},
            {"id": "hub_blr_2", "name": "Whitefield Hub", "lat": 12.9698, "lng": 77.7499, "capacity": 190, "city": "bengaluru"},
            {"id": "hub_blr_3", "name": "HSR Layout Hub", "lat": 12.9116, "lng": 77.6389, "capacity": 160, "city": "bengaluru"},
            {"id": "hub_blr_4", "name": "Hebbal Hub", "lat": 13.0358, "lng": 77.5970, "capacity": 140, "city": "bengaluru"},
        ],
        "zones": [
            {"id": "zone_blr_silk", "name": "Silk Board Bottleneck", "lat": 12.9175, "lng": 77.6229, "radius": 0.010, "type": "bottleneck", "bike_advantage": 0.8},
            {"id": "zone_blr_hsr", "name": "HSR Dense", "lat": 12.9116, "lng": 77.6389, "radius": 0.016, "type": "narrow", "bike_advantage": 0.55},
            {"id": "zone_blr_outer", "name": "Outer Ring Road", "lat": 12.9698, "lng": 77.7100, "radius": 0.030, "type": "highway", "bike_advantage": -0.2},
            {"id": "zone_blr_btm", "name": "BTM Layout Market", "lat": 12.9166, "lng": 77.6101, "radius": 0.014, "type": "dense_market", "bike_advantage": 0.6},
        ],
        "flood_zones": [[12.9175, 77.6229], [12.9300, 77.6100]],
    },
    "mumbai": {
        "name": "Mumbai",
        "center": [19.0760, 72.8777],
        "hubs": [
            {"id": "hub_mum_1", "name": "Dharavi Hub", "lat": 19.0500, "lng": 72.8527, "capacity": 250, "city": "mumbai"},
            {"id": "hub_mum_2", "name": "BKC Hub", "lat": 19.0654, "lng": 72.8636, "capacity": 200, "city": "mumbai"},
            {"id": "hub_mum_3", "name": "Andheri Hub", "lat": 19.1136, "lng": 72.8697, "capacity": 175, "city": "mumbai"},
            {"id": "hub_mum_4", "name": "Thane Hub", "lat": 19.2183, "lng": 72.9781, "capacity": 160, "city": "mumbai"},
        ],
        "zones": [
            {"id": "zone_mum_dharavi", "name": "Dharavi Narrow", "lat": 19.0500, "lng": 72.8527, "radius": 0.012, "type": "narrow", "bike_advantage": 0.75},
            {"id": "zone_mum_bkc", "name": "BKC Business", "lat": 19.0654, "lng": 72.8636, "radius": 0.020, "type": "commercial", "bike_advantage": 0.3},
            {"id": "zone_mum_flood", "name": "Kurla Flood Zone", "lat": 19.0728, "lng": 72.8826, "radius": 0.015, "type": "flood_prone", "bike_advantage": 0.1},
            {"id": "zone_mum_andheri", "name": "Andheri Market", "lat": 19.1136, "lng": 72.8697, "radius": 0.018, "type": "dense_market", "bike_advantage": 0.5},
        ],
        "flood_zones": [[19.0728, 72.8826], [19.0600, 72.8900]],
    },
}

def get_all_hubs() -> List[Dict[str, Any]]:
    hubs = []
    for city_data in CITIES.values():
        hubs.extend(city_data["hubs"])
    return hubs

def get_all_zones() -> List[Dict[str, Any]]:
    zones = []
    for city_data in CITIES.values():
        zones.extend(city_data["zones"])
    return zones

def get_city_data(city_id: str) -> Dict[str, Any]:
    return CITIES.get(city_id, CITIES["chennai"])
