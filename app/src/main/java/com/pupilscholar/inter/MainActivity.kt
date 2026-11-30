package com.pupilscholar.inter

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.pupilscholar.inter.data.model.UserRole
import com.pupilscholar.inter.ui.auth.LoginScreen
import com.pupilscholar.inter.ui.dashboard.FacultyDashboardScreen
import com.pupilscholar.inter.ui.dashboard.StudentDashboardScreen
import com.pupilscholar.inter.ui.navigation.Screen
import com.pupilscholar.inter.ui.theme.PupilScholarInterTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            PupilScholarInterTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    val navController = rememberNavController()

                    NavHost(
                        navController = navController,
                        startDestination = Screen.Login.route
                    ) {
                        composable(Screen.Login.route) {
                            LoginScreen(
                                onLoginSuccess = { role, id ->
                                    when (role) {
                                        UserRole.STUDENT -> {
                                            navController.navigate(Screen.StudentDashboard.createRoute(id)) {
                                                popUpTo(Screen.Login.route) { inclusive = true }
                                            }
                                        }
                                        UserRole.FACULTY, UserRole.ADMIN -> {
                                            navController.navigate(Screen.FacultyDashboard.createRoute(id)) {
                                                popUpTo(Screen.Login.route) { inclusive = true }
                                            }
                                        }
                                    }
                                }
                            )
                        }

                        composable(
                            route = Screen.StudentDashboard.route,
                            arguments = listOf(navArgument("studentId") { type = NavType.StringType })
                        ) { backStackEntry ->
                            val studentId = backStackEntry.arguments?.getString("studentId") ?: "STUDENT"
                            StudentDashboardScreen(
                                studentId = studentId,
                                onNavigateToTimetable = { /* Navigate to Timetable screen */ },
                                onNavigateToExams = { /* Navigate to Exams screen */ },
                                onNavigateToFees = { /* Navigate to Fees screen */ },
                                onNavigateToNotices = { /* Navigate to Notices screen */ },
                                onLogout = {
                                    navController.navigate(Screen.Login.route) {
                                        popUpTo(0) { inclusive = true }
                                    }
                                }
                            )
                        }

                        composable(
                            route = Screen.FacultyDashboard.route,
                            arguments = listOf(navArgument("facultyId") { type = NavType.StringType })
                        ) { backStackEntry ->
                            val facultyId = backStackEntry.arguments?.getString("facultyId") ?: "FACULTY"
                            FacultyDashboardScreen(
                                facultyId = facultyId,
                                onLogout = {
                                    navController.navigate(Screen.Login.route) {
                                        popUpTo(0) { inclusive = true }
                                    }
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}
