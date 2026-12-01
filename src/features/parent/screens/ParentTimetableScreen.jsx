import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ParentTimetableScreen() {
  const { activeChild, activeChildId } = useParent();
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [slots, setSlots] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadTimetable = useCallback(async () => {
    if (!activeChildId) return;
    try {
      const res = await parentApi.getTimetable(activeChildId);
      setSlots(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load timetable.');
    }
  }, [activeChildId]);

  useFocusEffect(
    useCallback(() => {
      loadTimetable();
    }, [loadTimetable])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTimetable();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.childHeader}>
        {activeChild?.name || 'Student'} • {activeChild?.department || 'MPC'} ({activeChild?.section || 'REG-1'})
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.daysScroll}
      >
        {DAYS.map((day) => (
          <TouchableOpacity
            key={day}
            onPress={() => setSelectedDay(day)}
            style={[styles.dayTab, selectedDay === day && styles.dayTabActive]}
          >
            <Text
              style={[
                styles.dayText,
                selectedDay === day && styles.dayTextActive,
              ]}
            >
              {day}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.sectionTitle}>{selectedDay}'s Schedule</Text>
      {slots.map((slot, idx) => (
        <Card key={idx} style={styles.slotCard} padding={spacing.md}>
          <View style={styles.slotRow}>
            <View style={styles.periodBadge}>
              <Text style={styles.periodText}>P{slot.period || idx + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.subject}>{slot.subject || slot.subjectName}</Text>
              <Text style={styles.faculty}>{slot.faculty || slot.teacherName}</Text>
              <Text style={styles.time}>{slot.time}</Text>
            </View>
            <Badge text={slot.room || 'Room 104'} variant="neutral" />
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
  childHeader: {
    ...typography.subtitle,
    marginBottom: spacing.sm,
  },
  daysScroll: {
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
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dayTextActive: {
    color: colors.white,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  slotCard: {
    marginBottom: spacing.xs + 2,
  },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  periodBadge: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  periodText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  subject: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  faculty: {
    ...typography.caption,
    marginTop: 2,
  },
  time: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
});
