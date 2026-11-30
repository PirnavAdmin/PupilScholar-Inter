# PupilScholar-Inter (CMS Android App)

PupilScholar-Inter is a modern College / Student Management System (CMS) mobile application built with **Native Android (Kotlin & Jetpack Compose)**. It provides a comprehensive portal for students, faculty, and administrators to track attendance, manage academic schedules, view examination results, receive circulars, and monitor fee payments.

---

## 📱 Features

- **Multi-Role Authentication**: Secure login tailored for Students, Faculty, and Administrators.
- **Attendance Management**:
  - Faculty: Rapid digital roll call with bulk-mark actions.
  - Student: Monthly visual attendance calendar with threshold warnings.
- **Academic Timetable**: Daily schedule, period-wise subject info, and room allocations.
- **Exams & Report Cards**: Internal assessment scores, semester results, and GPA/percentage tracking.
- **Notices & Circulars**: Push announcements and college events categorized by priority.
- **Fee Records**: Detailed summary of tuition, lab, exam dues, and payment history.

---

## 🛠 Tech Stack

- **Language**: Kotlin
- **UI Toolkit**: Jetpack Compose (Material 3)
- **Architecture**: MVVM (Model-View-ViewModel) + Clean Architecture
- **Dependency Injection**: Hilt / Koin
- **Networking**: Retrofit 2 + OkHttp3 + Kotlinx Serialization
- **Local Storage**: Room Database + Jetpack DataStore
- **Backend API**: Connected to PupilScholar / CMS-Inter REST API

---

## 🚀 Getting Started

### Prerequisites
- Android Studio Ladybug / Meerkat (or newer)
- JDK 17 or higher
- Android SDK (API Level 26 to 35)

### Setup & Run
1. Clone the repository:
   ```bash
   git clone https://github.com/PirnavAdmin/PupilScholar-Inter.git
   ```
2. Open the project in Android Studio.
3. Sync Gradle and build the project:
   ```bash
   ./gradlew build
   ```
4. Connect an Android device or start an emulator, then click **Run** (`Shift + F10`).

---

## 📂 Project Architecture

```
app/
├── src/
│   ├── main/
│   │   ├── java/com/pupilscholar/inter/
│   │   │   ├── data/           # Repositories, API interfaces, DataSources, DTOs
│   │   │   ├── domain/         # Use cases, domain models, business logic
│   │   │   ├── ui/             # Jetpack Compose screens, ViewModels, Theme
│   │   │   │   ├── auth/       # Login, Forgot Password
│   │   │   │   ├── dashboard/  # Role-based dashboard views
│   │   │   │   ├── attendance/ # Attendance tracking & marking
│   │   │   │   ├── timetable/  # Class timetable
│   │   │   │   ├── exams/      # Exam schedules & results
│   │   │   │   ├── notices/    # Announcements & circulars
│   │   │   │   └── theme/      # Material 3 colors, typography, shapes
│   │   │   └── MainActivity.kt
│   │   └── AndroidManifest.xml
│   └── res/
└── build.gradle.kts
```

---

## 📄 License
This project is licensed under the MIT License.
