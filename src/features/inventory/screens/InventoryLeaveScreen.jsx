import React, { useCallback, useState } from 'react';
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
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import {
  formatDateShort,
  inventoryBadgeVariant,
  readVal,
  todayIsoDate,
} from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function InventoryLeaveScreen() {
  const { user } = useAuth();
  const { profile } = useInventory();

  const [categories, setCategories] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [startDate, setStartDate] = useState(todayIsoDate);
  const [endDate, setEndDate] = useState(todayIsoDate);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const staffId = profile?.staffId || user?.staffId || user?.id;
      const [catRes, leaveRes, balRes] = await Promise.allSettled([
        inventoryApi.getLeaveCategories(),
        inventoryApi.getMyLeaves(staffId),
        inventoryApi.getLeaveBalance(staffId),
      ]);
      if (catRes.status === 'fulfilled') {
        const list = catRes.value || [];
        setCategories(list);
        if (list.length > 0 && !selectedCategoryId) {
          setSelectedCategoryId(String(list[0].id));
        }
      }
      if (leaveRes.status === 'fulfilled') setLeaves(leaveRes.value || []);
      if (balRes.status === 'fulfilled') setBalance(balRes.value);
      if (catRes.status === 'rejected' && leaveRes.status === 'rejected') {
        setError(leaveRes.reason?.message || 'Unable to load leave records.');
      }
    } finally {
      setRefreshing(false);
    }
  }, [profile?.staffId, user?.staffId, user?.id, selectedCategoryId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleApply = async () => {
    const cat = categories.find((c) => String(c.id) === String(selectedCategoryId));
    if (!cat) {
      Alert.alert('Category Required', 'Select an active leave category from the server.');
      return;
    }
    if (!startDate || !endDate || endDate < startDate || !reason.trim()) {
      Alert.alert('Invalid Dates', 'Provide valid dates (End >= Start) and a reason.');
      return;
    }
    try {
      setSubmitting(true);
      await inventoryApi.applyLeave({
        staffId: profile?.staffId || user?.staffId || user?.id,
        categoryId: cat.id,
        categoryName: cat.name,
        startDate,
        endDate,
        reason: reason.trim(),
      });
      setReason('');
      await loadData();
      Alert.alert('Submitted', 'Leave application sent.');
    } catch (err) {
      Alert.alert('Failed', err?.message || 'Unable to submit leave request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadData} colors={[colors.primary]} />
      }
    >
      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      {balance ? (
        <View style={styles.balanceRow}>
          <Card style={styles.balTile}>
            <Text style={styles.balLabel}>Casual</Text>
            <Text style={styles.balVal}>{readVal(balance, 'casualLeave', 'casual')}</Text>
          </Card>
          <Card style={styles.balTile}>
            <Text style={styles.balLabel}>Sick</Text>
            <Text style={styles.balVal}>{readVal(balance, 'sickLeave', 'sick')}</Text>
          </Card>
          <Card style={styles.balTile}>
            <Text style={styles.balLabel}>Earned</Text>
            <Text style={styles.balVal}>{readVal(balance, 'earnedLeave', 'earned')}</Text>
          </Card>
        </View>
      ) : null}

      <Card style={styles.card}>
        <Text style={styles.title}>Apply for Leave</Text>
        {categories.length === 0 ? (
          <Text style={styles.subText}>Loading live leave categories...</Text>
        ) : (
          <View style={styles.chipWrap}>
            {categories.map((cat) => {
              const act = String(selectedCategoryId) === String(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, act && styles.chipActive]}
                  onPress={() => setSelectedCategoryId(String(cat.id))}
                >
                  <Text style={[styles.chipText, act && styles.chipTextActive]}>{cat.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <Input label="From Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Input label="To Date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <Input
          label="Reason"
          placeholder="Explain reason for leave"
          value={reason}
          onChangeText={setReason}
        />

        <Button
          title={submitting ? 'Submitting...' : 'Submit Application'}
          onPress={handleApply}
          disabled={submitting || categories.length === 0}
        />
      </Card>

      <Text style={styles.sectionTitle}>My Leave Applications ({leaves.length})</Text>
      {leaves.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No leave applications found.</Text>
        </Card>
      ) : (
        leaves.map((lv, idx) => (
          <Card key={lv.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{lv.type}</Text>
                <Text style={styles.subText}>
                  {formatDateShort(lv.fromDate)} → {formatDateShort(lv.toDate)} ({lv.days} days)
                </Text>
                <Text style={styles.subText}>{lv.reason}</Text>
              </View>
              <Badge text={lv.status} variant={inventoryBadgeVariant(lv.status)} />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  errorCard: { padding: 14, backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  errorText: { ...typography.caption, color: colors.danger },
  balanceRow: { flexDirection: 'row', gap: spacing.sm },
  balTile: { flex: 1, padding: 12, alignItems: 'center' },
  balLabel: { ...typography.caption, color: colors.textMuted },
  balVal: { fontSize: 18, fontWeight: '800', color: colors.primary, marginTop: 2 },
  card: { padding: 14, gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
