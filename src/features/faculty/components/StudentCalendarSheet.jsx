import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_STYLE = {
  P: { bg: '#dcfce7', text: '#15803d', label: 'Present' },
  A: { bg: '#fee2e2', text: '#b91c1c', label: 'Absent' },
  HD: { bg: '#fef3c7', text: '#b45309', label: 'Half Day' },
  H: { bg: '#e0f2fe', text: '#0369a1', label: 'Holiday' },
  '-': { bg: colors.surface, text: colors.textMuted, label: 'Off' },
};

export default function StudentCalendarSheet({ visible, student, monthLabel, year, month, onClose }) {
  if (!student) return null;

  const y = Number(year || 2026);
  const m = Number(month || 11);
  const firstWeekday = new Date(y, m - 1, 1).getDay();
  const daily = Array.isArray(student.dailyStatus) ? student.dailyStatus : [];
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...daily.map((st, idx) => ({ day: idx + 1, status: st })),
  ];

  const pct = Number(student.attendancePct || 0);
  const eligibility =
    pct >= 75
      ? { text: `Eligible (${pct}%)`, variant: 'success' }
      : pct >= 65
      ? { text: `Condonation (${pct}%)`, variant: 'warning' }
      : { text: `Detained (${pct}%)`, variant: 'danger' };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{student.name}</Text>
              <Text style={styles.subtitle}>
                Roll No: {student.rollNo} • {monthLabel}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.summaryRow}>
              <View style={styles.statBox}>
                <Text style={[styles.statVal, { color: colors.success }]}>{student.presentCount || 0}</Text>
                <Text style={styles.statLbl}>Present</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statVal, { color: colors.danger }]}>{student.absentCount || 0}</Text>
                <Text style={styles.statLbl}>Absent</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[styles.statVal, { color: colors.warning }]}>{student.halfDayCount || 0}</Text>
                <Text style={styles.statLbl}>Half Day</Text>
              </View>
              <Badge text={eligibility.text} variant={eligibility.variant} />
            </View>

            <View style={styles.weekdayHeader}>
              {WEEKDAYS.map((wd) => (
                <Text key={wd} style={styles.weekdayText}>
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const st = STATUS_STYLE[cell.status] || STATUS_STYLE['-'];
                return (
                  <View key={`day-${cell.day}`} style={styles.dayCell}>
                    <View style={[styles.dayBadge, { backgroundColor: st.bg }]}>
                      <Text style={styles.dayNumber}>{cell.day}</Text>
                      <Text style={[styles.dayStatus, { color: st.text }]}>{cell.status}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.legendRow}>
              {Object.entries(STATUS_STYLE).map(([code, cfg]) => (
                <View key={code} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.legendCode, { color: cfg.text }]}>{code}</Text>
                  </View>
                  <Text style={styles.legendLabel}>{cfg.label}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.title,
    fontSize: 17,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  statBox: {
    alignItems: 'center',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '700',
  },
  statLbl: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  weekdayHeader: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    padding: 3,
  },
  dayBadge: {
    borderRadius: borderRadius.sm,
    paddingVertical: 6,
    alignItems: 'center',
  },
  dayNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  dayStatus: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  legendCode: {
    fontSize: 10,
    fontWeight: '700',
  },
  legendLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
});
