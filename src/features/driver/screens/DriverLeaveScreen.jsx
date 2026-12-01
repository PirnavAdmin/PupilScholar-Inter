import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Emergency Leave'];

export default function DriverLeaveScreen() {
  const [leaves, setLeaves] = useState([]);
  const [leaveType, setLeaveType] = useState(LEAVE_TYPES[0]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadLeaves = useCallback(async () => {
    try {
      const res = await driverApi.getLeaves();
      setLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load leave requests.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLeaves();
    }, [loadLeaves])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeaves();
    setRefreshing(false);
  };

  const handleApply = async () => {
    if (!fromDate.trim() || !toDate.trim() || !reason.trim()) {
      Alert.alert('Validation', 'Please fill from date, to date, and reason.');
      return;
    }
    setSubmitting(true);
    try {
      await driverApi.applyLeave({
        leaveType,
        fromDate: fromDate.trim(),
        toDate: toDate.trim(),
        reason: reason.trim(),
      });
      setFromDate('');
      setToDate('');
      setReason('');
      await loadLeaves();
      Alert.alert('Leave Applied', 'Your leave request is pending approval.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.formCard} padding={spacing.md}>
        <Text style={styles.sectionTitle}>Apply for Leave</Text>

        <View style={styles.typeRow}>
          {LEAVE_TYPES.map((type) => (
            <TouchableOpacity
              key={type}
              onPress={() => setLeaveType(type)}
              style={[
                styles.typeChip,
                leaveType === type && styles.typeChipActive,
              ]}
            >
              <Text
                style={[
                  styles.typeChipText,
                  leaveType === type && styles.typeChipTextActive,
                ]}
              >
                {type.replace(' Leave', '')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="From Date"
          placeholder="e.g. 08 Dec 2026"
          value={fromDate}
          onChangeText={setFromDate}
          icon="calendar-outline"
        />
        <Input
          label="To Date"
          placeholder="e.g. 09 Dec 2026"
          value={toDate}
          onChangeText={setToDate}
          icon="calendar-outline"
        />
        <Input
          label="Reason"
          placeholder="Describe reason for leave"
          value={reason}
          onChangeText={setReason}
          icon="document-text-outline"
        />

        <Button
          title="Submit Leave Request"
          variant="primary"
          loading={submitting}
          onPress={handleApply}
          style={{ marginTop: spacing.sm }}
        />
      </Card>

      <Text style={styles.sectionTitle}>Leave History</Text>
      {leaves.map((item, idx) => (
        <Card key={item.id || idx} style={styles.leaveCard} padding={spacing.md}>
          <View style={styles.leaveRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.leaveType}>{item.leaveType}</Text>
              <Text style={styles.leaveDates}>
                {item.fromDate} → {item.toDate}
              </Text>
              <Text style={styles.leaveReason}>{item.reason}</Text>
            </View>
            <Badge
              text={item.status}
              variant={
                item.status === 'APPROVED'
                  ? 'success'
                  : item.status === 'REJECTED'
                  ? 'danger'
                  : 'warning'
              }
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
  formCard: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
    marginBottom: spacing.sm,
  },
  typeChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  typeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  typeChipTextActive: {
    color: colors.white,
  },
  leaveCard: {
    marginBottom: spacing.xs + 2,
  },
  leaveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  leaveType: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  leaveDates: {
    ...typography.caption,
    color: colors.secondary,
    marginTop: 2,
  },
  leaveReason: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
});
