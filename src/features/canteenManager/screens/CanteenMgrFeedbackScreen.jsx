import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useCanteenManager } from '../context/CanteenManagerContext';
import canteenManagerApi from '../services/canteenManagerApi';
import { badgeVariantForStatus, formatDateTimeShort, readVal } from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function CanteenMgrFeedbackScreen() {
  const { selectedOutletId } = useCanteenManager();
  const [feedback, setFeedback] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [resolveTarget, setResolveTarget] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const list = await canteenManagerApi.getFeedback();
      setFeedback(list);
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
    const q = search.trim().toLowerCase();
    return feedback
      .filter((f) => {
        if (
          selectedOutletId !== 'ALL' &&
          String(f.outletId ?? f.canteenId ?? '') !== String(selectedOutletId)
        ) {
          return false;
        }
        if (
          statusFilter !== 'ALL' &&
          String(f.status || 'Open').toLowerCase() !== statusFilter.toLowerCase()
        ) {
          return false;
        }
        if (q) {
          const hay = `${f.customerName || ''} ${f.comments || ''} ${f.complaintCategory || ''} ${f.orderToken || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (new Date(b.createdAt || b.date || 0).getTime() || 0) -
          (new Date(a.createdAt || a.date || 0).getTime() || 0)
      );
  }, [feedback, selectedOutletId, statusFilter, search]);

  const handleResolve = async () => {
    if (!resolveTarget || !notes.trim()) {
      Alert.alert('Notes Required', 'Please enter resolution notes.');
      return;
    }
    try {
      setSaving(true);
      await canteenManagerApi.resolveFeedback(resolveTarget.id, {
        status: 'Resolved',
        notes: notes.trim(),
      });
      setResolveTarget(null);
      setNotes('');
      await loadData(false);
      Alert.alert('Resolved', 'Feedback ticket resolved.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to resolve ticket.');
    } finally {
      setSaving(false);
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
      <Input
        placeholder="Search customer, token, comment..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      <View style={styles.chipWrap}>
        {['ALL', 'Open', 'Resolved'].map((st) => (
          <TouchableOpacity
            key={st}
            style={[styles.chip, statusFilter === st && styles.chipActive]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
              {st === 'ALL' ? `All (${feedback.length})` : st}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No customer feedback tickets found.</Text>
        </Card>
      ) : (
        filtered.map((item, idx) => {
          const isOpen = String(item.status || 'Open').toLowerCase() !== 'resolved';
          return (
            <Card key={item.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>
                    {readVal(item, 'customerName')} • {item.rating || 5}★
                  </Text>
                  <Text style={styles.subText}>
                    {readVal(item, 'complaintCategory')} • Token {readVal(item, 'orderToken', 'orderId')}
                  </Text>
                  <Text style={styles.subText}>{formatDateTimeShort(item.createdAt || item.date)}</Text>
                </View>
                <Badge
                  text={item.status || 'Open'}
                  variant={badgeVariantForStatus(item.status || 'Open')}
                />
              </View>
              <Text style={styles.bodyText}>{readVal(item, 'comments')}</Text>
              {item.resolutionNotes ? (
                <Text style={styles.subText}>Resolution: {item.resolutionNotes}</Text>
              ) : null}
              {isOpen ? (
                <Button
                  title="Resolve Ticket"
                  size="sm"
                  onPress={() => {
                    setResolveTarget(item);
                    setNotes('');
                  }}
                />
              ) : null}
            </Card>
          );
        })
      )}

      <Modal
        visible={Boolean(resolveTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setResolveTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Resolve Feedback Ticket</Text>
            <Text style={styles.subText}>{resolveTarget?.comments}</Text>
            <Input
              label="Corrective Action / Notes *"
              placeholder="Enter action taken..."
              value={notes}
              onChangeText={setNotes}
            />
            <View style={styles.btnRow}>
              <Button title="Cancel" variant="outline" onPress={() => setResolveTarget(null)} style={styles.flexOne} />
              <Button title={saving ? 'Saving...' : 'Mark Resolved'} onPress={handleResolve} disabled={saving} style={styles.flexOne} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  bodyText: { ...typography.body, fontSize: 13, color: colors.text },
  emptyText: { ...typography.caption, color: colors.textMuted },
  btnRow: { flexDirection: 'row', gap: 8 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
