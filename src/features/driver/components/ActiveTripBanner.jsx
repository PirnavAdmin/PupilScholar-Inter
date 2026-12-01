import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { colors, spacing, typography } from '../../../utils/theme';

export default function ActiveTripBanner({ trip, onStart, onEnd, loading = false }) {
  if (!trip) return null;

  const isInProgress = trip.status === 'IN_PROGRESS';
  const isCompleted = trip.status === 'COMPLETED';

  return (
    <Card
      style={[
        styles.card,
        { borderLeftColor: isInProgress ? colors.success : colors.primary },
      ]}
      padding={spacing.md}
    >
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <Ionicons
            name="bus"
            size={20}
            color={isInProgress ? colors.success : colors.primary}
          />
          <Text style={styles.tripName}>{trip.tripName}</Text>
        </View>
        <Badge
          text={isInProgress ? 'In Progress' : isCompleted ? 'Completed' : 'Scheduled'}
          variant={isInProgress ? 'success' : isCompleted ? 'info' : 'warning'}
        />
      </View>

      <Text style={styles.routeText}>
        {trip.routeName} ({trip.routeCode})
      </Text>
      <Text style={styles.metaText}>
        {trip.scheduledTime} • {trip.stopsCount || 4} Stops • {trip.studentsCount || 0} Students
      </Text>

      <View style={styles.actionsRow}>
        {trip.status === 'SCHEDULED' && (
          <Button
            title="Start Trip"
            variant="success"
            size="sm"
            loading={loading}
            onPress={() => onStart && onStart(trip)}
            icon={<Ionicons name="play" size={16} color={colors.white} />}
            style={styles.actionBtn}
          />
        )}
        {isInProgress && (
          <Button
            title="End Trip"
            variant="danger"
            size="sm"
            loading={loading}
            onPress={() => onEnd && onEnd(trip)}
            icon={<Ionicons name="stop" size={16} color={colors.white} />}
            style={styles.actionBtn}
          />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderLeftWidth: 4,
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: spacing.sm,
  },
  tripName: {
    ...typography.title,
    fontSize: 15,
  },
  routeText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
  metaText: {
    ...typography.caption,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    minWidth: 120,
  },
});
