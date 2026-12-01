# PupilScholar-Inter (React Native Mobile App)

PupilScholar-Inter is a modern College & Intermediate Student Management System (CMS) mobile application built with **React Native & Expo** using **Feature-Based Architecture**, integrated with the `CMS-Inter` `.NET 8` backend (`CollegeManagement.API`).

---

## 🏗 Feature-Based Architecture

Each portal and business domain is isolated under `src/features/` so teammates can work independently without merge conflicts:

```
src/
├── components/                  # Shared UI primitives (Card, Button, Input, Badge)
├── context/
│   └── AuthContext.js           # Global auth state (JWT + role-based routing)
├── features/
│   ├── auth/                    # LoginScreen with 4-portal role selector
│   ├── home/                    # Student/Faculty dashboard (teammates)
│   ├── attendance/              # Student/Faculty attendance (teammates)
│   ├── timetable/               # Class timetable (teammates)
│   ├── exams/                   # Exams & marks (teammates)
│   ├── fees/                    # Fee status & receipts (teammates)
│   ├── notices/                 # Campus notices (teammates)
│   ├── profile/                 # Student/Faculty profile (teammates)
│   ├── driver/                  # Driver Portal
│   │   ├── components/          # DutyCheckInCard, ActiveTripBanner, StudentBoardingRow
│   │   ├── screens/             # Home, Trips, Route, Boarding, GPS, Attendance, Leave, Notifications, Profile
│   │   └── services/driverApi.js
│   └── transport-manager/       # Transport Manager Portal
│       ├── components/          # KpiStatCard, VehicleFormModal, TripStatusCard
│       ├── screens/             # Dashboard, Fleet & Maintenance, Drivers & Attendants, Routes, Assignments, Ops/GPS, Reports, Profile
│       └── services/transportManagerApi.js
├── navigation/
│   ├── AppNavigator.jsx         # Single root NavigationContainer
│   ├── StackNavigator.jsx       # Role-branched root stack (Student/Faculty, Transport Manager, Driver)
│   ├── DrawerNavigator.jsx      # Student/Faculty drawer + tabs
│   ├── TransportManagerNavigator.jsx
│   └── DriverNavigator.jsx
├── services/
│   ├── api.js                   # Shared Axios instance + JWT interceptor + Auth/Student/Faculty APIs
│   └── storage.js               # AsyncStorage wrapper for JWT & user session
└── utils/
    └── theme.js                 # Design tokens (#1E3A8A Navy + #28a745 Green)
```

---

## 🚌 Transport Manager & Driver Portals

### 1. Transport Manager (`TRANSPORT_MANAGER`)
- **Overview Dashboard**: Fleet KPIs (vehicles, drivers, routes, enrolled students), quick shortcuts, and active trips.
- **Fleet & Maintenance**: Searchable vehicles list, Add/Edit vehicle modal, and maintenance service logs.
- **Drivers & Attendants**: Driver & bus attendant directories with license info and new driver registration.
- **Routes & Stops**: Corridor overview with distance, stops count, and route creation.
- **Assignments**: Vehicle-to-route and student-to-stop assignment management.
- **Operations & GPS**: Daily trip scheduling and live vehicle telemetry feed.
- **Reports**: Seat occupancy, monthly operating cost, trip performance, and maintenance summaries.

### 2. Bus Driver (`DRIVER`)
- **Driver Home & Duty Punch**: Daily Check-In / Check-Out card, unread alerts indicator, and active trip banner.
- **Trips (Start / End)**: Scheduled trips list with optional odometer input and Start/End trip controls.
- **Assigned Route**: Ordered pickup/drop stops timeline with scheduled times and student counts.
- **Student Boarding**: Searchable boarding roster with per-student (`Boarded` / `Absent`) and bulk `Mark All Boarded` actions.
- **Live GPS Broadcast**: Manual coordinate ping and 10-second auto-broadcast toggle.
- **Attendance & Leave**: Shift punch history, regularization request modal, and Leave Application + history.

---

## 💻 Running the App

```bash
# 1. Install dependencies
npm install

# 2. Start Expo development server (clearing cache)
npx expo start -c
```

- Press **`a`** to launch in Android Emulator, or scan the QR code with **Expo Go**.
- Backend connection targets `http://10.0.2.2:5167/api/` by default (with automatic offline mock fallback if the local `.NET 8` API is stopped).
