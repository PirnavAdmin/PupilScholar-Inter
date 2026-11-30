import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ScrollView } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function AttendanceScreen() {
  const subjects = [
    { id: '1', name: 'Mathematics 2A', attended: 38, total: 40, pct: '95%' },
    { id: '2', name: 'Mathematics 2B', attended: 36, total: 40, pct: '90%' },
    { id: '3', name: 'Physics II (Theory)', attended: 32, total: 38, pct: '84.2%' },
    { id: '4', name: 'Physics Practical Lab', attended: 12, total: 12, pct: '100%' },
    { id: '5', name: 'Chemistry II (Theory)', attended: 30, total: 36, pct: '83.3%' },
    { id: '6', name: 'Chemistry Practical Lab', attended: 11, total: 12, pct: '91.6%' },
    { id: '7', name: 'English II', attended: 26, total: 30, pct: '86.6%' },
    { id: '8', name: 'Sanskrit / Telugu II', attended: 27, total: 30, pct: '90%' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Attendance Summary Hero */}
      <Card style={styles.summaryCard} padding={spacing.lg}>
        <Text style={styles.summaryTitle}>Total Attendance Status</Text>
        <View style={styles.percentageRow}>
          <Text style={styles.percentageText}>88.5%</Text>
          <Badge text="Eligible for Board Exams" variant="success" />
        </View>
        <Text style={styles.summarySubtitle}>
          212 Attended / 238 Total Sessions Conducted
        </Text>
        <Text style={styles.requirementNotice}>
          * Minimum 75% attendance required as per Board of Intermediate Education guidelines.
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Subject-wise Breakdown</Text>
      {subjects.map((item) => (
        <Card key={item.id} style={styles.subjectCard} padding={spacing.md}>
          <View style={styles.subjectRow}>
            <View style={styles.subjectInfo}>
              <Text style={styles.subjectName}>{item.name}</Text>
              <Text style={styles.attendanceRatio}>
                {item.attended} / {item.total} hours attended
              </Text>
            </View>
            <Badge
              text={item.pct}
              variant={parseFloat(item.pct) >= 85 ? 'success' : 'warning'}
            />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  summaryCard: {
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  summaryTitle: {
    ...typography.subtitle,
    color: colors.textSecondary,
  },
  percentageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: spacing.xs,
  },
  percentageText: {
    fontSize: 36,
    fontWeight: '800',
    color: colors.primary,
  },
  summarySubtitle: {
    ...typography.body,
    fontWeight: '600',
    marginTop: 4,
  },
  requirementNotice: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  subjectCard: {
    marginBottom: spacing.xs + 2,
  },
  subjectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  attendanceRatio: {
    ...typography.caption,
    marginTop: 2,
  },
});
