import apiClient, { unwrapApiData } from '../../../services/api';

// Stateful mock data aligned with CMS-Inter Exam Cell Portal (localhost:5173/exam-cell-dashboard)
const mockExamCellState = {
  contextLabel: 'Main Campus (HQ) • BIEAP • 2026-2027',
  exams: [
    { id: 'EX-301', name: 'Annual Examination - 2nd Year (MPC)', academicLevel: 'Intermediate 2nd Year', group: 'MPC', startDate: '01 Mar 2027', endDate: '15 Mar 2027', status: 'Scheduled' },
    { id: 'EX-302', name: 'Annual Examination - 2nd Year (BIPC)', academicLevel: 'Intermediate 2nd Year', group: 'BiPC', startDate: '01 Mar 2027', endDate: '15 Mar 2027', status: 'Scheduled' },
    { id: 'EX-303', name: 'Annual Examination - 2nd Year (CEC)', academicLevel: 'Intermediate 2nd Year', group: 'CEC', startDate: '01 Mar 2027', endDate: '15 Mar 2027', status: 'Scheduled' },
    { id: 'EX-304', name: 'Annual Examination - 2nd Year (MBIPC)', academicLevel: 'Intermediate 2nd Year', group: 'MBiPC', startDate: '01 Mar 2027', endDate: '15 Mar 2027', status: 'Scheduled' },
    { id: 'EX-305', name: 'regular_BIPC_exam', academicLevel: 'Intermediate 1st Year', group: 'BiPC', startDate: '01 Feb 2027', endDate: '06 Feb 2027', status: 'Scheduled' },
  ],
  halls: [
    { id: 'H-101', hallName: 'Exam Hall A-101', capacity: 40, allocated: 38, examName: 'Annual Examination - 2nd Year (MPC)', status: 'Allocated' },
    { id: 'H-102', hallName: 'Exam Hall B-204', capacity: 35, allocated: 32, examName: 'Annual Examination - 2nd Year (BIPC)', status: 'Allocated' },
    { id: 'H-103', hallName: 'Seminar Hall C-1', capacity: 60, allocated: 0, examName: 'Unassigned', status: 'Available' },
  ],
  duties: [
    { id: 'D-1', facultyName: 'Dr. Anitha Rao', hallName: 'Exam Hall A-101', date: '01 Mar 2027', shift: '09:30 AM - 12:30 PM', status: 'Assigned' },
    { id: 'D-2', facultyName: 'Prof. K. Sudhakar', hallName: 'Exam Hall B-204', date: '01 Mar 2027', shift: '09:30 AM - 12:30 PM', status: 'Assigned' },
  ],
  evaluations: [
    { id: 'EV-1', examName: 'mains_unit_test', subject: 'Chemistry - I', section: 'REG-1', faculty: 'Mrs. S. Madhavi', status: 'SUBMITTED' },
    { id: 'EV-2', examName: 'mains_unit_test', subject: 'Physics - I', section: 'REG-1', faculty: 'Prof. K. Ravi', status: 'SUBMITTED' },
    { id: 'EV-3', examName: 'mains_unit_test', subject: 'Mathematics - IB', section: 'REG-1', faculty: 'Mr. V. Prasad', status: 'PENDING' },
    { id: 'EV-4', examName: 'mains_unit_test', subject: 'Mathematics - IA', section: 'REG-1', faculty: 'Dr. Anitha Rao', status: 'VERIFIED' },
    { id: 'EV-5', examName: 'MPC-Quaterly exam', subject: 'Chemistry - I', section: 'REG-1', faculty: 'Mrs. S. Madhavi', status: 'SUBMITTED' },
  ],
  results: [
    { id: 'RES-1', examName: 'mains_unit_test (MPC REG-1)', passRate: '92.4%', readiness: 'READY', status: 'Ready for Publication', topRanker: 'niharika (96.2%)' },
    { id: 'RES-2', examName: 'MPC-Quaterly exam', passRate: '89.1%', readiness: 'READY', status: 'Published', topRanker: 'Nikhitha D (94.8%)' },
    { id: 'RES-3', examName: 'BiPC Unit Test I', passRate: '--', readiness: 'PENDING_MARKS', status: 'Awaiting Marks', topRanker: '--' },
  ],
  studentAttendance: {
    totalStudents: 480,
    markedCount: 0,
    present: 0,
    absent: 0,
    halfDay: 0,
    percentage: 0,
  },
  myAttendanceToday: {
    checkedIn: false,
    checkInTime: null,
    checkOutTime: null,
    shift: '09:00 AM - 05:00 PM',
    status: 'Not Checked In',
  },
  myAttendanceHistory: [
    { id: 'EC-A1', date: '01 Dec 2026', checkIn: '--', checkOut: '--', status: 'NOT_MARKED' },
    { id: 'EC-A2', date: '30 Nov 2026', checkIn: '08:55 AM', checkOut: '05:05 PM', status: 'PRESENT' },
    { id: 'EC-A3', date: '29 Nov 2026', checkIn: '08:58 AM', checkOut: '05:10 PM', status: 'PRESENT' },
  ],
  certificates: [
    { id: 'CERT-1', studentName: 'Sahithi R', rollNo: '24021011', certificateType: 'Transfer Certificate', requestedDate: '04 Nov 2026', status: 'REQUESTED' },
    { id: 'CERT-2', studentName: 'Sahithi R', rollNo: '24021011', certificateType: 'Bonafide', requestedDate: '04 Nov 2026', status: 'REQUESTED' },
    { id: 'CERT-3', studentName: 'Ponnapula Naveen', rollNo: '24021001', certificateType: 'Study Certificate', requestedDate: '29 Nov 2026', status: 'APPROVED' },
    { id: 'CERT-4', studentName: 'K. Meghana', rollNo: '24021027', certificateType: 'Conduct Certificate', requestedDate: '25 Nov 2026', status: 'ISSUED' },
  ],
  promotions: [
    { id: 'PR-1', studentName: 'niharika', rollNo: '2', currentClass: 'Inter 1st Year (MPC)', targetClass: 'Inter 2nd Year (MPC)', percentage: 86.4, eligible: true, status: 'ELIGIBLE' },
    { id: 'PR-2', studentName: 'A. Sai Kiran', rollNo: '14', currentClass: 'Inter 1st Year (MPC)', targetClass: 'Inter 2nd Year (MPC)', percentage: 81.0, eligible: true, status: 'ELIGIBLE' },
    { id: 'PR-3', studentName: 'R. Divya Sri', rollNo: '45', currentClass: 'Inter 1st Year (BiPC)', targetClass: 'Inter 2nd Year (BiPC)', percentage: 78.5, eligible: true, status: 'PROMOTED' },
  ],
  holidays: [
    { id: 'H1', title: 'Christmas Day', startDate: '2026-12-25', category: 'Public Holiday' },
    { id: 'H2', title: 'Sankranti Vacation', startDate: '2027-01-13', endDate: '2027-01-16', category: 'Festival Break' },
  ],
  reports: [
    { id: 'R1', title: 'Examination Schedule Summary', metric: '30 Active', subtitle: 'Scheduled across 1st & 2nd Year Inter streams' },
    { id: 'R2', title: 'Result Publication Readiness', metric: '9 Ready', subtitle: 'Overall pass rate tracking at 90.8%' },
    { id: 'R3', title: 'Certificate Issuance Count', metric: '4 Requested', subtitle: 'Transfer, Bonafide, Study & Conduct certificates' },
  ],
  settings: {
    emailNotifications: true,
    marksSubmissionAlerts: true,
    certificateRequestAlerts: true,
  },
};

