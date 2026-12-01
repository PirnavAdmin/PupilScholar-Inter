import apiClient, { unwrapApiData } from '../../../services/api';

// Stateful mock data aligned with CMS-Inter Parent Portal (2 enrolled children)
const mockChildrenData = [
  {
    studentId: 860,
    id: 860,
    name: 'niharika',
    fullName: 'niharika',
    rollNumber: '2',
    admissionNumber: 'ADM-57',
    department: 'MPC',
    courseFull: 'MPC (Maths, Physics, Chemistry)',
    section: 'REG-1',
    semester: 'Intermediate 1st Year',
    board: 'Board of Intermediate Education, Andhra Pradesh',
    academicYear: '2026-2027',
    classTeacher: 'Dr. Anitha Rao',
    classTeacherPhone: '+91 98480 12345',
    status: 'Active',
    attendanceRate: 95.83,
    attendanceStatus: 'Excellent',
    attendedClasses: 115,
    totalClasses: 120,
    sgpa: 8.3,
    cgpa: 8.2,
    grade: 'Grade A',
    meritRank: '4th in Class',
    totalFee: 70000,
    paidAmount: 70000,
    pendingDue: 0,
    nextExamDate: '30 Dec 2026',
    nextExamName: 'Mathematics - IA',
  },
  {
    studentId: 861,
    id: 861,
    name: 'Nikhitha D',
    fullName: 'Nikhitha D',
    rollNumber: '14',
    admissionNumber: 'ADM-89',
    department: 'MPC',
    courseFull: 'MPC (Maths, Physics, Chemistry)',
    section: 'REG-2',
    semester: 'Intermediate 2nd Year',
    board: 'Board of Intermediate Education, Andhra Pradesh',
    academicYear: '2026-2027',
    classTeacher: 'Prof. K. Sudhakar',
    classTeacherPhone: '+91 98491 54321',
    status: 'Active',
    attendanceRate: 91.2,
    attendanceStatus: 'Good',
    attendedClasses: 114,
    totalClasses: 125,
    sgpa: 8.7,
    cgpa: 8.5,
    grade: 'Grade A+',
    meritRank: '2nd in Class',
    totalFee: 75000,
    paidAmount: 55000,
    pendingDue: 20000,
    nextExamDate: '02 Jan 2027',
    nextExamName: 'Physics - II',
  },
];

const mockSubjectsAttendanceByChild = {
  860: [
    { subjectName: 'Mathematics IA', attended: 29, total: 30, percentage: 96.7 },
    { subjectName: 'Mathematics IB', attended: 28, total: 30, percentage: 93.3 },
    { subjectName: 'Physics I', attended: 24, total: 25, percentage: 96.0 },
    { subjectName: 'Chemistry I', attended: 24, total: 25, percentage: 96.0 },
    { subjectName: 'English I', attended: 10, total: 10, percentage: 100.0 },
  ],
  861: [
    { subjectName: 'Mathematics IIA', attended: 27, total: 30, percentage: 90.0 },
    { subjectName: 'Mathematics IIB', attended: 28, total: 30, percentage: 93.3 },
    { subjectName: 'Physics II', attended: 23, total: 25, percentage: 92.0 },
    { subjectName: 'Chemistry II', attended: 22, total: 25, percentage: 88.0 },
    { subjectName: 'English II', attended: 14, total: 15, percentage: 93.3 },
  ],
};

const mockDailyLogs = [
  { id: 'L1', date: '01 Dec 2026', status: 'Present', checkIn: '08:42 AM', checkOut: '04:15 PM' },
  { id: 'L2', date: '30 Nov 2026', status: 'Present', checkIn: '08:45 AM', checkOut: '04:12 PM' },
  { id: 'L3', date: '29 Nov 2026', status: 'Present', checkIn: '08:40 AM', checkOut: '04:10 PM' },
  { id: 'L4', date: '28 Nov 2026', status: 'Absent', checkIn: '--', checkOut: '--' },
];

const mockResultsByChild = {
  860: [
    {
      examinationId: 'EX-101',
      examinationName: 'Mid-Term I Assessment',
      examCode: 'MT-1',
      percentage: 86.4,
      grade: 'Grade A',
      resultStatus: 'PASS',
      subjects: [
        { subjectName: 'Mathematics IA', theoryMarks: 68, maxMarks: 75, resultStatus: 'PASS' },
        { subjectName: 'Mathematics IB', theoryMarks: 64, maxMarks: 75, resultStatus: 'PASS' },
        { subjectName: 'Physics I', theoryMarks: 52, maxMarks: 60, resultStatus: 'PASS' },
        { subjectName: 'Chemistry I', theoryMarks: 51, maxMarks: 60, resultStatus: 'PASS' },
        { subjectName: 'English I', theoryMarks: 88, maxMarks: 100, resultStatus: 'PASS' },
      ],
    },
  ],
  861: [
    {
      examinationId: 'EX-201',
      examinationName: 'Pre-Final Term Assessment',
      examCode: 'PF-1',
      percentage: 90.2,
      grade: 'Grade A+',
      resultStatus: 'PASS',
      subjects: [
        { subjectName: 'Mathematics IIA', theoryMarks: 71, maxMarks: 75, resultStatus: 'PASS' },
        { subjectName: 'Mathematics IIB', theoryMarks: 70, maxMarks: 75, resultStatus: 'PASS' },
        { subjectName: 'Physics II', theoryMarks: 55, maxMarks: 60, resultStatus: 'PASS' },
        { subjectName: 'Chemistry II', theoryMarks: 54, maxMarks: 60, resultStatus: 'PASS' },
        { subjectName: 'English II', theoryMarks: 91, maxMarks: 100, resultStatus: 'PASS' },
      ],
    },
  ],
};

