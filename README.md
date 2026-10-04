# FUEL-RESCUE: Modern Emergency Roadside Fuel Assistance Platform

**FUEL-RESCUE** is a 24/7 on-demand roadside emergency assistance software ecosystem engineered for motorists and riders stranded with an empty fuel tank. It integrates real-time GPS geolocation, multi-vehicle profile management, intelligent dispatch matching to registered petrol stations, live turn-by-turn runner tracking, transparent pricing, and two-way encrypted roadside coordination.

---

## 🚀 Key Modules & Architecture Overview

The system features interconnected operational interfaces designed for rapid mobile touch interaction and roadside ergonomics:

1. **Emergency Home Dashboard (`src/components/HomeScreen.tsx`)**
   - Immediate **🚨 NEED FUEL NOW** emergency trigger with 5-step guided wizard.
   - Real-time GPS location card with horizontal accuracy readout and one-tap re-pinning.
   - Active Rescue in-flight alert banner with direct jump to tracking.
   - Nearby petrol stations list ranked by proximity, available fuel grades, certified cans stock, and response times.
   - On-bike IoT fuel sensor gauge with simulated fuel depletion and tank capacity telemetry.
   - Quick Safety Hub (Direct 112/911 hotline, WhatsApp SOS broadcast, and past receipt access).
   - Saved Garage Vehicles switcher (Bikes, Cars, Scooters, Vans).

2. **5-Step Guided Emergency Request Wizard (`src/components/EmergencyRequestWizard.tsx`)**
   - **Step 1 — Detect Location:** Geocoded address, accuracy indicator, manual landmark and highway section notes.
   - **Step 2 — Select Vehicle:** Quick-pick from saved garage fleet or choose vehicle category (Motorbike, Scooter, Car, Van, Truck) with registration plate.
   - **Step 3 — Select Fuel:** Petrol 95 (Premium), Petrol 91 (Regular), High Octane 98, Diesel, or EV Emergency Mobile Rapid Boost.
   - **Step 4 — Select Quantity:** Certified emergency fuel can volume presets (2L, 3L, 5L, 10L) or custom volume slider (1L–20L).
   - **Step 5 — Summary & Pricing:** Transparent itemized invoice (Fuel cost + Roadside delivery fee + 24/7 service fee = Total amount due), payment method selector (Card/POS, Cash, or UPI/Digital), and one-click dispatch confirmation.

3. **Dedicated Live Request Tracking (`src/components/LiveTrackingScreen.tsx`)**
   - 8-stage visual lifecycle progress indicator:
     `Request Created` ➔ `Searching Provider` ➔ `Provider Accepted` ➔ `Runner Assigned` ➔ `On The Way` ➔ `Driver Arrived` ➔ `Fueling In Progress` ➔ `Fuel Delivered`.
   - Field driver card with driver name, vehicle registration, fuel canister payload, and direct phone call link.
   - Two-way encrypted roadside chat with 1-tap pre-written emergency response chips.
   - Itemized billing breakdown and receipt generation.

4. **Petrol Pump Station Terminal (`src/components/PetrolPumpTerminal.tsx` - "Their Own Software")**
   - High-urgency acoustic alarm strobe on incoming distress tickets.
   - One-tap incident acceptance and driver assignment from active fleet.
   - Dynamic inventory management for certified 2L, 5L, and 10L metal fuel containers.
   - Status updates (`en_route` ➔ `arrived` ➔ `completed`) pushed in real time to the stranded customer's device.
   - Online / Offline availability toggle controlling automated smart matching.

5. **Central Dispatch & Fleet Admin Dashboard (`src/components/AdminDashboard.tsx`)**
   - High-level KPIs: Active Rescue Requests, Completed Missions, Available Stations, and Total Revenue.
   - Station fleet provider table with real-time online/offline toggling.
   - Live emergency ticket inspector with customer coordinates and fuel demands.

6. **Roadside Safety & Helplines Hub (`src/components/SafetyModal.tsx`)**
   - Direct dial buttons for National Emergency Services (112 / 911) and Highway Police (1033).
   - Personal designated emergency contact dialer.
   - Visual safety protocol checklist (Hazard lights, guardrail safety, warning triangle, reflective clothing).
   - Emergency Screen Strobe Beacon simulator to visually flag oncoming runners at night.

