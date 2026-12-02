import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import KpiStatCard from '../components/KpiStatCard';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const DAYS = [
  { key: 1, short: 'Mon', full: 'Monday' },
  { key: 2, short: 'Tue', full: 'Tuesday' },
  { key: 3, short: 'Wed', full: 'Wednesday' },
  { key: 4, short: 'Thu', full: 'Thursday' },
  { key: 5, short: 'Fri', full: 'Friday' },
  { key: 6, short: 'Sat', full: 'Saturday' },
];

function formatTime12h(timeStr) {
  if (!timeStr) return '--';
  const parts = String(timeStr).split(':');
  if (parts.length < 2) return timeStr;
  let h = parseInt(parts[0], 10);
  const m = parts[1];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

export default function FacultyClassesTimetableScreen({ navigation }) {
  const { staffId, profile } = useFaculty();
  const [mode, setMode] = useState('weekly'); // 'today' | 'weekly' | 'classes'
  const [selectedDay, setSelectedDay] = useState(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 6 ? d : 1;
  });
  const [slots, setSlots] = useState([]);
  const [workload, setWorkload] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSchedule = useCallback(async () => {
    try {
      const [ttRes, wlRes] = await Promise.all([
        facultyApi.getTimetable(staffId),
        facultyApi.getWorkload(staffId),
      ]);
      setSlots(Array.isArray(ttRes.data) ? ttRes.data : []);
      setWorkload(wlRes.data || null);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load timetable.');
    }
  }, [staffId]);

  useFocusEffect(
    useCallback(() => {
      loadSchedule();
    }, [loadSchedule])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSchedule();
    setRefreshing(false);
  };

  const todayDayNum = new Date().getDay();
  const activeDayNum = mode === 'today' ? (todayDayNum >= 1 && todayDayNum <= 6 ? todayDayNum : 1) : selectedDay;

  const dayLectures = useMemo(() => {
    const targetDayObj = DAYS.find((d) => d.key === activeDayNum);
    return slots
      .filter(
        (s) =>
          Number(s.dayOfWeek) === activeDayNum ||
          (targetDayObj && String(s.dayName || '').toLowerCase() === targetDayObj.full.toLowerCase())
      )
      .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
  }, [slots, activeDayNum]);

  const classSummary = useMemo(() => {
    const sections = new Set();
    const subjects = new Set();
    slots.forEach((s) => {
      if (s.sectionName || s.sectionId) sections.add(s.sectionName || s.sectionId);
      if (s.subjectName || s.subjectId) subjects.add(s.subjectName || s.subjectId);
    });
    return {
      weeklyPeriods: workload?.totalAllocatedWeeklyHours ?? slots.length,
      subjectsCount: workload?.totalAllocatedSubjects ?? subjects.size,
      sectionsCount: workload?.totalSections ?? sections.size,
      department: profile?.department || workload?.department || 'Faculty',
    };
  }, [slots, workload, profile?.department]);

  return (
    <View style={styles.container}>
      {/* Segmented Top Toggle (Zero Horizontal Scroll) */}
      <View style={styles.segmentWrap}>
        {[
          { key: 'today', label: 'Today' },
          { key: 'weekly', label: 'Weekly' },
          { key: 'classes', label: 'My Classes' },
        ].map((tab) => {
          const active = mode === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              onPress={() => setMode(tab.key)}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {mode === 'classes' ? (
          <>
            <View style={styles.kpiGrid}>
              <KpiStatCard
                title="Allocated Subjects"
                value={classSummary.subjectsCount}
                icon="book-outline"
                color={colors.primary}
              />
              <KpiStatCard
                title="Weekly Periods"
                value={classSummary.weeklyPeriods}
                icon="clock-outline"
                color={colors.success}
              />
              <KpiStatCard
                title="Assigned Sections"
                value={classSummary.sectionsCount}
                icon="people-outline"
                color={colors.warning}
              />
              <KpiStatCard
                title="Department"
                value={classSummary.department}
                icon="business-outline"
                color={colors.secondary}
              />
            </View>

            <Text style={styles.sectionTitle}>All Assigned Slots ({slots.length})</Text>
            {slots.map((item, idx) => (
              <Card
                key={item.id || idx}
                style={styles.slotCard}
                padding={spacing.md}
                onPress={() => setSelectedSlot(item)}
              >
                <View style={styles.slotTop}>
                  <Badge text={item.dayName || 'Scheduled'} variant="info" />
                  <Text style={styles.periodText}>
                    {item.periodName || `Period ${item.periodNumber || ''}`} • {formatTime12h(item.startTime)}
                  </Text>
                </View>
                <Text style={styles.subjectTitle}>
                  {item.subjectName} {item.subjectCode ? `(${item.subjectCode})` : ''}
                </Text>
                <Text style={styles.metaText}>
                  {item.academicLevelName || 'Intermediate'} • {item.groupName || ''} — {item.sectionName}
                </Text>
                <View style={styles.roomRow}>
                  <Ionicons name="location-outline" size={14} color={colors.success} />
                  <Text style={styles.roomText}>{item.roomName || 'Room TBA'}</Text>
                </View>
              </Card>
            ))}
          </>
        ) : (
          <>
            {mode === 'weekly' && (
              <View style={styles.dayStrip}>
                {DAYS.map((d) => {
                  const active = selectedDay === d.key;
                  return (
                    <TouchableOpacity
                      key={d.key}
                      style={[styles.dayPill, active && styles.dayPillActive]}
                      onPress={() => setSelectedDay(d.key)}
                    >
                      <Text style={[styles.dayPillText, active && styles.dayPillTextActive]}>
                        {d.short}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {mode === 'today' && todayDayNum === 0 ? (
              <Card padding={spacing.lg} style={styles.emptyCard}>
                <Ionicons name="sunny-outline" size={32} color={colors.warning} />
                <Text style={styles.emptyTitle}>Sunday — Weekly Off</Text>
                <Text style={styles.emptySub}>Switch to Weekly to preview Monday–Saturday classes.</Text>
              </Card>
            ) : dayLectures.length === 0 ? (
              <Card padding={spacing.lg} style={styles.emptyCard}>
                <Ionicons name="calendar-outline" size={32} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No Lectures Scheduled</Text>
                <Text style={styles.emptySub}>
                  No periods assigned for {DAYS.find((d) => d.key === activeDayNum)?.full || 'this day'}.
                </Text>
              </Card>
            ) : (
              dayLectures.map((slot, idx) => (
                <Card
                  key={slot.id || idx}
                  style={styles.slotCard}
                  padding={spacing.md}
                  onPress={() => setSelectedSlot(slot)}
                >
                  <View style={styles.slotTop}>
                    <Text style={styles.timeRange}>
                      {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                    </Text>
                    <Badge text={slot.periodName || `P${slot.periodNumber}`} variant="success" />
                  </View>
                  <Text style={styles.subjectTitle}>{slot.subjectName}</Text>
                  <Text style={styles.metaText}>
                    {slot.groupName ? `${slot.groupName} • ` : ''}
                    {slot.sectionName} • {slot.academicLevelName || ''}
                  </Text>
                  <View style={styles.slotFooter}>
                    <View style={styles.roomRow}>
                      <Ionicons name="location-outline" size={14} color={colors.primary} />
                      <Text style={styles.roomText}>{slot.roomName || 'Room TBA'}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => navigation.navigate('AttendanceTab', { sectionId: slot.sectionId })}
                    >
                      <Text style={styles.takeAttLink}>Mark Attendance →</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Lecture Detail Modal */}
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
            {selectedSlot && (
              <View style={styles.modalBody}>
                <Text style={styles.subjectTitle}>{selectedSlot.subjectName}</Text>
                <Text style={[styles.metaText, { marginBottom: spacing.md }]}>
                  {selectedSlot.subjectCode || ''} • {selectedSlot.dayName} • {selectedSlot.periodName}
                </Text>
                <DetailRow label="Time" value={`${formatTime12h(selectedSlot.startTime)} – ${formatTime12h(selectedSlot.endTime)}`} />
                <DetailRow label="Section" value={`${selectedSlot.groupName || ''} ${selectedSlot.sectionName || ''}`.trim()} />
                <DetailRow label="Academic Level" value={selectedSlot.academicLevelName || '--'} />
                <DetailRow label="Room / Venue" value={selectedSlot.roomName || 'TBA'} />
                <DetailRow label="Board" value={selectedSlot.boardName || 'BIEAP'} />

                <Button
                  title="Mark Section Attendance"
                  variant="success"
                  style={{ marginTop: spacing.md }}
                  onPress={() => {
                    const secId = selectedSlot.sectionId;
                    setSelectedSlot(null);
                    navigation.navigate('AttendanceTab', { sectionId: secId });
                  }}
                />
              </View>
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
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
  dayStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: 6,
  },
  dayPill: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  dayPillActive: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  dayPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  dayPillTextActive: {
    color: colors.white,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  slotCard: {
    marginBottom: spacing.sm,
  },
  slotTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  timeRange: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  subjectTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  slotFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  roomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  roomText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  takeAttLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  emptyCard: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyTitle: {
    ...typography.title,
    fontSize: 16,
    marginTop: spacing.xs,
  },
  emptySub: {
    ...typography.caption,
    textAlign: 'center',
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
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
});
