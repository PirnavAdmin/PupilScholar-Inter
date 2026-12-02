import apiClient, { unwrapApiData } from '../../../services/api';

export const PRINCIPAL_TEAL = '#0F766E';
export const PRINCIPAL_TEAL_DARK = '#115E59';
export const PRINCIPAL_TEAL_LIGHT = '#CCFBF1';

// Stateful mock data aligned with CMS-Inter Principal Dashboard (localhost:5173/principal-dashboard)
const mockPrincipalState = {
  campusName: 'Main Campus (HQ)',
  academicYear: '2026-2027',
  studentCount: 480,
  staffCount: 38,
  activeClasses: 14,
  admissionsToday: 3,
  upcomingExamCount: 19,
  passPercentage: 91.4,
  studentAttendance: {
    present: 446,
    absent: 24,
    leave: 10,
    total: 480,
    percentage: 92.9,
  },
  staffAttendance: {
    present: 35,
    absent: 1,
    late: 1,
    leave: 1,
    total: 38,
    percentage: 92.1,
  },
  classOverview: [
    { className: 'Inter 1st Year MPC REG-1', students: 60, present: 57, absent: 3, rate: 95 },
    { className: 'Inter 1st Year BiPC REG-1', students: 55, present: 51, absent: 4, rate: 93 },
    { className: 'Inter 2nd Year MPC REG-1', students: 62, present: 58, absent: 4, rate: 94 },
    { className: 'Inter 2nd Year CEC REG-1', students: 48, present: 43, absent: 5, rate: 90 },
  ],
  performanceStreams: [
    { label: 'MPC', current: 94.2 },
    { label: 'BiPC', current: 91.8 },
    { label: 'CEC', current: 87.5 },
  ],
  fees: {
    collected: 2450000,
    pending: 320000,
    collectionRate: 88.4,
  },
  exams: [
    { id: 'EX-1', subject: 'Annual Examination - 2nd Year (MPC)', date: '01 Mar 2027', time: '09:30 AM', classes: '2nd Year MPC', room: 'Hall A-101', students: 120 },
    { id: 'EX-2', subject: 'regular_BIPC_exam', date: '01 Feb 2027', time: '09:30 AM', classes: '1st Year BiPC', room: 'Hall B-204', students: 55 },
    { id: 'EX-3', subject: 'Winter Assessment - Mathematics IA', date: '30 Dec 2026', time: '09:30 AM', classes: '1st Year MPC', room: 'Hall A-101', students: 60 },
  ],
  activities: [
    { id: 'ACT-1', title: 'New Student Admission', description: 'Enrolled in Inter 1st Year MPC', time: '12m ago' },
    { id: 'ACT-2', title: 'Fee Payment Received', description: '₹35,000 collected via UPI', time: '45m ago' },
    { id: 'ACT-3', title: 'Marks Verification Completed', description: 'mains_unit_test Chemistry - I', time: '2h ago' },
  ],
  notices: [
    { id: 'N-1', title: 'Term I Parent-Teacher Meeting', description: 'PTM scheduled on 12 Dec 2026 for all 1st & 2nd Year sections.', targetAudience: 'Parents & Staff', priority: 'High', date: '02 Dec 2026' },
    { id: 'N-2', title: 'Winter Unit Test Invigilation Roster', description: 'Faculty duty allocations published in Exam Cell portal.', targetAudience: 'Teaching Staff', priority: 'Normal', date: '01 Dec 2026' },
  ],
  students: [
    { id: 'S-860', name: 'niharika', rollNo: '2', admissionNo: 'ADM-57', stream: 'Inter 1st Year (MPC)', status: 'Active' },
    { id: 'S-861', name: 'Nikhitha D', rollNo: '14', admissionNo: 'ADM-89', stream: 'Inter 2nd Year (MPC)', status: 'Active' },
    { id: 'S-862', name: 'Ponnapula Naveen', rollNo: '24021001', admissionNo: 'ADM-101', stream: 'Inter 2nd Year (MPC)', status: 'Active' },
  ],
  staff: [
    { id: 'ST-101', name: 'Dr. Anitha Rao', department: 'Mathematics', designation: 'Senior Lecturer', status: 'Active' },
    { id: 'ST-102', name: 'Prof. K. Ravi', department: 'Physics', designation: 'HOD Physics', status: 'Active' },
    { id: 'ST-103', name: 'Mrs. S. Madhavi', department: 'Chemistry', designation: 'Lecturer', status: 'Active' },
  ],
  staffLeaves: [
    { id: 'SL-1', staffName: 'Mr. V. Prasad', department: 'Mathematics', leaveType: 'Casual Leave', fromDate: '04 Dec 2026', toDate: '05 Dec 2026', reason: 'Family ceremony', status: 'PENDING' },
    { id: 'SL-2', staffName: 'Mrs. S. Madhavi', department: 'Chemistry', leaveType: 'Sick Leave', fromDate: '02 Dec 2026', toDate: '02 Dec 2026', reason: 'Fever & rest', status: 'PENDING' },
    { id: 'SL-3', staffName: 'Dr. Anitha Rao', department: 'Mathematics', leaveType: 'Earned Leave', fromDate: '25 Nov 2026', toDate: '26 Nov 2026', reason: 'Conference', status: 'APPROVED' },
  ],
  reports: [
    { id: 'PR-1', title: 'Student Attendance', meta: 'Daily campus overview', metric: '92.9%' },
    { id: 'PR-2', title: 'Academic Performance', meta: 'Published pass rate', metric: '91.4%' },
    { id: 'PR-3', title: 'Fee Collection', meta: 'Collection rate', metric: '88.4%' },
    { id: 'PR-4', title: 'Student Strength', meta: 'Active enrollment', metric: '480' },
  ],
  settings: {
    leaveApprovalAlerts: true,
    dailySummaryDigest: true,
    feeMilestoneAlerts: true,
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

export const principalApi = {
  getDashboard: () =>
    withFallback(
      () => apiClient.get('v1/dashboard/principal'),
      () => ({
        campusName: mockPrincipalState.campusName,
        academicYear: mockPrincipalState.academicYear,
        studentCount: mockPrincipalState.studentCount,
        staffCount: mockPrincipalState.staffCount,
        activeClasses: mockPrincipalState.activeClasses,
        admissionsToday: mockPrincipalState.admissionsToday,
        upcomingExamCount: mockPrincipalState.upcomingExamCount,
        passPercentage: mockPrincipalState.passPercentage,
        studentAttendance: mockPrincipalState.studentAttendance,
        staffAttendance: mockPrincipalState.staffAttendance,
        classOverview: mockPrincipalState.classOverview,
        performanceStreams: mockPrincipalState.performanceStreams,
        fees: mockPrincipalState.fees,
        exams: mockPrincipalState.exams,
        activities: mockPrincipalState.activities,
        notices: mockPrincipalState.notices,
      })
    ),

  getStudents: () =>
    withFallback(
      () => apiClient.get('v1/students', { params: { pageNumber: 1, pageSize: 50 } }),
      () => [...mockPrincipalState.students]
    ),

  getStaff: () =>
    withFallback(
      () => apiClient.get('v1/staff', { params: { pageNumber: 1, pageSize: 50 } }),
      () => [...mockPrincipalState.staff]
    ),

  getStaffLeaves: () =>
    withFallback(
      () => apiClient.get('v1/staff-attendance/leave'),
      () => [...mockPrincipalState.staffLeaves]
    ),

  actionStaffLeave: (leaveRequestId, action) =>
    withFallback(
      () => apiClient.post(`v1/staff-attendance/leave/${encodeURIComponent(leaveRequestId)}/action`, { action }),
      () => {
        mockPrincipalState.staffLeaves = mockPrincipalState.staffLeaves.map((l) =>
          l.id === leaveRequestId ? { ...l, status: action } : l
        );
        return { id: leaveRequestId, status: action };
      }
    ),

  getNotices: () =>
    withFallback(
      () => apiClient.get('v1/dashboard/notices'),
      () => [...mockPrincipalState.notices]
    ),

  createNotice: (payload) =>
    withFallback(
      () => apiClient.post('v1/dashboard/notices', payload),
      () => {
        const notice = {
          id: `N-${Date.now()}`,
          date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          ...payload,
        };
        mockPrincipalState.notices.unshift(notice);
        return notice;
      }
    ),

  getExaminations: () =>
    withFallback(
      () => apiClient.get('v1/examinations'),
      () => [...mockPrincipalState.exams]
    ),

  getResultStatistics: () =>
    withFallback(
      () => apiClient.get('v1/results/statistics'),
      () => ({
        passPercentage: mockPrincipalState.passPercentage,
        streams: mockPrincipalState.performanceStreams,
      })
    ),

  getFeesSummary: () =>
    withFallback(
      () => apiClient.get('v1/fees/dashboard'),
      () => ({ ...mockPrincipalState.fees })
    ),

  getReportsOverview: () =>
    withFallback(
      () => apiClient.get('reports/dashboard'),
      () => [...mockPrincipalState.reports]
    ),

  getSettings: () =>
    withFallback(
      () => apiClient.get('v1/staff/settings'),
      () => ({ ...mockPrincipalState.settings })
    ),

  updatePreferences: (payload) =>
    withFallback(
      () => apiClient.put('v1/staff/settings/preferences', payload),
      () => {
        mockPrincipalState.settings = { ...mockPrincipalState.settings, ...payload };
        return { ...mockPrincipalState.settings };
      }
    ),

  changePassword: (payload) =>
    withFallback(
      () => apiClient.post('v1/staff/settings/change-password', payload),
      () => ({ success: true, message: 'Password updated successfully' })
    ),
};
