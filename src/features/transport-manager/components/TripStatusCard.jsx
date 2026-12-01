import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography } from '../../../utils/theme';

export default function TripStatusCard({ trip }) {
  const variant =
    trip.status === 'IN_PROGRESS'
      ? 'success'
      : trip.status === 'COMPLETED'
      ? 'info'
      : 'warning';

  return (
    <Card style={styles.card} padding={spacing.md}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{trip.tripName}</Text>
        <Badge text={trip.status} variant={variant} />
      </View>
      <Text style={styles.meta}>
        Vehicle: {trip.vehicleNumber} • Driver: {trip.driverName}
      </Text>
      <View style={styles.bottomRow}>
        <Text style={styles.time}>{trip.scheduledTime}</Text>
        <Text style={styles.occupancy}>
          {trip.boardedCount || 0} / {trip.capacity || 40} Boarded
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  meta: {
    ...typography.caption,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs + 2,
  },
  time: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '600',
  },
  occupancy: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
  },
});
