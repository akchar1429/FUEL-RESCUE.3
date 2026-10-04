# FUEL-RESCUE: Emergency Roadside Fuel Assistance Platform

**FUEL-RESCUE** is a 24/7 on-demand emergency roadside assistance and telemetry platform engineered for motorists and riders stranded with an empty fuel tank. The platform unites real-time GPS telemetry, multi-vehicle garage management, intelligent dispatch matching to certified petrol stations, live turn-by-turn runner tracking, transparent pricing, and two-way encrypted roadside coordination.

---

## 1. Project Overview

Running out of fuel on a remote highway or in dense city traffic creates acute safety hazards. **FUEL-RESCUE** solves this by bridging stranded motorists with nearby registered petrol stations capable of rapid mobile jerry-can delivery:

- **Instant Zero-Click Roadside Triage:** IoT sensor simulation detects dry tanks (`< 0.1L`) or reserve warnings (`< 15%`) and primes rapid-dispatch protocols.
- **5-Step Guided Dispatch Wizard:** Guides motorists through GPS pin verification, vehicle selection, fuel grade specification, canister size selection, and itemized transparent billing.
- **Dual-Perspective Command Deck:** Includes both the customer roadside dashboard and the official station terminal software ("Their Own Software") with automated polling and live telemetry RSSI signal indicators.
- **Resilient Offline & Error Isolation:** Error boundaries protect active dispatch and telemetry state against rendering or peripheral failures.

---

## 2. Features

- **Automated Station Polling Engine:**
  - Automated 5-second polling loop (`setInterval`) queries the emergency queue and event bus without user intervention.
  - Dedicated **"Last Checked: [hh:mm:ss]"** timestamp display element with live sync indicators.
  - Visual **RSSI Telemetry Indicator** (4-bar animated ladder with dBm readout) that fluctuates based on mock cellular RF signal quality.
- **5-Step Emergency Request Wizard (`src/components/EmergencyRequestWizard.tsx`):**
  - **Step 1:** GPS location detection with horizontal accuracy radius and highway section notes.
  - **Step 2:** Saved vehicle selector from garage or custom vehicle category (Bike, Scooter, Car, Van, Truck).
  - **Step 3:** Fuel grade selector: Petrol 91, Petrol 95, Premium Unleaded, Diesel, or EV Rapid Mobile Boost.
  - **Step 4:** Standardized certified emergency canisters (2L, 3L, 5L, 10L) or custom volume slider (1L–20L).
  - **Step 5:** Transparent itemized invoice (Fuel cost + Roadside delivery fee + Platform service fee) with Card, Cash, or UPI payment options.
- **Station Terminal Console (`src/components/PetrolPumpTerminal.tsx`):**
  - Incoming emergency alert strobe with sound chime deduplication (`prevAlertIdRef`).
  - Mobile rescue driver selection and jerry-can inventory reservation.
  - Milestone dispatch updater: `dispatch_assigned` ➔ `en_route` ➔ `arrived` ➔ `completed`.
- **Live GPS Navigation Radar (`src/components/InteractiveMap.tsx`):**
  - High-contrast OpenStreetMap & CartoDB tiles.
  - Custom SVG markers for stranded vehicle, nearby petrol depots, and active runner vans with dispatch route polylines.
- **Safety Hub & Night Strobe Beacon (`src/components/SafetyModal.tsx`):**
  - 1-tap direct emergency dialing for National Emergency Services (112 / 911) and Highway Police (1033).
  - Strobe Screen Beacon to flag incoming runners at night.
  - Roadside safety checklist (hazard lights, guardrail positioning, warning triangles).

---

## 3. Technology Stack

- **Core Framework:** React 19 (`react`, `react-dom`)
- **Build Tool:** Vite 8 with `@vitejs/plugin-react`
- **Language:** TypeScript 7 (Strict Mode)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Mapping:** Leaflet 1.9 with CartoDB Voyager tiles
- **Audio Synthesizer:** Native Web Audio API (`AudioContext`) generating multi-frequency sirens and chimes without external media downloads
- **Icons:** Lucide React
- **Testing Framework:** Node.js Native Test Runner (`node:test`, `node:assert/strict`) with `tsx` (`v4.23+`)

