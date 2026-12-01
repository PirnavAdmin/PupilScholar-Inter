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
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function TransportAttendanceScreen() {
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [regDate, setRegDate] = useState('');
  const [regReason, setRegReason] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [todayRes, histRes] = await Promise.all([
        transportManagerApi.getMyAttendanceToday(),
        transportManagerApi.getMyAttendanceHistory(),
      ]);
      setToday(todayRes.data);
      setHistory(Array.isArray(histRes.data) ? histRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load attendance.');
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

  const handlePunchIn = async () => {
    setLoading(true);
    try {
      const res = await transportManagerApi.punchIn();
      setToday(res.data);
      Alert.alert('Punched In', 'Daily attendance punch recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePunchOut = async () => {
    setLoading(true);
    try {
      const res = await transportManagerApi.punchOut();
      setToday(res.data);
      Alert.alert('Punched Out', 'Shift punch-out recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegularize = async () => {
    if (!regDate.trim() || !regReason.trim()) {
      Alert.alert('Validation', 'Please enter date and reason.');
      return;
    }
    setLoading(true);
    try {
      await transportManagerApi.submitRegularization({
        attendanceDate: regDate.trim(),
        reason: regReason.trim(),
      });
      setModalVisible(false);
      setRegDate('');
      setRegReason('');
      await loadData();
      Alert.alert('Submitted', 'Regularization request sent.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const isCheckedIn = Boolean(today?.checkedIn);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Today's Punch & Shift Card */}
      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Ionicons name="time-outline" size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>My Attendance & Shift</Text>
          </View>
          <Badge
            text={today?.status || 'Not Checked In'}
            variant={isCheckedIn ? 'success' : 'warning'}
          />
        </View>

        <Text style={styles.shiftText}>Shift: {today?.shift || '08:30 AM - 05:30 PM'}</Text>

        <View style={styles.metricsRow}>
          <MetricPill label="Working" value={`${today?.workingDays ?? 26}d`} />
          <MetricPill label="Present" value={`${today?.presentDays ?? 0}d`} color={colors.success} />
          <MetricPill label="Leave" value={`${today?.leaveDays ?? 0}d`} color={colors.warning} />
          <MetricPill label="Absent" value={`${today?.absentDays ?? 0}d`} color={colors.danger} />
        </View>

        {!isCheckedIn ? (
          <Button
            title="Punch Check-In"
            variant="success"
            loading={loading}
            onPress={handlePunchIn}
            icon={<Ionicons name="log-in-outline" size={18} color={colors.white} />}
          />
        ) : (
          <Button
            title="Punch Check-Out"
            variant="danger"
            loading={loading}
            onPress={handlePunchOut}
            icon={<Ionicons name="log-out-outline" size={18} color={colors.white} />}
          />
        )}
      </Card>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Daily Punch Logs</Text>
        <Button
          title="Regularize"
          variant="outline"
          size="sm"
          onPress={() => setModalVisible(true)}
        />
      </View>

      {history.map((item, idx) => (
        <Card key={item.id || idx} style={styles.histCard} padding={spacing.md}>
          <View style={styles.histRow}>
            <View>
              <Text style={styles.histDate}>{item.date}</Text>
              <Text style={styles.histTimes}>
                In: {item.checkIn} • Out: {item.checkOut} ({item.hours})
              </Text>
            </View>
            <Badge
              text={item.status}
              variant={item.status === 'PRESENT' ? 'success' : 'warning'}
            />
          </View>
        </Card>
      ))}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Attendance Regularization</Text>
            <Input
              label="Attendance Date"
              placeholder="e.g. 29 Nov 2026"
              value={regDate}
              onChangeText={setRegDate}
              icon="calendar-outline"
            />
            <Input
              label="Reason"
              placeholder="Describe why punch was missed"
              value={regReason}
              onChangeText={setRegReason}
              icon="document-text-outline"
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
                title="Submit"
                variant="primary"
                size="sm"
                loading={loading}
                onPress={handleRegularize}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}

function MetricPill({ label, value, color = colors.text }) {
  return (
    <View style={styles.metricPill}>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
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
  card: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    ...typography.title,
    fontSize: 16,
  },
  shiftText: {
    ...typography.caption,
    marginTop: 4,
    marginBottom: spacing.sm,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  metricPill: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
  },
  histCard: {
    marginBottom: spacing.xs + 2,
  },
  histRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  histDate: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  histTimes: {
    ...typography.caption,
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
