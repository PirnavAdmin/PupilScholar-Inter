import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Cms3DIcon from './Cms3DIcon';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function parseTimeToMinutes(timeStr) {
  if (!timeStr || timeStr === '--' || timeStr === '--:--') return null;
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3]?.toUpperCase();
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function calculateDurationStr(inTime, outTime, isActive = false) {
  const inMins = parseTimeToMinutes(inTime);
  if (inMins === null) return '--:--';
  let targetMins = null;
  if (outTime && outTime !== '--' && outTime !== '--:--') {
    targetMins = parseTimeToMinutes(outTime);
  } else if (isActive) {
    const now = new Date();
    targetMins = now.getHours() * 60 + now.getMinutes();
  }
  if (targetMins === null) return '--:--';
  let diff = targetMins - inMins;
  if (diff < 0) diff += 24 * 60;
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return `${h}h ${m}m`;
}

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
    ? 'Checked Out'
    : 'Not Checked In';

  const startStr = attendance?.shiftStartTime && attendance.shiftStartTime !== '--' ? attendance.shiftStartTime : '08:30 AM';
  const endStr = attendance?.shiftEndTime && attendance.shiftEndTime !== '--' ? attendance.shiftEndTime : '04:30 PM';
  const shiftRange = `${startStr} – ${endStr}`;
  const rawShiftName = String(attendance?.shiftName || '').trim();
  const normalizedName = rawShiftName.replace(/[\s–-]+/g, '').toLowerCase();
  const normalizedRange = shiftRange.replace(/[\s–-]+/g, '').toLowerCase();
  const displayShiftLabel =
    rawShiftName && rawShiftName !== '--' && normalizedName !== normalizedRange
      ? `Campus Shift (${rawShiftName}): ${shiftRange}`
      : `Campus Shift: ${shiftRange}`;

  const inTime = attendance?.inTime && attendance.inTime !== '--' ? attendance.inTime : '';
  const outTime = attendance?.outTime && attendance.outTime !== '--' ? attendance.outTime : '';
  const workingHours = isPunchedOut
    ? calculateDurationStr(inTime, outTime, false)
    : inTime && !outTime && !isMissed
    ? calculateDurationStr(inTime, null, true)
    : '--:--';

  return (
    <Card style={styles.card} padding={spacing.md}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Cms3DIcon name="staff-attendance" size={24} />
          <Text style={styles.title} numberOfLines={1}>Today's Attendance Summary</Text>
        </View>
        <Badge text={badgeText} variant={badgeVariant} />
      </View>

      <Text style={styles.shiftText}>{displayShiftLabel}</Text>

      <View style={styles.timeGrid}>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>CHECK IN</Text>
          <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit>
            {inTime || '--:--'}
          </Text>
        </View>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>CHECK OUT</Text>
          <Text
            style={[styles.timeValue, isMissed && { color: colors.danger }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {isMissed ? 'Missed' : outTime || '--:--'}
          </Text>
        </View>
        <View style={styles.timeBox}>
          <Text style={styles.timeLabel}>WORKING HOURS</Text>
          <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit>
            {workingHours}
          </Text>
        </View>
      </View>

      {markedByAdmin ? (
        <View style={styles.adminNote}>
          <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
          <Text style={styles.adminNoteText}>Present | Marked by Admin</Text>
        </View>
      ) : isMissed ? (
        <TouchableOpacity style={styles.regularizeBtn} onPress={onRegularize}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
          <Text style={styles.regularizeText}>Regularize Missed Checkout</Text>
        </TouchableOpacity>
      ) : !isPunchedIn && !isPunchedOut ? (
        <Button
          title="Check In"
          variant="success"
          loading={loading}
          onPress={onCheckIn}
          icon={<Ionicons name="log-in-outline" size={18} color={colors.white} />}
        />
      ) : isPunchedIn ? (
        <Button
          title="Check Out"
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
    fontSize: 15.5,
    flexShrink: 1,
  },
  shiftText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md - 2,
  },
  timeGrid: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  timeBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  timeLabel: {
    ...typography.caption,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  timeValue: {
    fontSize: 14,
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
