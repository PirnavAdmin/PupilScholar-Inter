import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function SelfPunchCard({
  attendance,
  onCheckIn,
  onCheckOut,
  onRegularize,
  loading = false,
}) {
  const status = attendance?.status || 'not_punched';
  const isPunchedIn = status === 'punched_in';
  const isPunchedOut = status === 'punched_out';
  const isMissed = Boolean(attendance?.isMissedCheckout) || status === 'missed_checkout';
  const markedByAdmin = Boolean(attendance?.markedByAdmin);

  const badgeVariant = isMissed
    ? 'danger'
    : isPunchedIn
    ? 'success'
    : isPunchedOut
    ? 'info'
    : 'warning';

  const badgeText = isMissed
    ? 'Missed Checkout'
    : isPunchedIn
    ? 'Checked In'
    : isPunchedOut
    ? 'Shift Completed'
    : 'Not Checked In';

  const startStr = attendance?.shiftStartTime && attendance.shiftStartTime !== '--' ? attendance.shiftStartTime : '08:30 AM';
  const endStr = attendance?.shiftEndTime && attendance.shiftEndTime !== '--' ? attendance.shiftEndTime : '04:30 PM';
  const shiftRange = `${startStr} – ${endStr}`;
  const rawShiftName = String(attendance?.shiftName || '').trim();
  const normalizedName = rawShiftName.replace(/[\s–-]+/g, '').toLowerCase();
  const normalizedRange = shiftRange.replace(/[\s–-]+/g, '').toLowerCase();
  const displayShiftLabel =
    rawShiftName && rawShiftName !== '--' && normalizedName !== normalizedRange
      ? `${rawShiftName} • ${shiftRange}`
      : `Campus Shift • ${shiftRange}`;

  return (
    <Card style={styles.card} padding={spacing.md}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Ionicons name="finger-print-outline" size={20} color={colors.primary} />
          <Text style={styles.title}>Today's Shift Punch</Text>
        </View>
        <Badge text={badgeText} variant={badgeVariant} />
      </View>

      <Text style={styles.shiftText}>{displayShiftLabel}</Text>

      <View style={styles.timeGrid}>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>Check-In</Text>
          <Text style={styles.timeValue}>{attendance?.inTime || '--:--'}</Text>
        </View>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>Check-Out</Text>
          <Text style={styles.timeValue}>
            {isMissed ? 'Missed' : attendance?.outTime || '--:--'}
          </Text>
        </View>
      </View>

      {markedByAdmin ? (
        <View style={styles.adminNote}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
          <Text style={styles.adminNoteText}>Attendance recorded by Administration</Text>
        </View>
      ) : isMissed ? (
        <TouchableOpacity style={styles.regularizeBtn} onPress={onRegularize}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
          <Text style={styles.regularizeText}>Regularize Missed Checkout</Text>
        </TouchableOpacity>
      ) : !isPunchedIn && !isPunchedOut ? (
        <Button
          title="Check In Now"
          variant="success"
          loading={loading}
          onPress={onCheckIn}
          icon={<Ionicons name="log-in-outline" size={18} color={colors.white} />}
        />
      ) : isPunchedIn ? (
        <Button
          title="Check Out Now"
          variant="danger"
          loading={loading}
          onPress={onCheckOut}
          icon={<Ionicons name="log-out-outline" size={18} color={colors.white} />}
        />
      ) : (
        <View style={styles.doneBanner}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.doneText}>Today's attendance completed</Text>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
    gap: spacing.xs,
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  title: {
    ...typography.title,
    fontSize: 16,
  },
  shiftText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md - 2,
  },
  timeGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  timeBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  timeLabel: {
    ...typography.caption,
    fontSize: 11,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginTop: 3,
  },
  adminNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.successLight,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  adminNoteText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.success,
  },
  regularizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.dangerLight,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.sm,
  },
  regularizeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.successLight,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  doneText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.success,
  },
});
