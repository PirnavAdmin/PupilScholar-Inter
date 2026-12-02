import React, { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent, formatTime12h } from '../context/ParentContext';
import ActiveChildBanner from '../components/ActiveChildBanner';

const DAY_CHIPS = [
  { key: 'ALL', label: 'All Days' },
  { key: 'Monday', label: 'Mon' },
  { key: 'Tuesday', label: 'Tue' },
  { key: 'Wednesday', label: 'Wed' },
  { key: 'Thursday', label: 'Thu' },
  { key: 'Friday', label: 'Fri' },
  { key: 'Saturday', label: 'Sat' },
];

const WEEKDAY_MAP = ['ALL', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ParentTimetableScreen() {
  const { child, rawTimetable, refreshActiveChild } = useParent();
  const todayIdx = new Date().getDay();
  const initialDay = todayIdx >= 1 && todayIdx <= 6 ? WEEKDAY_MAP[todayIdx] : 'Monday';

  const [selectedDay, setSelectedDay] = useState(initialDay);
  const [refreshing, setRefreshing] = useState(false);

  const normalizedSlots = useMemo(() => {
    if (!rawTimetable) return [];
    const list = [];
    if (Array.isArray(rawTimetable)) {
      rawTimetable.forEach((slot) => {
        list.push({
          day: slot.dayOfWeek || slot.day || 'Monday',
          period: slot.periodName || slot.periodNumber || slot.period || 'Period',
          startTime: slot.startTime || slot.fromTime || '',
          endTime: slot.endTime || slot.toTime || '',
          subject: slot.subjectName || slot.subject || (slot.isBreak ? 'Break / Recess' : 'Class Session'),
          faculty: slot.facultyName || slot.teacherName || slot.staffName || '',
          room: slot.roomNumber || slot.classroom || slot.hallName || '',
          isBreak: Boolean(slot.isBreak || String(slot.subjectName || '').toLowerCase().includes('break')),
        });
      });
    } else if (typeof rawTimetable === 'object') {
      Object.entries(rawTimetable).forEach(([dayKey, arr]) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((slot) => {
          list.push({
            day: slot.dayOfWeek || dayKey,
            period: slot.periodName || slot.periodNumber || slot.period || 'Period',
            startTime: slot.startTime || '',
            endTime: slot.endTime || '',
            subject: slot.subjectName || slot.subject || 'Class Session',
            faculty: slot.facultyName || slot.teacherName || '',
            room: slot.roomNumber || slot.classroom || '',
            isBreak: Boolean(slot.isBreak),
          });
        });
      });
    }
    return list;
  }, [rawTimetable]);

  const visibleSlots = useMemo(() => {
    if (selectedDay === 'ALL') return normalizedSlots;
    return normalizedSlots.filter((s) =>
      String(s.day).toLowerCase().startsWith(selectedDay.slice(0, 3).toLowerCase())
    );
  }, [normalizedSlots, selectedDay]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshActiveChild();
    } finally {
      setRefreshing(false);
    }
  };

  const firstRoom = visibleSlots.find((s) => s.room)?.room || (child?.section ? `Section ${child.section}` : 'Assigned Room');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <View style={styles.highlightsGrid}>
        <View style={styles.highlightBox}>
          <Text style={styles.hlLabel}>College Timings</Text>
          <Text style={styles.hlVal}>09:00 AM – 04:00 PM</Text>
        </View>
        <View style={styles.highlightBox}>
          <Text style={styles.hlLabel}>Working Days</Text>
          <Text style={styles.hlVal}>Mon – Sat</Text>
        </View>
        <View style={styles.highlightBox}>
          <Text style={styles.hlLabel}>Classroom</Text>
          <Text style={styles.hlVal} numberOfLines={1}>{firstRoom}</Text>
        </View>
        <View style={styles.highlightBox}>
          <Text style={styles.hlLabel}>Class Teacher</Text>
          <Text style={styles.hlVal} numberOfLines={1}>{child?.mentor || 'Assigned Mentor'}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Filter by Day</Text>
        <View style={styles.dayWrap}>
          {DAY_CHIPS.map((d) => {
            const active = selectedDay === d.key;
            return (
              <TouchableOpacity
                key={d.key}
                style={[styles.dayChip, active && styles.dayChipActive]}
                onPress={() => setSelectedDay(d.key)}
              >
                <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>{d.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {selectedDay === 'ALL' ? 'Weekly Class Schedule' : `${selectedDay} Schedule`}
        </Text>
        {visibleSlots.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="calendar-outline" size={28} color={colors.textMuted} />
            <Text style={styles.emptyText}>No classes scheduled for this filter yet.</Text>
          </View>
        ) : (
          visibleSlots.map((slot, idx) => (
            <View key={`${slot.day}-${idx}`} style={[styles.slotCard, slot.isBreak && styles.slotBreak]}>
              <View style={styles.slotTop}>
                <Text style={styles.slotTime}>
                  {slot.day}{slot.startTime ? ` · ${formatTime12h(slot.startTime)}` : ''}
                  {slot.endTime ? ` – ${formatTime12h(slot.endTime)}` : ''}
                </Text>
                <Text style={styles.slotPeriod}>{slot.period}</Text>
              </View>
              <Text style={styles.slotSubject}>{slot.subject}</Text>
              {!slot.isBreak && (
                <Text style={styles.slotMeta}>
                  {slot.faculty || 'Faculty TBA'}
                  {slot.room ? ` · Room ${slot.room}` : ''}
                </Text>
              )}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  highlightsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.md, rowGap: spacing.xs },
  highlightBox: { width: '48.5%', backgroundColor: colors.card, borderRadius: borderRadius.md, padding: spacing.sm + 2, borderWidth: 1, borderColor: colors.border },
  hlLabel: { fontSize: 11, color: colors.textSecondary },
  hlVal: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: 2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  dayWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  dayChip: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm + 4, paddingVertical: 6 },
  dayChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayChipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  dayChipTextActive: { color: colors.white },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyText: { ...typography.body, color: colors.textMuted, marginTop: spacing.xs },
  slotCard: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  slotBreak: { backgroundColor: colors.surface, borderRadius: borderRadius.md, paddingHorizontal: spacing.sm, marginTop: spacing.xs },
  slotTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  slotTime: { fontSize: 12, fontWeight: '700', color: colors.primary },
  slotPeriod: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  slotSubject: { fontSize: 14, fontWeight: '700', color: colors.text },
  slotMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
