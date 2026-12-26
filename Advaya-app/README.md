# OceanMind Mobile

Premium marine field-operations mobile app for fishermen, marine volunteers, research vessels, and coastal officers.

![Platform](https://img.shields.io/badge/platform-React%20Native-0A84FF)
![TypeScript](https://img.shields.io/badge/language-TypeScript-3178C6)
![Expo](https://img.shields.io/badge/runtime-Expo%2054-000020)
![iOS](https://img.shields.io/badge/iOS-Xcode%20Simulator-black)
![Android](https://img.shields.io/badge/Android-APK%20ready-3DDC84)
![State](https://img.shields.io/badge/state-Zustand-1F6FE5)
![Status](https://img.shields.io/badge/status-Hackathon%20Prototype-22B573)

> Project prepared for GitHub manually. No push was performed.

## For Judges

OceanMind Mobile is a premium iOS-style operational app for marine safety, navigation, pollution reporting, rewards, sync resilience, and emergency escalation.

- Live mobile GPS support with offline-safe fallbacks
- Hybrid live marine conditions using Open-Meteo
- Route optimizer, reporting, rewards, and SOS flows working end to end inside the mobile app
- FastAPI-oriented SOS integration layer prepared for backend/dashboard wiring

## Preview

<img src="assets/onboarding.png" alt="Onboarding" width="320" />
*Role onboarding, OTP login, vessel registration, and permission flow*

<img src="assets/map-screen.png" alt="Map Screen" width="320" />
*Ocean-first field map with marine overlays, route actions, and floating controls*

<img src="assets/reporting.png" alt="Reporting" width="320" />
*Evidence capture, severity tagging, offline queue, and reward-triggered feedback*

<img src="assets/rewards.png" alt="Rewards" width="320" />
*Eco points, streaks, trust score, leaderboard, and contribution history*

<img src="assets/sos.png" alt="SOS" width="320" />
*Emergency SOS beacon with geo payload, queue support, and backend integration structure*

## Why This Project Matters

Small marine crews often operate in fragmented conditions: unstable connectivity, scattered alerts, unclear restricted zones, and slow emergency escalation. OceanMind Mobile compresses navigation, evidence capture, sync durability, and emergency reporting into one mobile-first operational interface designed for real field use.

## Problem Statement

Marine operations teams need one coordinated interface that can:

- guide safer routes around restricted and polluted areas
- capture verified marine pollution evidence quickly
- retain workflows during poor connectivity
- escalate emergency SOS events with precise coordinates
- motivate positive ecological action through rewards and trust scoring

## Solution

OceanMind Mobile combines:

- operational onboarding by role
- a marine map experience with smart overlays
- route planning and route reasoning
- offline-first pollution reporting
- trust, rewards, and contribution tracking
- sync center for degraded network conditions
- emergency SOS escalation architecture

## Core Use Cases

- Fisherman selecting a safer fishing zone and optimized route
- Volunteer submitting pollution evidence with GPS and media
- Coastal officer reviewing live alerts and emergency status
- Research vessel tracking field activity and contribution trust
- Crew triggering SOS with current coordinates and relay-safe fallback

## Feature Modules

### 1. Onboarding and Identity

- splash and premium role onboarding
- role selection: Fisherman / Volunteer / Coastal Officer / Research Vessel
- phone + email OTP auth flow
- vessel registration
- LoRa pairing placeholder
- location + offline permission flow

### 2. Marine Map

- current vessel position
- safe fishing zones
- restricted areas
- pollution hotspots
- marine reserve overlays
- cleanup markers
- route visualization
- floating controls and bottom action tray

### 3. Smart Route Optimizer

- select destination zone
- compute optimized route plan
- route reasoning output
- ETA, distance, and fuel-saving stats
- hybrid live adjustments from marine conditions

### 4. Pollution Reporting

- camera / video capture
- GPS tagging
- voice note placeholder
- severity selection
- offline save
- sync queue
- reward points granted after successful report creation

### 5. Rewards and Trust

- eco points
- streak days
- trust score
- badge unlocks
- latest contribution first
- leaderboard updates
- persisted reward log
- premium reward popup after reporting

### 6. Alert Center

- seeded and generated alerts
- hybrid live marine condition alerts
- severity-tagged cards
- reroute / weather / emergency context

### 7. Sync Center

- cached route visibility
- unsynced reports tracking
- manual sync
- offline behavior messaging
- LoRa mesh relay placeholder

### 8. Emergency SOS

- device location permission and current GPS capture
- SOS payload builder
- backend API integration placeholder
- urgent offline queue
- retry loop on reconnect
- local emergency history and status
- FastAPI-ready integration structure

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile UI | React Native |
| Language | TypeScript |
| Runtime | Expo SDK 54 |
| Native Builds | `expo run:ios`, `expo run:android` |
| Navigation | React Navigation |
| State | Zustand + persisted storage |
| Persistence | AsyncStorage |
| Maps | `react-native-maps` |
| Location | `expo-location` |
| Media | `expo-image-picker`, `expo-camera` |
| Visuals | `expo-blur`, `expo-linear-gradient`, `react-native-svg` |
| Realtime Pattern | polling + local event generation |
| Live Marine Feed | Open-Meteo Marine API |
| SOS Backend Target | FastAPI |
| Dashboard Target | React + Leaflet / `react-leaflet` |

## Current Status

### Working Now

- full onboarding flow
- real email OTP flow via local SMTP mailer
- role selection and OTP mock login
- vessel registration
- map UI and overlays
- route planner flow
- reporting flow with offline save and sync
- rewards system with instant feedback and persistence
- sync center
- hybrid live marine feed
- SOS mobile integration layer with queueing and backend placeholders
- Android release APK build
- iOS simulator build path

### Partially Integrated / Placeholder

- Android real native map parity needs a Google Maps Android key
- LoRa hardware pairing is UX-only
- backend auth is not implemented
- live AIS vessel traffic needs external provider credentials
- admin dashboard SOS final wiring needs backend/dashboard repo access

## Architecture

```mermaid
flowchart TD
  A[Mobile UI Screens] --> B[Zustand App Store]
  B --> C[Service Layer]
  C --> D[Location Stream]
  C --> E[Marine API Integration]
  C --> F[Report Sync Service]
  C --> G[SOS Integration Service]
  G --> H[FastAPI Backend Placeholder]
  H --> I[Dashboard Polling / Leaflet]
  B --> J[AsyncStorage Persistence]
```

### App Layers

- `src/screens`: end-user flows and feature screens
- `src/components`: reusable UI primitives
- `src/store`: persisted global application state
- `src/services/api`: mobile API and mock/live adapters
- `src/services/location`: device and fallback location streams
- `src/services/socket`: alert generation and SOS realtime placeholder
- `src/services/sos`: SOS orchestration and queue logic
- `src/config`: backend integration configuration
- `src/data`: seeded operational demo data
- `src/theme`: colors, spacing, shadows, and design tokens

## Project Structure

```text
.
├── App.tsx
├── app.json
├── assets/
├── ios/
├── android/
├── src/
│   ├── components/
│   ├── config/
│   ├── core/
│   ├── data/
│   ├── navigation/
│   ├── screens/
│   ├── services/
│   │   ├── api/
│   │   ├── location/
│   │   ├── socket/
│   │   └── sos/
│   ├── store/
│   ├── theme/
│   ├── types/
│   └── utils/
└── sos-integration-template/
    ├── backend/
    └── dashboard/
```

## State Management

The app uses Zustand with persisted local storage.

Persisted state includes:

- onboarding completion
- selected role
- vessel profile
- route cache
- reports
- rewards and reward log
- alerts
- live location override
- marine conditions
- SOS history and urgent queue

Main store:

- [src/store/useAppStore.ts](src/store/useAppStore.ts)

## Live Data Behavior

OceanMind Mobile currently uses a hybrid model:

- tries real device GPS first
- falls back to simulated vessel motion if unavailable
- fetches live marine conditions from Open-Meteo
- generates live alerts from wave/current/wind thresholds
- keeps zone, route, and vessel traffic overlays demo-safe unless provider credentials are added

## Rewards System

The rewards engine is connected directly to the successful report flow.

Rules:

- `+10` points for each valid report
- `+20` for `High` or `Critical`
- `+5` bonus when image + GPS + note are all present

Effects:

- instant reward popup
- eco points update
- streak update
- trust score update
- leaderboard update
- contribution history update
- persisted reward log

## SOS Integration Overview

Mobile-side SOS is already structured for production-style backend wiring.

Implemented in app:

- current coordinate fetch
- location permission request
- SOS payload creation
- urgent offline queue
- automatic retry loop
- success / queued feedback
- local SOS history

Configured target:

- FastAPI backend on `http://127.0.0.1:8000` for iOS simulator
- FastAPI backend on `http://10.0.2.2:8000` for Android emulator

Key files:

- [src/screens/SOSScreen.tsx](src/screens/SOSScreen.tsx)
- [src/services/sos/sosIntegrationService.ts](src/services/sos/sosIntegrationService.ts)
- [src/services/api/sosService.ts](src/services/api/sosService.ts)
- [src/config/integrations.ts](src/config/integrations.ts)

## FastAPI / Dashboard Notes

This repo also contains a clean integration template for a separate backend/dashboard system:

- [sos-integration-template/backend](sos-integration-template/backend)
- [sos-integration-template/dashboard](sos-integration-template/dashboard)

The original template assumed a MERN/socket flow. The current app config has been adapted toward your FastAPI + polling + Leaflet direction, but the actual backend/dashboard repos are not present in this workspace.

## Environment Safety

This project is prepared so real secrets stay local and untracked.

- copy `.env.example` to `.env`
- keep `.env` out of Git
- use real SMTP values for live email OTP
- leave SMTP values empty and keep `OTP_ALLOW_MOCK_FALLBACK=true` to stay demo-safe in mock mode

Main local env file:

- `.env`

## Prerequisites

- Node.js 18+
- npm
- Xcode + iOS Simulator for iOS
- Android Studio or Android SDK for Android
- CocoaPods for iOS native pods
- Java 17 recommended for Android release builds

## Quick Start

```bash
git clone <your-repo-url>
cd Advaya-app
npm install
npm run typecheck
npm run otp-server
npm run ios
```

## Setup From Scratch

### 1. Clone

```bash
git clone <your-repo-url>
cd Advaya-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Verify Type Safety

```bash
npm run typecheck
```

### 4. Start OTP Service

```bash
npm run otp-server
```

### 5. Run iOS

```bash
npm run ios
```

### 6. Run Android

```bash
npm run android
```

### 7. Run Expo Dev Server

```bash
npm run start
```

## iOS Simulator Flow

```bash
npm run ios
```

This will:

- open/build the native iOS app
- install it in the iPhone simulator
- run OceanMind Mobile directly through Xcode’s iOS flow

Native workspace:

- `ios/OceanMindMobile.xcworkspace`

## Android Emulator Flow

```bash
npm run android
```

For local FastAPI backend access from Android emulator, the app uses:

- `http://10.0.2.2:8000`

For email OTP from a real phone on the same Wi-Fi:

- start `npm run otp-server` on your computer first
- keep the phone and computer on the same network
- the app auto-detects the Metro/dev host and uses it for OTP requests

## Android Release APK

From the project root:

```bash
npx expo prebuild --platform android
cd android
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export PATH="$JAVA_HOME/bin:$PATH"
./gradlew assembleRelease
```

APK output:

- `android/app/build/outputs/apk/release/app-release.apk`

## Environment and Configuration

Current integration config lives in:

- [src/config/integrations.ts](src/config/integrations.ts)

Important defaults:

- app/backend host is auto-detected from the current Expo / React Native bundle host when possible
- emulator loopback fallback is used when host auto-detection is unavailable
- SOS realtime disabled until backend supports it

### Email OTP Modes

#### Live SMTP Mode

Use real SMTP values in `.env`:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`

Then start:

```bash
npm run otp-server
```

#### Mock OTP Mode

If SMTP values are intentionally missing and `OTP_ALLOW_MOCK_FALLBACK=true`, the OTP server stays usable for demos:

- the OTP request still succeeds
- the OTP is printed in the `otp-server` terminal
- verification still works
- no secret keys are required

## Demo Workflow

```mermaid
sequenceDiagram
  participant User
  participant App
  participant Store
  participant MarineAPI
  participant Backend

  User->>App: Login and onboard
  App->>Store: Persist role, vessel, permissions
  App->>MarineAPI: Fetch live marine conditions
  User->>App: Submit pollution report
  App->>Store: Save report and reward event
  User->>App: Trigger SOS
  App->>Backend: POST /api/sos/send
  Backend-->>App: success or queue fallback
```

## Hackathon Highlights

- premium, polished mobile UX
- strong marine problem framing
- visible live-data behavior
- offline resilience
- satisfying gamified reporting loop
- emergency escalation architecture
- clean separation between UI, store, services, and integration seams

## Production Roadmap

- real backend auth
- Android real map parity with Google Maps key
- AIS vessel traffic provider integration
- admin dashboard final SOS polling and alert panel
- report upload to cloud storage
- real push notifications
- LoRa hardware relay integration
- richer map layers from marine safety providers

## Known Limitations

- Android currently uses a simplified map fallback until a Google Maps Android key is configured
- backend auth is not implemented
- SOS backend/dashboard are scaffolded but not fully wired because those repos are external to this workspace
- route optimization remains app-generated rather than server-optimized
- traffic layer is still seeded demo data

## Security Considerations

- add app auth before exposing production SOS/report endpoints
- validate and rate-limit SOS submissions server-side
- sanitize free-text fields
- secure report uploads with signed URLs or authenticated storage
- avoid shipping production endpoints directly in client source

## Troubleshooting

### iOS build is slow or does not open

- ensure Xcode is installed
- open `ios/OceanMindMobile.xcworkspace`
- retry `npm run ios`

### Android release build fails

- use Java 17
- confirm Gradle can access its cache
- rebuild with `./gradlew assembleRelease`

### OTP request fails on a real phone

- start `npm run otp-server`
- make sure the phone and computer are on the same Wi-Fi
- reopen the app after starting the OTP server
- confirm `.env` exists for live mode, or use mock fallback mode

## Manual GitHub Preparation Note

This repository has been prepared locally for safe GitHub publishing.

- no remote repository was created by the assistant
- no `git push` was run by the assistant
- no deployment or publishing step was triggered
- you can review, commit, and push manually when you are ready

### Mobile cannot reach local backend

- iOS simulator should use `127.0.0.1`
- Android emulator should use `10.0.2.2`
- real devices need your machine’s LAN IP instead of localhost

### Map on Android does not match iPhone

- configure Google Maps Android SDK key
- then switch Android to real native map rendering

## FAQ

### Is this app fully live?

It is a hybrid live prototype. GPS and marine conditions can be live; some operational layers still use safe seeded data until external APIs and backend contracts are provided.

### Is there offline support?

Yes. Reports and SOS flows include offline-aware behavior and persisted local state.

### Can this be connected to FastAPI?

Yes. The app already targets FastAPI-style REST integration for SOS and can be extended for reports, routing, and dashboard polling.

### Is the rewards system real?

Yes inside the app. Reward points, streaks, trust score, leaderboard updates, reward logs, and last-earned card all persist locally.

## Contributing

1. Fork the repo
2. Create a feature branch
3. Make changes with type-safe updates
4. Run `npm run typecheck`
5. Test on iOS and/or Android
6. Open a pull request

## Credits

- Open-Meteo for marine/weather prototype data
- Expo and React Native ecosystem
- React Navigation
- Zustand
- React Native Maps

## License

Add your preferred license here, for example `MIT`.

## Contact

If you are using this for a hackathon or portfolio, add:

- team name
- teammate names
- demo video link
- presentation deck link
- backend/dashboard repo links

---

OceanMind Mobile is designed to feel like a serious field product, not a disposable prototype. It blends premium UX with operational flows, offline durability, and clean integration seams so it can demo strongly today and scale cleanly later.
