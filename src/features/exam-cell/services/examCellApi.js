import apiClient, { unwrapApiData } from '../../../services/api';

async function liveRequest(requestFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), isMock: false };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

function asRows(value) {
  const unwrapped = unwrapApiData(value);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (Array.isArray(unwrapped?.items)) return unwrapped.items;
  if (Array.isArray(unwrapped?.records)) return unwrapped.records;
  if (Array.isArray(unwrapped?.evaluations)) return unwrapped.evaluations;
  if (Array.isArray(unwrapped?.$values)) return unwrapped.$values;
  return [];
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function summarizeStudentAttendance(raw) {
  const rows = asRows(raw);
  if (!rows.length && raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return {
      totalStudents: raw.totalStudents ?? raw.total ?? 0,
      markedCount: raw.markedCount ?? raw.marked ?? 0,
      present: raw.present ?? raw.presentCount ?? 0,
      absent: raw.absent ?? raw.absentCount ?? 0,
      halfDay: raw.halfDay ?? raw.halfDayCount ?? 0,
      percentage: raw.percentage ?? 0,
    };
  }
  const totalStudents = rows.length;
  let present = 0;
  let absent = 0;
  let halfDay = 0;
  let markedCount = 0;

  rows.forEach((row) => {
    const status = String(row.morningStatus ?? row.afternoonStatus ?? row.status ?? '')
      .trim()
      .toLowerCase();
    const isMarked = Boolean(row.isAttendanceMarked) || Boolean(status);
    if (!isMarked) return;
    markedCount += 1;
    if (status === '4' || status.includes('half')) halfDay += 1;
    else if (status === '1' || status.includes('present') || status === 'p') present += 1;
    else if (status === '2' || status.includes('absent') || status === 'a') absent += 1;
  });

  const percentage =
    markedCount > 0 && totalStudents > 0
      ? Number((((present + 0.5 * halfDay) / totalStudents) * 100).toFixed(1))
      : 0;

  return { totalStudents, markedCount, present, absent, halfDay, percentage };
}

export const examCellApi = {
  getDashboard: async () => {
    const results = await Promise.allSettled([
      liveRequest(() => apiClient.get('v1/examinations', { params: { pageNumber: 1, pageSize: 100 } })),
      liveRequest(() => apiClient.post('v1/evaluations/search', { pageNumber: 1, pageSize: 100 })),
      liveRequest(() => apiClient.get('v1/results/dashboard')),
      liveRequest(() => apiClient.get('v1/attendance/admin/students', { params: { date: todayIso() } })),
      liveRequest(() => apiClient.get('certificates', { params: { status: 'Requested' } })),
      liveRequest(() => apiClient.get('v1/promotions/eligible')),
    ]);

    if (results.every((r) => r.status === 'rejected')) {
      throw results[0].reason;
    }

    const [examsRes, evalsRes, resultsRes, attRes, certsRes, promoRes] = results;
    const exams = examsRes.status === 'fulfilled'
      ? asRows(examsRes.value.data).filter((e) => !/cancel/i.test(String(e.status || '')))
      : [];
    const evaluations = evalsRes.status === 'fulfilled' ? asRows(evalsRes.value.data) : [];
    const resultsData = resultsRes.status === 'fulfilled' ? resultsRes.value.data || {} : {};
    const certs = certsRes.status === 'fulfilled' ? asRows(certsRes.value.data) : [];
    const promos = promoRes.status === 'fulfilled' ? asRows(promoRes.value.data) : [];
    const studentAttendance = attRes.status === 'fulfilled'
      ? summarizeStudentAttendance(attRes.value.data)
      : { totalStudents: 0, markedCount: 0, present: 0, absent: 0, halfDay: 0, percentage: 0 };

    const marksPending = evaluations.filter((e) =>
      /pending|submitted|draft|not/i.test(String(e.evaluationStatus || e.status || ''))
    );
    const pendingCerts = certs.filter((c) =>
      /request|pending/i.test(String(c.status || ''))
    );

    return {
      isMock: false,
      data: {
        contextLabel: resultsData.contextLabel || '',
        upcomingExamsCount: exams.length,
        marksPendingCount: marksPending.length,
        resultsReadyCount:
          resultsData.readyCount ?? resultsData.resultsReadyCount ?? asRows(resultsData).length,
        pendingCertificatesCount: pendingCerts.length || certs.length,
        promotionEligibleCount: promos.length,
        studentAttendance,
        upcomingExams: exams,
        marksProgress: evaluations,
        pendingCertificates: pendingCerts.length ? pendingCerts : certs,
      },
    };
  },

  // Examinations, Halls & Duties
  getExaminations: () =>
    liveRequest(() =>
      apiClient.get('v1/examinations', { params: { pageNumber: 1, pageSize: 100 } })
    ),

  createExamination: (payload) =>
    liveRequest(() => apiClient.post('v1/examinations', payload)),

  getAvailableHalls: () =>
    liveRequest(() => apiClient.get('v1/examinations/available-halls')),

  getInvigilationDuties: () =>
    liveRequest(() => apiClient.get('v1/examinations/duties')),

  // Marks Entry & Verification
  getEvaluations: () =>
    liveRequest(() => apiClient.post('v1/evaluations/search', { pageNumber: 1, pageSize: 100 })),

  verifyEvaluation: (evalId) =>
    liveRequest(() => apiClient.post(`v1/evaluations/${encodeURIComponent(evalId)}/verify`)),

  approveEvaluation: (evalId) =>
    liveRequest(() => apiClient.post(`v1/evaluations/${encodeURIComponent(evalId)}/approve`)),

  verifyAllEvaluations: () =>
    liveRequest(() => apiClient.post('v1/evaluations/verify-all')),

  // Results
  getResults: () =>
    liveRequest(() => apiClient.get('v1/results/readiness')),

  publishResult: (examId) =>
    liveRequest(() => apiClient.post('v1/results/publish', { examinationId: examId })),

  // Student Attendance & My Attendance
  getStudentAttendanceOverview: async () => {
    const res = await liveRequest(() =>
      apiClient.get('v1/attendance/admin/students', { params: { date: todayIso() } })
    );
    return { data: summarizeStudentAttendance(res.data), isMock: false };
  },

  getMyAttendanceToday: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/my-today')),

  punchIn: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-in', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Exam Cell Mobile Punch In',
      })
    ),

  punchOut: () =>
    liveRequest(() =>
      apiClient.post('v1/staff-attendance/punch-out', {
        verificationMethod: 3,
        deviceId: 'Mobile App',
        remarks: 'Exam Cell Mobile Punch Out',
      })
    ),

  getMyAttendanceHistory: (period = 'month') =>
    liveRequest(() =>
      apiClient.get('v1/staff-attendance/my-history', { params: { period } })
    ),

  // Certificates
  getCertificates: () =>
    liveRequest(() => apiClient.get('certificates')),

  approveCertificate: (id) =>
    liveRequest(() => apiClient.post(`certificates/${encodeURIComponent(id)}/approve`)),

  issueCertificate: (id) =>
    liveRequest(() => apiClient.post(`certificates/${encodeURIComponent(id)}/issue`)),

  // Promotions
  getEligiblePromotions: () =>
    liveRequest(() => apiClient.get('v1/promotions/eligible')),

  promoteStudent: (id) =>
    liveRequest(() => apiClient.post('v1/promotions', { studentIds: [id] })),

  // Holidays & Reports
  getHolidays: () =>
    liveRequest(() => apiClient.get('v1/holidays', { params: { page: 1, pageSize: 50 } })),

  getReports: () =>
    liveRequest(() => apiClient.get('reports/examinations')),

  // Settings
  getSettings: () =>
    liveRequest(() => apiClient.get('v1/staff/settings')),

  updatePreferences: (payload) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', payload)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),
};
