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
import { useAuth } from '../../../context/AuthContext';
import { useKds } from '../context/KdsContext';
import kdsApi from '../services/kdsApi';
import {
  KDS_UNITS,
  badgeVariantForStatus,
  formatDateShort,
  readVal,
} from '../utils/kdsHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

export function KdsExpiryTrackingScreen() {
  const { user } = useAuth();
  const { assignedOutletId, refreshAssignedOutlet } = useKds();
  const [batches, setBatches] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [wasteTarget, setWasteTarget] = useState(null);
  const [wasteQty, setWasteQty] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const r = await refreshAssignedOutlet();
          outletId = r?.outletId ? String(r.outletId) : null;
        }
        const [bRes, iRes] = await Promise.allSettled([
          kdsApi.getInventoryBatches(outletId),
          kdsApi.getKitchenInventory(outletId),
        ]);
        const bList = bRes.status === 'fulfilled' && bRes.value?.length ? bRes.value : [];
        const candidates = bList.length > 0 ? bList : (iRes.status === 'fulfilled' ? iRes.value || [] : []);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const mapped = candidates
          .filter((it) => Boolean(it.expiryDate))
          .map((it) => {
            const exp = new Date(it.expiryDate);
            exp.setHours(0, 0, 0, 0);
            const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            let tag = 'Soon';
            let variant = 'info';
            if (diffDays < 0) {
              tag = 'Expired';
              variant = 'danger';
            } else if (diffDays === 0) {
              tag = 'Expires Today';
              variant = 'danger';
            } else if (diffDays <= 3) {
              tag = `${diffDays}d Left (Critical)`;
              variant = 'warning';
            } else if (diffDays <= 7) {
              tag = `${diffDays}d Left`;
              variant = 'info';
            }
            return { ...it, _diffDays: diffDays, _tag: tag, _variant: variant };
          })
          .filter((it) => it._diffDays <= 7)
          .sort((a, b) => a._diffDays - b._diffDays);

        setBatches(mapped);
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleDispose = async () => {
    const qty = Number(wasteQty || 0);
    if (!wasteTarget || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Enter a valid disposal quantity.');
      return;
    }
    try {
      setBusy(true);
      await kdsApi.recordUsageOrWaste({
        ingredientId: wasteTarget.ingredientId ?? wasteTarget.id,
        movementType: 'Wastage',
        quantity: qty,
        batchNumber: wasteTarget.batchNumber || null,
        reason: 'Expired batch discarded',
        performedBy: user?.fullName || user?.name || 'Kitchen Staff',
      });
      setWasteTarget(null);
      setWasteQty('');
      await loadData(false);
      Alert.alert('Disposal Recorded', 'Expired batch logged under Wastage.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to log disposal.');
    } finally {
      setBusy(false);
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
      {batches.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No expiring or expired kitchen batches within 7 days.</Text>
        </Card>
      ) : (
        batches.map((b, idx) => (
          <Card key={b.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(b, 'ingredientName', 'name')}</Text>
                <Text style={styles.subText}>
                  Batch: {b.batchNumber || '--'} • Exp: {formatDateShort(b.expiryDate)}
                </Text>
                <Text style={styles.subText}>
                  Qty: {b.availableQuantity ?? b.quantity ?? 0} {b.unit || 'kg'}
                </Text>
              </View>
              <Badge text={b._tag} variant={b._variant} />
            </View>
            <Button
              title="Discard Expired / Waste"
              size="sm"
              variant="danger"
              onPress={() => {
                setWasteTarget(b);
                setWasteQty(String(b.availableQuantity ?? b.quantity ?? ''));
              }}
            />
          </Card>
        ))
      )}

      <Modal
        visible={Boolean(wasteTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setWasteTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                Record Disposal: {wasteTarget?.ingredientName || wasteTarget?.name}
              </Text>
              <Input
                label={`Quantity to Discard (${wasteTarget?.unit || 'kg'}) *`}
                keyboardType="numeric"
                value={wasteQty}
                onChangeText={setWasteQty}
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setWasteTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Logging...' : 'Confirm Waste'}
                  variant="danger"
                  disabled={busy}
                  onPress={handleDispose}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

export function KdsStockAlertsScreen({ navigation }) {
  const { assignedOutletId, refreshAssignedOutlet } = useKds();
  const [lowItems, setLowItems] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const r = await refreshAssignedOutlet();
          outletId = r?.outletId ? String(r.outletId) : null;
        }
        const items = await kdsApi.getKitchenInventory(outletId);
        setLowItems(
          (items || []).filter(
            (i) => Number(i.availableQuantity ?? i.quantity ?? 0) <= Number(i.reorderLevel ?? 0)
          )
        );
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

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
      {lowItems.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>All kitchen ingredients are above threshold limits.</Text>
        </Card>
      ) : (
        lowItems.map((it, idx) => {
          const qty = Number(it.availableQuantity ?? it.quantity ?? 0);
          const reorder = Number(it.reorderLevel ?? 0);
          return (
            <Card key={it.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(it, 'ingredientName', 'name')}</Text>
                  <Text style={styles.subText}>
                    Current: {qty} {it.unit || 'kg'} • Threshold: {reorder}
                  </Text>
                </View>
                <Badge text={qty <= 0 ? 'Out of Stock' : 'Low Stock'} variant="danger" />
              </View>
              <Button
                title="Emergency Restock"
                size="sm"
                onPress={() =>
                  navigation.navigate('KdsStockRequests', {
                    itemName: it.ingredientName || it.name,
                    unit: it.unit || 'kg',
                    urgency: 'Critical',
                  })
                }
              />
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

export function KdsStockRequestsScreen({ route }) {
  const { user } = useAuth();
  const { assignedOutlet, assignedOutletId, refreshAssignedOutlet } = useKds();

  const [itemName, setItemName] = useState(route?.params?.itemName || '');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState(route?.params?.unit || 'kg');
  const [urgency, setUrgency] = useState(route?.params?.urgency || 'Normal');
  const [requiredByDate, setRequiredByDate] = useState(() => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return t.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState('');
  const [requests, setRequests] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const r = await refreshAssignedOutlet();
          outletId = r?.outletId ? String(r.outletId) : null;
        }
        const [rRes, iRes] = await Promise.allSettled([
          kdsApi.getStockRequests(outletId),
          kdsApi.getKitchenInventory(outletId),
        ]);
        if (rRes.status === 'fulfilled') setRequests(rRes.value || []);
        if (iRes.status === 'fulfilled') setInventory(iRes.value || []);
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const matchedItem = useMemo(
    () =>
      inventory.find(
        (i) =>
          String(i.ingredientName || i.name || '').trim().toLowerCase() ===
          itemName.trim().toLowerCase()
      ),
    [inventory, itemName]
  );

  const handleSubmit = async () => {
    const qty = Number(quantity || 0);
    if (!itemName.trim() || qty <= 0 || !assignedOutletId) {
      Alert.alert('Validation', 'Enter ingredient name and positive quantity.');
      return;
    }
    try {
      setBusy(true);
      await kdsApi.createStockRequest({
        outletId: Number(assignedOutletId),
        outletName: assignedOutlet?.name || '',
        ingredientId: matchedItem?.id ? Number(matchedItem.id) : null,
        itemId: matchedItem?.id ? Number(matchedItem.id) : null,
        itemCode: matchedItem?.itemCode || 'ING-REQ',
        itemName: itemName.trim(),
        category: matchedItem?.category || 'General Kitchen Supplies',
        requestedQuantity: qty,
        unit,
        urgency,
        requiredByDate,
        notes: notes.trim(),
        requestedBy: user?.fullName || user?.name || 'Kitchen Staff',
      });
      setItemName('');
      setQuantity('');
      setNotes('');
      await loadData(false);
      Alert.alert('Submitted', 'Stock requisition sent to Admin.');
    } catch (err) {
      Alert.alert('Submission Failed', err?.message || 'Unable to submit stock requisition.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.card}>
        <Text style={styles.title}>New Stock Requisition</Text>
        <Input
          label="Ingredient / Item Name *"
          placeholder="e.g. Basmati Rice, Cooking Oil"
          value={itemName}
          onChangeText={setItemName}
        />
        <Input
          label="Requested Quantity *"
          keyboardType="numeric"
          placeholder="e.g. 25"
          value={quantity}
          onChangeText={setQuantity}
        />

        <Text style={styles.label}>Unit</Text>
        <View style={styles.chipWrap}>
          {KDS_UNITS.map((u) => (
            <TouchableOpacity
              key={u}
              style={[styles.chip, unit === u && styles.chipActive]}
              onPress={() => setUnit(u)}
            >
              <Text style={[styles.chipText, unit === u && styles.chipTextActive]}>{u}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Urgency</Text>
        <View style={styles.chipWrap}>
          {['Normal', 'High', 'Critical'].map((urg) => (
            <TouchableOpacity
              key={urg}
              style={[styles.chip, urgency === urg && styles.chipActive]}
              onPress={() => setUrgency(urg)}
            >
              <Text style={[styles.chipText, urgency === urg && styles.chipTextActive]}>
                {urg}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="Required By Date (YYYY-MM-DD)"
          value={requiredByDate}
          onChangeText={setRequiredByDate}
        />
        <Input label="Kitchen Notes" value={notes} onChangeText={setNotes} multiline />
        <Button
          title={busy ? 'Submitting...' : 'Submit Stock Requisition'}
          disabled={busy}
          onPress={handleSubmit}
        />
      </Card>

      <Text style={styles.sectionTitle}>Request History ({requests.length})</Text>
      {requests.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No stock requests found for your outlet.</Text>
        </Card>
      ) : (
        requests.map((r, idx) => (
          <Card key={r.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(r, 'itemName', 'ingredientName')}</Text>
                <Text style={styles.subText}>
                  {r.requestedQuantity ?? r.quantity} {r.unit || 'kg'} • {r.urgency || 'Normal'}
                </Text>
              </View>
              <Badge text={readVal(r, 'status')} variant={badgeVariantForStatus(r.status)} />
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
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  card: { padding: 14, gap: 8 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  label: { ...typography.caption, fontWeight: '700', color: colors.textSecondary, marginTop: 2 },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 8 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '85%',
    gap: 8,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
