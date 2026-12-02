import apiClient, { API_BASE_URL, unwrapApiData } from '../../../services/api';

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), raw: response.data };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

export function resolveStudentPhotoUrl(photoPath) {
  if (!photoPath) return '';
  const clean = String(photoPath).trim().replace(/\\/g, '/');
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:') || clean.startsWith('blob:')) {
    return clean;
  }
  const origin = String(API_BASE_URL || 'http://10.0.2.2:5167/api/').replace(/\/api\/?$/i, '');
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return `${origin}${normalized}`;
}

export const parentApi = {
  // Children & Student Details
  getMyChildren: () =>
    liveRequest(() => apiClient.get('v1/students/my-children')),

  getStudentById: (studentId) =>
    liveRequest(() => apiClient.get(`v1/students/${encodeURIComponent(studentId)}`)),

  // Academic Lookups & Calendar
  getAcademicYears: () =>
    liveRequest(() => apiClient.get('v1/academic-years')),

  getHolidays: (params = {}) =>
    liveRequest(() => apiClient.get('v1/holidays', { params: { page: 1, pageSize: 100, ...params } })),

  getNotices: () =>
    liveRequest(() => apiClient.get('v1/dashboard/notices')),

  getAcademicCalendar: () =>
    liveRequest(() => apiClient.get('v1/academic-calendar')),

  // Attendance
  getAttendanceOverview: (studentId, academicYearId) =>
    liveRequest(() =>
      apiClient.get(`v1/attendance/student/${encodeURIComponent(studentId)}/yearly-overview`, {
        params: academicYearId ? { academicYearId } : {},
      })
    ),

  getSubjectAttendance: (studentId) =>
    liveRequest(() => apiClient.get(`v1/attendance/student/${encodeURIComponent(studentId)}/subjects`)),

  getDailyAttendanceLogs: (studentId, { month = 0, year } = {}) =>
    liveRequest(() =>
      apiClient.get(`v1/attendance/student/${encodeURIComponent(studentId)}/daily-logs`, {
        params: {
          month: month === 'all' ? 0 : Number(month || 0),
          year: Number(year || new Date().getFullYear()),
        },
      })
    ),

  // Academics, Curriculum, Results & Marks Memo
  getSubjectsByGroup: (groupId) =>
    liveRequest(() => apiClient.get(`v1/subjects/group/${encodeURIComponent(groupId)}`)),

  getStudentResults: (studentId) =>
    liveRequest(() =>
      apiClient.get('v1/students/me/results', {
        params: { studentId },
      })
    ),

  getStudentMarks: (studentId) =>
    liveRequest(() => apiClient.get(`v1/marks/student/${encodeURIComponent(studentId)}`)),

  getStudentResultMemo: (examinationId, studentId) =>
    liveRequest(() =>
      apiClient.get(`v1/students/me/results/${encodeURIComponent(examinationId)}/memo`, {
        params: { studentId },
      })
    ),

  // Examinations & Schedules
  getExaminations: (campusId, groupId) =>
    liveRequest(() =>
      apiClient.get('v1/examinations', {
        params: {
          CampusId: campusId || undefined,
          GroupId: groupId || undefined,
        },
      })
    ),

  getUpcomingExaminations: () =>
    liveRequest(() => apiClient.get('v1/dashboard/upcoming-examinations')),

  getExaminationSchedules: (examinationId) =>
    liveRequest(() =>
      apiClient.get(`v1/examinations/${encodeURIComponent(examinationId)}/schedules`)
    ),

  // Timetable
  getStudentTimetable: (studentId) =>
    liveRequest(() => apiClient.get(`v1/timetable/student/${encodeURIComponent(studentId)}`)),

  getSectionTimetable: (sectionId) =>
    liveRequest(() => apiClient.get(`v1/timetable/section/${encodeURIComponent(sectionId)}`)),

  // Fees & Omnichannel Payment Gateway
  getStudentFeeDetails: async (studentId) => {
    try {
      return await liveRequest(() =>
        apiClient.get(`v1/fees/students/${encodeURIComponent(studentId)}/fee-details`)
      );
    } catch {
      return liveRequest(() =>
        apiClient.get(`v1/fees/students/${encodeURIComponent(studentId)}/fee-ledger`)
      );
    }
  },

  createPaymentOrder: (payload) =>
    liveRequest(() => apiClient.post('v1/fee-payments/gateway/create-order', payload)),

  verifyPayment: (payload) =>
    liveRequest(() => apiClient.post('v1/fee-payments/gateway/verify', payload)),

  getPaymentStatus: (feePaymentId) =>
    liveRequest(() =>
      apiClient.get(`v1/fee-payments/gateway/payments/${encodeURIComponent(feePaymentId)}/status`)
    ),

  submitUtrVerification: (payload, attachment) => {
    if (attachment && attachment.uri) {
      const form = new FormData();
      Object.entries(payload || {}).forEach(([k, v]) => {
        if (v === undefined || v === null) return;
        if (Array.isArray(v)) v.forEach((item) => form.append(k, String(item)));
        else form.append(k, String(v));
      });
      form.append('attachment', {
        uri: attachment.uri,
        name: attachment.name || 'payment_proof.jpg',
        type: attachment.type || 'image/jpeg',
      });
      return liveRequest(() =>
        apiClient.post('v1/fee-payments/gateway/submit-utr', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        })
      );
    }
    return liveRequest(() => apiClient.post('v1/fee-payments/gateway/submit-utr', payload));
  },

  // Documents & Certificates
  getStudentCertificates: (searchTerm) =>
    liveRequest(() =>
      apiClient.get('v1/certificates', {
        params: searchTerm ? { search: String(searchTerm).trim() } : {},
      })
    ),

  getActiveCertificateTemplates: () =>
    liveRequest(() => apiClient.get('v1/certificates/active-templates')),

  requestStudentCertificate: (payload) =>
    liveRequest(() => apiClient.post('v1/certificates/student-request', payload)),

  getCertificatePreview: (certificateId) =>
    liveRequest(() =>
      apiClient.get(`v1/certificates/${encodeURIComponent(certificateId)}/preview`)
    ),

  getCertificateDownloadUrl: (certificateId) =>
    `${String(API_BASE_URL || 'http://10.0.2.2:5167/api/').replace(/\/?$/, '/')}v1/certificates/download/${encodeURIComponent(certificateId)}`,

  // Faculty / Staff Directory & Notifications & Settings
  getStaffDirectory: () =>
    liveRequest(() => apiClient.get('v1/staff/dropdown')),

  getNotifications: () =>
    liveRequest(() => apiClient.get('v1/super-admin/notifications')),

  markNotificationRead: (id) =>
    liveRequest(() =>
      apiClient.post(`v1/super-admin/notifications/${encodeURIComponent(id)}/read`)
    ),

  getUserPreferences: () =>
    liveRequest(() => apiClient.get('v1/user-preferences')),

  saveUserPreferences: (payload) =>
    liveRequest(() => apiClient.post('v1/user-preferences', payload)),

  changeParentPassword: ({ oldPassword, newPassword, confirmPassword }) =>
    liveRequest(() =>
      apiClient.post('v1/students/parent/change-password', {
        oldPassword,
        newPassword,
        confirmPassword,
      })
    ),
};
