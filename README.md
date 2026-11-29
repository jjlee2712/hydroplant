# Hydroplant

Remote plant watering system. Tap a button in the app, the ESP32 at home runs the pump.

## Architecture

```
Next.js PWA (Vercel)
    ↓ HTTP
Spring Boot API (Render)
    ↓ MQTT (TLS)
EMQX Cloud Broker
    ↓ MQTT
ESP32 (home Wi-Fi) → relay → pump
    ↑
Neon PostgreSQL (watering log)
```

## Project Structure

```
hydroplant/
├── app/                    Next.js frontend (PWA)
│   ├── components/         UI components
│   │   └── WaterDashboard.tsx
│   ├── api/
│   │   ├── water/route.ts  POST /api/water → Spring Boot
│   │   └── status/route.ts GET /api/status → Spring Boot
│   └── page.tsx
└── backend/                Spring Boot API (Gradle, Java 21)
    └── src/main/java/com/hydroplant/api/
        ├── config/
        │   ├── MqttConfig.java     EMQX connection + message handler
        │   └── CorsConfig.java     CORS for frontend origin
        ├── controller/
        │   └── WaterController.java  REST endpoints
        ├── model/
        │   └── WateringLog.java    DB entity
        └── repository/
            └── WateringLogRepository.java
```

## Running Locally

### Prerequisites
- Node.js 18+
- Java 21

### 1. Backend (Spring Boot)

Create `backend/.env` with your credentials:

```env
DB_URL=jdbc:postgresql://<neon-host>/neondb?sslmode=require
DB_USER=neondb_owner
DB_PASSWORD=your_neon_password

MQTT_HOST=ad4221f8.ala.asia-southeast1.emqxsl.com
MQTT_USER=springboot-api
MQTT_PASSWORD=your_mqtt_password

FRONTEND_URL=http://localhost:3000
```

Then run:

```bash
cd backend

# Windows
.\gradlew.bat bootRun

# Mac/Linux
./gradlew bootRun
```

Backend starts on `http://localhost:8080`.

### 2. Frontend (Next.js)

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Then run:

```bash
npm install
npm run dev
```

Frontend starts on `http://localhost:3000`.

## MQTT Topics

| Topic | Direction | Payload |
|---|---|---|
| `plants/device1/command` | Spring Boot → ESP32 | `{"action":"water","seconds":10}` |
| `plants/device1/status` | ESP32 → Spring Boot | `{"state":"done","ranMs":10000}` |
| `plants/device1/heartbeat` | ESP32 → Spring Boot | `{"uptime":3600,"rssi":-60}` |

## Services

| Service | Provider | Free tier |
|---|---|---|
| Frontend | Vercel | Hobby plan |
| Backend | Render | Free web service (sleeps when idle) |
| Database | Neon | Serverless Postgres, Singapore region |
| MQTT broker | EMQX Cloud | Serverless, 1M session minutes/month |

## TODO

- [ ] ESP32 firmware (Arduino IDE, PubSubClient + WiFiClientSecure)
- [ ] Wire relay + pump to ESP32
- [ ] Deploy backend to Render
- [ ] Deploy frontend to Vercel
- [ ] End-to-end test from mobile data
- [ ] Scheduler UI (water at set times)
