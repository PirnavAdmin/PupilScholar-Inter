import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  formatCurrencyInr,
  getCustomerDisplayName,
  getOrderItemsCount,
  isStatusCompleted,
  isStatusReady,
} from '../utils/kdsHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function KdsVerifyPickupScreen({ route }) {
  const { user } = useAuth();
  const { assignedOutletId, refreshAssignedOutlet } = useKds();
  const initialToken = route?.params?.token || '';

  const [tokenInput, setTokenInput] = useState(initialToken);
  const [orders, setOrders] = useState([]);
  const [verifiedOrder, setVerifiedOrder] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [handoverSuccess, setHandoverSuccess] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);

  const operatorName = user?.fullName || user?.name || 'Counter Staff';

  const loadReadyOrders = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        const list = await kdsApi.getApprovedOrders(outletId);
        setOrders(list || []);
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet]
  );

  useFocusEffect(
    useCallback(() => {
      loadReadyOrders(false);
    }, [loadReadyOrders])
  );

  const readyOrders = useMemo(
    () => orders.filter((o) => isStatusReady(o.status)),
    [orders]
  );

  const runVerify = useCallback(
    async (query) => {
      const q = String(query ?? tokenInput).trim();
      if (!q) {
        setSearchError('Enter a token number (e.g. T-101) or Order ID.');
        setVerifiedOrder(null);
        return;
      }
      try {
        setSearching(true);
        setSearchError('');
        setHandoverSuccess(false);
        const matched = await kdsApi.verifyPickupToken(q);
        setVerifiedOrder(matched);
      } catch (err) {
        // Fallback lookup against already loaded outlet orders if backend verify endpoint rejects format
        const localMatch = orders.find(
          (o) =>
            String(o.token || '').toLowerCase() === q.toLowerCase() ||
            String(o.id ?? o.orderId) === q
        );
        if (localMatch && !isStatusCompleted(localMatch.status)) {
          setVerifiedOrder(localMatch);
          setSearchError('');
        } else {
          setSearchError(err?.message || 'No matching uncollected order found.');
          setVerifiedOrder(null);
        }
      } finally {
        setSearching(false);
      }
    },
    [tokenInput, orders]
  );

  useEffect(() => {
    if (initialToken) {
      setTokenInput(initialToken);
      runVerify(initialToken);
    }
  }, [initialToken, runVerify]);

  const handleConfirmHandover = async () => {
    if (!verifiedOrder) return;
    try {
      setBusy(true);
      await kdsApi.confirmPickupHandover(verifiedOrder, operatorName);
      setVerifiedOrder((prev) => (prev ? { ...prev, status: 'Completed' } : null));
      setHandoverSuccess(true);
      await loadReadyOrders(false);
      Alert.alert(
        'Pickup Completed',
        `Order ${verifiedOrder.token || `#${verifiedOrder.id}`} handed over.`
      );
    } catch (err) {
      Alert.alert('Handover Failed', err?.message || 'Unable to confirm handover.');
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
          onRefresh={() => loadReadyOrders(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.card}>
        <Text style={styles.title}>Token & Meal Handover Verification</Text>
        <Text style={styles.subText}>
          Verify counter token or Order ID before releasing food to prevent duplicate pickup.
        </Text>
        <Input
          icon="qr-code-outline"
          placeholder="Enter token (e.g. T-104) or Order ID..."
          value={tokenInput}
          onChangeText={setTokenInput}
        />
        <Button
          title={searching ? 'Verifying...' : 'Lookup Order Token'}
          disabled={searching}
          onPress={() => runVerify(tokenInput)}
        />
        {searchError ? <Text style={styles.errText}>{searchError}</Text> : null}
      </Card>

      {verifiedOrder ? (
        <Card
          style={[
            styles.card,
            {
              borderColor: handoverSuccess ? colors.success : colors.primary,
              borderWidth: 1.5,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={styles.tokenBig}>
              {verifiedOrder.token || `Order #${verifiedOrder.id}`}
            </Text>
            <Badge
              text={verifiedOrder.status}
              variant={badgeVariantForStatus(verifiedOrder.status)}
            />
          </View>
          <Text style={styles.subText}>
            Customer: {getCustomerDisplayName(verifiedOrder)}
          </Text>
          <Text style={styles.subText}>
            Payment: {verifiedOrder.payment?.method || verifiedOrder.paymentMethod || 'Paid'} •{' '}
            {formatCurrencyInr(verifiedOrder.totalAmount ?? verifiedOrder.total ?? 0)}
          </Text>

          <View style={styles.itemsBox}>
            {Array.isArray(verifiedOrder.items) && verifiedOrder.items.length > 0 ? (
              verifiedOrder.items.map((it, idx) => (
                <Text key={it.id || idx} style={styles.itemLine}>
                  {it.quantity ?? 1}x {it.name || it.itemName}
                </Text>
              ))
            ) : (
              <Text style={styles.itemLine}>
                {getOrderItemsCount(verifiedOrder)} item(s)
              </Text>
            )}
          </View>

          {!isStatusCompleted(verifiedOrder.status) ? (
            <Button
              title={busy ? 'Confirming...' : 'Confirm Meal Handover (Collected)'}
              disabled={busy}
              onPress={handleConfirmHandover}
            />
          ) : (
            <View style={styles.doneBanner}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.doneText}>Handover verified and marked Collected.</Text>
            </View>
          )}
        </Card>
      ) : null}

      <Text style={styles.sectionTitle}>
        Ready for Pickup ({readyOrders.length})
      </Text>
      {readyOrders.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No orders currently waiting at pickup counter.</Text>
        </Card>
      ) : (
        readyOrders.map((ord, idx) => (
          <TouchableOpacity
            key={ord.id ?? idx}
            activeOpacity={0.85}
            onPress={() => {
              setTokenInput(ord.token || String(ord.id));
              setVerifiedOrder(ord);
              setSearchError('');
              setHandoverSuccess(false);
            }}
          >
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>
                    {ord.token || `#${ord.id}`} • {getCustomerDisplayName(ord)}
                  </Text>
                  <Text style={styles.subText}>
                    {getOrderItemsCount(ord)} item(s) •{' '}
                    {formatCurrencyInr(ord.totalAmount ?? ord.total ?? 0)}
                  </Text>
                </View>
                <Badge text="Ready" variant="success" />
              </View>
            </Card>
          </TouchableOpacity>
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
  subText: { ...typography.caption, color: colors.textMuted },
  errText: { ...typography.caption, color: colors.danger, fontWeight: '700' },
  tokenBig: { ...typography.title, fontSize: 18, color: colors.primary },
  itemsBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    padding: 10,
    gap: 4,
  },
  itemLine: { fontSize: 13.5, fontWeight: '600', color: colors.text },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.successLight,
    padding: 10,
    borderRadius: borderRadius.md,
  },
  doneText: { fontSize: 13, fontWeight: '700', color: colors.success },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
