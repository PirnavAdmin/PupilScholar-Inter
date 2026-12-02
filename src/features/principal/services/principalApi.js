import apiClient, { unwrapApiData } from '../../../services/api';

export const PRINCIPAL_TEAL = '#0F766E';
export const PRINCIPAL_TEAL_DARK = '#115E59';
export const PRINCIPAL_TEAL_LIGHT = '#CCFBF1';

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
  if (Array.isArray(unwrapped?.$values)) return unwrapped.$values;
  return [];
}

export const principalApi = {
  getDashboard: async () => {
    const [principalRes, activityRes] = await Promise.allSettled([
      liveRequest(() => apiClient.get('v1/dashboard/principal')),
      liveRequest(() => apiClient.get('v1/dashboard/recent-activity', { params: { limit: 5 } })),
    ]);

    if (principalRes.status === 'rejected') {
      throw principalRes.reason;
    }

    const d = principalRes.value.data || {};
    const summary = d.summary || {};
    const stuAtt = d.studentAttendance || {};
    const staffAtt = d.staffAttendance || {};
    const fees = d.fees || {};
    const feeCollected = Number(fees.collected ?? fees.totalCollected ?? fees.totalPaid ?? 0);
    const feePending = Number(fees.pending ?? fees.totalOutstanding ?? fees.dueFees ?? 0);
    const feeTotal = feeCollected + feePending;

    const exams = asRows(d.upcomingExaminations || d.exams || []).map((item, idx) => ({
      id: String(item.id ?? item.scheduleId ?? item.examId ?? idx),
      subject: item.subject || item.subjectName || item.examName || item.name || 'Examination',
      date: item.formattedDate || item.date || item.examDate || '',
      time: item.time || item.examTime || '',
      classes: [item.academicLevelName, item.groupName].filter(Boolean).join(' '),
      room: item.hall || item.hallName || item.roomName || '',
    }));

    const activities =
      activityRes.status === 'fulfilled'
        ? asRows(activityRes.value.data).map((item, idx) => ({
            id: String(item.id ?? item.auditLogId ?? idx),
            title: item.title || item.action || 'Activity',
            description: item.description || '',
            time: item.timeAgo || item.time || item.createdAt || '',
          }))
        : asRows(d.activities || []);

    const breakdown = Array.isArray(stuAtt.breakdown) ? stuAtt.breakdown : [];

    return {
      isMock: false,
      data: {
        campusName: d.campusName || '',
        academicYear: d.academicYear || '',
        studentCount: d.studentCount ?? summary.totalStudents ?? summary.studentCount ?? 0,
        staffCount:
          d.staffCount ??
          (summary.totalStaff || (Number(summary.teachingStaff) || 0) + (Number(summary.nonTeachingStaff) || 0)),
        activeClasses: d.activeClasses ?? summary.totalSections ?? summary.sectionsCount ?? 0,
        admissionsToday: d.admissionsToday ?? d.admissions ?? summary.admissions ?? 0,
        upcomingExamCount: d.upcomingExamCount ?? exams.length,
        passPercentage: d.passPercentage ?? 0,
        studentAttendance: {
          present: stuAtt.present ?? 0,
          absent: stuAtt.absent ?? 0,
          leave: stuAtt.halfDay ?? stuAtt.late ?? 0,
          total: stuAtt.totalStudents ?? stuAtt.total ?? 0,
          percentage: stuAtt.attendancePercentage ?? stuAtt.percentage ?? 0,
        },
        staffAttendance: {
          present: staffAtt.present ?? 0,
          absent: staffAtt.absent ?? 0,
          late: staffAtt.late ?? 0,
          leave: staffAtt.onLeave ?? staffAtt.leave ?? 0,
          total: staffAtt.totalStaff ?? staffAtt.total ?? 0,
          percentage: staffAtt.attendancePercentage ?? staffAtt.percentage ?? 0,
        },
        classOverview: breakdown.map((item) => {
          const students = Number(item.total ?? item.totalStudents ?? item.studentsCount ?? 0);
          const present = Number(item.present ?? item.presentCount ?? 0);
          return {
            className: item.name || item.sectionName || item.groupName || 'Class',
            students,
            present,
            absent: Number(item.absent ?? item.absentCount ?? 0),
            rate: students > 0 ? Math.round((present / students) * 100) : 0,
          };
        }),
        performanceStreams: asRows(d.performanceStreams).map((s) => ({
          label: s.label || s.streamName || 'Stream',
          current: Number(s.current ?? s.passPercentage ?? 0),
        })),
        fees: {
          collected: feeCollected,
          pending: feePending,
          collectionRate:
            fees.collectionRate ??
            fees.collectionPercentage ??
            (feeTotal > 0 ? Math.round((feeCollected / feeTotal) * 1000) / 10 : 0),
        },
        exams,
        activities,
        notices: asRows(d.notices),
      },
    };
  },

  getStudents: () =>
    liveRequest(() => apiClient.get('v1/students', { params: { pageNumber: 1, pageSize: 50 } })),

  getStaff: () =>
    liveRequest(() => apiClient.get('v1/staff', { params: { pageNumber: 1, pageSize: 50 } })),

  getStaffLeaves: () =>
    liveRequest(() => apiClient.get('v1/staff-attendance/leave')),

  actionStaffLeave: (leaveRequestId, action) =>
    liveRequest(() =>
      apiClient.post(`v1/staff-attendance/leave/${encodeURIComponent(leaveRequestId)}/action`, {
        action,
      })
    ),

  getNotices: () =>
    liveRequest(() => apiClient.get('v1/dashboard/notices')),

  createNotice: (payload) =>
    liveRequest(() => apiClient.post('v1/dashboard/notices', payload)),

  getExaminations: () =>
    liveRequest(() => apiClient.get('v1/examinations', { params: { pageNumber: 1, pageSize: 50 } })),

  getResultStatistics: () =>
    liveRequest(() => apiClient.get('v1/results/statistics')),

  getFeesSummary: () =>
    liveRequest(() => apiClient.get('v1/fees/dashboard')),

  getReportsOverview: () =>
    liveRequest(() => apiClient.get('reports/dashboard')),

  getSettings: () =>
    liveRequest(() => apiClient.get('v1/staff/settings')),

  updatePreferences: (payload) =>
    liveRequest(() => apiClient.put('v1/staff/settings/preferences', payload)),

  changePassword: (payload) =>
    liveRequest(() => apiClient.post('v1/staff/settings/change-password', payload)),
};
