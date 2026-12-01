import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, borderRadius, typography } from '../../../utils/theme';

export default function StudentBoardingRow({ student, onMarkStatus }) {
  const isPickedUp = student.status === 'PICKED_UP' || student.status === 'BOARDED';
  const isAbsent = student.status === 'ABSENT';

  const statusLabel = isPickedUp ? 'Picked Up' : isAbsent ? 'Absent' : 'Pending';
  const statusVariant = isPickedUp ? 'success' : isAbsent ? 'danger' : 'warning';

  return (
    <Card style={styles.card} padding={spacing.md}>
      <View style={styles.headerRow}>
        <View style={styles.info}>
          <Text style={styles.name}>{student.name}</Text>
          <Text style={styles.meta}>
            Roll: {student.rollNo} • Stop: {student.stopName}
          </Text>
        </View>
        <Badge text={statusLabel} variant={statusVariant} />
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          onPress={() => onMarkStatus(student.id, 'PICKED_UP')}
          style={[
            styles.chipBtn,
            isPickedUp && styles.chipPickedUp,
          ]}
        >
          <Text
            style={[
              styles.chipText,
              isPickedUp && styles.chipTextActive,
            ]}
          >
            Picked Up
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onMarkStatus(student.id, 'ABSENT')}
          style={[
            styles.chipBtn,
            isAbsent && styles.chipAbsent,
          ]}
        >
          <Text
            style={[
              styles.chipText,
              isAbsent && styles.chipTextActive,
            ]}
          >
            Absent
          </Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.xs + 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  info: {
    flex: 1,
    marginRight: spacing.sm,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chipBtn: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chipPickedUp: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  chipAbsent: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
  },
});