7. **Interactive GPS Radar Map (`src/components/InteractiveMap.tsx`)**
   - High-contrast OpenStreetMap & CartoDB tiles.
   - Custom markers for stranded vehicle, surrounding petrol stations, and active runner vans.
   - Live route polyline rendering the dispatch path from the depot to the customer.

8. **Dual Software Simulator (`split` view in `src/App.tsx`)**
   - Preserves the side-by-side terminal simulator where engineers can test the bike's IoT fuel level, watch the distress broadcast hit the station software, assign a runner, and monitor the customer's dashboard in real-time.

---

## 🛠️ Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4.
- **Mapping:** Leaflet with CartoDB Voyager tiles.
- **Audio Synthesizer:** Web Audio API (`AudioContext`) generating multi-frequency sirens and chimes without external media assets.
- **State & Persistence:** LocalStorage-backed reactive event bus with Error Boundaries (`src/components/ErrorBoundary.tsx`).
- **Icons:** Lucide React.

---

## 📡 Simulated API Endpoints & State Orchestration

### 1. Telemetry Ingress API
* **Endpoint:** `POST /api/v1/telemetry/bike`
* **Description:** Emitted periodically or upon sensor level changes by vehicle IoT microcontrollers.
* **Payload:**
  ```json
  {
    "bikeId": "bike-yamaha-mt07",
    "currentFuelLiters": 0.0,
    "tankCapacityLiters": 14.0,
    "fuelPercentage": 0.0,
    "isDry": true,
    "location": {
      "latitude": 12.9716,
      "longitude": 77.5946,
      "address": "National Highway 48, Mile 84 Bypass"
    }
  }
  ```

### 2. Emergency Fuel Request API
* **Endpoint:** `POST /api/v1/requests/emergency`
* **Payload:**
  ```json
  {
    "vehicleCategory": "Bike",
    "vehicleModel": "Yamaha MT-07 ABS",
    "licensePlate": "KA-04-MT-7742",
    "fuelType": "Petrol 95",
    "quantityLiters": 5,
    "location": {
      "latitude": 12.9716,
      "longitude": 77.5946,
      "address": "National Highway 48, Mile 84 Bypass"
    },
    "paymentMethod": "card_on_delivery",
    "totalAmount": 15.60
  }
  ```

### 3. Dispatch Lifecycle Status Updates
* **Endpoint:** `PATCH /api/v1/requests/:id/status`
* **Allowed States:** `alert_sent`, `searching_provider`, `acknowledged_by_station`, `dispatch_assigned`, `en_route`, `arrived`, `refueling_in_progress`, `completed`, `cancelled`.

---

## ⚡ Automated Polling & Real-time Emergency Request Synchronization

The **Petrol Pump Station Terminal** (`src/components/PetrolPumpTerminal.tsx`) features an automated heartbeat polling engine and cross-client synchronization layer:
1. **Automated Heartbeat Poller:** Periodically queries the emergency dispatch event bus and shared storage every 3 seconds (configurable to `2s`, `3s`, `5s`, or `10s`).
2. **Instant Cross-Tab Storage Listener:** Automatically detects when a customer submits a fuel request from another tab, window, or device, synchronizing state with zero lag.
3. **Audio Chime & Visual Strobe:** Immediately sounds the station incoming acoustic chime (`soundManager.playStationIncomingChime()`) and displays an urgent incoming distress console without requiring manual page refresh.
4. **Heartbeat Status Bar & Radar Controls:** Displays live auto-polling state, last checked timestamp (`Last Checked: 10:25:32 AM`), pulse count, a manual **"Sync Now"** button, and an **"Simulate Inbound SOS"** test trigger for operators to verify inbound detection.

---

## 🛡️ Resilient Error Boundaries

`src/components/ErrorBoundary.tsx` isolates runtime exceptions (such as browser geolocation blocks, map tile canvas glitches, or Web Audio autoplay locks) without crashing the primary user experience. Each screen and modal is wrapped independently.
