# ☁️ NEUROROUTE AI — Deployment Guide

This document details the professional deployment architecture for the NeuroRoute AI platform. The system is distributed across **Google Cloud** (Backend Compute) and **Vercel** (Edge Frontend), powered by **Google AI**.

---

## 🔑 1. Environment & Secrets Setup

Before deployment, secure the required cryptographic keys and environment variables.

1. **Google Gemini API Key**:
   - Generate a key via [Google AI Studio](https://aistudio.google.com/app/apikey).
   - This powers the intelligent routing and copilot inference engine.

2. **Backend Configuration (`backend/.env`)**:
   ```env
   GEMINI_API_KEY=your_gemini_key_here
   PORT=8080
   ```

3. **Frontend Configuration (`frontend/.env.local`)**:
   ```env
   NEXT_PUBLIC_API_URL=https://your-cloud-run-url.a.run.app
   ```

---

## 🌩️ 2. Backend Compute (Google Cloud Run)

The FastAPI engine is fully containerized for serverless scale-to-zero execution on Google Cloud Run.

### Deployment Steps:
1. **Authenticate GCP**:
   ```bash
   gcloud auth login
   ```
2. **Build & Deploy Container**:
   Execute from the `backend/` directory:
   ```bash
   gcloud run deploy neuroroute-ai-engine \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --port 8080 \
     --set-env-vars GEMINI_API_KEY=your_gemini_key_here
   ```
3. **Capture Telemetry URL**:
   Copy the generated `https://...run.app` URL and update the frontend environment variables to establish the WebSocket and REST links.

---

## ▲ 3. Edge Frontend (Vercel)

The Next.js 15 App Router is optimized for Vercel's Edge Network, ensuring minimal TTFB (Time to First Byte) for the logistics map.

### Deployment Steps:
1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```
2. **Initialize Deployment**:
   Execute from the `frontend/` directory:
   ```bash
   vercel
   ```
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
   - **Environment Variables**: Add `NEXT_PUBLIC_API_URL` pointing to the GCP Cloud Run URL.
3. **Promote to Production**:
   ```bash
   vercel --prod
   ```

---

## 🧠 4. Intelligence Engine Notes (Gemini 2.5)

The production deployment utilizes **Gemini 2.5 Flash** for high-throughput reasoning:

- **State Injection (`/ai/query`)**: The backend injects the live simulation JSON (agent coordinates, speeds, disruption polygons) into the prompt context.
- **Inference (`/ai/insights`)**: Gemini evaluates the spatial data against the disruption vectors to generate actionable rerouting JSON payloads, avoiding hard-coded heuristics.
