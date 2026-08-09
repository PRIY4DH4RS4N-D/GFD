<div align="center">
  <img src="./docs/assets/logistics-map-animated.svg" width="100%" alt="NeuroRoute Map Engine">
</div>

<h1 align="center">🧠 NEUROROUTE AI</h1>

<p align="center"><strong>A real-time, AI-powered logistics control tower simulating intelligent multi-agent fleets with live Gemini 2.5 disruption resolution.</strong></p>

<p align="center">
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-the-engineering">The Engineering</a> •
  <a href="#-metrics--telemetry">Metrics</a> •
  <a href="#-deployment">Deployment</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-Next.js_15-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js">
  <img src="https://img.shields.io/badge/Map-Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white" alt="Leaflet">
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/AI-Gemini_2.5_Flash-8A2BE2?style=for-the-badge&logo=googlebard&logoColor=white" alt="Gemini">
  <img src="https://img.shields.io/badge/State-WebSockets-00E5FF?style=for-the-badge&logo=socket.io&logoColor=white" alt="WebSockets">
</p>

---

## ⚡ What Is This?

**NeuroRoute AI** is not a static routing application. It is a **live logistics simulation engine**. It features a full-stack real-time data pipeline where dozens of virtual logistics agents traverse an OpenStreetMap grid.

When disruptions (traffic, accidents, weather) occur, the backend feeds the live state space to **Google Gemini 2.5 Flash**, which acts as a Logistics Copilot to intelligently reroute vehicles and balance delivery timelines.

---

## 🧬 System Architecture

The application is built on a high-throughput, low-latency microservices architecture:

<div align="center">
  <img src="./docs/assets/architecture-animated.svg" width="100%" alt="Architecture">
</div>

### Component Breakdown
1. **The Client (Vercel):** A Next.js 15 App Router frontend leveraging React Server Components. It maintains a persistent WebSocket connection to render the Leaflet map state at 60 FPS.
2. **The Compute Engine (GCP Cloud Run):** A containerized FastAPI Python backend running an async `uvicorn` loop. It calculates coordinate interpolation, agent speeds, and disruption polygons on every tick.
3. **The Intelligence Layer (Google AI):** Gemini Flash evaluates the JSON state of the entire fleet when triggered, providing context-aware rerouting logic via a Copilot UI.

---

## 🔬 The Engineering

### Real-Time Map State Sync
Rather than polling a database, the FastAPI engine pushes state vectors (Latitude, Longitude, Velocity, Status) over binary WebSockets. The React frontend interpolates between these vectors to ensure smooth UI rendering without taxing the client CPU.

### Disruption Simulation
The backend can inject synthetic disruptions (e.g., *“Accident at Sector 45”*). The simulation engine instantly flags all agents whose computed path intersects the disruption polygon.

### Gemini AI Rerouting
Unlike hardcoded pathfinding (like A* or Dijkstra), NeuroRoute injects the state graph into an LLM prompt. Gemini 2.5 Flash evaluates the context (e.g., *“Vehicle 01 is carrying perishables, re-route via the highway; Vehicle 02 is empty, it can wait in traffic”*) and returns structured JSON commands to the simulation engine.

---

## 📊 Metrics & Telemetry (Simulation Target)

```text
╭─────────────────────────────────────────────────────────╮
│ LIVE SYSTEM TELEMETRY                                   │
├─────────────────────────────────────────────────────────┤
│ WS LATENCY       │ < 40ms (Target)                      │
│ TICK RATE        │ 10 Hz (Backend Loop)                 │
│ AGENT CAPACITY   │ 100+ Concurrent Simulated Entities   │
│ AI RESPONSE      │ ~1.2s (Gemini 2.5 Flash API)         │
│ MAP RENDER       │ 60 FPS (Hardware Accelerated)        │
╰─────────────────────────────────────────────────────────╯
```

---

## 🚀 Setup & Execution

### 1. The Intelligence Engine (Backend)
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
export GEMINI_API_KEY="your_api_key_here"
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. The Command Center (Frontend)
```bash
cd frontend
npm install
npm run dev
```
Access the control tower at `http://localhost:3000`.

---

## ☁️ Deployment

For full cloud-native deployment instructions to Google Cloud Run (Backend) and Vercel (Frontend), see the detailed **[Deployment Guide](DEPLOYMENT.md)**.

---

## 👨‍💻 Author
**Priyadharsan D**

## 📜 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
