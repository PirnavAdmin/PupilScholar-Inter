import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import KpiStatCard from '../components/KpiStatCard';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const DAYS = [
  { full: 'Monday', short: 'Mon', idx: 1 },
  { full: 'Tuesday', short: 'Tue', idx: 2 },
  { full: 'Wednesday', short: 'Wed', idx: 3 },
  { full: 'Thursday', short: 'Thu', idx: 4 },
  { full: 'Friday', short: 'Fri', idx: 5 },
  { full: 'Saturday', short: 'Sat', idx: 6 },
];

const unwrapList = (raw, keys = []) => {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const k of ['items', 'data', 'records', 'slots', 'periods', ...keys]) {
      if (Array.isArray(raw[k])) return raw[k];
    }
  }
  return [];
};

const normalizeDayName = (val) => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    return DAYS.find((d) => d.idx === val)?.full || '';
  }
  const s = String(val).trim().toLowerCase();
  const match = DAYS.find(
    (d) =>
      d.full.toLowerCase() === s ||
      d.short.toLowerCase() === s ||
      String(d.idx) === s
  );
  return match ? match.full : String(val).trim();
};

const parseMinutes = (t) => {
  if (!t) return null;
  const s = String(t).trim().toUpperCase();
  const m = s.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/);
  if (!m) return null;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (m[3] === 'PM' && hh < 12) hh += 12;
  if (m[3] === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
};