async function withFallback(requestFn, fallbackFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), isMock: false };
  } catch (error) {
    if (!error.response) {
      return { data: fallbackFn(), isMock: true };
    }
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

export const examCellApi = {
  getDashboard: () =>
    withFallback(
      () => apiClient.get('v1/results/dashboard'),
      () => ({
        contextLabel: mockExamCellState.contextLabel,
        upcomingExamsCount: 30,
        marksPendingCount: 15,
        resultsReadyCount: 9,
        pendingCertificatesCount: mockExamCellState.certificates.filter((c) => c.status === 'REQUESTED').length,
        promotionEligibleCount: 51,
        studentAttendance: mockExamCellState.studentAttendance,
        upcomingExams: mockExamCellState.exams,
        marksProgress: mockExamCellState.evaluations,
        pendingCertificates: mockExamCellState.certificates.filter((c) => c.status === 'REQUESTED'),
      })
    ),

  // Examinations, Halls & Duties
  getExaminations: () =>
    withFallback(
      () => apiClient.get('v1/examinations'),
      () => [...mockExamCellState.exams]
    ),

  createExamination: (payload) =>
    withFallback(
      () => apiClient.post('v1/examinations', payload),
      () => {
        const exam = { id: `EX-${Date.now()}`, status: 'Scheduled', ...payload };
        mockExamCellState.exams.unshift(exam);
        return exam;
      }
    ),

  getAvailableHalls: () =>
    withFallback(
      () => apiClient.get('v1/examinations/available-halls'),
      () => [...mockExamCellState.halls]
    ),

  getInvigilationDuties: () =>
    withFallback(
      () => apiClient.get('v1/examinations/duties'),
      () => [...mockExamCellState.duties]
    ),

  // Marks Entry & Verification
  getEvaluations: () =>
    withFallback(
      () => apiClient.post('v1/evaluations/search', { pageNumber: 1, pageSize: 100 }),
      () => [...mockExamCellState.evaluations]
    ),

  verifyEvaluation: (evalId) =>
    withFallback(
      () => apiClient.post(`v1/evaluations/${encodeURIComponent(evalId)}/verify`),
      () => {
        mockExamCellState.evaluations = mockExamCellState.evaluations.map((e) =>
          e.id === evalId ? { ...e, status: 'VERIFIED' } : e
        );
        return { id: evalId, status: 'VERIFIED' };
      }
    ),

  approveEvaluation: (evalId) =>
    withFallback(
      () => apiClient.post(`v1/evaluations/${encodeURIComponent(evalId)}/approve`),
      () => {
        mockExamCellState.evaluations = mockExamCellState.evaluations.map((e) =>
          e.id === evalId ? { ...e, status: 'APPROVED' } : e
        );
        return { id: evalId, status: 'APPROVED' };
      }
    ),

  verifyAllEvaluations: () =>
    withFallback(
      () => apiClient.post('v1/evaluations/verify-all'),
      () => {
        mockExamCellState.evaluations = mockExamCellState.evaluations.map((e) =>
          e.status === 'SUBMITTED' ? { ...e, status: 'VERIFIED' } : e
        );
        return { success: true };
      }
    ),

  // Results
  getResults: () =>
    withFallback(
      () => apiClient.get('v1/results/readiness'),
      () => [...mockExamCellState.results]
    ),

  publishResult: (examId) =>
    withFallback(
      () => apiClient.post('v1/results/publish', { examinationId: examId }),
      () => {
        mockExamCellState.results = mockExamCellState.results.map((r) =>
          r.id === examId ? { ...r, status: 'Published' } : r
        );
        return { success: true };
      }
    ),

  // Student Attendance & My Attendance
  getStudentAttendanceOverview: () =>
    withFallback(
      () => apiClient.get('v1/attendance/admin/students'),
      () => ({ ...mockExamCellState.studentAttendance })
    ),

  getMyAttendanceToday: () =>
    withFallback(
      () => apiClient.get('v1/staff-attendance/my-today'),
      () => ({ ...mockExamCellState.myAttendanceToday })
    ),

  punchIn: () =>
    withFallback(
      () => apiClient.post('v1/staff-attendance/punch-in', {}),
      () => {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        mockExamCellState.myAttendanceToday = {
          ...mockExamCellState.myAttendanceToday,
          checkedIn: true,
          checkInTime: now,
          status: 'Checked In',
        };
        return { ...mockExamCellState.myAttendanceToday };
      }
    ),

  punchOut: () =>
    withFallback(
      () => apiClient.post('v1/staff-attendance/punch-out', {}),
      () => {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        mockExamCellState.myAttendanceToday = {
          ...mockExamCellState.myAttendanceToday,
          checkedIn: false,
          checkOutTime: now,
          status: 'Completed',
        };
        return { ...mockExamCellState.myAttendanceToday };
      }
    ),

  getMyAttendanceHistory: () =>
    withFallback(
      () => apiClient.get('v1/staff-attendance/my-history'),
      () => [...mockExamCellState.myAttendanceHistory]
    ),

  // Certificates
  getCertificates: () =>
    withFallback(
      () => apiClient.get('certificates'),
      () => [...mockExamCellState.certificates]
    ),

  approveCertificate: (id) =>
    withFallback(
      () => apiClient.post(`certificates/${encodeURIComponent(id)}/approve`),
      () => {
        mockExamCellState.certificates = mockExamCellState.certificates.map((c) =>
          c.id === id ? { ...c, status: 'APPROVED' } : c
        );
        return { id, status: 'APPROVED' };
      }
    ),

  issueCertificate: (id) =>
    withFallback(
      () => apiClient.post(`certificates/${encodeURIComponent(id)}/issue`),
      () => {
        mockExamCellState.certificates = mockExamCellState.certificates.map((c) =>
          c.id === id ? { ...c, status: 'ISSUED' } : c
        );
        return { id, status: 'ISSUED' };
      }
    ),

  // Promotions
  getEligiblePromotions: () =>
    withFallback(
      () => apiClient.get('v1/promotions/eligible'),
      () => [...mockExamCellState.promotions]
    ),

  promoteStudent: (id) =>
    withFallback(
      () => apiClient.post('v1/promotions', { studentIds: [id] }),
      () => {
        mockExamCellState.promotions = mockExamCellState.promotions.map((p) =>
          p.id === id ? { ...p, status: 'PROMOTED' } : p
        );
        return { id, status: 'PROMOTED' };
      }
    ),

  // Holidays & Reports
  getHolidays: () =>
    withFallback(
      () => apiClient.get('v1/holidays'),
      () => [...mockExamCellState.holidays]
    ),

  getReports: () =>
    withFallback(
      () => apiClient.get('reports/examinations'),
      () => [...mockExamCellState.reports]
    ),

  // Settings
  getSettings: () =>
    withFallback(
      () => apiClient.get('v1/staff/settings'),
      () => ({ ...mockExamCellState.settings })
    ),

  updatePreferences: (payload) =>
    withFallback(
      () => apiClient.put('v1/staff/settings/preferences', payload),
      () => {
        mockExamCellState.settings = { ...mockExamCellState.settings, ...payload };
        return { ...mockExamCellState.settings };
      }
    ),

  changePassword: (payload) =>
    withFallback(
      () => apiClient.post('v1/staff/settings/change-password', payload),
      () => ({ success: true, message: 'Password updated successfully' })
    ),
};
