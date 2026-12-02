import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { examCellApi } from '../services/examCellApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ExamCellExamsScreen() {
  const [segment, setSegment] = useState('EXAMS'); // 'EXAMS' | 'HALLS' | 'DUTIES'
  const [exams, setExams] = useState([]);
  const [halls, setHalls] = useState([]);
  const [duties, setDuties] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [examName, setExamName] = useState('');
  const [group, setGroup] = useState('MPC');
  const [startDate, setStartDate] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [exRes, hallRes, dutyRes] = await Promise.all([
        examCellApi.getExaminations(),
        examCellApi.getAvailableHalls(),
        examCellApi.getInvigilationDuties(),
      ]);
      setExams(Array.isArray(exRes.data) ? exRes.data : []);
      setHalls(Array.isArray(hallRes.data) ? hallRes.data : []);
      setDuties(Array.isArray(dutyRes.data) ? dutyRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load examination data.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleCreateExam = async () => {
    if (!examName.trim() || !startDate.trim()) {
      Alert.alert('Validation', 'Enter examination name and start date.');
      return;
    }
    setSaving(true);
    try {
      await examCellApi.createExamination({
        name: examName.trim(),
        academicLevel: 'Intermediate 2nd Year',
        group: group.trim() || 'MPC',
        startDate: startDate.trim(),
        endDate: startDate.trim(),
      });
      setModalVisible(false);
      setExamName('');
      setStartDate('');
      await loadData();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const data = segment === 'EXAMS' ? exams : segment === 'HALLS' ? halls : duties;

  return (
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {[
            { key: 'EXAMS', label: 'Exams' },
            { key: 'HALLS', label: 'Halls' },
            { key: 'DUTIES', label: 'Duties' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSegment(tab.key)}
              style={[styles.segmentBtn, segment === tab.key && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  segment === tab.key && styles.segmentTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {segment === 'EXAMS' && (
          <Button
            title="+ Schedule Examination"
            variant="success"
            size="sm"
            onPress={() => setModalVisible(true)}
          />
        )}
      </View>

      <FlatList
        data={data}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) =>
          segment === 'EXAMS' ? (
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.name || item.examinationName}</Text>
                <Badge text={item.status || 'Scheduled'} variant="info" />
              </View>
              <Text style={styles.meta}>
                {item.academicLevel || 'Intermediate'} • {item.group || 'All Streams'}
              </Text>
              <Text style={styles.dateText}>
                {item.startDate} → {item.endDate || item.startDate}
              </Text>
            </Card>
          ) : segment === 'HALLS' ? (
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.hallName}</Text>
                <Badge
                  text={item.status}
                  variant={item.status === 'Allocated' ? 'success' : 'neutral'}
                />
              </View>
              <Text style={styles.meta}>
                Allocated: {item.allocated} / {item.capacity} seats
              </Text>
              <Text style={styles.dateText}>{item.examName}</Text>
            </Card>
          ) : (
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.facultyName}</Text>
                <Badge text={item.status} variant="success" />
              </View>
              <Text style={styles.meta}>
                {item.hallName} • {item.date}
              </Text>
              <Text style={styles.dateText}>{item.shift}</Text>
            </Card>
          )
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Create Examination</Text>
            <Input
              label="Examination Name"
              placeholder="e.g. Pre-Final MPC Assessment"
              value={examName}
              onChangeText={setExamName}
            />
            <Input
              label="Stream / Group"
              placeholder="e.g. MPC, BiPC, CEC"
              value={group}
              onChangeText={setGroup}
            />
            <Input
              label="Start Date"
              placeholder="e.g. 15 Feb 2027"
              value={startDate}
              onChangeText={setStartDate}
            />
            <View style={styles.modalBtns}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Create"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleCreateExam}
                style={{ flex: 1 }}
              />
            </View>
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
  headerPanel: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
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
    fontWeight: '700',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  meta: {
    ...typography.caption,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondary,
    marginTop: 2,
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
    marginBottom: spacing.sm,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
