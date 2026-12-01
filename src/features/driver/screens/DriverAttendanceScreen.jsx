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
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import DutyCheckInCard from '../components/DutyCheckInCard';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriverAttendanceScreen() {
  const [today, setToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [regDate, setRegDate] = useState('');
  const [regReason, setRegReason] = useState('');

  const loadAttendance = useCallback(async () => {
    try {
      const [todayRes, histRes] = await Promise.all([
        driverApi.getTodayAttendance(),
        driverApi.getAttendanceHistory(),
      ]);
      setToday(todayRes.data);
      setHistory(Array.isArray(histRes.data) ? histRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load attendance.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAttendance();
    }, [loadAttendance])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAttendance();
    setRefreshing(false);
  };

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const res = await driverApi.checkIn();
      setToday(res.data);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const res = await driverApi.checkOut();
      setToday(res.data);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const submitRegularization = async () => {
    if (!regDate.trim() || !regReason.trim()) {
      Alert.alert('Validation', 'Please enter both date and reason.');
      return;
    }
    setActionLoading(true);
    try {
      await driverApi.requestRegularization({
        date: regDate.trim(),
        reason: regReason.trim(),
      });
      setModalVisible(false);
      setRegDate('');
      setRegReason('');
      await loadAttendance();
      Alert.alert('Submitted', 'Regularization request sent to Transport Manager.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <DutyCheckInCard
        attendance={today}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        loading={actionLoading}
      />

      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Attendance History</Text>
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
              variant={
                item.status === 'PRESENT'
                  ? 'success'
                  : item.status === 'LEAVE'
                  ? 'info'
                  : 'warning'
              }
            />
          </View>
        </Card>
      ))}

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Attendance Regularization</Text>
            <Input
              label="Date"
              placeholder="e.g. 28 Nov 2026"
              value={regDate}
              onChangeText={setRegDate}
              icon="calendar-outline"
            />
            <Input
              label="Reason"
              placeholder="e.g. Network issue during morning punch"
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
                loading={actionLoading}
                onPress={submitRegularization}
                style={{ flex: 1 }}
              />
            </View>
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
  headerRow: {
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
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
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
