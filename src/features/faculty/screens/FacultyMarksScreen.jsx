import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Switch,
  Modal,
  SafeAreaView,
  Alert,
  Share,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import SelectSheetModal from '../components/SelectSheetModal';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const LOCKED_EVAL_STATUSES = new Set(['VERIFIED', 'APPROVED', 'PUBLISHED']);

const unwrapList = (raw, keys = []) => {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const k of ['items', 'data', 'records', 'students', ...keys]) {
      if (Array.isArray(raw[k])) return raw[k];
    }
  }
  return [];
};

const normalizeEvaluation = (ev, idx) => ({
  ...ev,
  evaluationId: ev?.evaluationId ?? ev?.id ?? `eval-${idx}`,
  examinationId: Number(ev?.examinationId ?? ev?.examId ?? 0),
  sectionId: Number(ev?.sectionId ?? 0),
  subjectId: Number(ev?.subjectId ?? 0),
  examName:
    ev?.examinationName ||
    ev?.examName ||
    ev?.title ||
    `Exam #${ev?.examinationId ?? ev?.examId ?? '--'}`,
  section: ev?.sectionName || ev?.section || `Section #${ev?.sectionId ?? '--'}`,
  subjectName: ev?.subjectName || `Subject #${ev?.subjectId ?? '--'}`,
  rejectionReason: ev?.rejectionReason || ev?.adminRemarks || '',
});

const isExamMatchingGroup = (exam, groupName) => {
  if (!groupName || groupName === 'All') return true;
  const g = groupName.trim().toLowerCase();
  const hay = [
    exam.groupName,
    exam.academicLevelName,
    exam.programName,
    exam.examName,
    exam.name,
    exam.examCode,
    Array.isArray(exam.groupNames) ? exam.groupNames.join(' ') : '',
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return !hay || hay.includes(g) || exam.isGeneral;
};

function statusBadgeVariant(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'APPROVED' || s === 'PUBLISHED') return 'success';
  if (s === 'SUBMITTED' || s === 'VERIFIED') return 'info';
  if (s === 'REJECTED') return 'danger';
  return 'warning';
}