---

## 4. Project Structure

```text
/
├── index.html                     # HTML5 entry point and viewport configuration
├── package.json                   # Dependencies, scripts (dev, build, test, lint)
├── tsconfig.json                  # Strict TypeScript compiler options
├── vite.config.ts                 # Vite bundler and Tailwind configuration
├── metadata.json                  # Applet metadata and permissions
├── src/
│   ├── main.tsx                   # React root mount entry point
│   ├── App.tsx                    # Top-level state orchestration and router
│   ├── types.ts                   # Comprehensive TypeScript domain data contracts
│   ├── index.css                  # Global Tailwind CSS directives
│   ├── components/                # Modular UI components
│   │   ├── AdminDashboard.tsx         # Fleet & network revenue oversight
│   │   ├── EmergencyRequestWizard.tsx # 5-step guided request wizard
│   │   ├── ErrorBoundary.tsx          # Resilient component error isolator
│   │   ├── HomeScreen.tsx             # Main dashboard & active rescue cards
│   │   ├── InteractiveMap.tsx         # Leaflet GPS map with dispatch routes
│   │   ├── LiveTrackingScreen.tsx     # 8-stage visual delivery tracker
│   │   ├── Navbar.tsx                 # Navigation bar and perspective switcher
│   │   ├── PetrolPumpTerminal.tsx     # Station terminal with RSSI telemetry & polling
│   │   ├── RequestHistoryScreen.tsx   # Historical receipt archive
│   │   ├── RiderDashboard.tsx         # Telemetry gauges and vehicle profile
│   │   ├── SafetyModal.tsx            # Emergency hotlines and night strobe
│   │   ├── SettingsModal.tsx          # Applet preferences and audio toggle
│   │   ├── SosShareModal.tsx          # WhatsApp and SMS dispatch broadcaster
│   │   ├── ToastNotification.tsx      # Transient system alert banners
│   │   └── UserProfileModal.tsx       # ICE contacts and garage vehicles
│   ├── data/                      # Fixtures and initial state
│   │   ├── mockStations.ts            # Registered petrol stations & fleet inventory
│   │   └── mockUserData.ts            # User profile and completed past receipts
│   ├── utils/                     # Pure utility modules
│   │   ├── audio.ts                   # Web Audio API emergency synthesizer
│   │   └── geo.ts                     # Haversine distance, formatting, presets
│   └── __tests__/                 # Unit test suite
│       ├── audio.test.ts              # SoundManager audio resiliency tests
│       ├── errorBoundary.test.ts      # ErrorBoundary isolation & reset tests
│       ├── geo.test.ts                # Haversine distance, coords & SOS tests
│       ├── pricing.test.ts            # Transparent pricing & fee calculation tests
│       └── station.test.ts            # Station inventory & proximity matching tests
```

---

## 5. Setup & Installation

### Prerequisites
- Node.js (version 20.x or 22.x recommended)
- npm (version 9.x or higher)

### Installation Steps
1. Clone or open the project directory:
   ```bash
   git clone <repository-url>
   cd <project-folder>
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

---

## 6. Environment Variables

Create a `.env` file from `.env.example` if external overrides are needed:

```bash
cp .env.example .env
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Local development server port | `3000` |
| `HOST` | Development host binding | `0.0.0.0` |

*Note: FUEL-RESCUE uses client-side state hydration with localized storage; no proprietary backend secrets or cloud API keys are exposed to client bundles.*

---

## 7. Running the Application

### Development Mode
Start the Vite development server with hot reload:
```bash
npm run dev
```
Open your browser at `http://localhost:3000`.

### Production Build
Compile TypeScript and bundle optimized assets into `dist/`:
```bash
npm run build
```

### Preview Production Build
Serve the production bundle locally:
```bash
npm run preview
```

### Linting
Validate codebase TypeScript types without emitting files:
```bash
npm run lint
```

---

## 8. Unit Testing

