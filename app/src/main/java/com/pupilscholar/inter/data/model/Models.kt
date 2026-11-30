package com.pupilscholar.inter.data.model

enum class UserRole {
    STUDENT,
    FACULTY,
    ADMIN
}

data class User(
    val id: String,
    val username: String,
    val fullName: String,
    val role: UserRole,
    val email: String,
    val token: String? = null
)

data class LoginRequest(
    val rollOrUserId: String,
    val password: String,
    val role: UserRole
)

data class LoginResponse(
    val success: Boolean,
    val message: String?,
    val user: User?,
    val token: String?
)

data class StudentProfile(
    val studentId: String,
    val rollNumber: String,
    val fullName: String,
    val groupStream: String, // e.g. MPC, BiPC, CEC, MEC
    val academicYear: String, // 1st Year / 2nd Year Inter
    val section: String,
    val phone: String,
    val attendancePercentage: Double
)

data class AttendanceRecord(
    val date: String,
    val status: String, // "PRESENT", "ABSENT", "HOLIDAY"
    val subjectName: String? = null
)

data class AttendanceSummary(
    val totalClasses: Int,
    val attendedClasses: Int,
    val percentage: Double
)

data class TimetableSlot(
    val period: Int,
    val time: String,
    val subjectName: String,
    val facultyName: String,
    val roomNumber: String
)

data class ExamResult(
    val subjectName: String,
    val marksObtained: Int,
    val maxMarks: Int,
    val grade: String
)

data class Notice(
    val id: String,
    val title: String,
    val content: String,
    val date: String,
    val category: String, // "Academic", "Urgent", "Exam", "Holiday"
    val attachmentUrl: String? = null
)

data class FeeStatus(
    val totalFee: Double,
    val paidAmount: Double,
    val pendingAmount: Double,
    val dueDate: String
)
