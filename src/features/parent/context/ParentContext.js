import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { parentApi, resolveStudentPhotoUrl } from '../services/parentApi';
import { useAuth } from '../../../context/AuthContext';

const ParentContext = createContext(null);

export function formatParentDate(val) {
  if (!val) return '--';
  try {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(val);
  }
}

export function formatTime12h(t) {
  if (!t) return '';
  const parts = String(t).split(':');
  let h = parseInt(parts[0], 10);
  if (Number.isNaN(h)) return String(t);
  const m = parts[1] || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

export function transformAttendanceOverview(data) {
  if (!data) {
    return {
      overall: 0,
      presentDays: 0,
      absentDays: 0,
      totalWorkingDays: 0,
      totalLeave: 0,
      totalLate: 0,
      totalHalfDays: 0,
      status: '--',
      monthlyRecords: [],
    };
  }
  const rate =
    typeof data.overallAttendancePercentage === 'number'
      ? Math.round(data.overallAttendancePercentage * 100) / 100
      : 0;
  const working = data.totalWorkingDays ?? 0;
  const present = data.totalPresent ?? 0;
  const absent = (data.totalAbsent ?? 0) + (data.totalLeave ?? 0);
  const status =
    rate >= 85
      ? 'Excellent'
      : rate >= 75
      ? 'Good'
      : rate >= 65
      ? 'Satisfactory'
      : working > 0
      ? 'Needs Improvement'
      : '--';
  return {
    overall: rate,
    presentDays: present,
    absentDays: absent,
    totalWorkingDays: working,
    totalLeave: data.totalLeave ?? 0,
    totalLate: data.totalLate ?? 0,
    totalHalfDays: data.totalHalfDays ?? 0,
    status,
    monthlyRecords: Array.isArray(data.monthlyRecords) ? data.monthlyRecords : [],
  };
}

export function transformSubjectAttendance(list) {
  if (!Array.isArray(list)) return [];
  return list.map((item, idx) => {
    const total = item.totalClassesConducted ?? 0;
    const present = item.classesAttended ?? 0;
    const absent = Math.max(0, total - present);
    const percentage =
      typeof item.attendancePercentage === 'number'
        ? Math.round(item.attendancePercentage * 10) / 10
        : total > 0
        ? Math.round((present / total) * 1000) / 10
        : 0;
    const status =
      percentage >= 90
        ? 'Excellent'
        : percentage >= 80
        ? 'Good'
        : percentage >= 75
        ? 'Satisfactory'
        : total > 0
        ? 'Low'
        : '--';
    return {
      id: item.subjectId || idx,
      subjectId: item.subjectId,
      code: item.subjectCode || (item.subjectId ? `SUB-${item.subjectId}` : `SUB-${idx + 1}`),
      subject: item.subjectName || `Subject ${idx + 1}`,
      facultyId: item.facultyId,
      faculty: item.facultyName || 'Faculty',
      total,
      present,
      absent,
      percentage,
      status,
    };
  });
}

export function transformFeeDetails(feeData, baseChild) {
  if (!feeData) {
    return {
      total: 0,
      paid: 0,
      pending: 0,
      status: '--',
      dueDate: '--',
      breakdown: [],
      schedules: [],
      receipts: [],
      studentFeeId: 0,
    };
  }
  const paymentHistory = Array.isArray(feeData.paymentHistory)
    ? feeData.paymentHistory
    : Array.isArray(feeData.payments)
    ? feeData.payments
    : [];

  const receipts = paymentHistory.map((p, idx) => ({
    id: p.paymentId || p.feePaymentId || `rec-${idx}`,
    receiptNo: p.receiptNo || p.receiptNumber || `REC-${String(idx + 1001).padStart(4, '0')}`,
    date: p.paymentDate ? formatParentDate(p.paymentDate) : '--',
    amount: Number(p.paidAmount ?? p.amount) || 0,
    method: p.paymentMode || p.method || 'Online',
    txnId: p.transactionId || p.referenceNo || '--',
    paidFor: p.remarks || p.paymentType || 'Fee Payment',
    status: p.status || 'Success',
  }));

  const approvedReceiptsTotal = receipts
    .filter((r) => !/reject|fail|cancel|pending/i.test(r.status || ''))
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const paid = Math.max(Number(feeData.totalPaid ?? baseChild?.feePaid ?? 0), approvedReceiptsTotal);
  const total = Math.max(
    Number(feeData.totalPayable ?? feeData.scheduledFees ?? feeData.originalFee ?? feeData.totalFee ?? 0),
    paid
  );
  const pending = Math.max(0, total - paid);
  const status =
    pending === 0 && total > 0 ? 'Paid' : paid > 0 ? 'Partial' : total > 0 ? 'Due' : '--';
  const dueDate =
    pending === 0
      ? 'All Dues Cleared'
      : feeData.schedules?.[0]?.dueDate
      ? formatParentDate(feeData.schedules[0].dueDate)
      : '--';

  let remPaid = paid;
  const rawBreakdown = Array.isArray(feeData.breakdown) ? feeData.breakdown : [];
  const breakdown = rawBreakdown.map((b) => {
    const amt = Number(b.amount || b.payable || 0);
    const bPaid = Math.min(amt, remPaid);
    remPaid = Math.max(0, remPaid - bPaid);
    const bPending = Math.max(0, amt - bPaid);
    const bStatus = bPending === 0 && amt > 0 ? 'Paid' : bPaid > 0 ? 'Partial' : 'Due';
    return {
      category: b.feeType || b.category || 'Fee Component',
      amount: amt,
      paid: bPaid,
      pending: bPending,
      due: dueDate,
      status: bStatus,
    };
  });

  const schedules = (feeData.schedules || []).map((s, idx) => ({
    feeInstallmentId: s.feeInstallmentId || idx + 1,
    feePaymentPlanId: s.feePaymentPlanId,
    installmentNumber: s.installmentNumber || idx + 1,
    scheduleName: s.feeSchedule || `Installment ${s.installmentNumber || idx + 1}`,
    amount: Number(s.amount || 0),
    paidAmount: Number(s.paidAmount || 0),
    balanceAmount: Number(s.balanceAmount ?? Math.max(0, (s.amount || 0) - (s.paidAmount || 0))),
    dueDate: s.dueDate ? formatParentDate(s.dueDate) : '--',
    status: s.status || ((s.balanceAmount ?? 0) === 0 ? 'Paid' : 'Pending'),
  }));

  return {
    total,
    paid,
    pending,
    status,
    paymentPlan: feeData.paymentPlan || 'Full Payment',
    dueDate,
    breakdown,
    schedules,
    receipts,
    studentFeeId: Number(feeData.studentFeeAssignmentId || feeData.studentFeeId || 0),
  };
}

export function deriveAcademicsSummary(rawStudent, rawResults = [], rawMarks = []) {
  if (Array.isArray(rawResults) && rawResults.length > 0) {
    const valid = rawResults.filter(
      (r) => typeof r.percentage === 'number' || typeof r.totalMarks === 'number'
    );
    if (valid.length > 0) {
      const sorted = [...valid].sort((a, b) => {
        const tA = a.publishedAt ? new Date(a.publishedAt).getTime() : a.resultId || 0;
        const tB = b.publishedAt ? new Date(b.publishedAt).getTime() : b.resultId || 0;
        return tB - tA;
      });
      const primary = sorted[0];
      const pct =
        typeof primary.percentage === 'number'
          ? primary.percentage
          : primary.maxTotalMarks > 0
          ? (primary.totalMarks / primary.maxTotalMarks) * 100
          : 0;
      const sgpa = (pct / 10).toFixed(1);
      const totalPct = valid.reduce((acc, r) => {
        const p =
          typeof r.percentage === 'number'
            ? r.percentage
            : r.maxTotalMarks > 0
            ? (r.totalMarks / r.maxTotalMarks) * 100
            : 0;
        return acc + p;
      }, 0);
      const cgpa = (totalPct / valid.length / 10).toFixed(1);
      const grade =
        primary.grade ||
        (pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : pct >= 35 ? 'D' : 'F');
      return {
        sgpa: String(sgpa),
        cgpa: String(cgpa),
        grade,
        rank: primary.rank ? `#${primary.rank}` : '--',
        performanceTrend: pct >= 85 ? 'Top Performer' : 'Steady Progress',
      };
    }
  }

  if (Array.isArray(rawMarks) && rawMarks.length > 0) {
    const totalObtained = rawMarks.reduce((acc, m) => acc + (m.totalMarks || m.obtainedMarks || 0), 0);
    const totalMax = rawMarks.reduce((acc, m) => acc + (m.maxMarks || 100), 0);
    if (totalMax > 0) {
      const pct = (totalObtained / totalMax) * 100;
      return {
        sgpa: (pct / 10).toFixed(1),
        cgpa: (pct / 10).toFixed(1),
        grade: pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : 'Pass',
        rank: '--',
        performanceTrend: 'Based on latest marks',
      };
    }
  }

  if (rawStudent?.cgpa) {
    const val = Number(rawStudent.cgpa);
    return {
      sgpa: val.toFixed(1),
      cgpa: val.toFixed(1),
      grade: rawStudent.performanceGrade || (val >= 8.5 ? 'A+' : val >= 7.5 ? 'A' : 'B+'),
      rank: rawStudent.rank ? `#${rawStudent.rank}` : '--',
      performanceTrend: 'Steady',
    };
  }

  return { sgpa: '--', cgpa: '--', grade: '--', rank: '--', performanceTrend: '--' };
}

export function normalizeChildRecord(raw, extra = {}) {
  if (!raw) return null;
  const id = String(raw.studentId ?? raw.StudentId ?? raw.id ?? raw.Id ?? '');
  const firstLast = raw.firstName ? `${raw.firstName} ${raw.lastName || ''}`.trim() : '';
  const name = raw.studentName ?? raw.StudentName ?? raw.name ?? raw.Name ?? firstLast;
  const group = raw.groupName ?? raw.className ?? raw.ClassName ?? raw.group ?? '--';
  const section = raw.sectionName ?? raw.SectionName ?? raw.section ?? '--';
  const photo = resolveStudentPhotoUrl(raw.photoUrl ?? raw.PhotoUrl ?? raw.photoPath ?? '');

  return {
    id,
    studentId: Number(id) || id,
    name: name || `Student #${id}`,
    roll: raw.rollNo ?? raw.RollNo ?? raw.roll ?? '--',
    admissionNo: raw.admissionNo ?? raw.AdmissionNo ?? raw.admissionNumber ?? '--',
    group,
    programme: raw.programName || (group !== '--' ? `${group} Program` : '--'),
    section: section.startsWith('Section') || section === '--' ? section : `Section ${section}`,
    sectionId: raw.sectionId ?? raw.SectionId ?? extra.sectionId ?? null,
    groupId: raw.groupId ?? raw.GroupId ?? extra.groupId ?? null,
    campusId: raw.campusId ?? raw.CampusId ?? extra.campusId ?? null,
    boardId: raw.boardId ?? raw.BoardId ?? extra.boardId ?? null,
    academicYearId: raw.academicYearId ?? raw.AcademicYearId ?? extra.academicYearId ?? null,
    academicLevelId: raw.academicLevelId ?? raw.AcademicLevelId ?? extra.academicLevelId ?? null,
    programId: raw.programId ?? raw.ProgramId ?? extra.programId ?? null,
    academicLevelName: raw.academicLevelName ?? raw.AcademicLevelName ?? raw.levelName ?? '',
    groupName: raw.groupName ?? raw.GroupName ?? raw.className ?? '',
    programName: raw.programName ?? raw.ProgramName ?? '',
    subjects: raw.subjects ?? raw.Subjects ?? raw.studentSubjects ?? raw.enrolledSubjects ?? extra.subjects ?? null,
    level: raw.academicLevelName || raw.levelName || '--',
    department: raw.departmentName || group,
    semester: raw.semesterName || raw.semester || '--',
    board: raw.boardName || raw.board || '--',
    academicYear: raw.academicYearName || raw.academicYear || '--',
    status: raw.status ?? raw.Status ?? 'Active',
    dob: raw.dob || raw.dateOfBirth ? formatParentDate(raw.dob || raw.dateOfBirth) : '--',
    gender: raw.gender || '--',
    bloodGroup: raw.bloodGroup || '--',
    mobile: raw.mobile || raw.phone || '--',
    email: raw.email || '--',
    mentor: raw.mentorName || raw.classTeacherName || raw.mentor || '--',
    mentorDesignation: raw.mentorDesignation || 'Class Teacher',
    mentorMobile: raw.mentorMobile || '--',
    mentorEmail: raw.mentorEmail || '--',
    avatar: photo,
    parentName: raw.fatherName || raw.guardianName || raw.motherName || '',
    raw,
  };
}

export function ParentProvider({ children }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [rawChildren, setRawChildren] = useState([]);
  const [activeChildId, setActiveChildIdState] = useState(null);
  const [academicYears, setAcademicYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);

  const [detailedMap, setDetailedMap] = useState({});
  const [feeMap, setFeeMap] = useState({});
  const [attendanceMap, setAttendanceMap] = useState({});
  const [subjectAttendanceMap, setSubjectAttendanceMap] = useState({});
  const [resultsMap, setResultsMap] = useState({});
  const [marksMap, setMarksMap] = useState({});
  const [memoMap, setMemoMap] = useState({});
  const [timetableMap, setTimetableMap] = useState({});
  const [examinationsMap, setExaminationsMap] = useState({});
  const [curriculumMap, setCurriculumMap] = useState({});

  const [holidays, setHolidays] = useState([]);
  const [notices, setNotices] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [contactOverrides, setContactOverrides] = useState({});

  const fetchChildDetails = useCallback(
    async (studentId, yearObj) => {
      if (!studentId) return;
      const yearId = yearObj?.academicYearId || yearObj?.id || undefined;
      try {
        const studentRes = await parentApi.getStudentById(studentId).catch(() => null);
        const detail = studentRes?.data || null;
        if (detail) {
          setDetailedMap((prev) => ({ ...prev, [studentId]: detail }));
        }

        const sectionId = detail?.sectionId;
        const groupId = detail?.groupId;
        const campusId = detail?.campusId;

        const results = await Promise.allSettled([
          parentApi.getStudentFeeDetails(studentId),
          parentApi.getAttendanceOverview(studentId, yearId),
          parentApi.getSubjectAttendance(studentId),
          parentApi.getStudentResults(studentId),
          parentApi.getStudentMarks(studentId),
          parentApi.getStudentTimetable(studentId).catch(() =>
            sectionId ? parentApi.getSectionTimetable(sectionId) : Promise.resolve({ data: [] })
          ),
          parentApi
            .getExaminations(campusId, groupId)
            .catch(() => parentApi.getUpcomingExaminations()),
          groupId ? parentApi.getSubjectsByGroup(groupId) : Promise.resolve({ data: [] }),
        ]);

        if (results[0].status === 'fulfilled' && results[0].value?.data) {
          setFeeMap((prev) => ({ ...prev, [studentId]: results[0].value.data }));
        }
        if (results[1].status === 'fulfilled' && results[1].value?.data) {
          setAttendanceMap((prev) => ({ ...prev, [studentId]: results[1].value.data }));
        }
        if (results[2].status === 'fulfilled' && Array.isArray(results[2].value?.data)) {
          setSubjectAttendanceMap((prev) => ({ ...prev, [studentId]: results[2].value.data }));
        }
        if (results[3].status === 'fulfilled' && Array.isArray(results[3].value?.data)) {
          setResultsMap((prev) => ({ ...prev, [studentId]: results[3].value.data }));
        }
        if (results[4].status === 'fulfilled' && Array.isArray(results[4].value?.data)) {
          setMarksMap((prev) => ({ ...prev, [studentId]: results[4].value.data }));
        }
        if (results[5].status === 'fulfilled') {
          let tt = Array.isArray(results[5].value?.data) ? results[5].value.data : [];
          if (tt.length === 0 && sectionId) {
            const secRes = await parentApi.getSectionTimetable(sectionId).catch(() => null);
            tt = Array.isArray(secRes?.data) ? secRes.data : [];
          }
          setTimetableMap((prev) => ({ ...prev, [studentId]: tt }));
        }
        if (results[6].status === 'fulfilled' && Array.isArray(results[6].value?.data)) {
          const examList = results[6].value.data.slice(0, 10);
          const enriched = await Promise.all(
            examList.map(async (exam) => {
              const exId = exam.examinationId || exam.examId;
              if (!exId) return { ...exam, schedules: [] };
              const schedRes = await parentApi.getExaminationSchedules(exId).catch(() => null);
              return {
                ...exam,
                examinationId: exId,
                schedules: Array.isArray(schedRes?.data) ? schedRes.data : [],
              };
            })
          );
          setExaminationsMap((prev) => ({ ...prev, [studentId]: enriched }));
        }
        if (results[7].status === 'fulfilled' && Array.isArray(results[7].value?.data)) {
          setCurriculumMap((prev) => ({ ...prev, [studentId]: results[7].value.data }));
        }
      } catch (err) {
        console.warn('Parent child details load failed:', err?.message || err);
      }
    },
    []
  );

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [childRes, yearRes, holRes, noticeRes, calRes, notifRes] = await Promise.allSettled([
        parentApi.getMyChildren(),
        parentApi.getAcademicYears(),
        parentApi.getHolidays(),
        parentApi.getNotices(),
        parentApi.getAcademicCalendar(),
        parentApi.getNotifications(),
      ]);

      if (childRes.status === 'fulfilled') {
        const raw = childRes.value?.data;
        const list = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.students)
          ? raw.students
          : Array.isArray(raw?.children)
          ? raw.children
          : Array.isArray(raw?.items)
          ? raw.items
          : raw && typeof raw === 'object'
          ? [raw]
          : [];
        const normalized = list.map((c) => normalizeChildRecord(c)).filter(Boolean);
        setRawChildren(normalized);
        if (normalized.length > 0) {
          const chosen =
            activeChildId && normalized.some((c) => c.id === String(activeChildId))
              ? String(activeChildId)
              : normalized[0].id;
          setActiveChildIdState(chosen);
          normalized.forEach((c) => fetchChildDetails(c.id, selectedYear));
        }
      } else {
        setError(childRes.reason?.message || 'Unable to load enrolled children.');
      }

      if (yearRes.status === 'fulfilled' && Array.isArray(yearRes.value?.data)) {
        const yrs = yearRes.value.data;
        setAcademicYears(yrs);
        if (!selectedYear && yrs.length > 0) setSelectedYear(yrs[0]);
      }

      if (holRes.status === 'fulfilled' && Array.isArray(holRes.value?.data)) {
        setHolidays(holRes.value.data);
      }
      if (noticeRes.status === 'fulfilled' && Array.isArray(noticeRes.value?.data)) {
        setNotices(noticeRes.value.data);
      }
      if (calRes.status === 'fulfilled' && Array.isArray(calRes.value?.data)) {
        setCalendarEvents(calRes.value.data);
      }
      if (notifRes.status === 'fulfilled' && Array.isArray(notifRes.value?.data)) {
        setNotifications(notifRes.value.data);
      }
    } finally {
      setLoading(false);
    }
  }, [activeChildId, selectedYear, fetchChildDetails]);

  useEffect(() => {
    refreshAll();
  }, []);

  const setActiveChildId = useCallback(
    (nextId) => {
      const cleanId = String(nextId);
      setActiveChildIdState(cleanId);
      fetchChildDetails(cleanId, selectedYear);
    },
    [fetchChildDetails, selectedYear]
  );

  const refreshActiveChild = useCallback(() => {
    if (activeChildId) return fetchChildDetails(activeChildId, selectedYear);
    return refreshAll();
  }, [activeChildId, selectedYear, fetchChildDetails, refreshAll]);

  const fetchExamMemo = useCallback(
    async (examinationId) => {
      if (!examinationId || !activeChildId) return null;
      const cacheKey = `${activeChildId}_${examinationId}`;
      if (memoMap[cacheKey]) return memoMap[cacheKey];
      try {
        const res = await parentApi.getStudentResultMemo(examinationId, activeChildId);
        if (res?.data && Array.isArray(res.data.subjects) && res.data.subjects.length > 0) {
          setMemoMap((prev) => ({ ...prev, [cacheKey]: res.data }));
          return res.data;
        }
      } catch {
        // Fallback to building memo from student marks if memo endpoint unavailable
      }
      const allMarks = marksMap[activeChildId] || [];
      const matching = allMarks.filter((m) => String(m.examinationId) === String(examinationId));
      if (matching.length > 0) {
        const subjects = matching.map((m) => ({
          subjectId: m.subjectId,
          subjectCode: m.subjectCode || `SUB-${m.subjectId}`,
          subjectName: m.subjectName || `Subject ${m.subjectId}`,
          maxMarks: m.maxMarks || 100,
          passingMarks: m.passingMarks || 35,
          internalMarks: m.internalMarks || 0,
          practicalMarks: m.practicalMarks || 0,
          theoryMarks: m.theoryMarks ?? m.totalMarks ?? 0,
          totalMarks: m.totalMarks ?? m.theoryMarks ?? 0,
          resultStatus: m.isPass === false ? 'FAIL' : 'PASS',
        }));
        const totalMarks = subjects.reduce((s, x) => s + (x.totalMarks || 0), 0);
        const maxTotalMarks = subjects.reduce((s, x) => s + (x.maxMarks || 0), 0);
        const percentage = maxTotalMarks > 0 ? Math.round((totalMarks / maxTotalMarks) * 1000) / 10 : 0;
        const built = {
          examinationId,
          totalMarks,
          maxTotalMarks,
          percentage,
          grade: percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B+' : percentage >= 60 ? 'B' : 'Pass',
          resultStatus: subjects.every((s) => s.resultStatus === 'PASS') ? 'PASS' : 'FAIL',
          subjects,
        };
        setMemoMap((prev) => ({ ...prev, [cacheKey]: built }));
        return built;
      }
      return null;
    },
    [activeChildId, memoMap, marksMap]
  );

  const availableChildren = useMemo(() => {
    return rawChildren.map((base) => {
      const detail = detailedMap[base.id];
      const merged = detail ? normalizeChildRecord({ ...base.raw, ...detail }, base) : base;
      const resolvedAcademicYearId =
        merged?.academicYearId ?? selectedYear?.academicYearId ?? selectedYear?.id ?? null;
      const mergedWithScope = merged
        ? { ...merged, academicYearId: resolvedAcademicYearId }
        : merged;
      const att = transformAttendanceOverview(attendanceMap[base.id]);
      const subjectRecords = transformSubjectAttendance(subjectAttendanceMap[base.id]);
      const fee = transformFeeDetails(feeMap[base.id], mergedWithScope);
      const academics = deriveAcademicsSummary(detail || base.raw, resultsMap[base.id], marksMap[base.id]);
      return {
        ...mergedWithScope,
        attendance: {
          ...att,
          overall: att.totalWorkingDays > 0 ? att.overall : base.raw?.attendancePercentage ?? att.overall,
          subjectRecords,
        },
        fees: fee,
        academics,
      };
    });
  }, [rawChildren, detailedMap, attendanceMap, subjectAttendanceMap, feeMap, resultsMap, marksMap]);

  const child = useMemo(() => {
    return availableChildren.find((c) => c.id === String(activeChildId)) || availableChildren[0] || null;
  }, [availableChildren, activeChildId]);

  const results = useMemo(() => {
    if (!child) return [];
    const list = resultsMap[child.id] || [];
    return list.map((r, idx) => ({
      id: String(r.resultId || `res-${idx}`),
      resultId: r.resultId,
      examinationId: r.examinationId,
      examName: r.examinationName || `Examination #${r.examinationId || idx + 1}`,
      examCode: r.examCode || 'EXAM',
      academicYear: r.academicYear || selectedYear?.name || child.academicYear,
      period: r.academicYear || 'Academic Session',
      obtainedMarks: r.totalMarks || 0,
      maxMarks: r.maxTotalMarks || 0,
      percentage:
        typeof r.percentage === 'number'
          ? `${r.percentage.toFixed(1)}%`
          : r.percentage
          ? `${r.percentage}%`
          : '--',
      grade: r.grade || '--',
      sgpa: typeof r.percentage === 'number' ? (r.percentage / 10).toFixed(1) : '--',
      resultStatus: r.resultStatus || ((r.totalMarks || 0) > 0 ? 'Passed' : 'Pending'),
      classRank: r.rank ? `#${r.rank}` : '--',
      publishedAt: r.publishedAt ? formatParentDate(r.publishedAt) : '--',
    }));
  }, [child, resultsMap, selectedYear]);

  const examinations = useMemo(() => (child ? examinationsMap[child.id] || [] : []), [child, examinationsMap]);
  const rawTimetable = useMemo(() => (child ? timetableMap[child.id] || [] : []), [child, timetableMap]);
  const curriculumSubjects = useMemo(() => {
    if (!child) return [];
    return (curriculumMap[child.id] || []).map((sub, idx) => ({
      id: String(sub.subjectId || sub.id || idx + 1),
      subjectId: sub.subjectId || sub.id,
      code: sub.subjectCode || `SUB-${sub.subjectId || idx + 1}`,
      name: sub.subjectName || `Subject ${idx + 1}`,
      credits: sub.credits || (sub.totalMarks ? Math.round(sub.totalMarks / 25) : 4),
      totalMarks: sub.totalMarks || 100,
      passingMarks: sub.passingMarks || 35,
      internalMarks: sub.internalMarks || 0,
      weeklyLectures: sub.weeklyLectures || sub.weeklyPeriods || 4,
      faculty: sub.facultyName || 'Subject Faculty',
    }));
  }, [child, curriculumMap]);

  const parentUser = useMemo(() => {
    const raw = child ? detailedMap[child.id] || child.raw : null;
    const baseName =
      raw?.fatherName || raw?.guardianName || raw?.motherName || user?.name || 'Parent / Guardian';
    const relation = raw?.fatherName ? 'Father' : raw?.motherName ? 'Mother' : 'Guardian';
    const rawAddress =
      raw?.address ||
      [raw?.city, raw?.district, raw?.state, raw?.pincode].filter(Boolean).join(', ') ||
      '--';
    return {
      id: String(user?.id || 'parent'),
      name: baseName,
      relation,
      mobile:
        contactOverrides.mobile ||
        raw?.fatherMobile ||
        raw?.guardianMobile ||
        raw?.motherMobile ||
        user?.mobile ||
        user?.phone ||
        '--',
      altMobile: raw?.motherMobile || raw?.guardianMobile || '--',
      email:
        contactOverrides.email ||
        raw?.parentGuardianEmail ||
        user?.email ||
        '--',
      altEmail: raw?.email || '--',
      emergencyContact:
        raw?.guardianMobile || raw?.fatherMobile || contactOverrides.mobile || '--',
      address: contactOverrides.address || rawAddress,
      aadhaarMasked: raw?.aadhaarNumber ? `XXXX-XXXX-${String(raw.aadhaarNumber).slice(-4)}` : '--',
      motherName: raw?.motherName || '--',
    };
  }, [child, detailedMap, user, contactOverrides]);

  const announcements = useMemo(() => {
    const list = [];
    holidays.forEach((h, idx) => {
      const name = h.holidayName || h.name || `Holiday #${idx + 1}`;
      const start = h.startDate || h.holidayDate || '';
      const end = h.endDate || start;
      const dateStr = end && end !== start ? `${formatParentDate(start)} – ${formatParentDate(end)}` : formatParentDate(start);
      list.push({
        id: `hol-${h.id || h.holidayId || idx}`,
        title: `${name} (${h.holidayType || 'Holiday'})`,
        category: 'Holidays',
        date: dateStr,
        priority: 'Important',
        summary: h.description || `Declared holiday on ${dateStr}. Applies to ${h.appliesTo || 'All Students'}.`,
        author: 'College Administration',
      });
    });
    examinations.forEach((ex, idx) => {
      const examName = ex.examinationName || ex.examName || ex.name || `Examination #${idx + 1}`;
      list.push({
        id: `exam-${ex.examinationId || ex.id || idx}`,
        title: `${examName} — Schedule`,
        category: 'Examinations',
        date: ex.startDate ? formatParentDate(ex.startDate) : 'Scheduled',
        priority: 'High',
        summary: `Official timetable and admit card instructions published for ${examName}.`,
        author: 'Controller of Examinations',
      });
    });
    notices.forEach((n, idx) => {
      list.push({
        id: `notice-${n.id || idx}`,
        title: n.title || n.heading || `Notice #${idx + 1}`,
        category: n.category || 'Academic',
        date: n.date ? formatParentDate(n.date) : 'Recent',
        priority: n.priority || 'General',
        summary: n.description || n.message || n.summary || '',
        author: n.publisher || n.author || 'Administration',
      });
    });
    calendarEvents.forEach((c, idx) => {
      if (c.title) {
        list.push({
          id: `cal-${c.id || idx}`,
          title: c.title,
          category: c.eventType || 'Events',
          date: c.startDate ? formatParentDate(c.startDate) : 'Calendar',
          priority: 'General',
          summary: c.description || c.title,
          author: 'Academic Office',
        });
      }
    });
    return list;
  }, [holidays, examinations, notices, calendarEvents]);

  const events = useMemo(() => {
    const holEvents = holidays.map((h, idx) => ({
      id: `ev-hol-${h.id || idx}`,
      title: `${h.holidayName || h.name} (${h.holidayType || 'Holiday'})`,
      date: formatParentDate(h.startDate || h.holidayDate),
      time: 'All Day',
      location: 'Campus Holiday',
      category: 'Holidays',
      rsvpRequired: false,
      description: h.description || 'Institutional holiday.',
    }));
    const calEvs = calendarEvents.map((c, idx) => ({
      id: `ev-cal-${c.id || idx}`,
      title: c.title || `Campus Event #${idx + 1}`,
      date: formatParentDate(c.startDate),
      time: c.startTime || 'Scheduled',
      location: c.location || 'Main Campus',
      category: c.eventType || 'Events',
      rsvpRequired: Boolean(c.rsvpRequired),
      description: c.description || '',
    }));
    return [...calEvs, ...holEvents];
  }, [holidays, calendarEvents]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.isRead && !n.read).length,
    [notifications]
  );

  const value = useMemo(
    () => ({
      loading,
      error,
      availableChildren,
      activeChildId,
      setActiveChildId,
      child,
      childFee: child?.fees || null,
      results,
      examinations,
      curriculumSubjects,
      rawTimetable,
      academicYears,
      selectedYear,
      setSelectedYear,
      holidays,
      announcements,
      events,
      notifications,
      setNotifications,
      unreadNotifications,
      parentUser,
      setContactOverrides,
      memoMap,
      fetchExamMemo,
      refreshAll,
      refreshActiveChild,
    }),
    [
      loading,
      error,
      availableChildren,
      activeChildId,
      setActiveChildId,
      child,
      results,
      examinations,
      curriculumSubjects,
      rawTimetable,
      academicYears,
      selectedYear,
      holidays,
      announcements,
      events,
      notifications,
      unreadNotifications,
      parentUser,
      memoMap,
      fetchExamMemo,
      refreshAll,
      refreshActiveChild,
    ]
  );

  return <ParentContext.Provider value={value}>{children}</ParentContext.Provider>;
}

export function useParent() {
  const ctx = useContext(ParentContext);
  if (!ctx) {
    throw new Error('useParent must be used within ParentProvider');
  }
  return ctx;
}
