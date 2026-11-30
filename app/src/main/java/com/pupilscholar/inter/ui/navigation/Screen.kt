package com.pupilscholar.inter.ui.navigation

sealed class Screen(val route: String) {
    object Login : Screen("login")
    object StudentDashboard : Screen("student_dashboard/{studentId}") {
        fun createRoute(studentId: String) = "student_dashboard/$studentId"
    }
    object FacultyDashboard : Screen("faculty_dashboard/{facultyId}") {
        fun createRoute(facultyId: String) = "faculty_dashboard/$facultyId"
    }
    object AttendanceDetail : Screen("attendance_detail")
    object TimetableDetail : Screen("timetable_detail")
    object ExamsDetail : Screen("exams_detail")
    object FeesDetail : Screen("fees_detail")
    object NoticesDetail : Screen("notices_detail")
}