export default function FacultyMarksScreen({ route }) {
  const { staffId } = useFaculty();
  const [activeTab, setActiveTab] = useState('entry'); // 'entry' | 'report'

  // Context options
  const [groups, setGroups] = useState([]);
  const [sections, setSections] = useState([]);
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [completedOnly, setCompletedOnly] = useState(true);

  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [activeEvaluation, setActiveEvaluation] = useState(null);

  const [pickerType, setPickerType] = useState(null); // 'group' | 'section' | 'exam' | 'subject'
  const [rows, setRows] = useState([]);
  const [evalStatus, setEvalStatus] = useState('NOT STARTED');
  const [rejectionNote, setRejectionNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Report filter & results modal
  const [reportFilter, setReportFilter] = useState('ALL');
  const [reportSearch, setReportSearch] = useState('');
  const [reportExamFilter, setReportExamFilter] = useState('ALL');
  const [viewEval, setViewEval] = useState(null);
  const [viewEvalLoading, setViewEvalLoading] = useState(false);

  const loadBootstrap = useCallback(async () => {
    try {
      const [ttRes, allocRes, exRes, evalRes] = await Promise.allSettled([
        facultyApi.getTimetable(staffId),
        facultyApi.getSubjectAllocations(staffId),
        facultyApi.getExaminations(),
        facultyApi.getEvaluations(staffId),
      ]);
      const ttSlots = ttRes.status === 'fulfilled' ? unwrapList(ttRes.value?.data) : [];
      const allocSlots = allocRes.status === 'fulfilled' ? unwrapList(allocRes.value?.data) : [];
      const slots = [...ttSlots, ...allocSlots];

      const grpMap = new Map();
      grpMap.set('All', { value: 'All', label: 'All Groups / Streams', subtitle: 'All assigned sections' });
      const secMap = new Map();
      const subMap = new Map();
      slots.forEach((s) => {
        const gName = s.groupName || s.programName || s.academicLevelName || '';
        if (gName && !grpMap.has(gName)) {
          grpMap.set(gName, {
            value: gName,
            label: gName,
            subtitle: s.academicLevelName || 'Group / Stream',
          });
        }
        if (s.sectionId && !secMap.has(Number(s.sectionId))) {
          secMap.set(Number(s.sectionId), {
            value: Number(s.sectionId),
            label: s.sectionName || `Section #${s.sectionId}`,
            subtitle: [s.groupName, s.academicLevelName].filter(Boolean).join(' • '),
            groupName: gName,
          });
        }
        if (s.subjectId && !subMap.has(Number(s.subjectId))) {
          subMap.set(Number(s.subjectId), {
            value: Number(s.subjectId),
            label: s.subjectName || `Subject #${s.subjectId}`,
            subtitle: s.subjectCode || '',
          });
        }
      });

      const grpList = Array.from(grpMap.values());
      const secList = Array.from(secMap.values());
      const subList = Array.from(subMap.values());

      const rawEvalData = evalRes.status === 'fulfilled' ? evalRes.value?.data : null;
      const evalArr = Array.isArray(rawEvalData)
        ? rawEvalData
        : rawEvalData && typeof rawEvalData === 'object' && (rawEvalData.evaluationId || rawEvalData.id)
        ? [rawEvalData]
        : unwrapList(rawEvalData, ['evaluations']);
      const normalizedEvals = evalArr.map(normalizeEvaluation);

      // Enrich section & subject maps from evaluations if missing in timetable
      normalizedEvals.forEach((ev) => {
        if (ev.sectionId && !secMap.has(ev.sectionId)) {
          secMap.set(ev.sectionId, { value: ev.sectionId, label: ev.section, subtitle: '' });
        }
        if (ev.subjectId && !subMap.has(ev.subjectId)) {
          subMap.set(ev.subjectId, { value: ev.subjectId, label: ev.subjectName, subtitle: '' });
        }
      });

      const exRaw = exRes.status === 'fulfilled' ? unwrapList(exRes.value?.data, ['examinations']) : [];
      const exList = exRaw.map((e) => ({
        ...e,
        value: Number(e.examinationId || e.id),
        label: e.examName || e.name || `Exam #${e.examinationId || e.id}`,
        subtitle: `${e.examCode || ''} • ${e.examMode || 'REGULAR'} • ${e.status || 'Scheduled'}`,
      }));

      setGroups(grpList);
      setSections(Array.from(secMap.values()));
      setSubjects(Array.from(subMap.values()));
      setExams(exList);
      setEvaluations(normalizedEvals);

      const routeSecId = route?.params?.sectionId ? Number(route.params.sectionId) : null;
      const routeSec = routeSecId ? secList.find((s) => s.value === routeSecId) : null;

      setSelectedGroup((prev) => prev || grpList[0] || null);
      setSelectedSection((prev) => routeSec || prev || secList[0] || null);
      setSelectedSubject((prev) => prev || subList[0] || null);
      setSelectedExam((prev) => {
        if (prev) return prev;
        const comp = exList.find((e) => String(e.status || '').toUpperCase() === 'COMPLETED');
        return comp || exList[0] || null;
      });
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load marks context.');
    }
  }, [staffId, route?.params?.sectionId]);

  useFocusEffect(
    useCallback(() => {
      loadBootstrap();
    }, [loadBootstrap])
  );

  const visibleSections = useMemo(() => {
    if (!selectedGroup || selectedGroup.value === 'All') return sections;
    return sections.filter((s) => !s.groupName || s.groupName === selectedGroup.value);
  }, [sections, selectedGroup]);

  const visibleExams = useMemo(() => {
    const byGroup = exams.filter((e) => isExamMatchingGroup(e, selectedGroup?.value));
    const pool = byGroup.length > 0 ? byGroup : exams;
    if (!completedOnly) return pool;
    const comp = pool.filter((e) => String(e.status || '').toUpperCase() === 'COMPLETED');
    return comp.length > 0 ? comp : pool;
  }, [exams, selectedGroup, completedOnly]);

  const isObjective = useMemo(() => {
    const mode = activeEvaluation?.mode || selectedExam?.examMode || '';
    return String(mode).toUpperCase() === 'OBJECTIVE';
  }, [activeEvaluation, selectedExam]);

  const examConfig = useMemo(() => {
    const src = activeEvaluation || {};
    const maxTotalRaw = Number(src.maxMarks ?? selectedExam?.maxTotal ?? selectedExam?.maxMarks ?? 0);
    const maxInternal = Number(src.internalMax ?? selectedExam?.maxInternal ?? 0);
    const maxPractical = Number(src.practicalMax ?? selectedExam?.maxPractical ?? 0);
    let maxTheory = Number(src.theoryMax ?? selectedExam?.maxTheory ?? 0);
    if (!isObjective && maxTheory === 0 && maxInternal === 0 && maxPractical === 0) {
      maxTheory = maxTotalRaw || 100;
    }
    const maxTotal =
      maxTotalRaw ||
      (isObjective ? 100 : maxTheory + maxInternal + maxPractical) ||
      100;
    return {
      isObjective,
      maxTheory,
      maxInternal,
      maxPractical,
      maxTotal,
      showInternal: !isObjective && maxInternal > 0,
      showPractical: !isObjective && maxPractical > 0,
      showTheory: !isObjective,
    };
  }, [activeEvaluation, selectedExam, isObjective]);

  const mapStudentRows = useCallback(
    (list, cfgMaxTotal) =>
      list.map((s, idx) => {
        const absent = Boolean(s.isAbsent ?? s.absent);
        const total = Number(s.totalMarks ?? s.totalScore ?? s.obtainedMarks ?? 0);
        const denom = cfgMaxTotal || 100;
        return {
          studentId: s.studentId ?? s.id ?? idx,
          rollNo: s.rollNo || s.rollNumber || '--',
          name: s.studentName || s.name || s.fullName || 'Student',
          internal:
            s.internalMarks !== undefined && s.internalMarks !== null
              ? String(s.internalMarks)
              : String(s.internal ?? ''),
          practical:
            s.practicalMarks !== undefined && s.practicalMarks !== null
              ? String(s.practicalMarks)
              : String(s.practical ?? ''),
          theory:
            s.theoryMarks !== undefined && s.theoryMarks !== null
              ? String(s.theoryMarks)
              : String(s.theory ?? ''),
          obtainedMarks:
            s.obtainedMarks !== undefined && s.obtainedMarks !== null
              ? String(s.obtainedMarks)
              : '',
          totalScore: absent ? 0 : total,
          percentage: absent ? '0.00%' : `${((total / denom) * 100).toFixed(2)}%`,
          absent,
          remarks: s.remarks || '',
        };
      }),
    []
  );

  const loadEntryRows = useCallback(async () => {
    if (!selectedSection || !selectedExam || !selectedSubject) return;
    const matchedEval = evaluations.find(
      (e) =>
        Number(e.examinationId) === Number(selectedExam.value) &&
        Number(e.sectionId) === Number(selectedSection.value) &&
        Number(e.subjectId) === Number(selectedSubject.value)
    );
    setActiveEvaluation(matchedEval || null);

    if (matchedEval?.evaluationId && typeof matchedEval.evaluationId === 'number') {
      try {
        const res = await facultyApi.getEvaluationStudents(matchedEval.evaluationId);
        const data = res?.data || {};
        const mergedEval = { ...matchedEval, ...data };
        setActiveEvaluation(mergedEval);
        const list = Array.isArray(data.students)
          ? data.students
          : Array.isArray(data)
          ? data
          : [];
        if (list.length > 0) {
          const maxT = Number(mergedEval.maxMarks || selectedExam.maxTotal || 100);
          setRows(mapStudentRows(list, maxT));
          setEvalStatus(mergedEval.status || 'DRAFT');
          setRejectionNote(
            String(mergedEval.status || '').toUpperCase() === 'REJECTED'
              ? mergedEval.rejectionReason || mergedEval.adminRemarks || ''
              : ''
          );
          return;
        }
      } catch (err) {
        console.warn('getEvaluationStudents fallback:', err?.message || err);
      }
    }

    try {
      let stuRes = await facultyApi
        .getSectionStudentsRoster(selectedSection.value)
        .catch(() => null);
      let list = unwrapList(stuRes?.data);
      if (list.length === 0) {
        stuRes = await facultyApi.getDailyStudents({ sectionId: selectedSection.value });
        list = unwrapList(stuRes?.data);
      }
      setRows(mapStudentRows(list, Number(selectedExam.maxTotal || 100)));
      setEvalStatus(matchedEval?.status || 'NOT STARTED');
      setRejectionNote(
        String(matchedEval?.status || '').toUpperCase() === 'REJECTED'
          ? matchedEval?.rejectionReason || ''
          : ''
      );
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load students for marks entry.');
    }
  }, [selectedSection, selectedExam, selectedSubject, evaluations, mapStudentRows]);

  useEffect(() => {
    loadEntryRows();
  }, [loadEntryRows]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBootstrap();
    setRefreshing(false);
  };

  const isLocked = LOCKED_EVAL_STATUSES.has(String(evalStatus || '').toUpperCase());

  const updateScore = (studentId, field, rawVal) => {
    if (isLocked) return;
    const cleaned = field === 'remarks' ? rawVal : rawVal.replace(/[^0-9]/g, '');
    setRows((prev) =>
      prev.map((r) => {
        if (r.studentId !== studentId) return r;
        const next = { ...r, [field]: cleaned };
        if (field !== 'remarks') {
          const max = examConfig.maxTotal || 100;
          if (examConfig.isObjective) {
            const val = Math.min(Number(cleaned || 0), max);
            next.obtainedMarks = cleaned === '' ? '' : String(val);
            next.totalScore = val;
            next.percentage = `${((val / max) * 100).toFixed(2)}%`;
          } else {
            const intVal = examConfig.showInternal ? Math.min(Number(next.internal || 0), examConfig.maxInternal) : 0;
            const pracVal = examConfig.showPractical ? Math.min(Number(next.practical || 0), examConfig.maxPractical) : 0;
            const thVal = examConfig.showTheory ? Math.min(Number(next.theory || 0), examConfig.maxTheory) : 0;
            if (field === 'internal' && next.internal !== '') next.internal = String(intVal);
            if (field === 'practical' && next.practical !== '') next.practical = String(pracVal);
            if (field === 'theory' && next.theory !== '') next.theory = String(thVal);
            const total = intVal + pracVal + thVal;
            next.totalScore = total;
            next.percentage = `${((total / max) * 100).toFixed(2)}%`;
          }
        }
        return next;
      })
    );
  };

  const toggleAbsent = (studentId) => {
    if (isLocked) return;
    setRows((prev) =>
      prev.map((r) => {
        if (r.studentId !== studentId) return r;
        const nextAbs = !r.absent;
        return {
          ...r,
          absent: nextAbs,
          internal: nextAbs ? '0' : '',
          practical: nextAbs ? '0' : '',
          theory: nextAbs ? '0' : '',
          obtainedMarks: nextAbs ? '0' : '',
          totalScore: 0,
          percentage: '0.00%',
          remarks: nextAbs ? 'Absent' : '',
        };
      })
    );
  };

  const handleSave = async (submit = false) => {
    if (!selectedSection || !selectedExam || !selectedSubject || rows.length === 0) return;
    const numericEvalId =
      typeof activeEvaluation?.evaluationId === 'number'
        ? activeEvaluation.evaluationId
        : Number(activeEvaluation?.evaluationId) || null;
    setSaving(true);
    try {
      const studentsPayload = rows.map((r) => ({
        studentId: r.studentId,
        internalMarks: examConfig.showInternal ? Number(r.internal || 0) : 0,
        practicalMarks: examConfig.showPractical ? Number(r.practical || 0) : 0,
        theoryMarks: examConfig.showTheory ? Number(r.theory || 0) : 0,
        obtainedMarks: Number(r.totalScore || 0),
        totalMarks: Number(r.totalScore || 0),
        isAbsent: Boolean(r.absent),
        remarks: r.remarks || '',
      }));

      const draftPayload = {
        evaluationId: numericEvalId,
        subjectId: selectedSubject.value,
        sectionId: selectedSection.value,
        examinationId: selectedExam.value,
        students: studentsPayload,
      };

      if (submit) {
        await facultyApi
          .saveMarksBulk({
            evaluationId: numericEvalId || undefined,
            examinationId: selectedExam.value,
            sectionId: selectedSection.value,
            subjectId: selectedSubject.value,
            marks: studentsPayload.map((st) => ({
              ...st,
              examinationId: selectedExam.value,
              sectionId: selectedSection.value,
              subjectId: selectedSubject.value,
            })),
          })
          .catch(() => null);

        if (numericEvalId) {
          await facultyApi.saveMarksDraft(numericEvalId, draftPayload);
          if (String(evalStatus || '').toUpperCase() === 'REJECTED') {
            await facultyApi.resubmitMarksEvaluation(numericEvalId, draftPayload);
          } else {
            await facultyApi.submitMarksEvaluation(numericEvalId, draftPayload);
          }
        }
        setEvalStatus('SUBMITTED');
        Alert.alert('Submitted', 'Marks submitted for Admin verification.');
      } else {
        if (!numericEvalId) {
          Alert.alert(
            'Evaluation Not Assigned',
            'No evaluation draft slot was returned for this exam/section/subject combination.'
          );
          return;
        }
        await facultyApi.saveMarksDraft(numericEvalId, draftPayload);
        setEvalStatus('DRAFT');
        Alert.alert('Draft Saved', 'Marks draft saved successfully.');
      }
      await loadBootstrap();
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not save marks.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenViewResults = async (ev) => {
    setViewEval({ ...ev, rows: ev.rows || [] });
    if (ev.rows?.length || !ev.evaluationId) return;
    setViewEvalLoading(true);
    try {
      const res = await facultyApi.getEvaluationStudents(ev.evaluationId);
      const data = res?.data || {};
      const list = Array.isArray(data.students)
        ? data.students
        : Array.isArray(data)
        ? data
        : [];
      const mapped = mapStudentRows(list, Number(data.maxMarks || ev.maxMarks || 100));
      setViewEval({ ...ev, ...data, rows: mapped });
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load evaluation results.');
    } finally {
      setViewEvalLoading(false);
    }
  };

  const evalSummaryCounts = useMemo(() => {
    const count = { total: evaluations.length, submitted: 0, verified: 0, approved: 0, rejected: 0 };
    evaluations.forEach((e) => {
      const st = String(e.status || '').toUpperCase();
      if (st === 'SUBMITTED') count.submitted += 1;
      else if (st === 'VERIFIED') count.verified += 1;
      else if (st === 'APPROVED' || st === 'PUBLISHED') count.approved += 1;
      else if (st === 'REJECTED') count.rejected += 1;
    });
    return count;
  }, [evaluations]);

  const reportExamOptions = useMemo(() => {
    const names = new Set(['ALL']);
    evaluations.forEach((e) => {
      if (e.examName) names.add(e.examName);
    });
    return Array.from(names);
  }, [evaluations]);

  const filteredEvaluations = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return evaluations.filter((e) => {
      if (reportFilter !== 'ALL' && String(e.status || '').toUpperCase() !== reportFilter) {
        return false;
      }
      if (reportExamFilter !== 'ALL' && e.examName !== reportExamFilter) {
        return false;
      }
      if (!q) return true;
      return `${e.subjectName} ${e.examName} ${e.section} ${e.rejectionReason || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [evaluations, reportFilter, reportExamFilter, reportSearch]);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Segmented Tabs */}
      <View style={styles.segmentWrap}>
        {[
          { key: 'entry', label: 'Marks Entry' },
          { key: 'report', label: `Evaluations (${evaluations.length})` },
        ].map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {activeTab === 'entry' ? (
          <>
            {/* Context Pickers */}
            <Card style={styles.contextCard} padding={spacing.md}>
              <PickerRow
                label="Group"
                value={selectedGroup?.label || 'All Groups / Streams'}
                onPress={() => setPickerType('group')}
              />
              <PickerRow
                label="Section"
                value={selectedSection?.label || 'Select Section'}
                onPress={() => setPickerType('section')}
              />
              <PickerRow
                label="Examination"
                value={selectedExam?.label || 'Select Examination'}
                onPress={() => setPickerType('exam')}
              />
              <PickerRow
                label="Subject"
                value={selectedSubject?.label || 'Select Subject'}
                onPress={() => setPickerType('subject')}
                last
              />
              <View style={styles.completedToggleRow}>
                <Text style={styles.completedToggleText}>Completed Exams Only</Text>
                <Switch
                  value={completedOnly}
                  onValueChange={setCompletedOnly}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.white}
                />
              </View>
            </Card>

            {/* Status & Rejection Banner */}
            <View style={styles.statusRow}>
              <Text style={styles.statusMeta}>
                Max Marks: {examConfig.maxTotal} ({examConfig.isObjective ? 'Objective' : 'Regular'})
              </Text>
              <Badge text={evalStatus} variant={statusBadgeVariant(evalStatus)} />
            </View>

            {evalStatus === 'REJECTED' && rejectionNote ? (
              <Card style={styles.rejectBanner} padding={spacing.md}>
                <Text style={styles.rejectTitle}>Rejected by Admin</Text>
                <Text style={styles.rejectText}>{rejectionNote}</Text>
              </Card>
            ) : null}

            {/* Unified Student Scores Register Card */}
            <Card padding={spacing.md} style={styles.scoreCard}>
              <Text style={[styles.studentName, { marginBottom: spacing.xs }]}>
                Student Marks Register ({rows.length})
              </Text>
              {rows.length === 0 ? (
                <Text style={styles.totalText}>Select Section, Exam and Subject to load student roster.</Text>
              ) : (
                rows.map((r, idx) => {
                  const isLast = idx === rows.length - 1;
                  return (
                    <View key={r.studentId} style={[styles.scoreRow, !isLast && styles.rowDivider]}>
                      <View style={styles.scoreHead}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.studentName}>
                            {r.rollNo}. {r.name}
                          </Text>
                          <Text style={styles.totalText}>
                            Total: {r.absent ? 'Absent' : `${r.totalScore} / ${examConfig.maxTotal} (${r.percentage})`}
                          </Text>
                        </View>
                        <View style={styles.absentWrap}>
                          <Text style={styles.absentLabel}>Absent</Text>
                          <Switch
                            value={Boolean(r.absent)}
                            disabled={isLocked}
                            onValueChange={() => toggleAbsent(r.studentId)}
                            trackColor={{ false: colors.border, true: colors.danger }}
                            thumbColor={colors.white}
                          />
                        </View>
                      </View>

                      {!r.absent && (
                        <View style={styles.inputsRow}>
                          {examConfig.isObjective ? (
                            <View style={styles.markInputBox}>
                              <Text style={styles.inputLabel} numberOfLines={1}>Obtained / {examConfig.maxTotal}</Text>
                              <TextInput
                                value={String(r.obtainedMarks ?? '')}
                                editable={!isLocked}
                                keyboardType="number-pad"
                                placeholder={`0-${examConfig.maxTotal}`}
                                onChangeText={(v) => updateScore(r.studentId, 'obtainedMarks', v)}
                                style={styles.numInput}
                              />
                            </View>
                          ) : (
                            <>
                              {examConfig.showInternal && (
                                <View style={styles.markInputBox}>
                                  <Text style={styles.inputLabel} numberOfLines={1}>Int / {examConfig.maxInternal}</Text>
                                  <TextInput
                                    value={String(r.internal ?? '')}
                                    editable={!isLocked}
                                    keyboardType="number-pad"
                                    placeholder={`0-${examConfig.maxInternal}`}
                                    onChangeText={(v) => updateScore(r.studentId, 'internal', v)}
                                    style={styles.numInput}
                                  />
                                </View>
                              )}
                              {examConfig.showPractical && (
                                <View style={styles.markInputBox}>
                                  <Text style={styles.inputLabel} numberOfLines={1}>Prac / {examConfig.maxPractical}</Text>
                                  <TextInput
                                    value={String(r.practical ?? '')}
                                    editable={!isLocked}
                                    keyboardType="number-pad"
                                    placeholder={`0-${examConfig.maxPractical}`}
                                    onChangeText={(v) => updateScore(r.studentId, 'practical', v)}
                                    style={styles.numInput}
                                  />
                                </View>
                              )}
                              <View style={styles.markInputBox}>
                                <Text style={styles.inputLabel} numberOfLines={1}>Theory / {examConfig.maxTheory}</Text>
                                <TextInput
                                  value={String(r.theory ?? '')}
                                  editable={!isLocked}
                                  keyboardType="number-pad"
                                  placeholder={`0-${examConfig.maxTheory}`}
                                  onChangeText={(v) => updateScore(r.studentId, 'theory', v)}
                                  style={styles.numInput}
                                />
                              </View>
                            </>
                          )}
                        </View>
                      )}

                      <TextInput
                        value={r.remarks || ''}
                        editable={!isLocked && !r.absent}
                        placeholder="Optional remarks..."
                        placeholderTextColor={colors.textMuted}
                        maxLength={250}
                        onChangeText={(v) => updateScore(r.studentId, 'remarks', v)}
                        style={styles.remarksInput}
                      />
                    </View>
                  );
                })
              )}
            </Card>

            {!isLocked && rows.length > 0 && (
              <View style={styles.actionFooterRow}>
                <Button
                  title="Save Draft"
                  variant="outline"
                  loading={saving}
                  style={{ flex: 1 }}
                  onPress={() => handleSave(false)}
                />
                <Button
                  title="Submit Marks"
                  variant="primary"
                  loading={saving}
                  style={{ flex: 1 }}
                  onPress={() => handleSave(true)}
                />
              </View>
            )}
          </>
        ) : (
          <>
            {/* 5 Status KPI Summary (matching Web Evaluation Report) */}
            <View style={styles.kpiStrip}>
              {[
                { label: 'Total Evaluations', val: evalSummaryCounts.total, color: colors.primary },
                { label: 'Submitted', val: evalSummaryCounts.submitted, color: colors.info || colors.primary },
                { label: 'Verified', val: evalSummaryCounts.verified, color: colors.secondary },
                { label: 'Approved', val: evalSummaryCounts.approved, color: colors.success },
                { label: 'Rejected', val: evalSummaryCounts.rejected, color: colors.danger },
              ].map((k) => (
                <View key={k.label} style={styles.kpiMini}>
                  <Text style={[styles.kpiMiniVal, { color: k.color }]}>{k.val}</Text>
                  <Text style={styles.kpiMiniLbl}>{k.label}</Text>
                </View>
              ))}
            </View>

            {/* Unified Search & Filters Card */}
            <Card padding={spacing.md} style={{ marginBottom: spacing.md }}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={colors.textMuted} />
                <TextInput
                  value={reportSearch}
                  onChangeText={setReportSearch}
                  placeholder="Search exam, subject, or section..."
                  placeholderTextColor={colors.textMuted}
                  style={styles.searchInput}
                />
              </View>

              {reportExamOptions.length > 1 && (
                <View style={styles.filterChips}>
                  {reportExamOptions.map((ex) => {
                    const active = reportExamFilter === ex;
                    return (
                      <TouchableOpacity
                        key={ex}
                        style={[styles.chipBtn, active && styles.chipBtnActive]}
                        onPress={() => setReportExamFilter(ex)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{ex}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <View style={[styles.filterChips, { marginBottom: 0 }]}>
                {['ALL', 'DRAFT', 'PENDING', 'SUBMITTED', 'VERIFIED', 'APPROVED', 'PUBLISHED', 'REJECTED'].map((st) => {
                  const active = reportFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.chipBtn, active && styles.chipBtnActive]}
                      onPress={() => setReportFilter(st)}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{st}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Card>

            {/* Unified Evaluations Report Card */}
            <Card padding={spacing.md}>
              <Text style={[styles.studentName, { marginBottom: spacing.xs }]}>
                Evaluations ({filteredEvaluations.length})
              </Text>
              {filteredEvaluations.length === 0 ? (
                <Text style={styles.totalText}>No evaluations match the selected filters.</Text>
              ) : (
                filteredEvaluations.map((ev, idx) => {
                  const isLast = idx === filteredEvaluations.length - 1;
                  return (
                    <View key={String(ev.evaluationId)} style={[styles.scoreRow, !isLast && styles.rowDivider]}>
                      <View style={styles.scoreHead}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.studentName}>{ev.subjectName}</Text>
                          <Text style={styles.totalText}>
                            {ev.examName} • {ev.section}
                          </Text>
                        </View>
                        <Badge text={ev.status || 'PENDING'} variant={statusBadgeVariant(ev.status)} />
                      </View>
                      {ev.rejectionReason ? (
                        <Text style={styles.remarkNote}>{ev.rejectionReason}</Text>
                      ) : null}
                      <View style={styles.evalActions}>
                        {!LOCKED_EVAL_STATUSES.has(String(ev.status || '').toUpperCase()) && (
                          <Button
                            title="Edit Marks"
                            variant="outline"
                            size="sm"
                            style={{ flex: 1 }}
                            onPress={() => {
                              const sec = sections.find((s) => s.value === Number(ev.sectionId));
                              const ex = exams.find((e) => e.value === Number(ev.examinationId));
                              const sub = subjects.find((s) => s.value === Number(ev.subjectId));
                              if (sec) setSelectedSection(sec);
                              if (ex) setSelectedExam(ex);
                              if (sub) setSelectedSubject(sub);
                              setActiveTab('entry');
                            }}
                          />
                        )}
                        <Button
                          title="View Results"
                          variant="primary"
                          size="sm"
                          style={{ flex: 1 }}
                          onPress={() => handleOpenViewResults(ev)}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </Card>
          </>
        )}
      </ScrollView>

      {/* Pickers */}
      <SelectSheetModal
        visible={pickerType === 'group'}
        title="Select Group / Stream"
        options={groups}
        selectedValue={selectedGroup?.value}
        onSelect={(grp) => {
          setSelectedGroup(grp);
          const matchingSec = sections.find(
            (s) => grp.value === 'All' || !s.groupName || s.groupName === grp.value
          );
          if (matchingSec) setSelectedSection(matchingSec);
        }}
        onClose={() => setPickerType(null)}
      />
      <SelectSheetModal
        visible={pickerType === 'section'}
        title="Select Section"
        options={visibleSections}
        selectedValue={selectedSection?.value}
        onSelect={setSelectedSection}
        onClose={() => setPickerType(null)}
      />
      <SelectSheetModal
        visible={pickerType === 'exam'}
        title="Select Examination"
        options={visibleExams}
        selectedValue={selectedExam?.value}
        onSelect={setSelectedExam}
        onClose={() => setPickerType(null)}
      />
      <SelectSheetModal
        visible={pickerType === 'subject'}
        title="Select Subject"
        options={subjects}
        selectedValue={selectedSubject?.value}
        onSelect={setSelectedSubject}
        onClose={() => setPickerType(null)}
      />

      {/* View Results Modal */}
      <Modal
        visible={Boolean(viewEval)}
        transparent
        animationType="slide"
        onRequestClose={() => setViewEval(null)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{viewEval?.subjectName}</Text>
                <Text style={styles.totalText}>
                  {viewEval?.examName} • {viewEval?.section}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setViewEval(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              {viewEvalLoading ? (
                <Text style={styles.totalText}>Loading student results...</Text>
              ) : (viewEval?.rows || []).length === 0 ? (
                <Text style={styles.totalText}>No marks recorded for this evaluation yet.</Text>
              ) : (
                <>
                  {(viewEval?.rows || []).map((r, idx) => (
                    <View key={r.studentId || idx} style={styles.resultRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.resultName}>
                          {r.rollNo}. {r.name}
                        </Text>
                        <Text style={styles.resultSub}>
                          {r.absent
                            ? 'Absent'
                            : `Score: ${r.totalScore ?? r.obtainedMarks ?? 0} (${r.percentage || '--'})`}
                        </Text>
                      </View>
                      <Badge
                        text={r.absent ? 'AB' : String(r.totalScore ?? r.obtainedMarks ?? 0)}
                        variant={r.absent ? 'danger' : 'success'}
                      />
                    </View>
                  ))}
                  <Button
                    title="Share Results Summary"
                    variant="outline"
                    style={{ marginTop: spacing.md }}
                    onPress={() => {
                      const lines = [
                        `${viewEval?.subjectName || 'Marks'} — ${viewEval?.examName || ''} (${viewEval?.section || ''})`,
                        ...viewEval.rows.map(
                          (r) =>
                            `${r.rollNo}. ${r.name}: ${
                              r.absent ? 'Absent' : `${r.totalScore ?? r.obtainedMarks ?? 0} (${r.percentage || '--'})`
                            }`
                        ),
                      ];
                      Share.share({ title: 'Evaluation Results', message: lines.join('\n') }).catch(() => null);
                    }}
                  />
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function PickerRow({ label, value, onPress, last }) {
  return (
    <TouchableOpacity
      style={[styles.pickerRow, !last && styles.pickerBorder]}
      onPress={onPress}
    >
      <Text style={styles.pickerLabel}>{label}</Text>
      <View style={styles.pickerRight}>
        <Text style={styles.pickerValue} numberOfLines={1}>
          {value}
        </Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    padding: spacing.xs + 2,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  contextCard: {
    marginBottom: spacing.sm,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  pickerBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pickerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '65%',
  },
  pickerValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statusMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  rejectBanner: {
    backgroundColor: colors.dangerLight,
    marginBottom: spacing.sm,
  },
  rejectTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
  rejectText: {
    fontSize: 12,
    color: colors.danger,
    marginTop: 2,
  },
  scoreCard: {
    marginBottom: spacing.sm,
  },
  scoreRow: {
    paddingVertical: spacing.sm + 2,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  scoreHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  totalText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  absentWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  absentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  inputsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  markInputBox: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  numInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    height: 42,
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  remarksInput: {
    marginTop: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    height: 38,
    fontSize: 13,
    color: colors.text,
  },
  actionFooterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  filterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.md,
  },
  chipBtn: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  remarkNote: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  evalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '80%',
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.title,
    fontSize: 17,
  },
  modalBody: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  resultName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  resultSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  completedToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  completedToggleText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  kpiStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  kpiMini: {
    width: '31.5%',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiMiniVal: { fontSize: 15, fontWeight: '700' },
  kpiMiniLbl: { fontSize: 10, color: colors.textSecondary, marginTop: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 0 },
});
