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
  Share,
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

function shiftIsoDate(iso, deltaDays) {
  const parts = String(iso || getTodayIso()).split('-').map(Number);
  const d = new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
  d.setDate(d.getDate() + deltaDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function decodeSessionStatus(val) {
  if (val === 1 || val === true) return 'Present';
  if (val === 2 || val === false) return 'Absent';
  const s = String(val ?? '').trim().toLowerCase();
  if (s === '1' || s === 'p' || s === 'present') return 'Present';
  if (s === '2' || s === 'a' || s === 'absent') return 'Absent';
  return null;
}

function encodeSessionStatus(status) {
  if (status === 'Present') return 1;
  if (status === 'Absent') return 2;
  return null;
}

function normalizeDailyStudent(s, idx) {
  return {
    ...s,
    studentId: s.studentId ?? s.id ?? idx,
    name: s.studentName || s.name || s.fullName || 'Student',
    rollNo: s.rollNumber || s.rollNo || '--',
    admissionNo: s.admissionNumber || s.admissionNo || '',
    morningStatus: decodeSessionStatus(s.morningStatus ?? s.status),
    afternoonStatus: decodeSessionStatus(s.afternoonStatus ?? s.status),
  };
}

function normalizeMonthlyRow(r, idx) {
  const daily = Array.isArray(r.dailyStatus) ? r.dailyStatus : [];
  let p = 0;
  let a = 0;
  let hd = 0;
  daily.forEach((code) => {
    if (code === 'P') p += 1;
    else if (code === 'A') a += 1;
    else if (code === 'HD') hd += 1;
  });
  const presentCount = r.presentCount ?? p;
  const absentCount = r.absentCount ?? a;
  const halfDayCount = r.halfDayCount ?? hd;
  const denom = presentCount + absentCount + halfDayCount;
  const fallbackPct =
    denom > 0 ? Math.round(((presentCount + halfDayCount * 0.5) / denom) * 1000) / 10 : 0;
  const attendancePct = Number(r.attendancePct ?? r.attendancePercentage ?? fallbackPct ?? 0);
  return {
    ...r,
    studentId: r.studentId ?? r.id ?? idx,
    name: r.studentName || r.name || r.fullName || 'Student',
    rollNo: r.rollNumber || r.rollNo || '--',
    admissionNo: r.admissionNumber || r.admissionNo || '',
    presentCount,
    absentCount,
    halfDayCount,
    totalWorking: denom,
    attendancePct,
    dailyStatus: daily,
  };
}

function getDailySummaryStatus(morning, afternoon) {
  if (morning === 'Present' && afternoon === 'Present') return { label: 'Full Day', variant: 'success' };
  if (morning === 'Absent' && afternoon === 'Absent') return { label: 'Absent', variant: 'danger' };
  if (morning === 'Present' || afternoon === 'Present') return { label: 'Half Day', variant: 'warning' };
  return { label: 'Unmarked', variant: 'neutral' };
}

export default function FacultyStudentAttendanceScreen({ route }) {
  const { staffId, selectedBoard, selectedAcademicYear } = useFaculty();
  const [viewTab, setViewTab] = useState(
    route?.params?.initialTab || 'daily'
  ); // 'daily' | 'monthly' | 'defaulters'
  const [attDate, setAttDate] = useState(getTodayIso);
  const nowInit = useMemo(() => new Date(), []);
  const [reportMonth, setReportMonth] = useState(nowInit.getMonth() + 1);
  const [reportYear, setReportYear] = useState(nowInit.getFullYear());
  const [sections, setSections] = useState([]);
  const [groupFilter, setGroupFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [programFilter, setProgramFilter] = useState('All');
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
          const groupLabel = s.groupName || s.programName || '';
          const levelLabel = s.academicLevelName || '';
          map.set(Number(s.sectionId), {
            value: Number(s.sectionId),
            label: s.sectionName || `Section #${s.sectionId}`,
            subtitle: [groupLabel, levelLabel].filter(Boolean).join(' • '),
            groupName: groupLabel,
            academicLevelName: levelLabel,
            programName: s.programName || '',
            boardId: s.boardId || null,
            academicYearId: s.academicYearId || null,
            groupId: s.groupId || null,
            academicLevelId: s.academicLevelId || null,
            programId: s.programId || null,
          });
        }
      });
      const list = Array.from(map.values());
      setSections(list);
      if (list.length > 0) {
        setSelectedSectionId((prev) => prev || list[0].value);
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load assigned sections.');
    }
  }, [staffId]);

  useEffect(() => {
    if (route?.params?.sectionId) {
      setSelectedSectionId(Number(route.params.sectionId));
    }
    if (route?.params?.initialTab) {
      setViewTab(route.params.initialTab);
    }
  }, [route?.params?.sectionId, route?.params?.initialTab]);

  const loadAttendanceData = useCallback(async () => {
    if (!selectedSectionId) return;
    try {
      if (viewTab === 'daily') {
        const dailyRes = await facultyApi.getDailyStudents({
          sectionId: selectedSectionId,
          date: attDate,
        });
        const rawDaily = Array.isArray(dailyRes?.data) ? dailyRes.data : [];
        setStudents(rawDaily.map(normalizeDailyStudent));
        setDirty(false);
        return;
      }

      if (viewTab === 'monthly') {
        const monthRes = await facultyApi.getMonthlyReport({
          sectionId: selectedSectionId,
          year: reportYear,
          month: reportMonth,
        });
        const rawMonthRows = Array.isArray(monthRes?.data?.studentRows)
          ? monthRes.data.studentRows
          : [];
        setMonthlyRows(rawMonthRows.map(normalizeMonthlyRow));
        return;
      }

      // Defaulters tab: fetch defaulters + monthly rows (in case fallback needed)
      const [defRes, monthRes] = await Promise.allSettled([
        facultyApi.getDefaulters({ sectionId: selectedSectionId, threshold }),
        facultyApi.getMonthlyReport({
          sectionId: selectedSectionId,
          year: reportYear,
          month: reportMonth,
        }),
      ]);
      const rawDef =
        defRes.status === 'fulfilled' && Array.isArray(defRes.value?.data)
          ? defRes.value.data.map((d, i) => ({
              ...d,
              studentId: d.studentId ?? d.id ?? i,
              name: d.studentName || d.name || 'Student',
              rollNo: d.rollNumber || d.rollNo || '--',
              attendancePct: Number(d.attendancePct ?? d.attendancePercentage ?? 0),
              classesAttended: d.classesAttended ?? d.presentCount ?? 0,
              totalClasses: d.totalClasses ?? d.totalWorkingDays ?? 0,
            }))
          : [];
      setDefaulters(rawDef);

      if (monthRes.status === 'fulfilled' && Array.isArray(monthRes.value?.data?.studentRows)) {
        setMonthlyRows(monthRes.value.data.studentRows.map(normalizeMonthlyRow));
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load student attendance.');
    }
  }, [selectedSectionId, viewTab, attDate, reportYear, reportMonth, threshold]);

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

  const selectedSectionObj = sections.find((s) => s.value === selectedSectionId);

  const handleSaveAttendance = async () => {
    if (!selectedSectionId || students.length === 0) return;
    setSaving(true);
    try {
      await facultyApi.saveBulkAttendance({
        attendanceDate: attDate,
        boardId:
          selectedSectionObj?.boardId ||
          selectedBoard?.boardId ||
          selectedBoard?.id ||
          null,
        academicYearId:
          selectedSectionObj?.academicYearId ||
          selectedAcademicYear?.academicYearId ||
          selectedAcademicYear?.id ||
          null,
        academicLevelId: selectedSectionObj?.academicLevelId || null,
        groupId: selectedSectionObj?.groupId || null,
        programId: selectedSectionObj?.programId || null,
        sectionId: selectedSectionId,
        notifyParents,
        attendances: students.map((s) => ({
          studentId: s.studentId,
          morningStatus: encodeSessionStatus(s.morningStatus),
          afternoonStatus: encodeSessionStatus(s.afternoonStatus),
          remarks: s.remarks || null,
        })),
      });
      setDirty(false);
      await loadAttendanceData();
      Alert.alert('Saved', 'Student attendance saved successfully.');
    } catch (err) {
      Alert.alert('Save Failed', err.message || 'Could not save attendance.');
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

  const handleExportDailySheet = async () => {
    if (students.length === 0) return;
    try {
      const header = 'Roll No,Admission No,Student Name,Morning,Afternoon,Summary';
      const rows = students.map((s) => {
        const sum = getDailySummaryStatus(s.morningStatus, s.afternoonStatus);
        return `${s.rollNo},"${s.admissionNo || ''}","${s.name}",${s.morningStatus || '--'},${s.afternoonStatus || '--'},"${sum.label}"`;
      });
      await Share.share({
        title: `Attendance Sheet - ${attDate}`,
        message: [`Section: ${selectedSectionObj?.label || '--'} | Date: ${attDate}`, header, ...rows].join('\n'),
      });
    } catch (err) {
      Alert.alert('Export Failed', err?.message || 'Unable to export daily sheet.');
    }
  };

  const handleExportMonthlyReport = async () => {
    if (filteredMonthly.length === 0) return;
    try {
      const header = 'Roll No,Student Name,Present,Absent,Half Day,Working Days,Percentage';
      const rows = filteredMonthly.map(
        (r) =>
          `${r.rollNo},"${r.name}",${r.presentCount},${r.absentCount},${r.halfDayCount},${r.totalWorking},${r.attendancePct}%`
      );
      await Share.share({
        title: `Monthly Attendance - ${monthLabel}`,
        message: [`Section: ${selectedSectionObj?.label || '--'} | Month: ${monthLabel}`, header, ...rows].join('\n'),
      });
    } catch (err) {
      Alert.alert('Export Failed', err?.message || 'Unable to export monthly report.');
    }
  };

  const groupOptions = useMemo(() => {
    const set = new Set(['All']);
    sections.forEach((s) => {
      if (s.groupName) set.add(s.groupName);
    });
    return Array.from(set);
  }, [sections]);

  const levelOptions = useMemo(() => {
    const set = new Set(['All']);
    sections.forEach((s) => {
      if ((groupFilter === 'All' || s.groupName === groupFilter) && s.academicLevelName) {
        set.add(s.academicLevelName);
      }
    });
    return Array.from(set);
  }, [sections, groupFilter]);

  const programOptions = useMemo(() => {
    const set = new Set(['All']);
    sections.forEach((s) => {
      if (
        (groupFilter === 'All' || s.groupName === groupFilter) &&
        (levelFilter === 'All' || s.academicLevelName === levelFilter) &&
        s.programName
      ) {
        set.add(s.programName);
      }
    });
    return Array.from(set);
  }, [sections, groupFilter, levelFilter]);

  const filteredSections = useMemo(() => {
    return sections.filter((s) => {
      if (groupFilter !== 'All' && s.groupName !== groupFilter) return false;
      if (levelFilter !== 'All' && s.academicLevelName !== levelFilter) return false;
      if (programFilter !== 'All' && s.programName !== programFilter) return false;
      return true;
    });
  }, [sections, groupFilter, levelFilter, programFilter]);

  const stepMonth = (delta) => {
    const d = new Date(reportYear, reportMonth - 1 + delta, 1);
    setReportYear(d.getFullYear());
    setReportMonth(d.getMonth() + 1);
  };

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
    const serverList = defaulters.filter((d) => Number(d.attendancePct || 0) < threshold);
    if (serverList.length > 0) return serverList;
    // Live computation fallback from monthlyRows if defaulters endpoint returns empty
    return monthlyRows
      .filter((r) => r.totalWorking > 0 && Number(r.attendancePct || 0) < threshold)
      .map((r) => ({
        ...r,
        classesAttended: r.presentCount + r.halfDayCount * 0.5,
        totalClasses: r.totalWorking,
      }));
  }, [defaulters, monthlyRows, threshold]);

  const monthLabel = useMemo(() => {
    return new Date(reportYear, reportMonth - 1, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [reportYear, reportMonth]);

  return (
    <View style={styles.container}>
      {/* Top Academic Scope, Group Filter & Section Selector */}
      <Card style={styles.filterCard} padding={spacing.md}>
        <Text style={styles.contextStrip}>
          {selectedBoard?.boardCode || selectedBoard?.code || 'BIEAP'} •{' '}
          {selectedAcademicYear?.yearName || selectedAcademicYear?.name || '2026-2027'}
        </Text>
        {groupOptions.length > 1 && (
          <View style={styles.groupFilterWrap}>
            {groupOptions.map((g) => {
              const active = groupFilter === g;
              return (
                <TouchableOpacity
                  key={g}
                  style={[styles.groupChip, active && styles.groupChipActive]}
                  onPress={() => {
                    setGroupFilter(g);
                    setLevelFilter('All');
                    setProgramFilter('All');
                    if (g !== 'All') {
                      const firstMatch = sections.find((s) => s.groupName === g);
                      if (firstMatch) setSelectedSectionId(firstMatch.value);
                    }
                  }}
                >
                  <Text style={[styles.groupChipText, active && styles.groupChipTextActive]}>
                    {g}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {levelOptions.length > 1 && (
          <View style={styles.groupFilterWrap}>
            {levelOptions.map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <TouchableOpacity
                  key={`lvl-${lvl}`}
                  style={[styles.groupChip, active && styles.groupChipActive]}
                  onPress={() => {
                    setLevelFilter(lvl);
                    setProgramFilter('All');
                    const match = sections.find(
                      (s) =>
                        (groupFilter === 'All' || s.groupName === groupFilter) &&
                        (lvl === 'All' || s.academicLevelName === lvl)
                    );
                    if (match) setSelectedSectionId(match.value);
                  }}
                >
                  <Text style={[styles.groupChipText, active && styles.groupChipTextActive]}>
                    {lvl === 'All' ? 'All Levels' : lvl}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {programOptions.length > 1 && (
          <View style={styles.groupFilterWrap}>
            {programOptions.map((prg) => {
              const active = programFilter === prg;
              return (
                <TouchableOpacity
                  key={`prg-${prg}`}
                  style={[styles.groupChip, active && styles.groupChipActive]}
                  onPress={() => {
                    setProgramFilter(prg);
                    const match = sections.find(
                      (s) =>
                        (groupFilter === 'All' || s.groupName === groupFilter) &&
                        (levelFilter === 'All' || s.academicLevelName === levelFilter) &&
                        (prg === 'All' || s.programName === prg)
                    );
                    if (match) setSelectedSectionId(match.value);
                  }}
                >
                  <Text style={[styles.groupChipText, active && styles.groupChipTextActive]}>
                    {prg === 'All' ? 'All Programs' : prg}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => setSectionPickerOpen(true)}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.pickerLabel}>Selected Section</Text>
            <Text style={styles.pickerValue}>
              {selectedSectionObj
                ? `${selectedSectionObj.label}${selectedSectionObj.subtitle ? ` (${selectedSectionObj.subtitle})` : ''}`
                : 'Select Section'}
            </Text>
          </View>
          <Ionicons name="chevron-down" size={18} color={colors.primary} />
        </TouchableOpacity>
      </Card>

      {/* Segmented Sub-View Tabs */}
      <View style={styles.segmentWrap}>
        {[
          { key: 'daily', label: 'Attendance (Daily)' },
          { key: 'monthly', label: 'Monthly Report' },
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
            {/* Date Stepper */}
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setAttDate((d) => shiftIsoDate(d, -1))}
              >
                <Ionicons name="chevron-back" size={16} color={colors.primary} />
                <Text style={styles.stepBtnText}>Prev</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepCenter}
                onPress={() => setAttDate(getTodayIso())}
              >
                <Ionicons name="calendar-outline" size={15} color={colors.primary} />
                <Text style={styles.stepTitle}>{attDate}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => setAttDate((d) => shiftIsoDate(d, 1))}
              >
                <Text style={styles.stepBtnText}>Next</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {/* Summary Strip */}
            <View style={styles.statsBar}>
              <View style={[styles.statPill, { backgroundColor: colors.successLight }]}>
                <Text style={[styles.statPillVal, { color: colors.success }]}>{dailyCounts.full}</Text>
                <Text style={styles.statPillLbl}>Full</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: colors.warningLight }]}>
                <Text style={[styles.statPillVal, { color: colors.warning }]}>{dailyCounts.half}</Text>
                <Text style={styles.statPillLbl}>Half</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: colors.dangerLight }]}>
                <Text style={[styles.statPillVal, { color: colors.danger }]}>{dailyCounts.absent}</Text>
                <Text style={styles.statPillLbl}>Absent</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: colors.surface }]}>
                <Text style={[styles.statPillVal, { color: colors.primary }]}>{dailyCounts.total}</Text>
                <Text style={styles.statPillLbl}>Total</Text>
              </View>
            </View>

            {/* Quick Toolbar */}
            <Card style={styles.actionBar} padding={spacing.sm}>
              <View style={styles.actionRow}>
                <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
                  <Button
                    title="Mark All Present"
                    variant="outline"
                    size="sm"
                    onPress={() => setMarkModalOpen(true)}
                  />
                  {students.length > 0 ? (
                    <Button
                      title="Export Sheet"
                      variant="secondary"
                      size="sm"
                      onPress={handleExportDailySheet}
                    />
                  ) : null}
                </View>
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

            {/* Unified Student Roll Call Card */}
            <Card padding={spacing.md}>
              <Text style={styles.listCardTitle}>Student Roll Call ({students.length})</Text>
              {students.length === 0 ? (
                <Text style={styles.studentSub}>Select a section above to load students.</Text>
              ) : (
                students.map((s, idx) => {
                  const sum = getDailySummaryStatus(s.morningStatus, s.afternoonStatus);
                  const isLast = idx === students.length - 1;
                  return (
                    <View key={s.studentId} style={[styles.studentRow, !isLast && styles.rowDivider]}>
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
                    </View>
                  );
                })
              )}
            </Card>
          </>
        )}

        {viewTab === 'monthly' && (
          <>
            {/* Month Stepper */}
            <View style={styles.stepperRow}>
              <TouchableOpacity style={styles.stepBtn} onPress={() => stepMonth(-1)}>
                <Ionicons name="chevron-back" size={16} color={colors.primary} />
                <Text style={styles.stepBtnText}>Prev</Text>
              </TouchableOpacity>
              <View style={styles.stepCenter}>
                <Ionicons name="calendar-outline" size={15} color={colors.primary} />
                <Text style={styles.stepTitle}>{monthLabel}</Text>
              </View>
              <TouchableOpacity style={styles.stepBtn} onPress={() => stepMonth(1)}>
                <Text style={styles.stepBtnText}>Next</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>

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
            <Card padding={spacing.md}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs, marginBottom: 4 }}>
                <Text style={[styles.listCardTitle, { flex: 1, marginBottom: 0 }]}>
                  Monthly Attendance ({filteredMonthly.length})
                </Text>
                {filteredMonthly.length > 0 ? (
                  <Button
                    title="Export Report"
                    variant="outline"
                    size="sm"
                    onPress={handleExportMonthlyReport}
                  />
                ) : null}
              </View>
              <Text style={styles.hintText}>Tap any student row to view their 30-day calendar.</Text>

              {filteredMonthly.length === 0 ? (
                <Text style={styles.studentSub}>No monthly attendance records found.</Text>
              ) : (
                filteredMonthly.map((r, idx) => {
                  const pct = Number(r.attendancePct || 0);
                  const badge =
                    pct >= 75
                      ? { text: `${pct}% Eligible`, variant: 'success' }
                      : pct >= 65
                      ? { text: `${pct}% Condonation`, variant: 'warning' }
                      : { text: `${pct}% Detained`, variant: 'danger' };
                  const isLast = idx === filteredMonthly.length - 1;
                  return (
                    <TouchableOpacity
                      key={r.studentId}
                      style={[styles.studentRow, !isLast && styles.rowDivider]}
                      activeOpacity={0.75}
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
                    </TouchableOpacity>
                  );
                })
              )}
            </Card>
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

            <Card padding={spacing.md}>
              <Text style={styles.listCardTitle}>
                Defaulters Below {threshold}% ({filteredDefaulters.length})
              </Text>
              {filteredDefaulters.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
                  <Ionicons name="checkmark-circle-outline" size={32} color={colors.success} />
                  <Text style={[styles.studentName, { marginTop: spacing.xs }]}>
                    No Defaulters Below {threshold}%
                  </Text>
                </View>
              ) : (
                filteredDefaulters.map((d, idx) => {
                  const shortage = (threshold - Number(d.attendancePct || 0)).toFixed(1);
                  const isLast = idx === filteredDefaulters.length - 1;
                  return (
                    <View key={d.studentId} style={[styles.studentRow, !isLast && styles.rowDivider]}>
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
                    </View>
                  );
                })
              )}
            </Card>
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
        options={filteredSections}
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
        year={reportYear}
        month={reportMonth}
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
    paddingBottom: 112,
  },
  statsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  statPill: {
    flex: 1,
    minWidth: '22%',
    borderRadius: borderRadius.md,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statPillVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  statPillLbl: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 1,
  },
  actionBar: {
    marginBottom: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  listCardTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  studentRow: {
    paddingVertical: spacing.sm + 2,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 6,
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
  groupFilterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  groupChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  groupChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  groupChipText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  groupChipTextActive: {
    color: colors.white,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    marginBottom: spacing.sm,
  },
  stepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  stepBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  stepCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepTitle: {
    ...typography.subtitle,
    fontSize: 13,
    color: colors.text,
  },
});