const mockExaminations = [
  {
    examinationId: 'EX-UP-1',
    examinationName: 'Unit Test II / Winter Assessment',
    startDate: '30 Dec 2026',
    status: 'Scheduled',
    schedules: [
      { subjectName: 'Mathematics - IA', date: '30 Dec 2026', time: '09:30 AM - 12:30 PM', room: 'Hall A-101' },
      { subjectName: 'Physics - I', date: '02 Jan 2027', time: '09:30 AM - 12:30 PM', room: 'Hall A-101' },
      { subjectName: 'Chemistry - I', date: '04 Jan 2027', time: '09:30 AM - 12:30 PM', room: 'Hall A-101' },
    ],
  },
  {
    examinationId: 'EX-UP-2',
    examinationName: 'Intermediate Practical Board Exams',
    startDate: '05 Feb 2027',
    status: 'Upcoming',
    schedules: [
      { subjectName: 'Physics Practical', date: '05 Feb 2027', time: '09:00 AM - 12:00 PM', room: 'Physics Lab' },
      { subjectName: 'Chemistry Practical', date: '08 Feb 2027', time: '09:00 AM - 12:00 PM', room: 'Chemistry Lab' },
    ],
  },
];

const mockFeeTransactionsByChild = {
  860: {
    totalFee: 70000,
    paidAmount: 70000,
    pendingDue: 0,
    transactions: [
      { id: 'TXN-901', title: 'Tuition Fee - Term I', amount: 35000, date: '10 Jul 2026', mode: 'UPI', status: 'Paid' },
      { id: 'TXN-902', title: 'Tuition Fee - Term II & Lab', amount: 35000, date: '15 Oct 2026', mode: 'NetBanking', status: 'Paid' },
    ],
  },
  861: {
    totalFee: 75000,
    paidAmount: 55000,
    pendingDue: 20000,
    transactions: [
      { id: 'TXN-911', title: 'Tuition Fee - Term I', amount: 40000, date: '12 Jul 2026', mode: 'Card', status: 'Paid' },
      { id: 'TXN-912', title: 'Tuition Fee - Term II (Partial)', amount: 15000, date: '20 Oct 2026', mode: 'UPI', status: 'Paid' },
      { id: 'TXN-913', title: 'Final Term Balance', amount: 20000, date: 'Due 15 Dec 2026', mode: 'Pending', status: 'Pending' },
    ],
  },
};

const mockTimetable = [
  { period: 1, time: '09:00 - 10:00 AM', subject: 'Mathematics IA', faculty: 'Dr. Anitha Rao', room: 'Room 104' },
  { period: 2, time: '10:00 - 11:00 AM', subject: 'Physics I', faculty: 'Prof. K. Ravi', room: 'Room 104' },
  { period: 3, time: '11:15 - 12:15 PM', subject: 'Chemistry I', faculty: 'Mrs. S. Madhavi', room: 'Lab 2' },
  { period: 4, time: '01:00 - 02:00 PM', subject: 'Mathematics IB', faculty: 'Mr. V. Prasad', room: 'Room 104' },
  { period: 5, time: '02:00 - 03:00 PM', subject: 'English I', faculty: 'Ms. L. Grace', room: 'Room 104' },
];

const mockMessages = [
  {
    id: 'MSG-1',
    recipient: 'Dr. Anitha Rao (Class Teacher)',
    subject: 'Medical Leave Request Info',
    message: 'Nikhitha had a mild fever on 28 Nov. Submitting prescription tomorrow.',
    date: '29 Nov 2026',
    status: 'Replied',
  },
];

const mockAnnouncements = [
  { id: 'ANN-1', title: 'Parent-Teacher Meeting (PTM) - Term I', date: '12 Dec 2026', category: 'PTM', description: 'Parents are invited from 09:30 AM to 01:00 PM to review Mid-Term progress.' },
  { id: 'ANN-2', title: 'Winter Unit Test Timetable Published', date: '01 Dec 2026', category: 'Academic', description: 'Check Examinations section for Mathematics IA and Physics schedules.' },
  { id: 'ANN-3', title: 'Christmas Holiday Notice', date: '25 Dec 2026', category: 'Holiday', description: 'College remains closed on 25 Dec 2026.' },
];