const formatDisplayTime = (t) => {
  if (!t) return '--:--';
  const s = String(t).trim();
  if (/AM|PM/i.test(s)) return s;
  const parts = s.split(':');
  if (parts.length < 2) return s;
  const hh = parseInt(parts[0], 10);
  const mm = parts[1].slice(0, 2);
  if (Number.isNaN(hh)) return s;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, '0')}:${mm} ${suffix}`;
};

const getTodayDayName = () => {
  const dow = new Date().getDay();
  return DAYS.find((d) => d.idx === dow)?.full || 'Monday';
};

const getSlotStatus = (dayName, startTime, endTime) => {
  if (dayName !== getTodayDayName()) return null;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const sMin = parseMinutes(startTime);
  const eMin = parseMinutes(endTime);
  if (sMin === null || eMin === null) return 'Scheduled';
  if (nowMin > eMin) return 'Completed';
  if (nowMin >= sMin && nowMin <= eMin) return 'In Progress';
  return 'Upcoming';
};

export default function FacultyTimetableScreen({ navigation }) {
  const { staffId, selectedCampus, selectedBoard, selectedAcademicYear } = useFaculty();
  const [selectedDay, setSelectedDay] = useState(getTodayDayName);
  const [slots, setSlots] = useState([]);
  const [periodDefs, setPeriodDefs] = useState([]);
  const [workload, setWorkload] = useState(null);
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const loadTimetable = useCallback(async () => {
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

      const [ttRes, wlRes, psRes, pRes] = await Promise.allSettled([
        facultyApi.getTimetable(staffId, ctxParams),
        facultyApi.getWorkload(staffId),
        facultyApi.getPeriodStructuresContext(ctxParams),
        facultyApi.getPeriods(ctxParams),
      ]);

      let loadedSlots = ttRes.status === 'fulfilled' ? unwrapList(ttRes.value?.data) : [];
      if (loadedSlots.length === 0 && Object.keys(ctxParams).length > 0) {
        const fallbackTt = await facultyApi.getTimetable(staffId).catch(() => null);
        loadedSlots = unwrapList(fallbackTt?.data);
      }

      const normalizedSlots = loadedSlots.map((slot, idx) => ({
        ...slot,
        _key: slot.timetableId || slot.id || `slot-${idx}`,
        dayName: normalizeDayName(slot.dayOfWeek ?? slot.day ?? slot.dayName),
        periodNum: Number(slot.periodNumber ?? slot.periodNo ?? idx + 1) || idx + 1,
        startTime: slot.startTime || slot.fromTime || '',
        endTime: slot.endTime || slot.toTime || '',
        subjectName: slot.subjectName || slot.subject || slot.subjectCode || 'Subject',
        subjectCode: slot.subjectCode || '',
        sectionName: slot.sectionName || slot.section || '--',
        groupName:
          slot.groupName ||
          slot.programName ||
          slot.academicLevelName ||
          slot.courseName ||
          '',
        room: slot.roomNumber || slot.roomName || slot.room || '',
      }));
      setSlots(normalizedSlots);

      if (wlRes.status === 'fulfilled') {
        setWorkload(wlRes.value?.data || null);
      }

      const psList =
        psRes.status === 'fulfilled'
          ? unwrapList(psRes.value?.data, ['periodStructures'])
          : [];
      const pList =
        pRes.status === 'fulfilled' ? unwrapList(pRes.value?.data) : [];
      const combinedPeriods =
        pList.length > 0
          ? pList
          : Array.isArray(psList[0]?.periods)
          ? psList[0].periods
          : [];
      setPeriodDefs(combinedPeriods);
    } catch (err) {
      setError(err?.message || 'Unable to load timetable.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [staffId, selectedCampus, selectedBoard, selectedAcademicYear]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const metrics = useMemo(() => {
    const todayName = getTodayDayName();
    const todayCount = slots.filter((s) => s.dayName === todayName).length;
    const uniqueSections = new Set(slots.map((s) => s.sectionId || s.sectionName)).size;
    const uniqueSubjects = new Set(slots.map((s) => s.subjectId || s.subjectName)).size;
    const weeklyPeriods =
      Number(workload?.totalPeriodsPerWeek ?? workload?.assignedPeriods ?? slots.length) ||
      slots.length;
    return { todayCount, uniqueSections, uniqueSubjects, weeklyPeriods };
  }, [slots, workload]);

  const buildDayRows = useCallback(
    (dayName) => {
      const daySlots = slots.filter((s) => s.dayName === dayName);
      const breakRows = periodDefs
        .filter((p) => {
          const isBreak =
            p.isBreak ||
            String(p.periodType || p.type || '')
              .toLowerCase()
              .includes('break') ||
            String(p.periodName || p.name || '')
              .toLowerCase()
              .includes('lunch');
          if (!isBreak) return false;
          const pDay = normalizeDayName(p.dayOfWeek ?? p.day);
          return !pDay || pDay === dayName;
        })
        .map((b, i) => ({
          _key: `break-${dayName}-${b.periodId || b.id || i}`,
          isBreak: true,
          dayName,
          periodNum: Number(b.periodNumber ?? b.sortOrder ?? 99) || 99,
          startTime: b.startTime || b.fromTime || '',
          endTime: b.endTime || b.toTime || '',
          label: b.periodName || b.name || 'Break',
        }));

      const merged = [...daySlots, ...breakRows];
      merged.sort((a, b) => {
        const aMin = parseMinutes(a.startTime);
        const bMin = parseMinutes(b.startTime);
        if (aMin !== null && bMin !== null && aMin !== bMin) return aMin - bMin;
        return (a.periodNum || 0) - (b.periodNum || 0);
      });
      return merged;
    },
    [slots, periodDefs]
  );

  const visibleDays = useMemo(() => {
    if (selectedDay === 'All') {
      return DAYS.map((d) => ({ day: d.full, rows: buildDayRows(d.full) })).filter(
        (g) => g.rows.length > 0
      );
    }
    return [{ day: selectedDay, rows: buildDayRows(selectedDay) }];
  }, [selectedDay, buildDayRows]);

  const contextLabel = [
    selectedCampus?.campusCode || selectedCampus?.campusName || selectedCampus?.name,
    selectedBoard?.boardCode || selectedBoard?.boardName || selectedBoard?.name,
    selectedAcademicYear?.yearName || selectedAcademicYear?.name,
  ]
    .filter(Boolean)
    .join(' • ');

  const renderSlotRow = (row, isLast) => {
    if (row.isBreak) {
      return (
        <View key={row._key} style={[styles.breakRow, !isLast && styles.rowDivider]}>
          <Ionicons name="cafe-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.breakLabel}>{row.label}</Text>
          <Text style={styles.breakTime}>
            {formatDisplayTime(row.startTime)} – {formatDisplayTime(row.endTime)}
          </Text>
        </View>
      );
    }

    const status = getSlotStatus(row.dayName, row.startTime, row.endTime);
    const statusVariant =
      status === 'Completed'
        ? 'success'
        : status === 'In Progress'
        ? 'warning'
        : status === 'Upcoming'
        ? 'info'
        : 'default';

    return (
      <TouchableOpacity
        key={row._key}
        activeOpacity={0.78}
        onPress={() => setSelectedSlot(row)}
        style={[styles.slotRow, !isLast && styles.rowDivider]}
      >
        <View style={styles.slotHeader}>
          <View style={styles.periodPill}>
            <Text style={styles.periodPillText}>Period {row.periodNum}</Text>
          </View>
          <Text style={styles.timeText}>
            {formatDisplayTime(row.startTime)} – {formatDisplayTime(row.endTime)}
          </Text>
          {status ? <Badge text={status} variant={statusVariant} /> : null}
        </View>

        <Text style={styles.subjectName}>
          {row.subjectName}
          {row.subjectCode ? ` (${row.subjectCode})` : ''}
        </Text>

        <View style={styles.metaFooter}>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
              <Text style={styles.metaText}>
                {row.sectionName}
                {row.groupName ? ` • ${row.groupName}` : ''}
              </Text>
            </View>
            {row.room ? (
              <View style={styles.metaItem}>
                <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
                <Text style={styles.metaText}>Room {row.room}</Text>
              </View>
            ) : null}
          </View>

          {row.sectionId ? (
            <TouchableOpacity
              style={styles.quickBtn}
              onPress={() =>
                navigation.navigate('AttendanceTab', { sectionId: row.sectionId })
              }
            >
              <Ionicons name="checkbox-outline" size={14} color={colors.primary} />
              <Text style={styles.quickBtnText}>Attendance</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadTimetable();
          }}
        />
      }
    >
      {contextLabel ? (
        <View style={styles.contextBar}>
          <Ionicons name="school-outline" size={15} color={colors.primary} />
          <Text style={styles.contextBarText}>{contextLabel}</Text>
        </View>
      ) : null}

      {/* Workload & Summary KPIs (Wrapped 2x2 grid) */}
      <View style={styles.kpiGrid}>
        <KpiStatCard
          title="Periods / Week"
          value={metrics.weeklyPeriods}
          subtitle="Assigned weekly"
          icon="calendar-outline"
          icon3d="timetable"
          color={colors.primary}
        />
        <KpiStatCard
          title="Today's Lectures"
          value={metrics.todayCount}
          subtitle="Scheduled today"
          icon="time-outline"
          icon3d="teaching-staff"
          color={colors.success}
        />
        <KpiStatCard
          title="Sections"
          value={metrics.uniqueSections}
          subtitle="Active sections"
          icon="people-outline"
          icon3d="total-sections"
          color={colors.secondary}
        />
        <KpiStatCard
          title="Subjects"
          value={metrics.uniqueSubjects}
          subtitle="Subjects taught"
          icon="book-outline"
          icon3d="subjects"
          color="#7C3AED"
        />
      </View>

      {/* Wrapped Day Switcher — zero horizontal scrolling */}
      <View style={styles.dayWrap}>
        {DAYS.map((d) => {
          const active = selectedDay === d.full;
          const isToday = d.full === getTodayDayName();
          return (
            <TouchableOpacity
              key={d.full}
              style={[styles.dayChip, active && styles.dayChipActive]}
              onPress={() => setSelectedDay(d.full)}
            >
              <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                {d.short}
                {isToday ? ' •' : ''}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity
          style={[styles.dayChip, selectedDay === 'All' && styles.dayChipActive]}
          onPress={() => setSelectedDay('All')}
        >
          <Text
            style={[
              styles.dayChipText,
              selectedDay === 'All' && styles.dayChipTextActive,
            ]}
          >
            Full Week
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Card style={styles.centerBox}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.mutedText}>Loading live timetable...</Text>
        </Card>
      ) : error ? (
        <Card style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadTimetable}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </Card>
      ) : visibleDays.length === 0 ||
        visibleDays.every((g) => g.rows.filter((r) => !r.isBreak).length === 0) ? (
        <Card style={styles.centerBox}>
          <Ionicons name="calendar-outline" size={34} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Lectures Scheduled</Text>
          <Text style={styles.mutedText}>
            {selectedDay === 'All'
              ? 'No timetable slots assigned yet.'
              : `No lectures scheduled for ${selectedDay}.`}
          </Text>
        </Card>
      ) : (
        visibleDays.map((group) => (
          <Card key={group.day} style={styles.dayCard} padding={spacing.md}>
            <View style={styles.dayHeaderRow}>
              <Text style={styles.dayHeading}>
                {group.day}
                {group.day === getTodayDayName() ? ' (Today)' : ''}
              </Text>
              <Badge
                text={`${group.rows.filter((r) => !r.isBreak).length} periods`}
                variant="info"
              />
            </View>
            {group.rows.map((r, i) => renderSlotRow(r, i === group.rows.length - 1))}
          </Card>
        ))
      )}

      {/* Lecture Details Modal (matching Web FacultyTimetable.jsx) */}
      <Modal
        visible={Boolean(selectedSlot)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedSlot(null)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Lecture Details</Text>
              <TouchableOpacity onPress={() => setSelectedSlot(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={styles.modalSubjectTitle}>
                {selectedSlot?.subjectName || 'Subject'}
                {selectedSlot?.subjectCode ? ` (${selectedSlot.subjectCode})` : ''}
              </Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLbl}>Day</Text>
                <Text style={styles.detailVal}>{selectedSlot?.day || '--'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLbl}>Period</Text>
                <Text style={styles.detailVal}>
                  {selectedSlot?.periodName || `Period ${selectedSlot?.periodNum ?? '--'}`}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLbl}>Time</Text>
                <Text style={styles.detailVal}>
                  {formatDisplayTime(selectedSlot?.startTime)} – {formatDisplayTime(selectedSlot?.endTime)}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLbl}>Section &amp; Group</Text>
                <Text style={styles.detailVal}>
                  {[selectedSlot?.groupName, selectedSlot?.sectionName].filter(Boolean).join(' • ') || '--'}
                </Text>
              </View>
              {selectedSlot?.academicLevelName ? (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLbl}>Academic Level</Text>
                  <Text style={styles.detailVal}>{selectedSlot.academicLevelName}</Text>
                </View>
              ) : null}
              <View style={styles.detailRow}>
                <Text style={styles.detailLbl}>Classroom / Venue</Text>
                <Text style={styles.detailVal}>
                  {selectedSlot?.room ? `Room ${selectedSlot.room}` : 'TBA'}
                </Text>
              </View>
              {selectedSlot?.remarks ? (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLbl}>Remarks</Text>
                  <Text style={styles.detailVal}>{selectedSlot.remarks}</Text>
                </View>
              ) : null}

              <View style={{ marginTop: spacing.md }}>
                {selectedSlot?.sectionId ? (
                  <Button
                    title="Go to Class →"
                    variant="primary"
                    onPress={() => {
                      const secId = selectedSlot.sectionId;
                      setSelectedSlot(null);
                      navigation.navigate('AttendanceTab', { sectionId: secId });
                    }}
                  />
                ) : null}
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  contextBarText: { ...typography.caption, fontWeight: '700', color: colors.primary, flex: 1 },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  dayWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  dayChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayChipText: { ...typography.caption, fontWeight: '700', color: colors.textSecondary },
  dayChipTextActive: { color: colors.white },
  dayCard: { marginBottom: spacing.md },
  dayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dayHeading: {
    ...typography.title,
    color: colors.text,
    fontSize: 16,
  },
  slotRow: { paddingVertical: spacing.sm + 4 },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: 6,
  },
  periodPill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.sm,
  },
  periodPillText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  timeText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary, flex: 1 },
  subjectName: { ...typography.subtitle, fontSize: 15.5, color: colors.text, marginBottom: 6 },
  metaFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    flex: 1,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...typography.caption, color: colors.textSecondary },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primaryLight,
  },
  quickBtnText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  breakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  breakLabel: { ...typography.caption, fontWeight: '700', color: colors.textSecondary, flex: 1 },
  breakTime: { ...typography.caption, color: colors.textMuted },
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '80%' },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  modalSubjectTitle: { ...typography.title, fontSize: 17, color: colors.primary, marginBottom: spacing.sm },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  detailLbl: { fontSize: 13, color: colors.textSecondary },
  detailVal: { fontSize: 13, fontWeight: '700', color: colors.text, maxWidth: '60%', textAlign: 'right' },
});
