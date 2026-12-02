import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { principalApi } from '../services/principalApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function PrincipalStaffLeaveScreen() {
  const [leaves, setLeaves] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadLeaves = useCallback(async () => {
    try {
      const res = await principalApi.getStaffLeaves();
      setLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load staff leaves.');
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

  const handleAction = async (item, action) => {
    setBusyId(item.id);
    try {
      await principalApi.actionStaffLeave(item.id, action);
      await loadLeaves();
      Alert.alert(
        action === 'APPROVED' ? 'Approved' : 'Rejected',
        `${item.staffName}'s leave request marked ${action}.`
      );
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={leaves}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Staff Leave Approvals</Text>
        }
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text style={styles.name}>{item.staffName}</Text>
                <Text style={styles.meta}>
                  {item.department} • {item.leaveType}
                </Text>
                <Text style={styles.dates}>
                  {item.fromDate} → {item.toDate}
                </Text>
                <Text style={styles.reason}>{item.reason}</Text>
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

            {item.status === 'PENDING' && (
              <View style={styles.btnRow}>
                <Button
                  title="Reject"
                  variant="danger"
                  size="sm"
                  loading={busyId === item.id}
                  onPress={() => handleAction(item, 'REJECTED')}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Approve"
                  variant="success"
                  size="sm"
                  loading={busyId === item.id}
                  onPress={() => handleAction(item, 'APPROVED')}
                  style={{ flex: 1 }}
                />
              </View>
            )}
          </Card>
        )}
      />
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
    alignItems: 'flex-start',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
  dates: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondary,
    marginTop: 2,
  },
  reason: {
    ...typography.body,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