### Testing Framework & Architecture
FUEL-RESCUE uses the **Node.js Native Test Runner (`node:test`)** combined with **`node:assert/strict`** and executed via **`tsx`**. This setup provides instant TypeScript execution without compilation overhead, zero third-party testing dependencies, and TAP-compliant reporting.

### Test File Structure
All test files are organized under `src/__tests__/`:

- **`src/__tests__/geo.test.ts`**:
  - `calculateDistanceKm()`: Validates spherical Haversine formula against known coordinates, verifies zero distance for identical coordinates, tests transcontinental distances, antipodal coordinate edge cases, and hemispheric variations.
  - `formatDistance()`: Validates meter formatting for distances `< 1.0 km` (e.g. `450 m`, `1 m`, `0 m`) and kilometer formatting for distances `≥ 1.0 km` (e.g. `1.0 km`, `3.4 km`).
  - `formatCoordinates()`: Validates nautical notation (`° N`, `° S`, `° E`, `° W`) and decimal precision.
  - `getGoogleMapsUrl()`: Validates query URI construction for field navigation.
  - `generateSosShareText()`: Validates multi-line roadside message formatting with and without landmark notes.
- **`src/__tests__/station.test.ts`**:
  - `mockStations data integrity`: Validates station IDs, phone numbers, coordinates, certified emergency jerry can stock (`2L`, `5L`, `10L`), and positive fuel prices in Indian Rupees (`₹`).
  - `Proximity Matching Algorithm`: Validates ascending distance sorting, nearest station detection, and filtering of offline stations (`isOnline: false`).
- **`src/__tests__/pricing.test.ts`**:
  - `calculateEmergencyFuelBill()`: Validates itemized fuel cost, base delivery fees (₹150.00), service charges (₹50.00), and total pricing.
  - Validates decimal quantities (e.g. 3.5L), boundary checks, and Indian Rupee locale formatting (`₹1,345.00`).
  - Error cases: Throws descriptive errors on non-positive fuel volumes (`liters <= 0`) or invalid prices (`pricePerLiter <= 0` or `NaN`).
- **`src/__tests__/audio.test.ts`**:
  - `SoundManager`: Tests initial state, mute/unmute toggling, and verifies that Web Audio API methods safely handle headless/uninitialized browser environments without throwing uncaught exceptions.
- **`src/__tests__/errorBoundary.test.ts`**:
  - `ErrorBoundary`: Validates `getDerivedStateFromError`, unique error reference ID generation (`ERR-...`), component state reset, and `onReset` callbacks.

### How to Run the Tests
Run the entire unit test suite:
```bash
npm test
```

### Running Tests in Watch Mode
To re-run tests automatically on code modifications:
```bash
npm run test:watch
```

### Interpreting Test Results
Tests output standard **TAP version 13** format:
- `ok <number> - <test description>`: Test passed successfully.
- `not ok <number> - <test description>`: Test failed, accompanied by an `AssertionError` with expected vs actual values and stack trace.
- Final summary displays total tests, suites passed, duration in milliseconds, and exit status code `0`.

### Known Testing Limitations
- Leaflet map canvas tiles (`InteractiveMap.tsx`) require a full headless browser DOM with WebGL/HTML5 Canvas support (e.g. Playwright or Puppeteer) for visual snapshotting; the unit test suite focuses on coordinate transformation, distance math, and state logic.

---

## 9. Error Handling & Error Boundaries

### Architecture & Implementation
FUEL-RESCUE implements an isolated error containment architecture using **`src/components/ErrorBoundary.tsx`**. Rather than allowing an unexpected runtime exception in a sub-view (such as a map tile render failure or a Web Audio autoplay rejection) to crash the entire application, each view is wrapped independently:

```tsx
<ErrorBoundary fallbackTitle="Petrol Pump Terminal Encountered an Error">
  <PetrolPumpTerminal ... />
</ErrorBoundary>
```

### Error Scenarios Handled
1. **Map Engine Failures:** Catches Leaflet canvas detachment or corrupted coordinate inputs.
2. **Audio Autoplay Restrictions:** Gracefully falls back when browsers suspend un-interacted `AudioContext` instances.
3. **Storage Hydration Faults:** Catches malformed JSON in `localStorage` and falls back to clean application fixtures.
4. **Geolocation Timeouts:** Handles browser GPS permission rejections gracefully with manual coordinate fallbacks.

