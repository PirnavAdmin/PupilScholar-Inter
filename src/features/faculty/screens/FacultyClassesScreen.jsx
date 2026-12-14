import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import KpiStatCard from '../components/KpiStatCard';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const unwrapList = (raw, keys = []) => {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const k of ['items', 'data', 'records', 'allocations', 'students', ...keys]) {
      if (Array.isArray(raw[k])) return raw[k];
    }
  }
  return [];
};

const isPresentCode = (val) => {
  const s = String(val ?? '').trim().toLowerCase();
  return val === 1 || s === '1' || s === 'present' || s === 'p';
};

export default function FacultyClassesScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { staffId, selectedCampus, selectedBoard, selectedAcademicYear } = useFaculty();
  const [sections, setSections] = useState([]);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [rosterModalSection, setRosterModalSection] = useState(null);
  const [rosterSearch, setRosterSearch] = useState('');

  const loadClasses = useCallback(async () => {
    if (!staffId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    setError(null);
    try {
      const ctxParams = {};
      if (selectedCampus?.id || selectedCampus?.campusId) {
        ctxParams.campusId = selectedCampus.id || selectedCampus.campusId;
      }
      if (selectedBoard?.boardId || selectedBoard?.id) {
        ctxParams.boardId = selectedBoard.boardId || selectedBoard.id;
      }
      if (selectedAcademicYear?.academicYearId || selectedAcademicYear?.id) {
        ctxParams.academicYearId =
          selectedAcademicYear.academicYearId || selectedAcademicYear.id;
      }

      const [allocRes, ttRes] = await Promise.allSettled([
        facultyApi.getSubjectAllocations(staffId, ctxParams),
        facultyApi.getTimetable(staffId, ctxParams),
      ]);

      const allocList =
        allocRes.status === 'fulfilled' ? unwrapList(allocRes.value?.data) : [];
      let ttList = ttRes.status === 'fulfilled' ? unwrapList(ttRes.value?.data) : [];
      if (ttList.length === 0 && Object.keys(ctxParams).length > 0) {
        const fb = await facultyApi.getTimetable(staffId).catch(() => null);
        ttList = unwrapList(fb?.data);
      }

      const sectionMap = new Map();
      const upsertSection = (row, isFromTimetable) => {
        const sid = row.sectionId || row.section?.sectionId || row.section?.id;
        const sname = row.sectionName || row.section?.sectionName || row.section?.name;
        const key = String(sid || sname || '').trim();
        if (!key) return;

        if (!sectionMap.has(key)) {
          sectionMap.set(key, {
            sectionId: sid || null,
            sectionName: sname || 'Section',
            academicLevelName:
              row.academicLevelName || row.levelName || row.className || '',
            groupName: row.groupName || row.programName || row.stream || '',
            roomNumber: row.roomNumber || row.roomName || '',
            weeklyPeriods: 0,
            subjects: [],
            subjectMap: new Map(),
            roster: [],
            boys: 0,
            girls: 0,
            presentToday: 0,
            markedToday: 0,
          });
        }
        const entry = sectionMap.get(key);
        if (isFromTimetable) entry.weeklyPeriods += 1;
        else if (row.weeklyPeriods) {
          entry.weeklyPeriods = Math.max(entry.weeklyPeriods, Number(row.weeklyPeriods) || 0);
        }

        const subName = row.subjectName || row.subject;
        const subCode = row.subjectCode || '';
        if (subName) {
          const subKey = `${subCode || subName}`;
          if (!entry.subjectMap.has(subKey)) {
            entry.subjectMap.set(subKey, {
              subjectId: row.subjectId || null,
              subjectName: subName,
              subjectCode: subCode,
              periods: isFromTimetable ? 1 : Number(row.weeklyPeriods) || 0,
            });
          } else if (isFromTimetable) {
            entry.subjectMap.get(subKey).periods += 1;
          }
        }
      };

      allocList.forEach((a) => upsertSection(a, false));
      ttList.forEach((t) => upsertSection(t, true));

      const todayIso = new Date().toISOString().split('T')[0];
      const list = Array.from(sectionMap.values()).map((s) => ({
        ...s,
        subjects: Array.from(s.subjectMap.values()),
      }));

      // Render assigned sections immediately without blocking on N*2 roster/attendance requests
      setSections(list);
      setLoading(false);
      setRefreshing(false);

      // Progressive background enrichment per section
      await Promise.all(
        list.map(async (sec) => {
          if (!sec.sectionId) return;
          const [rosterRes, attRes] = await Promise.allSettled([
            facultyApi.getSectionStudentsRoster(sec.sectionId),
            facultyApi.getSectionAttendanceToday({ sectionId: sec.sectionId, date: todayIso }),
          ]);

          let roster =
            rosterRes.status === 'fulfilled'
              ? unwrapList(rosterRes.value?.data)
              : [];
          if (roster.length === 0) {
            const fbStu = await facultyApi
              .getSectionStudents({ sectionId: sec.sectionId })
              .catch(() => null);
            roster = unwrapList(fbStu?.data);
          }
          const boys = roster.filter((r) =>
            String(r.gender || '').toLowerCase().startsWith('m')
          ).length;
          const girls = roster.filter((r) =>
            String(r.gender || '').toLowerCase().startsWith('f')
          ).length;

          const attList =
            attRes.status === 'fulfilled' ? unwrapList(attRes.value?.data) : [];
          const markedToday = attList.filter(
            (a) => a.isAttendanceMarked || a.status || a.morningStatus || a.afternoonStatus
          ).length;
          const presentToday = attList.filter(
            (a) => isPresentCode(a.status) || isPresentCode(a.morningStatus)
          ).length;

          setSections((prev) =>
            prev.map((item) =>
              item.sectionId === sec.sectionId
                ? { ...item, roster, boys, girls, markedToday, presentToday }
                : item
            )
          );
        })
      );
    } catch (err) {
      setError(err?.message || 'Unable to load assigned classes.');
      setLoading(false);
      setRefreshing(false);
    }
  }, [staffId, selectedCampus, selectedBoard, selectedAcademicYear]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const levelOptions = useMemo(() => {
    const vals = new Set(['All']);
    sections.forEach((s) => {
      if (s.groupName) vals.add(s.groupName);
      else if (s.academicLevelName) vals.add(s.academicLevelName);
    });
    return Array.from(vals);
  }, [sections]);

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sections.filter((s) => {
      const levelMatch =
        levelFilter === 'All' ||
        s.groupName === levelFilter ||
        s.academicLevelName === levelFilter;
      if (!levelMatch) return false;
      if (!q) return true;
      const hay = [
        s.sectionName,
        s.groupName,
        s.academicLevelName,
        ...s.subjects.map((sub) => `${sub.subjectName} ${sub.subjectCode}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sections, search, levelFilter]);

  const kpis = useMemo(() => {
    const totalStudents = sections.reduce((acc, s) => acc + s.roster.length, 0);
    const totalWeekly = sections.reduce((acc, s) => acc + s.weeklyPeriods, 0);
    const uniqueSubs = new Set();
    sections.forEach((s) =>
      s.subjects.forEach((sub) => uniqueSubs.add(sub.subjectId || sub.subjectName))
    );
    return {
      sectionCount: sections.length,
      subjectCount: uniqueSubs.size,
      totalStudents,
      totalWeekly,
    };
  }, [sections]);

  const filteredRoster = useMemo(() => {
    const list = rosterModalSection?.roster || [];
    const q = rosterSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((stu) => {
      const hay = `${stu.rollNumber || stu.rollNo || ''} ${
        stu.studentName || stu.fullName || ''
      } ${stu.admissionNumber || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rosterModalSection, rosterSearch]);

  const openTabScreen = (tabName, params) => {
    navigation.navigate('FacultyDrawer', {
      screen: 'FacultyTabs',
      params: { screen: tabName, params },
    });
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadClasses();
            }}
          />
        }
      >
        {/* Summary KPIs */}
        <View style={styles.kpiGrid}>
          <KpiStatCard
            title="Assigned Sections"
            value={kpis.sectionCount}
            subtitle="Active sections"
            icon="people-outline"
            icon3d="total-sections"
            color={colors.primary}
          />
          <KpiStatCard
            title="Allocated Subjects"
            value={kpis.subjectCount}
            subtitle="Subjects taught"
            icon="book-outline"
            icon3d="subjects"
            color={colors.secondary}
          />
          <KpiStatCard
            title="Total Students"
            value={kpis.totalStudents}
            subtitle="Enrolled roster"
            icon="school-outline"
            icon3d="total-students"
            color={colors.success}
          />
          <KpiStatCard
            title="Weekly Contact Hours"
            value={kpis.totalWeekly}
            subtitle="Timetable periods"
            icon="time-outline"
            icon3d="timetable"
            color="#7C3AED"
          />
        </View>

        {/* Unified Search & Level Filter Card */}
        <Card padding={spacing.md} style={{ marginBottom: spacing.md }}>
          <View style={[styles.searchBox, levelOptions.length <= 1 && { marginBottom: 0 }]}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search section, subject, or group..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search ? (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {levelOptions.length > 1 ? (
            <View style={[styles.chipWrap, { marginBottom: 0 }]}>
              {levelOptions.map((lvl) => {
                const active = levelFilter === lvl;
                return (
                  <TouchableOpacity
                    key={lvl}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setLevelFilter(lvl)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lvl}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}
        </Card>

        {/* Unified Assigned Classes Card */}
        <Card padding={spacing.md}>
          <Text style={styles.sectionHeading}>
            Assigned Classes ({filteredSections.length})
          </Text>
          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.mutedText}>Loading assigned classes...</Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={loadClasses}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : filteredSections.length === 0 ? (
            <View style={styles.centerBox}>
              <Ionicons name="book-outline" size={34} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No Classes Found</Text>
              <Text style={styles.mutedText}>
                No subject allocations or class sections match your filter.
              </Text>
            </View>
          ) : (
            filteredSections.map((sec, idx) => {
              const total = sec.roster.length;
              const attPct =
                total > 0 && sec.markedToday > 0
                  ? Math.round((sec.presentToday / total) * 100)
                  : null;
              const isLast = idx === filteredSections.length - 1;
              return (
                <View
                  key={String(sec.sectionId || sec.sectionName)}
                  style={[styles.sectionRow, !isLast && styles.sectionDivider]}
                >
                  <View style={styles.secHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.secTitle}>{sec.sectionName}</Text>
                      <Text style={styles.secSub}>
                        {[sec.academicLevelName, sec.groupName, sec.roomNumber ? `Room ${sec.roomNumber}` : '']
                          .filter(Boolean)
                          .join(' • ') || 'Assigned Class Section'}
                      </Text>
                    </View>
                    <Badge
                      text={`${sec.weeklyPeriods} periods/wk`}
                      variant="info"
                    />
                  </View>

                  {/* Subjects */}
                  <View style={styles.subjectsWrap}>
                    {sec.subjects.map((sub, i) => (
                      <View key={`${sub.subjectName}-${i}`} style={styles.subjectTag}>
                        <Ionicons name="book-outline" size={13} color={colors.primary} />
                        <Text style={styles.subjectTagText}>
                          {sub.subjectName}
                          {sub.subjectCode ? ` (${sub.subjectCode})` : ''}
                          {sub.periods > 0 ? ` • ${sub.periods}/wk` : ''}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Live Enrollment & Attendance Row */}
                  <View style={styles.statsRow}>
                    <View style={styles.statChip}>
                      <Text style={styles.statVal}>{total}</Text>
                      <Text style={styles.statLabel}>Students</Text>
                    </View>
                    <View style={styles.statChip}>
                      <Text style={[styles.statVal, { color: colors.primary }]}>{sec.boys}</Text>
                      <Text style={styles.statLabel}>Boys</Text>
                    </View>
                    <View style={styles.statChip}>
                      <Text style={[styles.statVal, { color: '#7C3AED' }]}>{sec.girls}</Text>
                      <Text style={styles.statLabel}>Girls</Text>
                    </View>
                    <View style={styles.statChip}>
                      <Text
                        style={[
                          styles.statVal,
                          { color: attPct === null ? colors.textMuted : colors.success },
                        ]}
                      >
                        {attPct === null ? '--' : `${attPct}%`}
                      </Text>
                      <Text style={styles.statLabel}>Today Att.</Text>
                    </View>
                  </View>

                  {/* Action Bar */}
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.secondaryAction}
                      onPress={() => {
                        setRosterSearch('');
                        setRosterModalSection(sec);
                      }}
                    >
                      <Ionicons name="people-outline" size={15} color={colors.primary} />
                      <Text style={styles.secondaryActionText} numberOfLines={1}>Roster</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.secondaryAction}
                      onPress={() => openTabScreen('AttendanceTab', { sectionId: sec.sectionId })}
                    >
                      <Ionicons name="checkbox-outline" size={15} color={colors.primary} />
                      <Text style={styles.secondaryActionText} numberOfLines={1}>Attendance</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.secondaryAction}
                      onPress={() => openTabScreen('MarksTab', { sectionId: sec.sectionId })}
                    >
                      <Ionicons name="create-outline" size={15} color={colors.primary} />
                      <Text style={styles.secondaryActionText} numberOfLines={1}>Marks</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </Card>
      </ScrollView>

      {/* Live Section Student Roster Modal */}
      <Modal
        visible={Boolean(rosterModalSection)}
        animationType="slide"
        transparent
        onRequestClose={() => setRosterModalSection(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  {rosterModalSection?.sectionName} Roster ({filteredRoster.length})
                </Text>
                <Text style={styles.modalSub}>
                  {rosterModalSection?.groupName || rosterModalSection?.academicLevelName || 'Live student list'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setRosterModalSection(null)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search roll no, admission no, or name..."
                placeholderTextColor={colors.textMuted}
                value={rosterSearch}
                onChangeText={setRosterSearch}
              />
            </View>

            <ScrollView style={styles.rosterScroll}>
              {filteredRoster.length === 0 ? (
                <Text style={styles.mutedText}>No students found in this section.</Text>
              ) : (
                filteredRoster.map((stu, idx) => (
                  <View
                    key={String(stu.studentId || stu.id || idx)}
                    style={styles.rosterItem}
                  >
                    <View style={styles.rollCircle}>
                      <Text style={styles.rollText}>
                        {stu.rollNumber || stu.rollNo || idx + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stuName}>
                        {stu.studentName ||
                          stu.fullName ||
                          `${stu.firstName || ''} ${stu.lastName || ''}`.trim() ||
                          'Student'}
                      </Text>
                      <Text style={styles.stuMeta}>
                        Adm: {stu.admissionNumber || stu.admissionNo || '--'}
                        {stu.gender ? ` • ${stu.gender}` : ''}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text, paddingVertical: 0 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  sectionHeading: { ...typography.title, fontSize: 16, marginBottom: spacing.xs },
  sectionRow: { paddingVertical: spacing.sm + 4 },
  sectionDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  secHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  secTitle: { ...typography.subtitle, fontSize: 17, color: colors.text },
  secSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  subjectsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginVertical: spacing.xs,
  },
  subjectTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  subjectTagText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  statChip: {
    flex: 1,
    minWidth: '22%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    paddingVertical: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statVal: { ...typography.subtitle, fontSize: 14, color: colors.text },
  statLabel: { ...typography.caption, fontSize: 10, color: colors.textSecondary },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primaryLight,
  },
  secondaryActionText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  centerBox: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.xs },
  emptyTitle: { ...typography.subtitle, color: colors.text },
  mutedText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  errorText: { ...typography.caption, color: colors.danger, textAlign: 'center' },
  retryBtn: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
  },
  retryBtnText: { ...typography.caption, color: colors.white, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  modalTitle: { ...typography.subtitle, fontSize: 17, color: colors.text },
  modalSub: { ...typography.caption, color: colors.textSecondary },
  rosterScroll: { marginTop: spacing.xs },
  rosterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rollCircle: {
    minWidth: 36,
    height: 36,
    paddingHorizontal: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  stuName: { ...typography.body, fontWeight: '600', color: colors.text },
  stuMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});
