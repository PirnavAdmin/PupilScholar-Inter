# PupilScholar-Inter (React Native Mobile App)

PupilScholar-Inter is a modern College & Intermediate Student Management System (CMS) mobile application built with **React Native & Expo** using **Feature-Based Architecture**.

---

## 🏗 Feature-Based Architecture

The codebase organizes logic around business domains rather than file types:

```
src/
├── components/          # Reusable shared UI elements
│   ├── Card.jsx         # Flexible card (elevated, outlined, flat)
│   ├── Button.jsx       # Reusable button (primary, secondary, success #28a745, outline, danger)
│   ├── Input.jsx        # TextInput with focus states, password visibility toggle & error feedback
│   └── Badge.jsx        # Status pill indicators (success, warning, info, danger)
├── features/            # Feature modules isolated by domain
│   ├── auth/            # Authentication & Login with role selector (Student/Faculty/Admin)
│   │   └── screens/LoginScreen.jsx
│   ├── home/            # Dashboard hero, quick cards, today's schedule preview
│   │   └── screens/HomeScreen.jsx
│   ├── attendance/      # Attendance gauge and subject-wise breakdown
│   │   └── screens/AttendanceScreen.jsx
│   ├── timetable/       # Class timetable with day-of-week switcher
│   │   └── screens/TimetableScreen.jsx
│   ├── exams/           # Internal marks, grades, and college rankings
│   │   └── screens/ExamsScreen.jsx
│   ├── fees/            # Fee ledger, balance status, and receipt history
│   │   └── screens/FeesScreen.jsx
│   ├── notices/         # Campus circulars & alerts (Academic, Events, Urgent)
│   │   └── screens/NoticesScreen.jsx
│   └── profile/         # Student particulars, guardian info, and sign out
│       └── screens/ProfileScreen.jsx
├── navigation/          # Unified navigation layer
│   ├── AppNavigator.jsx       # Single root NavigationContainer
│   ├── StackNavigator.jsx     # Root stack (Login <-> Main App)
│   ├── DrawerNavigator.jsx    # Side drawer for all college modules
│   └── BottomTabNavigator.jsx # Bottom tabs (Home, Attendance, Timetable, Profile) with #28a745
├── services/            # API & local storage layer
│   ├── api.js           # Axios instance with interceptors (JWT header attachment & 401 handling)
│   └── storage.js       # AsyncStorage helpers for JWT tokens and user profile
├── context/
│   └── AuthContext.js   # Global auth state provider (user, token, login, logout)
└── utils/
    └── theme.js         # Design tokens: colors (including web team #28a745), typography, spacing
```

---

## 🚀 4-Step Implementation Roadmap

1. **Cards & Buttons**:
   - `Card.jsx` with customizable elevation, variants, and touch feedback.
   - `Button.jsx` supporting variants (`#28a745` success green, navy primary, outline), loading indicators, and icons.
   - `Badge.jsx` for status markers (Present, Absent, Paid, Pending).

2. **TextInput Fields & Forms**:
   - `Input.jsx` with live validation, password toggle, leading icons, and active border feedback.
   - `LoginScreen.jsx` supporting Student, Faculty, and Admin roles.

3. **Unified Navigation (Stack + Drawer + Bottom Tab)**:
   - **Zero Nested NavigationContainer Warnings**: Single container in `AppNavigator.jsx`.
   - **Zero Nested Header Conflicts**: Stack sets `headerShown: false` for the Drawer, allowing a clean, unified top bar.
   - Bottom Tab active icons styled with the web team's green `#28a745`.

4. **API Integration (Axios, GET, POST, PUT, JWT)**:
   - Configured Axios client pointing to `CMS-Inter` backend API (port `5167`).
   - Request interceptors automatically inject `Authorization: Bearer <token>`.
   - Complete endpoints for Auth (`POST`), Attendance (`GET`/`POST`), Timetable (`GET`), Exams (`GET`/`PUT`), Fees (`GET`), and Notices (`GET`).

---

## 💻 Running the App

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Expo Development Server
```bash
npx expo start -c
```

### 3. Open on Device or Emulator
- **Android Emulator**: Press `a` in the terminal.
- **Physical Device**: Scan the QR code using the **Expo Go** app on your phone.