const mockDocuments = [
  { id: 'DOC-1', title: 'Bonafide Certificate (2026-27)', issuedDate: '18 Aug 2026', certificateNumber: 'BON-2026-0412', status: 'Issued' },
  { id: 'DOC-2', title: 'Study & Conduct Certificate', issuedDate: 'Requested 28 Nov 2026', certificateNumber: 'SC-2026-0891', status: 'Processing' },
];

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

export const parentApi = {
  getMyChildren: () =>
    withFallback(
      () => apiClient.get('v1/students/my-children'),
      () => [...mockChildrenData]
    ),

  getStudentById: (studentId) =>
    withFallback(
      () => apiClient.get(`v1/students/${encodeURIComponent(studentId)}`),
      () => mockChildrenData.find((c) => String(c.studentId) === String(studentId)) || mockChildrenData[0]
    ),

  getAttendanceOverview: (studentId) =>
    withFallback(
      () => apiClient.get(`v1/attendance/student/${encodeURIComponent(studentId)}/yearly-overview`),
      () => {
        const child = mockChildrenData.find((c) => String(c.studentId) === String(studentId)) || mockChildrenData[0];
        return {
          overallPercentage: child.attendanceRate,
          status: child.attendanceStatus,
          attendedClasses: child.attendedClasses,
          totalClasses: child.totalClasses,
        };
      }
    ),

  getAttendanceSubjects: (studentId) =>
    withFallback(
      () => apiClient.get(`v1/attendance/student/${encodeURIComponent(studentId)}/subjects`),
      () => mockSubjectsAttendanceByChild[Number(studentId)] || mockSubjectsAttendanceByChild[860]
    ),

  getDailyAttendanceLogs: (studentId) =>
    withFallback(
      () => apiClient.get(`v1/attendance/student/${encodeURIComponent(studentId)}/daily-logs`),
      () => [...mockDailyLogs]
    ),

  getStudentResults: (studentId) =>
    withFallback(
      () => apiClient.get('v1/students/me/results', { params: { studentId } }),
      () => mockResultsByChild[Number(studentId)] || mockResultsByChild[860]
    ),

  getResultMemo: (examinationId, studentId) =>
    withFallback(
      () => apiClient.get(`v1/students/me/results/${encodeURIComponent(examinationId)}/memo`, { params: { studentId } }),
      () => {
        const list = mockResultsByChild[Number(studentId)] || mockResultsByChild[860];
        return list.find((r) => String(r.examinationId) === String(examinationId)) || list[0];
      }
    ),

  getExaminations: () =>
    withFallback(
      () => apiClient.get('v1/examinations'),
      () => [...mockExaminations]
    ),

  getExaminationSchedules: (examinationId) =>
    withFallback(
      () => apiClient.get(`v1/examinations/${encodeURIComponent(examinationId)}/schedules`),
      () => {
        const found = mockExaminations.find((e) => String(e.examinationId) === String(examinationId));
        return found?.schedules || mockExaminations[0].schedules;
      }
    ),

  getFeeDetails: (studentId) =>
    withFallback(
      () => apiClient.get(`v1/fees/students/${encodeURIComponent(studentId)}/fee-details`),
      () => mockFeeTransactionsByChild[Number(studentId)] || mockFeeTransactionsByChild[860]
    ),

  getTimetable: (studentId) =>
    withFallback(
      () => apiClient.get(`v1/timetable/student/${encodeURIComponent(studentId)}`),
      () => [...mockTimetable]
    ),

  getMessages: () => Promise.resolve({ data: [...mockMessages], isMock: true }),

  sendMessage: (payload) => {
    const newMsg = {
      id: `MSG-${Date.now()}`,
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'Sent',
      ...payload,
    };
    mockMessages.unshift(newMsg);
    return Promise.resolve({ data: newMsg, isMock: true });
  },

  getAnnouncements: () =>
    withFallback(
      () => apiClient.get('v1/holidays', { params: { page: 1, pageSize: 20 } }),
      () => [...mockAnnouncements]
    ),

  getCertificates: (studentId) =>
    withFallback(
      () => apiClient.get('v1/certificates', { params: { search: String(studentId || '') } }),
      () => [...mockDocuments]
    ),

  requestCertificate: (payload) => {
    const doc = {
      id: `DOC-${Date.now()}`,
      issuedDate: 'Requested Today',
      certificateNumber: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Requested',
      ...payload,
    };
    mockDocuments.unshift(doc);
    return Promise.resolve({ data: doc, isMock: true });
  },

  changePassword: (payload) =>
    withFallback(
      () => apiClient.post('Auth/change-password', payload),
      () => ({ success: true, message: 'Password updated successfully' })
    ),
};
