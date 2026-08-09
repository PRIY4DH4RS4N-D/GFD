"""
NEUROROUTE AI — FastAPI Main Server
REST API + WebSocket real-time broadcast
"""

import os
import json
import asyncio
from contextlib import asynccontextmanager
from typing import Set

from typing import Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from simulation import SimulationEngine
try:
    import google.generativeai as genai  # type: ignore
except Exception:
    genai = None

# Configure Gemini
# If the key is not set, it will fail gracefully when called
GEMINI_KEY = os.environ.get("GEMINI_API_KEY", "")
if GEMINI_KEY and genai:
    genai.configure(api_key=GEMINI_KEY)

try:
    model = genai.GenerativeModel("gemini-2.5-flash") if genai else None
except Exception:
    model = None

# ─────────────────────────────────────────────
# WebSocket Connection Manager
# ─────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self.active: Set[WebSocket] = set()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.add(ws)

    def disconnect(self, ws: WebSocket):
        self.active.discard(ws)

    async def broadcast(self, data: dict):
        payload = json.dumps(data, default=str)
        dead = set()
        for ws in list(self.active):
            try:
                await ws.send_text(payload)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self.active.discard(ws)


manager = ConnectionManager()
engine = SimulationEngine()
sim_task: Optional[asyncio.Task] = None


# ─────────────────────────────────────────────
# Lifespan (startup / shutdown)
# ─────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    global sim_task
    sim_task = asyncio.create_task(engine.run(manager.broadcast))
    yield
    engine.stop()
    if sim_task:
        sim_task.cancel()


# ─────────────────────────────────────────────
# App
# ─────────────────────────────────────────────

app = FastAPI(title="NEUROROUTE AI Backend", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────
# WebSocket Endpoint
# ─────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    # Send current state immediately on connect
    await websocket.send_text(json.dumps(engine.serialize(), default=str))
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data)
            if msg.get("type") == "trigger_event":
                engine.trigger_event(msg["event"], msg.get("params", {}))
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


# ─────────────────────────────────────────────
# REST Endpoints
# ─────────────────────────────────────────────

@app.get("/api/state")
async def get_state():
    return JSONResponse(engine.serialize())


@app.get("/api/cities")
async def get_cities():
    from cities import CITIES
    return JSONResponse({"cities": CITIES})


class EventRequest(BaseModel):
    event: str
    params: dict = {}

@app.post("/api/event")
async def trigger_event(req: EventRequest):
    engine.trigger_event(req.event, req.params)
    return {"status": "ok", "event": req.event}


class QueryRequest(BaseModel):
    message: str

def get_system_context():
    w = engine.world
    metrics = w.metrics
    vehicles_str = f"Total Vehicles: {len(w.vehicles)} ({sum(1 for v in w.vehicles if v['status'] == 'en_route')} en route, {sum(1 for v in w.vehicles if v['status'] == 'idle')} idle, {sum(1 for v in w.vehicles if v['status'] == 'delivered')} delivered)"
    disruptions = f"Rain Level: {w.rain_level}/3, Traffic Multiplier: {w.traffic_multiplier}x."
    risk_zones = ", ".join([f"{k} ({(v*100):.0f}%)" for k,v in w.zone_risks.items() if v > 0.5])
    return f"""You are NEUROROUTE AI, a logistics control tower assistant.
System Context:
- {vehicles_str}
- {disruptions}
- High Risk Zones: {risk_zones if risk_zones else 'None'}
- Metrics: {metrics['deliveries_completed']} deliveries, {metrics['reroutes_triggered']} reroutes, {metrics['modal_switches']} modal switches, {metrics['avg_delay_min']} min avg delay.
- Cost Saved: ₹{metrics['cost_saved_inr']}, CO2 Saved: {metrics['emissions_saved_kg']} kg.
Please provide a brief, professional, and insightful response based on this data. Format beautifully. Do not use emojis unless appropriate."""

@app.post("/ai/query")
async def ai_query(req: QueryRequest):
    if not GEMINI_KEY or not model:
         return {"reply": "[System Note: GEMINI_API_KEY not set. Please provide it in environment variables.]\n\nFallback mock response: Heavy congestion detected. Suggest switching to bikes."}
    
    try:
        context = get_system_context()
        prompt = f"{context}\n\nUser Query: {req.message}"
        response = model.generate_content(prompt)
        return {"reply": response.text}
    except Exception as e:
        return {"reply": f"Error communicating with Gemini AI: {str(e)}"}

@app.get("/ai/insights")
async def ai_insights():
    if not GEMINI_KEY or not model:
        return {"insight": "Heavy rain detected. Recommend switching 4 trucks to bikes to navigate flooded zones safely and avoid ₹400 in delay penalties."}
    
    try:
        context = get_system_context()
        prompt = f"{context}\n\nTask: Generate a single, highly analytical 2-sentence logistics insight. Focus on predicting a disruption or suggesting a routing strategy based on current data. Start with a strong action word."
        response = model.generate_content(prompt)
        return {"insight": response.text.strip()}
    except Exception as e:
        return {"insight": f"Insight generation failed: {str(e)}"}

# Legacy Chat endpoint fallback for old UI components just in case
@app.post("/api/chat")
async def chat(req: QueryRequest):
    return await ai_query(req)



@app.post("/api/demo/start")
async def start_demo():
    if not engine.world.demo_mode:
        asyncio.create_task(engine.run_demo())
    return {"status": "demo_started"}


@app.post("/api/demo/stop")
async def stop_demo():
    engine.trigger_event("clear_all", {})
    engine.world.demo_mode = False
    engine.world.demo_step = 0
    return {"status": "demo_stopped"}


@app.get("/health")
async def health():
    return {"status": "ok", "tick": engine.world.tick}
