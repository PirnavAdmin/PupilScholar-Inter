import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function TimetableScreen() {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const [selectedDay, setSelectedDay] = useState('Monday');

  const schedule = [
    { period: 1, time: '09:00 - 10:00 AM', subject: 'Mathematics 2A', faculty: 'Prof. Sharma', room: 'Room 204' },
    { period: 2, time: '10:00 - 11:00 AM', subject: 'Physics II', faculty: 'Dr. Rao', room: 'Room 204' },
    { period: 3, time: '11:15 - 12:15 PM', subject: 'Chemistry II', faculty: 'Dr. Anita', room: 'Lab Block A' },
    { period: 4, time: '01:00 - 02:00 PM', subject: 'Mathematics 2B', faculty: 'Prof. Varma', room: 'Room 204' },
    { period: 5, time: '02:00 - 03:00 PM', subject: 'English II', faculty: 'Mrs. Lakshmi', room: 'Room 204' },
    { period: 6, time: '03:15 - 04:30 PM', subject: 'Physics Lab Session', faculty: 'Dr. Rao & Lab Asst', room: 'Physics Lab' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Day Selector Horizontal Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.daySelectorContainer}
      >
        {days.map((day) => (
          <TouchableOpacity
            key={day}
            onPress={() => setSelectedDay(day)}
            style={[
              styles.dayTab,
              selectedDay === day && styles.dayTabActive,
            ]}
          >
            <Text
              style={[
                styles.dayTabText,
                selectedDay === day && styles.dayTabTextActive,
              ]}
            >
              {day}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>{selectedDay}'s Class Schedule</Text>

      {schedule.map((item) => (
        <Card key={item.period} style={styles.slotCard} padding={spacing.md}>
          <View style={styles.slotRow}>
            <View style={styles.periodCol}>
              <Text style={styles.periodLabel}>P{item.period}</Text>
            </View>
            <View style={styles.slotInfo}>
              <Text style={styles.subjectText}>{item.subject}</Text>
              <Text style={styles.facultyText}>{item.faculty}</Text>
              <Text style={styles.timeText}>{item.time}</Text>
            </View>
            <Badge text={item.room} variant="neutral" />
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
  daySelectorContainer: {
    marginBottom: spacing.md,
  },
  dayTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
  },
  dayTabActive: {
    backgroundColor: colors.primary,
  },
  dayTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dayTabTextActive: {
    color: colors.white,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  slotCard: {
    marginBottom: spacing.xs + 2,
  },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  periodCol: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  periodLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  slotInfo: {
    flex: 1,
  },
  subjectText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  facultyText: {
    ...typography.caption,
    marginTop: 2,
  },
  timeText: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
});