### Fallback UI & Security Design
- **Privacy & Security Protection:** The fallback UI **never** leaks stack traces, class names, API keys, or memory addresses to the user interface.
- **Unique Reference ID:** Generates an opaque error reference code (e.g. `ERR-M3K9A-412`) for support and debugging.
- **Graceful Controls:** Displays a non-intrusive container with **"Retry Component"** (resets error state) and **"Reload App"** buttons.
- **Internal Logging:** Full stack traces and component stack contexts are securely logged to `console.error` with timestamps.

### Adding New Error Boundaries
Developers can wrap any component tree:
```tsx
import { ErrorBoundary } from './components/ErrorBoundary';

<ErrorBoundary 
  fallbackTitle="Custom Service Error" 
  onReset={() => console.log('Recovered')}
>
  <MyFeatureComponent />
</ErrorBoundary>
```

---

## 10. API Documentation

FUEL-RESCUE defines strict RESTful API contracts used by vehicle IoT telemetry, customer applications, and station terminal consoles:

### 1. Ingest Vehicle Telemetry
* **Method:** `POST`
* **Path:** `/api/v1/telemetry/bike`
* **Purpose:** Emitted by on-board vehicle IoT microcontrollers to report fuel tank level, reserve warnings, and GPS position.
* **Authentication:** Hardware Token (`Authorization: Bearer <iot_device_token>`)
* **Request Body:**
  ```json
  {
    "bikeId": "bike-yamaha-mt07",
    "currentFuelLiters": 0.0,
    "tankCapacityLiters": 14.0,
    "fuelPercentage": 0.0,
    "isDry": true,
    "isReserve": false,
    "location": {
      "latitude": 12.9716,
      "longitude": 77.5946,
      "address": "National Highway 48, Mile 84 Bypass",
      "landmark": "Near Toll Plaza South"
    }
  }
  ```
  - **Required Fields:** `bikeId` (string), `currentFuelLiters` (number), `tankCapacityLiters` (number), `isDry` (boolean), `location.latitude` (number), `location.longitude` (number), `location.address` (string).
  - **Optional Fields:** `fuelPercentage` (number), `isReserve` (boolean), `batteryLevel` (number), `location.landmark` (string).
* **Response Format:** `200 OK` (JSON)
  ```json
  {
    "status": "success",
    "tripwireTriggered": "CRITICAL_DRY",
    "emergencyEligible": true
  }
  ```
* **Status Codes:**
  - `200 OK`: Telemetry logged successfully.
  - `400 Bad Request`: Missing required sensor fields or invalid coordinate range.
  - `422 Unprocessable Entity`: Fuel volume exceeds stated tank capacity.

---

