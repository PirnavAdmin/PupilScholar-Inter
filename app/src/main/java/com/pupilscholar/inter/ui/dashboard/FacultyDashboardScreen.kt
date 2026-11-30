package com.pupilscholar.inter.ui.dashboard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pupilscholar.inter.ui.theme.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FacultyDashboardScreen(
    facultyId: String,
    onLogout: () -> Unit
) {
    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = "PupilScholar-Inter",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                        Text(
                            text = "Faculty Management Portal",
                            style = MaterialTheme.typography.labelSmall,
                            color = Color.White.copy(alpha = 0.8f)
                        )
                    }
                },
                actions = {
                    IconButton(onClick = onLogout) {
                        Icon(
                            imageVector = Icons.Default.Logout,
                            contentDescription = "Logout",
                            tint = Color.White
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = NavyPrimary)
            )
        }
    ) { paddingValues ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Faculty Profile
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = NavyPrimaryContainer)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(56.dp)
                                .clip(CircleShape)
                                .background(NavyPrimary),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = Icons.Default.School,
                                contentDescription = "Faculty Avatar",
                                tint = Color.White,
                                modifier = Modifier.size(32.dp)
                            )
                        }

                        Spacer(modifier = Modifier.width(16.dp))

                        Column {
                            Text(
                                text = "Faculty Member",
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                                color = NavyOnPrimaryContainer
                            )
                            Text(
                                text = "Dept of Mathematics | ID: $facultyId",
                                style = MaterialTheme.typography.bodyMedium,
                                color = NavyOnPrimaryContainer.copy(alpha = 0.8f)
                            )
                        }
                    }
                }
            }

            // Quick Actions
            item {
                Text(
                    text = "Faculty Tools",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ModuleItem(
                        title = "Mark Roll Call",
                        subtitle = "Daily Attendance",
                        icon = Icons.Default.CheckCircle,
                        color = SuccessGreen,
                        modifier = Modifier.weight(1f),
                        onClick = { /* Open Attendance Sheet */ }
                    )
                    ModuleItem(
                        title = "Enter Marks",
                        subtitle = "Internal Tests",
                        icon = Icons.Default.EditNote,
                        color = AccentAmber,
                        modifier = Modifier.weight(1f),
                        onClick = { /* Open Marks Entry */ }
                    )
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    ModuleItem(
                        title = "Class Schedule",
                        subtitle = "My Timetable",
                        icon = Icons.Default.AccessTime,
                        color = BlueSecondary,
                        modifier = Modifier.weight(1f),
                        onClick = { /* Open Timetable */ }
                    )
                    ModuleItem(
                        title = "Send Circular",
                        subtitle = "Post Notice",
                        icon = Icons.Default.Campaign,
                        color = NavyPrimary,
                        modifier = Modifier.weight(1f),
                        onClick = { /* Open Notice Dialog */ }
                    )
                }
            }

            // Assigned Classes for Today
            item {
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = "Today's Assigned Classes",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
            }

            item {
                FacultyClassCard(
                    time = "09:00 - 10:00 AM",
                    className = "Inter 2nd Year - MPC (Sec A)",
                    subject = "Mathematics 2A",
                    status = "Attendance Marked"
                )
            }

            item {
                FacultyClassCard(
                    time = "11:15 - 12:15 PM",
                    className = "Inter 1st Year - MPC (Sec B)",
                    subject = "Mathematics 1A",
                    status = "Pending Roll Call"
                )
            }
        }
    }
}

@Composable
fun FacultyClassCard(time: String, className: String, subject: String, status: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(text = time, style = MaterialTheme.typography.labelSmall, color = TextSecondary)
                Text(text = className, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Text(text = subject, style = MaterialTheme.typography.bodySmall, color = NavyPrimary)
            }
            Surface(
                shape = RoundedCornerShape(6.dp),
                color = if (status.contains("Marked")) SuccessGreen.copy(alpha = 0.15f) else AccentAmber.copy(alpha = 0.15f)
            ) {
                Text(
                    text = status,
                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                    color = if (status.contains("Marked")) SuccessGreen else AccentAmber,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }
    }
}
