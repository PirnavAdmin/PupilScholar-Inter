import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DutyCheckInCard({
  attendance,
  onCheckIn,
  onCheckOut,
  loading = false,
}) {
  const isCheckedIn = Boolean(attendance?.checkedIn);
  const isCompleted = attendance?.status === 'COMPLETED';

  const statusVariant = isCheckedIn
    ? 'success'
    : isCompleted
    ? 'info'
    : 'warning';

  const statusText = isCheckedIn
    ? 'On Duty'
    : isCompleted
    ? 'Shift Completed'
    : 'Not Punched In';

  return (
    <Card style={styles.card} padding={spacing.md}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Ionicons name="time-outline" size={20} color={colors.primary} />
          <Text style={styles.title}>Daily Duty Punch</Text>
        </View>
        <Badge text={statusText} variant={statusVariant} />
      </View>

      <Text style={styles.shiftText}>
        {attendance?.shift || 'Morning & Evening Shift'}
      </Text>

      <View style={styles.timeGrid}>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>Check-In</Text>
          <Text style={styles.timeValue}>{attendance?.checkInTime || '--:--'}</Text>
        </View>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>Check-Out</Text>
          <Text style={styles.timeValue}>{attendance?.checkOutTime || '--:--'}</Text>
        </View>
      </View>

      {!isCheckedIn ? (
        <Button
          title={isCompleted ? 'Punch In Again' : 'Punch Check-In'}
          variant="success"
          loading={loading}
          onPress={onCheckIn}
          icon={<Ionicons name="log-in-outline" size={18} color={colors.white} />}
        />
      ) : (
        <Button
          title="Punch Check-Out"
          variant="danger"
          loading={loading}
          onPress={onCheckOut}
          icon={<Ionicons name="log-out-outline" size={18} color={colors.white} />}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    ...typography.title,
    fontSize: 16,
  },
  shiftText: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  timeGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  timeBox: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  timeLabel: {
    ...typography.caption,
  },
  timeValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
});