### 2. Submit Emergency Roadside Request
* **Method:** `POST`
* **Path:** `/api/v1/requests/emergency`
* **Purpose:** Motorist submits distress ticket for immediate mobile fuel delivery.
* **Authentication:** User Session (`Authorization: Bearer <user_token>`)
* **Request Body:**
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
      "address": "National Highway 48, Mile 84 Bypass",
      "landmark": "Near Toll Plaza South"
    },
    "paymentMethod": "card_on_delivery",
    "targetStationId": "pump-apex-01"
  }
  ```
  - **Required Fields:** `vehicleCategory` (string), `vehicleModel` (string), `licensePlate` (string), `fuelType` (string), `quantityLiters` (number), `location` (object), `paymentMethod` (enum).
  - **Optional Fields:** `targetStationId` (string), `operatorNotes` (string).
* **Response Format:** `201 Created` (JSON)
  ```json
  {
    "id": "REQ-174829",
    "status": "alert_sent",
    "timestamp": "10:35 AM",
    "payment": {
      "fuelCost": 534.00,
      "deliveryFee": 150.00,
      "serviceFee": 50.00,
      "totalAmount": 734.00,
      "currency": "INR",
      "isPaid": false
    }
  }
  ```
* **Status Codes:**
  - `201 Created`: Request queued and broadcast to dispatch network.
  - `400 Bad Request`: Invalid quantity or unsupported fuel type.
  - `503 Service Unavailable`: No certified stations currently online in proximity.

---

### 3. Update Mission Dispatch Status
* **Method:** `PATCH`
* **Path:** `/api/v1/requests/:id/status`
* **Purpose:** Station operator or driver updates the lifecycle stage of a rescue mission.
* **Authentication:** Station Operator Role (`Authorization: Bearer <station_token>`)
* **Request Parameters:** `:id` (string, path parameter)
* **Request Body:**
  ```json
  {
    "status": "en_route",
    "unitId": "unit-apex-01",
    "etaMinutes": 8
  }
  ```
  - **Required Fields:** `status` (`'acknowledged_by_station'` | `'dispatch_assigned'` | `'en_route'` | `'arrived'` | `'refueling_in_progress'` | `'completed'` | `'cancelled'`).
  - **Optional Fields:** `unitId` (string), `etaMinutes` (number), `operatorNotes` (string).
* **Response Format:** `200 OK` (JSON)
  ```json
  {
    "id": "REQ-174829",
    "status": "en_route",
    "updatedAt": "10:42 AM"
  }
  ```
* **Status Codes:**
  - `200 OK`: Status updated.
  - `400 Bad Request`: Illegal status transition (e.g. attempting to complete an unassigned request).
  - `404 Not Found`: Request ID does not exist.

---

### 4. Roadside Two-Way Coordination Chat
* **Method:** `POST`
* **Path:** `/api/v1/requests/:id/messages`
* **Purpose:** Transmits live coordination messages between stranded motorist and station console.
* **Request Body:**
  ```json
  {
    "sender": "station",
    "senderName": "Apex Fuel Hub Operator",
    "text": "Mobile fuel unit has departed station. Look out for hazard lights."
  }
  ```
* **Response Format:** `201 Created` (JSON)

---

### 5. Proximity Station Search
* **Method:** `GET`
* **Path:** `/api/v1/stations/nearby`
* **Purpose:** Queries registered fuel stations sorted by proximity to provided coordinates.
* **Request Query Parameters:**
  - `lat` (required, number): Latitude.
  - `lng` (required, number): Longitude.
  - `fuelType` (optional, string): Filter by stations carrying specific fuel.
  - `radiusKm` (optional, number, default: `15`): Maximum search radius.
* **Response Format:** `200 OK` (JSON array of `PetrolStation` objects with calculated `distanceKm`).

---

## 11. Database Schema

FUEL-RESCUE uses a structured, document-oriented schema optimized for fast spatial queries, concurrent polling, and transactional safety:

```text
UserProfile (Motorist Account)
 ├── Saved Vehicles (VehicleProfile[])
 ├── Saved Addresses
 └── Active / Past Requests (FuelAlert[])
       ├── Target Station (PetrolStation)
       ├── Assigned Runner (DispatchUnit)
       ├── Itemized Invoice (PaymentDetails)
       └── Encrypted Messages (StationMessage[])
