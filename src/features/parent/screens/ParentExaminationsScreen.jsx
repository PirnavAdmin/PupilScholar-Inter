import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentExaminationsScreen() {
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadExams = useCallback(async () => {
    try {
      const res = await parentApi.getExaminations();
      setExams(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load examinations.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadExams();
    }, [loadExams])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadExams();
    setRefreshing(false);
  };

  const openSchedule = async (exam) => {
    setSelectedExam(exam);
    try {
      const res = await parentApi.getExaminationSchedules(exam.examinationId);
      setSchedules(Array.isArray(res.data) ? res.data : exam.schedules || []);
    } catch {
      setSchedules(exam.schedules || []);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={exams}
        keyExtractor={(item, idx) => String(item.examinationId || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Scheduled Examinations</Text>
        }
        renderItem={({ item }) => (
          <Card
            style={styles.card}
            padding={spacing.md}
            onPress={() => openSchedule(item)}
          >
            <View style={styles.topRow}>
              <Text style={styles.title}>{item.examinationName}</Text>
              <Badge text={item.status || 'Scheduled'} variant="info" />
            </View>
            <Text style={styles.meta}>Starts: {item.startDate || '30 Dec 2026'}</Text>
            <Text style={styles.tapHint}>Tap to view paper-wise timetable ›</Text>
          </Card>
        )}
      />

      <Modal visible={!!selectedExam} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>{selectedExam?.examinationName}</Text>
            {schedules.map((s, idx) => (
              <View key={idx} style={styles.schedRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.schedSub}>{s.subjectName}</Text>
                  <Text style={styles.schedMeta}>
                    {s.date} • {s.time}
                  </Text>
                </View>
                <Badge text={s.room || 'Hall A'} variant="neutral" />
              </View>
            ))}
            <Button
              title="Close"
              variant="primary"
              onPress={() => setSelectedExam(null)}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  card: {
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  meta: {
    ...typography.caption,
  },
  tapHint: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '600',
    marginTop: spacing.xs + 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    ...typography.title,
    marginBottom: spacing.md,
  },
  schedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  schedSub: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  schedMeta: {
    ...typography.caption,
    marginTop: 2,
  },
});
