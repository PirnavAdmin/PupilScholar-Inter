package com.pupilscholar.inter.data.api

import com.pupilscholar.inter.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface ApiService {

    @POST("api/auth/login")
    suspend fun login(@Body request: LoginRequest): Response<LoginResponse>

    @GET("api/student/{id}/profile")
    suspend fun getStudentProfile(@Path("id") studentId: String): Response<StudentProfile>

    @GET("api/student/{id}/attendance")
    suspend fun getAttendanceSummary(@Path("id") studentId: String): Response<AttendanceSummary>

    @GET("api/student/{id}/timetable")
    suspend fun getTodayTimetable(@Path("id") studentId: String): Response<List<TimetableSlot>>

    @GET("api/student/{id}/exams")
    suspend fun getExamResults(@Path("id") studentId: String): Response<List<ExamResult>>

    @GET("api/student/{id}/fees")
    suspend fun getFeeStatus(@Path("id") studentId: String): Response<FeeStatus>

    @GET("api/notices")
    suspend fun getNotices(): Response<List<Notice>>

    @POST("api/faculty/attendance/mark")
    suspend fun markAttendance(
        @Query("classId") classId: String,
        @Query("date") date: String,
        @Body attendanceList: Map<String, Boolean>
    ): Response<Map<String, String>>
}
