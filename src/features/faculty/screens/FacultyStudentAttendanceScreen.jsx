import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Switch,
  Modal,
  SafeAreaView,
  Alert,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import SelectSheetModal from '../components/SelectSheetModal';
import StudentCalendarSheet from '../components/StudentCalendarSheet';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function getTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDailySummaryStatus(morning, afternoon) {
  if (morning === 'Present' && afternoon === 'Present') return { label: 'Full Day', variant: 'success' };
  if (morning === 'Absent' && afternoon === 'Absent') return { label: 'Absent', variant: 'danger' };
  if (morning === 'Present' || afternoon === 'Present') return { label: 'Half Day', variant: 'warning' };
  return { label: 'Unmarked', variant: 'neutral' };
}

export default function FacultyStudentAttendanceScreen({ route }) {
  const { staffId, selectedBoard, selectedAcademicYear } = useFaculty();
  const [viewTab, setViewTab] = useState('daily'); // 'daily' | 'monthly' | 'defaulters'
  const [attDate, setAttDate] = useState(getTodayIso);
  const [sections, setSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState(route?.params?.sectionId || null);
  const [sectionPickerOpen, setSectionPickerOpen] = useState(false);

  const [students, setStudents] = useState([]);
  const [notifyParents, setNotifyParents] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Monthly state
  const [monthlyRows, setMonthlyRows] = useState([]);
  const [monthlySearch, setMonthlySearch] = useState('');
  const [calendarStudent, setCalendarStudent] = useState(null);

  // Defaulters state
  const [threshold, setThreshold] = useState(75);
  const [defaulters, setDefaulters] = useState([]);

  const loadTimetableSections = useCallback(async () => {
    try {
      const res = await facultyApi.getTimetable(staffId);
      const slots = Array.isArray(res.data) ? res.data : [];
      const map = new Map();
      slots.forEach((s) => {
        if (s.sectionId && !map.has(Number(s.sectionId))) {
          map.set(Number(s.sectionId), {
            value: Number(s.sectionId),
            label: s.sectionName || `Section #${s.sectionId}`,
            subtitle: `${s.groupName || ''} • ${s.academicLevelName || ''}`.replace(/^ • | • $/g, ''),
            groupId: s.groupId,
            academicLevelId: s.academicLevelId,
            programId: s.programId,
          });
        }
      });
      const list = Array.from(map.values());
      setSections(list);
      if (list.length > 0 && !selectedSectionId) {
        setSelectedSectionId(list[0].value);
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load assigned sections.');
    }
  }, [staffId, selectedSectionId]);

  useEffect(() => {
    if (route?.params?.sectionId) {
      setSelectedSectionId(Number(route.params.sectionId));
    }
  }, [route?.params?.sectionId]);

  const loadAttendanceData = useCallback(async () => {
    if (!selectedSectionId) return;
    try {
      const now = new Date();
      const [dailyRes, monthRes, defRes] = await Promise.all([
        facultyApi.getDailyStudents({ sectionId: selectedSectionId, date: attDate }),
        facultyApi.getMonthlyReport({ sectionId: selectedSectionId, year: now.getFullYear(), month: now.getMonth() + 1 }),
        facultyApi.getDefaulters({ sectionId: selectedSectionId, threshold }),
      ]);
      setStudents(Array.isArray(dailyRes.data) ? dailyRes.data : []);
      setMonthlyRows(Array.isArray(monthRes.data?.studentRows) ? monthRes.data.studentRows : []);
      setDefaulters(Array.isArray(defRes.data) ? defRes.data : []);
      setDirty(false);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load student attendance.');
    }
  }, [selectedSectionId, attDate, threshold]);

  useFocusEffect(
    useCallback(() => {
      loadTimetableSections();
    }, [loadTimetableSections])
  );

  useEffect(() => {
    if (selectedSectionId) {
      loadAttendanceData();
    }
  }, [selectedSectionId, loadAttendanceData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAttendanceData();
    setRefreshing(false);
  };

  const toggleSession = (studentId, session, nextStatus) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.studentId !== studentId) return s;
        return session === 'morning'
          ? { ...s, morningStatus: nextStatus }
          : { ...s, afternoonStatus: nextStatus };
      })
    );
    setDirty(true);
  };

  const applyMarkAll = (choice) => {
    setStudents((prev) =>
      prev.map((s) => ({
        ...s,
        morningStatus: choice === 'morning' || choice === 'both' ? (s.morningStatus === 'Absent' ? 'Absent' : 'Present') : s.morningStatus,
        afternoonStatus: choice === 'afternoon' || choice === 'both' ? (s.afternoonStatus === 'Absent' ? 'Absent' : 'Present') : s.afternoonStatus,
      }))
    );
    setDirty(true);
    setMarkModalOpen(false);
  };

  const handleSaveAttendance = async () => {
    if (!selectedSectionId || students.length === 0) return;
    setSaving(true);
    try {
      await facultyApi.saveBulkAttendance({
        sectionId: selectedSectionId,
        attendanceDate: attDate,
        notifyParents,
        records: students.map((s) => ({
          studentId: s.studentId,
          morningStatus: s.morningStatus || 'Present',
          afternoonStatus: s.afternoonStatus || 'Present',
        })),
      });
      setDirty(false);
      Alert.alert('Saved', 'Student attendance saved successfully.');
    } catch (err) {
      Alert.alert('Save Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSendDefaulterNotice = async (student) => {
    try {
      await facultyApi.sendDefaulterNotice(student.studentId, { sectionId: selectedSectionId });
      Alert.alert('Notice Sent', `Attendance warning sent to ${student.name}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const selectedSectionObj = sections.find((s) => s.value === selectedSectionId);

  const dailyCounts = useMemo(() => {
    let full = 0;
    let half = 0;
    let absent = 0;
    students.forEach((s) => {
      const m = s.morningStatus;
      const a = s.afternoonStatus;
      if (m === 'Present' && a === 'Present') full++;
      else if (m === 'Absent' && a === 'Absent') absent++;
      else if (m === 'Present' || a === 'Present') half++;
    });
    return { full, half, absent, total: students.length };
  }, [students]);

  const filteredMonthly = useMemo(() => {
    const q = monthlySearch.trim().toLowerCase();
    if (!q) return monthlyRows;
    return monthlyRows.filter(
      (r) =>
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.rollNo || '').toLowerCase().includes(q)
    );
  }, [monthlyRows, monthlySearch]);

  const filteredDefaulters = useMemo(() => {
    return defaulters.filter((d) => Number(d.attendancePct || 0) < threshold);
  }, [defaulters, threshold]);

  const now = new Date();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <View style={styles.container}>
      {/* Top Academic Scope & Section Selector */}
      <Card style={styles.filterCard} padding={spacing.md}>
        <Text style={styles.contextStrip}>
          {selectedBoard?.code || 'BIEAP'} • {selectedAcademicYear?.name || '2026-2027'} • Date: {attDate}
        </Text>
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => setSectionPickerOpen(true)}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.pickerLabel}>Selected Section</Text>
            <Text style={styles.pickerValue}>
              {selectedSectionObj ? `${selectedSectionObj.label} (${selectedSectionObj.subtitle})` : 'Select Section'}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={18} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Segmented Sub-View Tabs */}
      <View style={styles.segmentWrap}>
        {[
          { key: 'daily', label: 'Daily' },
          { key: 'monthly', label: 'Monthly' },
          { key: 'defaulters', label: 'Defaulters' },
        ].map((t) => {
          const active = viewTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setViewTab(t.key)}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {viewTab === 'daily' && (
          <>
            {/* Summary Strip */}
            <View style={styles.statsBar}>
              <Badge text={`Full: ${dailyCounts.full}`} variant="success" />
              <Badge text={`Half: ${dailyCounts.half}`} variant="warning" />
              <Badge text={`Absent: ${dailyCounts.absent}`} variant="danger" />
              <Badge text={`Total: ${dailyCounts.total}`} variant="neutral" />
            </View>

            {/* Quick Toolbar */}
            <Card style={styles.actionBar} padding={spacing.sm}>
              <View style={styles.actionRow}>
                <Button
                  title="Mark All Present"
                  variant="outline"
                  size="sm"
                  onPress={() => setMarkModalOpen(true)}
                />
                <View style={styles.notifyRow}>
                  <Text style={styles.notifyLabel}>Notify Parents</Text>
                  <Switch
                    value={notifyParents}
                    onValueChange={setNotifyParents}
                    trackColor={{ false: colors.border, true: colors.success }}
                    thumbColor={colors.white}
                  />
                </View>
              </View>
            </Card>

            {/* Student Cards */}
            {students.map((s) => {
              const sum = getDailySummaryStatus(s.morningStatus, s.afternoonStatus);
              return (
                <Card key={s.studentId} style={styles.studentCard} padding={spacing.md}>
                  <View style={styles.studentTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.studentName}>
                        {s.rollNo}. {s.name}
                      </Text>
                      <Text style={styles.studentSub}>{s.admissionNo}</Text>
                    </View>
                    <Badge text={sum.label} variant={sum.variant} />
                  </View>

                  <View style={styles.sessionRow}>
                    <View style={styles.sessionGroup}>
                      <Text style={styles.sessionLabel}>Morning</Text>
                      <View style={styles.paWrap}>
                        {['Present', 'Absent'].map((st) => {
                          const active = s.morningStatus === st;
                          const isP = st === 'Present';
                          return (
                            <TouchableOpacity
                              key={st}
                              style={[
                                styles.paBtn,
                                active && (isP ? styles.paPresentActive : styles.paAbsentActive),
                              ]}
                              onPress={() => toggleSession(s.studentId, 'morning', st)}
                            >
                              <Text style={[styles.paText, active && styles.paTextActive]}>
                                {st[0]}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.sessionGroup}>
                      <Text style={styles.sessionLabel}>Afternoon</Text>
                      <View style={styles.paWrap}>
                        {['Present', 'Absent'].map((st) => {
                          const active = s.afternoonStatus === st;
                          const isP = st === 'Present';
                          return (
                            <TouchableOpacity
                              key={st}
                              style={[
                                styles.paBtn,
                                active && (isP ? styles.paPresentActive : styles.paAbsentActive),
                              ]}
                              onPress={() => toggleSession(s.studentId, 'afternoon', st)}
                            >
                              <Text style={[styles.paText, active && styles.paTextActive]}>
                                {st[0]}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {viewTab === 'monthly' && (
          <>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                value={monthlySearch}
                onChangeText={setMonthlySearch}
                placeholder="Search student name or roll no..."
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
              />
            </View>
            <Text style={styles.hintText}>Tap any student card to view their 30-day calendar.</Text>

            {filteredMonthly.map((r) => {
              const pct = Number(r.attendancePct || 0);
              const badge =
                pct >= 75
                  ? { text: `${pct}% Eligible`, variant: 'success' }
                  : pct >= 65
                  ? { text: `${pct}% Condonation`, variant: 'warning' }
                  : { text: `${pct}% Detained`, variant: 'danger' };
              return (
                <Card
                  key={r.studentId}
                  style={styles.studentCard}
                  padding={spacing.md}
                  onPress={() => setCalendarStudent(r)}
                >
                  <View style={styles.studentTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.studentName}>
                        {r.rollNo}. {r.name}
                      </Text>
                      <Text style={styles.studentSub}>
                        P: {r.presentCount} • A: {r.absentCount} • HD: {r.halfDayCount}
                      </Text>
                    </View>
                    <Badge text={badge.text} variant={badge.variant} />
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {viewTab === 'defaulters' && (
          <>
            <View style={styles.thresholdRow}>
              {[75, 65, 50, 30].map((val) => {
                const active = threshold === val;
                return (
                  <TouchableOpacity
                    key={val}
                    style={[styles.threshChip, active && styles.threshChipActive]}
                    onPress={() => setThreshold(val)}
                  >
                    <Text style={[styles.threshText, active && styles.threshTextActive]}>
                      {'<'}{val}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {filteredDefaulters.length === 0 ? (
              <Card padding={spacing.lg} style={{ alignItems: 'center' }}>
                <Ionicons name="checkmark-circle-outline" size={32} color={colors.success} />
                <Text style={[styles.studentName, { marginTop: spacing.xs }]}>
                  No Defaulters Below {threshold}%
                </Text>
              </Card>
            ) : (
              filteredDefaulters.map((d) => {
                const shortage = (threshold - Number(d.attendancePct || 0)).toFixed(1);
                return (
                  <Card key={d.studentId} style={styles.studentCard} padding={spacing.md}>
                    <View style={styles.studentTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.studentName}>
                          {d.rollNo}. {d.name}
                        </Text>
                        <Text style={styles.studentSub}>
                          Attended: {d.classesAttended} / {d.totalClasses} • Shortage: {shortage}%
                        </Text>
                      </View>
                      <Badge text={`${d.attendancePct}%`} variant="danger" />
                    </View>
                    <Button
                      title="Send Shortage Notice"
                      variant="outline"
                      size="sm"
                      style={{ marginTop: spacing.sm }}
                      onPress={() => handleSendDefaulterNotice(d)}
                    />
                  </Card>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* Sticky Save Bar on Daily View */}
      {viewTab === 'daily' && students.length > 0 && (
        <View style={styles.stickyFooter}>
          <Button
            title={dirty ? 'Save Attendance (Unsaved Changes)' : 'Save Attendance'}
            variant={dirty ? 'success' : 'primary'}
            loading={saving}
            onPress={handleSaveAttendance}
          />
        </View>
      )}

      {/* Section Picker */}
      <SelectSheetModal
        visible={sectionPickerOpen}
        title="Select Assigned Section"
        options={sections}
        selectedValue={selectedSectionId}
        onSelect={(item) => setSelectedSectionId(item.value)}
        onClose={() => setSectionPickerOpen(false)}
      />

      {/* Mark All Present Modal */}
      <Modal
        visible={markModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMarkModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.markModalCard}>
            <Text style={styles.modalTitle}>Mark All Present</Text>
            <Text style={styles.modalSub}>Existing Absent marks will be preserved.</Text>
            <Button title="Morning Session Only" variant="outline" style={styles.markBtn} onPress={() => applyMarkAll('morning')} />
            <Button title="Afternoon Session Only" variant="outline" style={styles.markBtn} onPress={() => applyMarkAll('afternoon')} />
            <Button title="Both Sessions (Full Day)" variant="success" style={styles.markBtn} onPress={() => applyMarkAll('both')} />
            <Button title="Cancel" variant="danger" style={styles.markBtn} onPress={() => setMarkModalOpen(false)} />
          </SafeAreaView>
        </View>
      </Modal>

      {/* Student Monthly Calendar Bottom Sheet */}
      <StudentCalendarSheet
        visible={Boolean(calendarStudent)}
        student={calendarStudent}
        monthLabel={monthLabel}
        year={now.getFullYear()}
        month={now.getMonth() + 1}
        onClose={() => setCalendarStudent(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filterCard: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  contextStrip: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  pickerValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    padding: spacing.xs + 2,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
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
    paddingBottom: 90,
  },
  statsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  actionBar: {
    marginBottom: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  notifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifyLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  studentCard: {
    marginBottom: spacing.xs + 2,
  },
  studentTop: {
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
  studentSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sessionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  paWrap: {
    flexDirection: 'row',
    gap: 6,
  },
  paBtn: {
    width: 34,
    height: 32,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paPresentActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  paAbsentActive: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  paText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  paTextActive: {
    color: colors.white,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 46,
    gap: 8,
    marginBottom: spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  hintText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  thresholdRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  threshChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  threshChipActive: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  threshText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  threshTextActive: {
    color: colors.white,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  markModalCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
  },
  modalTitle: {
    ...typography.title,
    fontSize: 18,
    marginBottom: 4,
  },
  modalSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  markBtn: {
    marginBottom: spacing.sm,
  },
});
