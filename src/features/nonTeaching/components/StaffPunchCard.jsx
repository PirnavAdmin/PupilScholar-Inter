import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function StaffPunchCard({
  todayData,
  shiftLabel,
  loading,
  onPunchIn,
  onPunchOut,
  onRegularize,
}) {
  const [clockTime, setClockTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClockTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
      );
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const status = todayData?.status || 'not_punched';
  const inTime = todayData?.inTime;
  const outTime = todayData?.outTime;
  const isMissed = Boolean(todayData?.isMissedCheckout);
  const canRegularize = Boolean(todayData?.canRegularize || isMissed);

  let badgeText = 'Not Punched';
  let badgeVariant = 'neutral';
  if (status === 'punched_in') {
    badgeText = inTime ? `Punched In (${inTime})` : 'On Duty';
    badgeVariant = 'success';
  } else if (status === 'punched_out') {
    badgeText = outTime ? `Shift Ended (${outTime})` : 'Punched Out';
    badgeVariant = 'info';
  } else if (isMissed) {
    badgeText = 'Missed Checkout';
    badgeVariant = 'warning';
  }

  return (
    <Card style={styles.card} padding={spacing.md}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>TODAY'S BIOMETRIC SHIFT</Text>
          <Text style={styles.clockText}>{clockTime}</Text>
          <Text style={styles.shiftText} numberOfLines={1}>
            {todayData?.shiftName || shiftLabel || 'Morning (09:00 AM - 05:30 PM)'}
          </Text>
        </View>
        <Badge text={badgeText} variant={badgeVariant} />
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>In Time</Text>
          <Text style={styles.metricVal}>{inTime || '--:--'}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>Out Time</Text>
          <Text style={styles.metricVal}>{outTime || '--:--'}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>Status</Text>
          <Text style={styles.metricVal}>{todayData?.todayStatus || 'Pending'}</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {status !== 'punched_in' ? (
          <Button
            title={status === 'punched_out' ? 'Shift Completed' : isMissed ? 'Missed Checkout' : 'Punch In'}
            onPress={onPunchIn}
            loading={loading}
            disabled={status === 'punched_out' || isMissed}
            variant="success"
            icon="log-in-outline"
            style={{ flex: 1 }}
          />
        ) : (
          <Button
            title="Punch Out"
            onPress={onPunchOut}
            loading={loading}
            disabled={isMissed || todayData?.isCheckOutAllowed === false}
            variant="danger"
            icon="log-out-outline"
            style={{ flex: 1 }}
          />
        )}

        {canRegularize && onRegularize ? (
          <Button
            title="Regularize"
            onPress={onRegularize}
            variant="outline"
            icon="create-outline"
            style={{ flex: 1 }}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.textMuted,
  },
  clockText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  shiftText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 2,
    marginVertical: spacing.md,
    alignItems: 'center',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
  metricVal: { ...typography.body, fontWeight: '700', color: colors.text, marginTop: 2, fontSize: 13 },
  divider: { width: 1, height: 28, backgroundColor: colors.border },
  actionsRow: { flexDirection: 'row', gap: spacing.sm },
});
