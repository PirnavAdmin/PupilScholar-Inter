import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentResultsScreen() {
  const { activeChild, activeChildId } = useParent();
  const [results, setResults] = useState([]);
  const [selectedMemo, setSelectedMemo] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadResults = useCallback(async () => {
    if (!activeChildId) return;
    try {
      const res = await parentApi.getStudentResults(activeChildId);
      setResults(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load academic results.');
    }
  }, [activeChildId]);

  useFocusEffect(
    useCallback(() => {
      loadResults();
    }, [loadResults])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadResults();
    setRefreshing(false);
  };

  const openMemo = async (exam) => {
    try {
      const res = await parentApi.getResultMemo(exam.examinationId, activeChildId);
      setSelectedMemo(res.data || exam);
    } catch {
      setSelectedMemo(exam);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.heroCard} padding={spacing.lg}>
        <Text style={styles.childName}>
          {activeChild?.name || 'Student'} • {activeChild?.department || 'MPC'}
        </Text>
        <View style={styles.gpaRow}>
          <View>
            <Text style={styles.gpaLabel}>Term SGPA</Text>
            <Text style={styles.gpaVal}>{activeChild?.sgpa ?? '8.3'} / 10</Text>
          </View>
          <View>
            <Text style={styles.gpaLabel}>CGPA</Text>
            <Text style={styles.gpaVal}>{activeChild?.cgpa ?? '8.2'}</Text>
          </View>
          <Badge text={activeChild?.meritRank || '4th in Class'} variant="success" />
        </View>
      </Card>

      <Text style={styles.sectionTitle}>Published Examination Memos</Text>
      {results.map((exam, idx) => (
        <Card
          key={exam.examinationId || idx}
          style={styles.card}
          padding={spacing.md}
          onPress={() => openMemo(exam)}
        >
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.examName}>{exam.examinationName}</Text>
              <Text style={styles.examMeta}>
                Score: {exam.percentage}% • {exam.grade}
              </Text>
            </View>
            <Badge
              text={exam.resultStatus || 'PASS'}
              variant={exam.resultStatus === 'FAIL' ? 'danger' : 'success'}
            />
          </View>
          <Text style={styles.tapHint}>Tap to view subject-wise marks memo ›</Text>
        </Card>
      ))}

      <Modal visible={!!selectedMemo} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>
              {selectedMemo?.examinationName}
            </Text>
            <Text style={styles.modalSub}>
              {activeChild?.name} • {selectedMemo?.percentage}% ({selectedMemo?.grade})
            </Text>

            {(selectedMemo?.subjects || []).map((sub, i) => (
              <View key={i} style={styles.subRow}>
                <Text style={styles.subName}>{sub.subjectName}</Text>
                <Text style={styles.subMarks}>
                  {sub.theoryMarks ?? sub.totalMarks} / {sub.maxMarks}
                </Text>
              </View>
            ))}

            <Button
              title="Close"
              variant="primary"
              onPress={() => setSelectedMemo(null)}
              style={{ marginTop: spacing.md }}
            />
          </Card>
        </View>
      </Modal>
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
  heroCard: {
    marginBottom: spacing.md,
  },
  childName: {
    ...typography.subtitle,
    marginBottom: spacing.sm,
  },
  gpaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gpaLabel: {
    ...typography.caption,
  },
  gpaVal: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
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
  },
  examName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  examMeta: {
    ...typography.caption,
    marginTop: 2,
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
    fontSize: 17,
  },
  modalSub: {
    ...typography.caption,
    marginBottom: spacing.md,
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  subName: {
    fontSize: 14,
    color: colors.text,
  },
  subMarks: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
});
