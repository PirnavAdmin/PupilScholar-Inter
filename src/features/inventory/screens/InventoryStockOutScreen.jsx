import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Switch,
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
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import {
  CONDITIONS,
  DEPARTMENTS,
  ISSUE_TYPES,
  canReverseMovement,
  formatDateShort,
  inventoryBadgeVariant,
  readVal,
  todayIsoDate,
} from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function InventoryStockOutScreen() {
  const { user } = useAuth();
  const { items, movements, profile, refreshInventory } = useInventory();

  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [date, setDate] = useState(todayIsoDate);
  const [issueType, setIssueType] = useState('Academic Department');
  const [department, setDepartment] = useState('Administration');
  const [recipient, setRecipient] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [destination, setDestination] = useState('');
  const [purpose, setPurpose] = useState('');
  const [approvedBy, setApprovedBy] = useState('');
  const [returnable, setReturnable] = useState(false);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [condition, setCondition] = useState('Good');
  const [remarks, setRemarks] = useState('');

  const loadData = useCallback(async () => {
    setRefreshing(true);
    await refreshInventory();
    setRefreshing(false);
  }, [refreshInventory]);

  useFocusEffect(
    useCallback(() => {
      refreshInventory();
    }, [refreshInventory])
  );

  const itemMap = useMemo(
    () => Object.fromEntries(items.map((i) => [String(i.id), i])),
    [items]
  );

  const selectedItemObj = itemMap[String(itemId)];

  const stockOutRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements
      .filter((m) => m.type === 'Stock Out')
      .slice()
      .reverse()
      .map((m) => ({
        ...m,
        itemName: m.itemName || itemMap[String(m.itemId)]?.name || 'Item',
      }))
      .filter((m) => {
        if (!q) return true;
        return `${m.itemName} ${m.number || ''} ${m.recipient || ''} ${m.department || ''}`
          .toLowerCase()
          .includes(q);
      });
  }, [movements, itemMap, search]);

  const handleSubmit = async () => {
    const qtyNum = Number(quantity);
    if (!itemId || !qtyNum || qtyNum <= 0 || !recipient.trim() || !purpose.trim()) {
      Alert.alert(
        'Missing Fields',
        'Item, positive quantity, recipient name, and purpose are required.'
      );
      return;
    }
    if (selectedItemObj && qtyNum > Number(selectedItemObj.quantity || 0)) {
      Alert.alert(
        'Insufficient Stock',
        `Available stock for ${selectedItemObj.name} is ${selectedItemObj.quantity}.`
      );
      return;
    }
    if (returnable && !expectedReturnDate.trim()) {
      Alert.alert('Due Date Required', 'Enter Expected Return Date for returnable issues.');
      return;
    }

    try {
      setSaving(true);
      await inventoryApi.saveRecord('stock-out', {
        itemId,
        quantity: qtyNum,
        unitCost: Number(selectedItemObj?.unitCost ?? 0),
        date,
        issueType,
        department,
        recipient: recipient.trim(),
        recipientId: recipientId.trim() || undefined,
        destination: destination.trim() || undefined,
        purpose: purpose.trim(),
        approvedBy: approvedBy.trim() || undefined,
        performedBy: profile?.name || user?.name || 'Inventory Manager',
        returnable,
        expectedReturnDate: returnable ? expectedReturnDate.trim() : null,
        condition,
        remarks: remarks.trim(),
      });
      setFormOpen(false);
      setQuantity('');
      setRecipient('');
      setPurpose('');
      setRemarks('');
      setReturnable(false);
      setExpectedReturnDate('');
      await refreshInventory();
      Alert.alert('Issued', 'Stock Out movement recorded.');
    } catch (err) {
      Alert.alert('Issue Failed', err?.message || 'Unable to record Stock Out.');
    } finally {
      setSaving(false);
    }
  };

  const handleReverse = (mv) => {
    Alert.alert('Reverse Issue', `Reverse Stock Out ${mv.number}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reverse',
        style: 'destructive',
        onPress: async () => {
          try {
            await inventoryApi.reverseMovement(mv.id);
            await refreshInventory();
          } catch (err) {
            Alert.alert('Error', err?.message || 'Unable to reverse movement.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadData} colors={[colors.primary]} />
      }
    >
      <View style={styles.topRow}>
        <Button title="+ Issue Stock Out" size="sm" onPress={() => setFormOpen(true)} />
      </View>

      <Input
        placeholder="Search item, recipient, department..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {stockOutRows.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No Stock Out issues recorded.</Text>
        </Card>
      ) : (
        stockOutRows.map((mv, idx) => (
          <Card key={mv.id || idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{mv.itemName}</Text>
                <Text style={styles.subText}>
                  {readVal(mv, 'number')} • {formatDateShort(mv.date)} • Qty: -{mv.quantity}
                </Text>
                <Text style={styles.subText}>
                  To: {readVal(mv, 'recipient')} ({readVal(mv, 'department')})
                </Text>
              </View>
              <Badge
                text={mv.status || 'Posted'}
                variant={inventoryBadgeVariant(mv.status || 'Posted')}
              />
            </View>
            {canReverseMovement(mv, movements) ? (
              <Button
                title="Reverse"
                size="sm"
                variant="outline"
                onPress={() => handleReverse(mv)}
              />
            ) : null}
          </Card>
        ))
      )}

      {/* Issue Stock Modal */}
      <Modal
        visible={formOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFormOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScroll}
            >
              <Text style={styles.modalTitle}>Record Stock Out</Text>

              <Text style={styles.label}>Select Available Item *</Text>
              <View style={styles.chipWrap}>
                {items
                  .filter((i) => i.status === 'Active' && Number(i.quantity) > 0)
                  .map((i) => {
                    const act = String(itemId) === String(i.id);
                    return (
                      <TouchableOpacity
                        key={i.id}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => {
                          setItemId(String(i.id));
                          setDepartment(i.department || 'Administration');
                        }}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>
                          {i.name} ({i.quantity} {i.unit})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              <Input
                label="Quantity Issued *"
                keyboardType="numeric"
                value={quantity}
                onChangeText={setQuantity}
              />
              <Input label="Issue Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />

              <Text style={styles.label}>Issue To Type *</Text>
              <View style={styles.chipWrap}>
                {ISSUE_TYPES.map((tp) => (
                  <TouchableOpacity
                    key={tp}
                    style={[styles.chip, issueType === tp && styles.chipActive]}
                    onPress={() => setIssueType(tp)}
                  >
                    <Text style={[styles.chipText, issueType === tp && styles.chipTextActive]}>
                      {tp}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Department *</Text>
              <View style={styles.chipWrap}>
                {DEPARTMENTS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, department === d && styles.chipActive]}
                    onPress={() => setDepartment(d)}
                  >
                    <Text style={[styles.chipText, department === d && styles.chipTextActive]}>
                      {d}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Recipient Name *" value={recipient} onChangeText={setRecipient} />
              <Input label="Employee / Student ID" value={recipientId} onChangeText={setRecipientId} />
              <Input label="Classroom / Lab / Office" value={destination} onChangeText={setDestination} />
              <Input label="Purpose of Issue *" value={purpose} onChangeText={setPurpose} />
              <Input label="Approved By" value={approvedBy} onChangeText={setApprovedBy} />

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Returnable Asset / Item</Text>
                <Switch value={returnable} onValueChange={setReturnable} />
              </View>

              {returnable ? (
                <Input
                  label="Expected Return Date (YYYY-MM-DD) *"
                  placeholder="YYYY-MM-DD"
                  value={expectedReturnDate}
                  onChangeText={setExpectedReturnDate}
                />
              ) : null}

              <Text style={styles.label}>Condition</Text>
              <View style={styles.chipWrap}>
                {CONDITIONS.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, condition === c && styles.chipActive]}
                    onPress={() => setCondition(c)}
                  >
                    <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input label="Remarks" value={remarks} onChangeText={setRemarks} />

              <View style={styles.actionRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setFormOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={saving ? 'Issuing...' : 'Post Stock Out'}
                  onPress={handleSubmit}
                  disabled={saving}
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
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
    maxHeight: '86%',
    ...shadows.large,
  },
  modalScroll: { gap: spacing.sm },
  modalTitle: { ...typography.title, color: colors.text },
  label: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 4 },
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  switchLabel: { ...typography.body, fontWeight: '600', color: colors.text },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
});
