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
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { useKds } from '../context/KdsContext';
import kdsApi from '../services/kdsApi';
import {
  badgeVariantForStatus,
  formatDateTimeShort,
  readVal,
} from '../utils/kdsHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const MODES = [
  { id: 'stock', label: 'Stock' },
  { id: 'incoming', label: 'Incoming' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'requests', label: 'Requests' },
];

const STOCK_STATUS_FILTERS = ['ALL', 'In Stock', 'Low Stock', 'Out of Stock'];

export default function KdsInventoryScreen({ navigation }) {
  const { user } = useAuth();
  const { assignedOutletId, refreshAssignedOutlet } = useKds();

  const [tab, setTab] = useState('stock');
  const [items, setItems] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [requests, setRequests] = useState([]);
  const [restricted, setRestricted] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  // Usage / Waste Modal
  const [usageTarget, setUsageTarget] = useState(null);
  const [usageType, setUsageType] = useState('Stock Out');
  const [usageQty, setUsageQty] = useState('');
  const [usageReason, setUsageReason] = useState('');

  const operatorName = user?.fullName || user?.name || 'Kitchen Staff';

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        if (!outletId) return;

        const [iRes, lRes, rRes] = await Promise.allSettled([
          kdsApi.getKitchenInventory(outletId),
          kdsApi.getInventoryLedger(outletId),
          kdsApi.getStockRequests(outletId),
        ]);

        if (iRes.status === 'fulfilled') {
          setItems(iRes.value || []);
          setRestricted(false);
        } else if (iRes.reason?.status === 403) {
          setRestricted(true);
        }
        if (lRes.status === 'fulfilled') setLedger(lRes.value || []);
        if (rRes.status === 'fulfilled') setRequests(rRes.value || []);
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

  const normalizedItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .map((it) => {
        const qty = Number(it.availableQuantity ?? it.quantity ?? 0);
        const reorder = Number(it.reorderLevel ?? 5);
        const derivedStatus =
          it.status ||
          (qty <= 0 ? 'Out of Stock' : qty <= reorder ? 'Low Stock' : 'In Stock');
        return { ...it, _qty: qty, _reorder: reorder, _status: derivedStatus };
      })
      .filter((it) => {
        if (
          statusFilter !== 'ALL' &&
          String(it._status).toLowerCase() !== statusFilter.toLowerCase()
        ) {
          return false;
        }
        if (q) {
          const hay = `${it.ingredientName || it.name || ''} ${it.category || ''} ${it.itemCode || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [items, search, statusFilter]);

  const incomingTransfers = useMemo(
    () =>
      requests.filter((r) => {
        const s = String(r.status || '').toLowerCase();
        return s === 'approved' || s === 'dispatched' || s === 'in transit';
      }),
    [requests]
  );

  const handleRecordUsage = async () => {
    const qty = Number(usageQty || 0);
    if (!usageTarget || qty <= 0) {
      Alert.alert('Invalid Quantity', 'Enter a positive quantity.');
      return;
    }
    try {
      setBusy(true);
      await kdsApi.recordUsageOrWaste({
        ingredientId: usageTarget.id ?? usageTarget.ingredientId,
        movementType: usageType,
        quantity: qty,
        reason:
          usageReason.trim() ||
          (usageType === 'Wastage'
            ? 'Spoiled / kitchen wastage'
            : 'Kitchen cooking consumption'),
        performedBy: operatorName,
      });
      setUsageTarget(null);
      setUsageQty('');
      setUsageReason('');
      await loadData(false);
      Alert.alert('Logged', `${usageType} recorded successfully.`);
    } catch (err) {
      Alert.alert('Action Failed', err?.message || 'Unable to log movement.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReceipt = (req) => {
    const qty = Number(req.requestedQuantity ?? req.quantity ?? 0);
    Alert.alert(
      'Confirm Stock Receipt?',
      `Receive ${qty} ${req.unit || 'units'} of ${req.itemName || 'Stock Item'} into kitchen stock?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Receipt',
          onPress: async () => {
            try {
              setBusy(true);
              await kdsApi.confirmStockReceipt({
                requestId: req.id ?? req.requestId,
                ingredientId: req.ingredientId ?? req.itemId,
                itemName: req.itemName,
                receivedQuantity: qty,
                unit: req.unit,
                category: req.category,
                outletId: assignedOutletId,
                performedBy: operatorName,
              });
              await loadData(false);
              Alert.alert('Received', 'Incoming transfer added to kitchen stock.');
            } catch (err) {
              Alert.alert('Receipt Failed', err?.message || 'Unable to confirm receipt.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleCancelRequest = (req) => {
    Alert.alert('Cancel Request?', `Remove requisition for ${req.itemName}?`, [
      { text: 'Back', style: 'cancel' },
      {
        text: 'Cancel Request',
        style: 'destructive',
        onPress: async () => {
          try {
            setBusy(true);
            await kdsApi.deleteStockRequest(req.id ?? req.requestId);
            await loadData(false);
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to cancel request.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.root}>
      {/* Top Sub-Navigation & Quick Sub-Screen Links */}
      <View style={styles.topBar}>
        <View style={styles.modeRow}>
          {MODES.map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[styles.modeBtn, tab === m.id && styles.modeBtnActive]}
              onPress={() => setTab(m.id)}
            >
              <Text style={[styles.modeText, tab === m.id && styles.modeTextActive]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.quickActionBar}>
          <TouchableOpacity
            style={styles.quickPill}
            onPress={() => navigation.navigate('KdsStockAlerts')}
          >
            <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
            <Text style={styles.quickPillText}>Low Stock Alerts</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickPill}
            onPress={() => navigation.navigate('KdsExpiryTracking')}
          >
            <Ionicons name="time-outline" size={14} color={colors.warning} />
            <Text style={styles.quickPillText}>Expiry Check</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickPill, { borderColor: colors.primary }]}
            onPress={() => navigation.navigate('KdsStockRequests')}
          >
            <Ionicons name="send-outline" size={14} color={colors.primary} />
            <Text style={[styles.quickPillText, { color: colors.primary }]}>+ Restock</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={[colors.primary]}
          />
        }
      >
        {restricted ? (
          <Card style={styles.card}>
            <Text style={styles.title}>Inventory Access Restricted</Text>
            <Text style={styles.subText}>
              Your role does not have view permissions for canteen kitchen inventory. Contact
              Canteen Admin if required.
            </Text>
          </Card>
        ) : null}

        {tab === 'stock' && !restricted ? (
          <>
            <Card style={styles.filterCard}>
              <Input
                icon="search-outline"
                placeholder="Search ingredients, category..."
                value={search}
                onChangeText={setSearch}
              />
              <View style={styles.chipWrap}>
                {STOCK_STATUS_FILTERS.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.chip, statusFilter === st && styles.chipActive]}
                    onPress={() => setStatusFilter(st)}
                  >
                    <Text
                      style={[styles.chipText, statusFilter === st && styles.chipTextActive]}
                    >
                      {st}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>

            {normalizedItems.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>No kitchen ingredients matched your filter.</Text>
              </Card>
            ) : (
              normalizedItems.map((it, idx) => (
                <Card key={it.id ?? idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>
                        {readVal(it, 'ingredientName', 'name')}
                      </Text>
                      <Text style={styles.subText}>
                        {readVal(it, 'category')} • Available: {it._qty} {it.unit || 'kg'} (Min:{' '}
                        {it._reorder})
                      </Text>
                    </View>
                    <Badge text={it._status} variant={badgeVariantForStatus(it._status)} />
                  </View>

                  <View style={styles.btnRow}>
                    <Button
                      title="Log Usage / Waste"
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        setUsageTarget(it);
                        setUsageType('Stock Out');
                        setUsageQty('');
                        setUsageReason('');
                      }}
                      style={styles.flexOne}
                    />
                    <Button
                      title="Request Restock"
                      size="sm"
                      onPress={() =>
                        navigation.navigate('KdsStockRequests', {
                          itemName: it.ingredientName || it.name,
                          unit: it.unit || 'kg',
                        })
                      }
                      style={styles.flexOne}
                    />
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}

        {tab === 'incoming' ? (
          incomingTransfers.length === 0 ? (
            <Card style={styles.card}>
              <Text style={styles.emptyText}>No approved incoming stock transfers awaiting receipt.</Text>
            </Card>
          ) : (
            incomingTransfers.map((req, idx) => (
              <Card key={req.id ?? idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>
                      {readVal(req, 'itemName', 'ingredientName')}
                    </Text>
                    <Text style={styles.subText}>
                      Qty: {req.requestedQuantity ?? req.quantity} {req.unit || 'kg'} • Urgency:{' '}
                      {req.urgency || 'Normal'}
                    </Text>
                  </View>
                  <Badge text={readVal(req, 'status')} variant={badgeVariantForStatus(req.status)} />
                </View>
                <Button
                  title="Confirm Receipt (Stock In)"
                  size="sm"
                  disabled={busy}
                  onPress={() => handleConfirmReceipt(req)}
                />
              </Card>
            ))
          )
        ) : null}

        {tab === 'ledger' ? (
          ledger.length === 0 ? (
            <Card style={styles.card}>
              <Text style={styles.emptyText}>No kitchen stock movement entries logged yet.</Text>
            </Card>
          ) : (
            ledger.slice(0, 40).map((mv, idx) => (
              <Card key={mv.id ?? idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>
                      {readVal(mv, 'ingredientName', 'itemName')}
                    </Text>
                    <Text style={styles.subText}>
                      {readVal(mv, 'reason', 'remarks')} •{' '}
                      {formatDateTimeShort(mv.createdAt || mv.movementDate)}
                    </Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.title}>
                      {mv.quantity ?? 0} {mv.unit || ''}
                    </Text>
                    <Badge
                      text={readVal(mv, 'movementType', 'type')}
                      variant={badgeVariantForStatus(mv.movementType || mv.type)}
                    />
                  </View>
                </View>
              </Card>
            ))
          )
        ) : null}

        {tab === 'requests' ? (
          requests.length === 0 ? (
            <Card style={styles.card}>
              <Text style={styles.emptyText}>No restock requisitions submitted yet.</Text>
            </Card>
          ) : (
            requests.map((req, idx) => {
              const isPending = String(req.status || '').toLowerCase() === 'pending';
              return (
                <Card key={req.id ?? idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>
                        {readVal(req, 'itemName', 'ingredientName')}
                      </Text>
                      <Text style={styles.subText}>
                        {req.requestedQuantity ?? req.quantity} {req.unit || 'kg'} •{' '}
                        {req.urgency || 'Normal'}
                      </Text>
                    </View>
                    <Badge text={readVal(req, 'status')} variant={badgeVariantForStatus(req.status)} />
                  </View>
                  {isPending ? (
                    <Button
                      title="Cancel Request"
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      onPress={() => handleCancelRequest(req)}
                    />
                  ) : null}
                </Card>
              );
            })
          )
        ) : null}
      </ScrollView>

      {/* Log Usage / Waste Modal */}
      <Modal
        visible={Boolean(usageTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setUsageTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                Log Stock Movement: {usageTarget?.ingredientName || usageTarget?.name}
              </Text>
              <View style={[styles.chipWrap, { marginVertical: 8 }]}>
                {['Stock Out', 'Wastage'].map((tp) => (
                  <TouchableOpacity
                    key={tp}
                    style={[styles.chip, usageType === tp && styles.chipActive]}
                    onPress={() => setUsageType(tp)}
                  >
                    <Text style={[styles.chipText, usageType === tp && styles.chipTextActive]}>
                      {tp === 'Stock Out' ? 'Cooking Usage (Out)' : 'Wastage / Spoiled'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Input
                label={`Quantity (${usageTarget?.unit || 'kg'}) *`}
                keyboardType="numeric"
                value={usageQty}
                onChangeText={setUsageQty}
              />
              <Input
                label="Reason / Batch Notes"
                placeholder="Kitchen preparation / spoilage"
                value={usageReason}
                onChangeText={setUsageReason}
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setUsageTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Saving...' : 'Save Log'}
                  disabled={busy}
                  onPress={handleRecordUsage}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flexOne: { flex: 1 },
  topBar: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: spacing.md,
    gap: 10,
  },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  modeBtn: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.white },
  quickActionBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickPillText: { fontSize: 11.5, fontWeight: '700', color: colors.textSecondary },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rightCol: { alignItems: 'flex-end', gap: 4 },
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
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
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
