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

function statusBadgeVariant(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'APPROVED' || s === 'PUBLISHED') return 'success';
  if (s === 'SUBMITTED' || s === 'VERIFIED') return 'info';
  if (s === 'REJECTED') return 'danger';
  return 'warning';
}

export default function FacultyMarksScreen() {
  const { staffId } = useFaculty();
  const [activeTab, setActiveTab] = useState('entry'); // 'entry' | 'report'

  // Context options
  const [sections, setSections] = useState([]);
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [evaluations, setEvaluations] = useState([]);

  const [selectedSection, setSelectedSection] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const [pickerType, setPickerType] = useState(null); // 'section' | 'exam' | 'subject'
  const [rows, setRows] = useState([]);
  const [evalStatus, setEvalStatus] = useState('NOT STARTED');
  const [rejectionNote, setRejectionNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Report filter & results modal
  const [reportFilter, setReportFilter] = useState('ALL');
  const [viewEval, setViewEval] = useState(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const [ttRes, exRes, evalRes] = await Promise.all([
        facultyApi.getTimetable(staffId),
        facultyApi.getExaminations(),
        facultyApi.getEvaluations(staffId),
      ]);
      const slots = Array.isArray(ttRes.data) ? ttRes.data : [];
      const secMap = new Map();
      const subMap = new Map();
      slots.forEach((s) => {
        if (s.sectionId && !secMap.has(Number(s.sectionId))) {
          secMap.set(Number(s.sectionId), {
            value: Number(s.sectionId),
            label: s.sectionName || `Section #${s.sectionId}`,
            subtitle: `${s.groupName || ''} • ${s.academicLevelName || ''}`,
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
      const secList = Array.from(secMap.values());
      const subList = Array.from(subMap.values());
      const exList = (Array.isArray(exRes.data) ? exRes.data : []).map((e) => ({
        ...e,
        value: Number(e.examinationId || e.id),
        label: e.examName || e.name,
        subtitle: `${e.examCode || ''} • ${e.examMode || 'REGULAR'}`,
      }));

      setSections(secList);
      setSubjects(subList);
      setExams(exList);
      setEvaluations(Array.isArray(evalRes.data) ? evalRes.data : []);

      if (!selectedSection && secList.length > 0) setSelectedSection(secList[0]);
      if (!selectedExam && exList.length > 0) setSelectedExam(exList[0]);
      if (!selectedSubject && subList.length > 0) setSelectedSubject(subList[0]);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load marks context.');
    }
  }, [staffId, selectedSection, selectedExam, selectedSubject]);

  useFocusEffect(
    useCallback(() => {
      loadBootstrap();
    }, [loadBootstrap])
  );

  const isObjective = useMemo(() => {
    return String(selectedExam?.examMode || '').toUpperCase() === 'OBJECTIVE';
  }, [selectedExam]);

  const examConfig = useMemo(() => {
    const maxTheory = Number(selectedExam?.maxTheory ?? 75);
    const maxInternal = Number(selectedExam?.maxInternal ?? 25);
    const maxPractical = Number(selectedExam?.maxPractical ?? 0);
    const maxTotal = Number(selectedExam?.maxTotal ?? (isObjective ? 100 : maxTheory + maxInternal + maxPractical));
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
  }, [selectedExam, isObjective]);

  const loadEntryRows = useCallback(async () => {
    if (!selectedSection || !selectedExam || !selectedSubject) return;
    const evalId = `${selectedSubject.value}_${selectedSection.value}_${selectedExam.value}`;
    const existing = evaluations.find((e) => e.evaluationId === evalId);

    if (existing && Array.isArray(existing.rows) && existing.rows.length > 0) {
      setRows(existing.rows.map((r) => ({ ...r })));
      setEvalStatus(existing.status || 'DRAFT');
      setRejectionNote(existing.status === 'REJECTED' ? existing.adminRemarks || '' : '');
      return;
    }

    try {
      const stuRes = await facultyApi.getDailyStudents({ sectionId: selectedSection.value });
      const list = Array.isArray(stuRes.data) ? stuRes.data : [];
      setRows(
        list.map((s) => ({
          studentId: s.studentId,
          rollNo: s.rollNo,
          name: s.name,
          internal: '',
          practical: '',
          theory: '',
          obtainedMarks: '',
          totalScore: 0,
          percentage: '0.00%',
          absent: false,
          remarks: '',
        }))
      );
      setEvalStatus('NOT STARTED');
      setRejectionNote('');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }, [selectedSection, selectedExam, selectedSubject, evaluations]);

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
    const evalId = `${selectedSubject.value}_${selectedSection.value}_${selectedExam.value}`;
    setSaving(true);
    try {
      const payload = {
        evaluationId: evalId,
        subjectId: selectedSubject.value,
        subjectName: selectedSubject.label,
        sectionId: selectedSection.value,
        sectionName: selectedSection.label,
        examId: selectedExam.value,
        examName: selectedExam.label,
        mode: examConfig.isObjective ? 'OBJECTIVE' : 'REGULAR',
        maxMarks: examConfig.maxTotal,
        rows,
      };
      if (submit) {
        await facultyApi.submitMarksEvaluation(evalId, payload);
        setEvalStatus('SUBMITTED');
        Alert.alert('Submitted', 'Marks submitted for Admin verification.');
      } else {
        await facultyApi.saveMarksDraft(evalId, payload);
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

  const filteredEvaluations = useMemo(() => {
    if (reportFilter === 'ALL') return evaluations;
    return evaluations.filter((e) => String(e.status || '').toUpperCase() === reportFilter);
  }, [evaluations, reportFilter]);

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

            {/* Student Score Cards */}
            {rows.map((r) => (
              <Card key={r.studentId} style={styles.scoreCard} padding={spacing.md}>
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
                        <Text style={styles.inputLabel}>Obtained / {examConfig.maxTotal}</Text>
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
                            <Text style={styles.inputLabel}>Int / {examConfig.maxInternal}</Text>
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
                            <Text style={styles.inputLabel}>Prac / {examConfig.maxPractical}</Text>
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
                          <Text style={styles.inputLabel}>Theory / {examConfig.maxTheory}</Text>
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
              </Card>
            ))}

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
            {/* Status Filter Chips */}
            <View style={styles.filterChips}>
              {['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((st) => {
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

            {filteredEvaluations.map((ev) => (
              <Card key={ev.evaluationId} style={styles.scoreCard} padding={spacing.md}>
                <View style={styles.scoreHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.studentName}>{ev.subjectName}</Text>
                    <Text style={styles.totalText}>
                      {ev.examName} • {ev.section}
                    </Text>
                  </View>
                  <Badge text={ev.status} variant={statusBadgeVariant(ev.status)} />
                </View>
                {ev.adminRemarks ? (
                  <Text style={styles.remarkNote}>{ev.adminRemarks}</Text>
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
                        const ex = exams.find((e) => e.value === Number(ev.examId));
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
                    onPress={() => setViewEval(ev)}
                  />
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>

      {/* Pickers */}
      <SelectSheetModal
        visible={pickerType === 'section'}
        title="Select Section"
        options={sections}
        selectedValue={selectedSection?.value}
        onSelect={setSelectedSection}
        onClose={() => setPickerType(null)}
      />
      <SelectSheetModal
        visible={pickerType === 'exam'}
        title="Select Examination"
        options={exams}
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
              {(viewEval?.rows || []).map((r, idx) => (
                <View key={r.studentId || idx} style={styles.resultRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultName}>
                      {r.rollNo}. {r.name}
                    </Text>
                    <Text style={styles.resultSub}>
                      {r.absent ? 'Absent' : `Score: ${r.totalScore ?? r.obtainedMarks ?? 0} (${r.percentage || '--'})`}
                    </Text>
                  </View>
                  <Badge text={r.absent ? 'AB' : String(r.totalScore ?? r.obtainedMarks ?? 0)} variant={r.absent ? 'danger' : 'success'} />
                </View>
              ))}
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
    margin: spacing.md,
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
});
