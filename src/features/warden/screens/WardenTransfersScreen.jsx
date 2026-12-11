import React, { useCallback, useMemo, useState } from 'react';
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
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import wardenApi, { asArray } from '../services/wardenApi';
import { formatDateShort, readVal, statusBadgeVariant } from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function WardenTransfersScreen() {
  const [transfers, setTransfers] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const res = await wardenApi.getTransfers();
      setTransfers(asArray(res.data));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const filtered = useMemo(() => {
    if (filter === 'ALL') return transfers;
    return transfers.filter(
      (t) => String(t?.actionType || t?.type || '').toLowerCase() === filter.toLowerCase()
    );
  }, [transfers, filter]);

  const handleAction = async (tr, action) => {
    try {
      if (action === 'Approve') {
        await wardenApi.approveTransfer(tr.id, { status: 'Approved' });
      } else if (action === 'Reject') {
        await wardenApi.approveTransfer(tr.id, { status: 'Rejected' });
      } else if (action === 'Settle') {
        await wardenApi.settleTransfer(tr.id, { settlementStatus: 'Settled' });
      } else if (action === 'Complete') {
        await wardenApi.completeTransfer(tr.id);
      }
      await loadData(false);
      Alert.alert('Success', `Request marked as ${action}.`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Action failed.');
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.chipWrap}>
        {['ALL', 'Transfer', 'Vacate'].map((tp) => (
          <TouchableOpacity
            key={tp}
            style={[styles.chip, filter === tp && styles.chipActive]}
            onPress={() => setFilter(tp)}
          >
            <Text style={[styles.chipText, filter === tp && styles.chipTextActive]}>
              {tp === 'ALL' ? `All Requests (${transfers.length})` : tp}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No hostel transfer or vacate requests found.</Text>
        </Card>
      ) : (
        filtered.map((tr, idx) => {
          const st = String(tr?.status || 'Pending').toLowerCase();
          return (
            <Card key={tr.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(tr, 'studentName', 'name')}</Text>
                  <Text style={styles.subText}>
                    Type: {readVal(tr, 'actionType', 'type')} • Current Rm{' '}
                    {readVal(tr, 'currentRoomNumber', 'roomNumber')}
                    {tr.targetRoomNumber ? ` → Target Rm ${tr.targetRoomNumber}` : ''}
                  </Text>
                  <Text style={styles.subText}>
                    Date: {formatDateShort(tr.effectiveDate || tr.createdAt)} • Settlement:{' '}
                    {readVal(tr, 'settlementStatus')}
                  </Text>
                </View>
                <Badge
                  label={readVal(tr, 'status')}
                  variant={statusBadgeVariant(tr.status)}
                />
              </View>

              <View style={styles.btnRow}>
                {st === 'pending' ? (
                  <>
                    <Button
                      title="Approve"
                      size="sm"
                      onPress={() => handleAction(tr, 'Approve')}
                      style={styles.flexOne}
                    />
                    <Button
                      title="Reject"
                      size="sm"
                      variant="danger"
                      onPress={() => handleAction(tr, 'Reject')}
                      style={styles.flexOne}
                    />
                  </>
                ) : st === 'approved' ? (
                  <>
                    <Button
                      title="Settle Fees"
                      size="sm"
                      variant="outline"
                      onPress={() => handleAction(tr, 'Settle')}
                      style={styles.flexOne}
                    />
                    <Button
                      title="Complete"
                      size="sm"
                      onPress={() => handleAction(tr, 'Complete')}
                      style={styles.flexOne}
                    />
                  </>
                ) : null}
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