```

### Entity Specifications

#### 1. `Stations` (`PetrolStation`)
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Unique Primary Identifier (e.g., `pump-apex-01`) |
| `name` | `string` | Yes | Station trade name |
| `brand` | `string` | Yes | Petroleum network brand (e.g., Apex Petroleum) |
| `phone` | `string` | Yes | Direct station telephone contact |
| `address` | `string` | Yes | Street address / highway mile marker |
| `latitude` | `number` | Yes | GPS latitude (WGS 84, -90 to +90) |
| `longitude` | `number` | Yes | GPS longitude (WGS 84, -180 to +180) |
| `availableCans` | `object` | Yes | Certified canister stock: `{'2L': number, '5L': number, '10L': number}` |
| `fuelPrices` | `object` | Yes | Per-liter tariff dictionary (INR ₹) mapped by `FuelType` |
| `isOpen` | `boolean` | Yes | Station operational status |
| `isOnline` | `boolean` | No | Automated dispatch queue availability flag |
| `dispatchUnits` | `DispatchUnit[]`| Yes | Fleet of mobile service bikes and bowser vans |
| `responseTimeAvgMin` | `number` | Yes | Historical average response time in minutes |
| `rating` | `number` | No | Customer satisfaction rating (1.0 - 5.0) |

#### 2. `FuelAlerts` (`FuelAlert`)
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Primary Key (`REQ-...`) |
| `bikeId` | `string` | Yes | Associated vehicle telemetry identifier |
| `riderName` | `string` | Yes | Stranded motorist name |
| `riderPhone` | `string` | Yes | Telephone number |
| `bikeModel` | `string` | Yes | Vehicle make and model |
| `licensePlate` | `string` | Yes | Registration number |
| `fuelType` | `FuelType` | Yes | Fuel grade requested |
| `requestedFuelLiters`| `number` | Yes | Requested volume in liters (1 to 20) |
| `location` | `LocationData` | Yes | Latitude, longitude, address, landmark, heading |
| `timestamp` | `string` | Yes | Request creation time |
| `status` | `DispatchStatus` | Yes | Current lifecycle state |
| `targetStationId`| `string` | Yes | Foreign Key referencing `Stations.id` |
| `assignedUnit` | `DispatchUnit` | No | Assigned driver and vehicle details |
| `messages` | `StationMessage[]`| Yes | Chat thread |
| `payment` | `PaymentDetails` | No | Breakdown of fuel cost, fees, and payment status |

#### 3. `VehicleProfiles` (`VehicleProfile`)
| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Unique vehicle identifier |
| `category` | `VehicleCategory` | Yes | Classification: `Bike`, `Scooter`, `Car`, `Van`, `Truck` |
| `make` | `string` | Yes | Manufacturer |
| `model` | `string` | Yes | Model designation |
| `licensePlate` | `string` | Yes | Official registration plate |
| `fuelType` | `FuelType` | Yes | Recommended fuel grade |
| `tankCapacityLiters` | `number`| Yes | Maximum tank volume |
| `isDefault` | `boolean` | No | Primary garage vehicle flag |

---

## 12. Authentication & Authorization

- **Client Session Integrity:** Motorist profiles and vehicles are tied to localized secure storage tokens.
- **Role-Based Perspectives:**
  - **Motorist / Rider:** Permitted to trigger telemetry alerts, create emergency requests, cancel open tickets, and message assigned stations.
  - **Station Operator:** Authorized to accept distress tickets, assign drivers, modify canister stock, update mission progress (`en_route` ➔ `arrived` ➔ `completed`), and broadcast official updates.
  - **Fleet Administrator:** Read and toggle permissions for network-wide station availability, fleet KPIs, and financial audit logs.

---

## 13. Troubleshooting

### 1. GPS Location Not Detected
- **Cause:** Browser denied location access or device GPS is toggled off.
- **Solution:** Click the GPS pin on the Home dashboard or wizard Step 1 to trigger the location permission prompt. If running in a restrictive environment, use one of the built-in **Location Presets** (e.g. NH-48 Highway Bypass).

### 2. Audio Chimes & Siren Silent
- **Cause:** Browser autoplay policy suspended the `AudioContext` until user gesture, or sound is muted in settings.
- **Solution:** Click anywhere on the dashboard to initialize the Web Audio API context. Ensure the speaker icon in the top navigation bar is unmuted.

### 3. Station Polling Shows "Polling Paused"
- **Cause:** Operator toggled the pause button on the station console telemetry bar.
- **Solution:** Click the **Resume** button on the station header bar to reactivate the automated 5-second polling cycle.

---

## 14. Future Improvements

1. **Hardware Bluetooth/OBD-II Dongle Integration:** Direct Web Bluetooth API link to vehicle OBD-II ports for real-time fuel float sensor ingestion without manual simulation.
2. **Offline SMS Fallback Gateway:** Automatic SMS transmission fallback via GSM modem when mobile internet connection drops below `-100 dBm`.
3. **Automated Drone Fuel Canister Drop:** Autonomous aerial dispatch matching for isolated mountain passes where road vehicles encounter transit delays.
