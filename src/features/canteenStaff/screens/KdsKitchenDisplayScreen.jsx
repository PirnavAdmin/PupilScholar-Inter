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
  formatDateTimeShort,
  formatDurationHMS,
  getCustomerDisplayName,
  getExpectedSlaMinutes,
  isSameIstDate,
  isStatusAccepted,
  isStatusCompleted,
  isStatusPreparing,
  isStatusReady,
  isWithinDaysIst,
  parseUtcDate,
} from '../utils/kdsHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const HISTORY_DATE_FILTERS = [
  { id: 'ALL', label: 'All Dates' },
  { id: 'TODAY', label: 'Today' },
  { id: 'YESTERDAY', label: 'Yesterday' },
  { id: 'WEEK', label: '7 Days' },
];

export default function KdsKitchenDisplayScreen({ navigation }) {
  const { user } = useAuth();
  const { assignedOutletId, assignedOutlet, refreshAssignedOutlet, setKdsCounts } = useKds();

  const [activeTab, setActiveTab] = useState('queue'); // 'queue' | 'history'
  const [orders, setOrders] = useState([]);
  const [stations, setStations] = useState([]);
  const [itemStationMap, setItemStationMap] = useState({ byMenuItemId: {}, byItemName: {} });
  const [itemPrepMap, setItemPrepMap] = useState({ byMenuItemId: {}, byItemName: {} });
  const [selectedStation, setSelectedStation] = useState('all');
  const [checkedItems, setCheckedItems] = useState({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [historySearch, setHistorySearch] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('TODAY');

  const operatorName = user?.fullName || user?.name || 'Kitchen Staff';

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const loadKds = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        const [ordRes, stRes] = await Promise.allSettled([
          kdsApi.getApprovedOrders(outletId),
          kdsApi.getKitchenStationsAndPrepMap(outletId),
        ]);
        if (ordRes.status === 'fulfilled') {
          const list = ordRes.value || [];
          setOrders(list);
          setKdsCounts({
            active: list.filter(
              (o) => isStatusAccepted(o.status) || isStatusPreparing(o.status)
            ).length,
            ready: list.filter((o) => isStatusReady(o.status)).length,
          });
        }
        if (stRes.status === 'fulfilled') {
          setStations(stRes.value.stations || []);
          setItemStationMap(stRes.value.itemStationMap || { byMenuItemId: {}, byItemName: {} });
          setItemPrepMap(stRes.value.itemPrepTimeMap || { byMenuItemId: {}, byItemName: {} });
        }
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet, setKdsCounts]
  );

  useFocusEffect(
    useCallback(() => {
      loadKds(false);
    }, [loadKds])
  );

  const kdsQueueOrders = useMemo(() => {
    return orders
      .filter((o) => isStatusAccepted(o.status) || isStatusPreparing(o.status))
      .filter((o) => {
        if (selectedStation === 'all') return true;
        const items = Array.isArray(o.items) ? o.items : [];
        return items.some((it) => {
          const stByCat = it.categoryId ? String(it.categoryId) : null;
          const stById = itemStationMap.byMenuItemId[String(it.menuItemId ?? it.id)];
          const stByName =
            itemStationMap.byItemName[String(it.name || it.itemName || '').trim().toLowerCase()];
          const resolved = stByCat || stById || stByName || '';
          return resolved === selectedStation;
        });
      })
      .sort(
        (a, b) =>
          new Date(a.acceptedAt || a.createdAt || 0) -
          new Date(b.acceptedAt || b.createdAt || 0)
      );
  }, [orders, selectedStation, itemStationMap]);

  const readyOrdersCount = useMemo(
    () => orders.filter((o) => isStatusReady(o.status)).length,
    [orders]
  );

  const prepHistoryOrders = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return orders
      .filter((o) => isStatusReady(o.status) || isStatusCompleted(o.status))
      .filter((o) => {
        const dt = o.prepCompletedAt || o.orderDate || o.createdAt;
        if (historyDateFilter === 'TODAY' && !isSameIstDate(dt)) return false;
        if (historyDateFilter === 'YESTERDAY') {
          const y = new Date();
          y.setDate(y.getDate() - 1);
          if (!isSameIstDate(dt, y)) return false;
        }
        if (historyDateFilter === 'WEEK' && !isWithinDaysIst(dt, 7) && !isSameIstDate(dt)) {
          return false;
        }
        if (q) {
          const hay = `${o.token || ''} ${o.orderNumber || ''} ${getCustomerDisplayName(o)} ${o.id || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.prepCompletedAt || b.orderDate || b.createdAt || 0) -
          new Date(a.prepCompletedAt || a.orderDate || a.createdAt || 0)
      );
  }, [orders, historyDateFilter, historySearch]);

  const toggleItemCheck = (orderId, idx) => {
    const key = `${orderId}-${idx}`;
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleStartPrep = async (ord) => {
    const id = String(ord.id ?? ord.orderId);
    try {
      setBusyId(id);
      await kdsApi.startPreparation(ord, operatorName);
      setNowMs(Date.now());
      await loadKds(false);
    } catch (err) {
      Alert.alert('Start Prep Failed', err?.message || 'Unable to start preparation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkReady = async (ord) => {
    const id = String(ord.id ?? ord.orderId);
    try {
      setBusyId(id);
      await kdsApi.markReadyForPickup(ord, operatorName);
      await loadKds(false);
      Alert.alert(
        'Ticket Ready',
        `Token ${ord.token || `#${id}`} marked Ready for Pickup.`
      );
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to mark ticket ready.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={styles.root}>
      {/* Mode Switcher */}
      <View style={styles.topBar}>
        <View style={styles.modeRow}>
          <TouchableOpacity
            style={[styles.modeBtn, activeTab === 'queue' && styles.modeBtnActive]}
            onPress={() => setActiveTab('queue')}
          >
            <Text style={[styles.modeText, activeTab === 'queue' && styles.modeTextActive]}>
              Cooking Queue ({kdsQueueOrders.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, activeTab === 'history' && styles.modeBtnActive]}
            onPress={() => setActiveTab('history')}
          >
            <Text style={[styles.modeText, activeTab === 'history' && styles.modeTextActive]}>
              Prep History ({prepHistoryOrders.length})
            </Text>
          </TouchableOpacity>
        </View>
        {readyOrdersCount > 0 ? (
          <TouchableOpacity
            style={styles.pickupStrip}
            onPress={() => navigation.navigate('KdsVerifyPickup')}
          >
            <Ionicons name="checkmark-done-circle" size={16} color={colors.success} />
            <Text style={styles.pickupStripText}>
              {readyOrdersCount} ready at pickup counter • Tap to verify handover
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadKds(true)}
            colors={[colors.primary]}
          />
        }
      >
        {activeTab === 'queue' ? (
          <>
            <Card style={styles.filterCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.outletLabel}>
                  Kitchen: {assignedOutlet?.name || 'Assigned Outlet'}
                </Text>
                <Text style={styles.slaNote}>Live 1s Timers</Text>
              </View>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[styles.chip, selectedStation === 'all' && styles.chipActive]}
                  onPress={() => setSelectedStation('all')}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedStation === 'all' && styles.chipTextActive,
                    ]}
                  >
                    All Stations
                  </Text>
                </TouchableOpacity>
                {stations.map((st) => (
                  <TouchableOpacity
                    key={st.id}
                    style={[styles.chip, selectedStation === st.id && styles.chipActive]}
                    onPress={() => setSelectedStation(st.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedStation === st.id && styles.chipTextActive,
                      ]}
                    >
                      {st.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>

            {kdsQueueOrders.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>
                  No Cashier-accepted kitchen tickets queued in this station.
                </Text>
              </Card>
            ) : (
              kdsQueueOrders.map((ord, idx) => {
                const ordId = String(ord.id ?? ord.orderId);
                const preparing = isStatusPreparing(ord.status);
                const slaMins = getExpectedSlaMinutes(ord, itemPrepMap);

                const startDt = parseUtcDate(ord.prepStartedAt);
                const elapsedSecs =
                  preparing && startDt
                    ? Math.max(0, Math.floor((nowMs - startDt.getTime()) / 1000))
                    : 0;
                const overdue = preparing && elapsedSecs > slaMins * 60;

                return (
                  <Card
                    key={ordId || idx}
                    style={[
                      styles.ticketCard,
                      {
                        borderLeftColor: overdue
                          ? colors.danger
                          : preparing
                            ? '#7C3AED'
                            : colors.secondary,
                      },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.rowGap}>
                        <View style={styles.tokenPill}>
                          <Text style={styles.tokenPillText}>
                            {ord.token || ord.orderNumber || `#${ordId}`}
                          </Text>
                        </View>
                        <Badge
                          text={ord.orderType || 'Counter'}
                          variant="neutral"
                        />
                      </View>
                      <Badge
                        text={preparing ? 'Preparing' : 'Accepted'}
                        variant={badgeVariantForStatus(ord.status)}
                      />
                    </View>

                    <View style={styles.rowBetween}>
                      <Text style={styles.customerName}>
                        {getCustomerDisplayName(ord)}
                      </Text>
                      <View
                        style={[
                          styles.timerBadge,
                          {
                            backgroundColor: overdue
                              ? colors.dangerLight
                              : preparing
                                ? '#F3E8FF'
                                : colors.surface,
                          },
                        ]}
                      >
                        <Ionicons
                          name="time-outline"
                          size={14}
                          color={
                            overdue
                              ? colors.danger
                              : preparing
                                ? '#7C3AED'
                                : colors.textMuted
                          }
                        />
                        <Text
                          style={[
                            styles.timerText,
                            {
                              color: overdue
                                ? colors.danger
                                : preparing
                                  ? '#7C3AED'
                                  : colors.textSecondary,
                            },
                          ]}
                        >
                          {preparing
                            ? `${formatDurationHMS(elapsedSecs)} / ${slaMins}m`
                            : `SLA ${slaMins}m`}
                        </Text>
                      </View>
                    </View>

                    {/* Plating Checklist */}
                    <View style={styles.itemsList}>
                      {Array.isArray(ord.items) && ord.items.length > 0 ? (
                        ord.items.map((item, itemIdx) => {
                          const k = `${ordId}-${itemIdx}`;
                          const checked = Boolean(checkedItems[k]);
                          return (
                            <TouchableOpacity
                              key={item.id || itemIdx}
                              style={styles.checkRow}
                              onPress={() => toggleItemCheck(ordId, itemIdx)}
                            >
                              <Ionicons
                                name={checked ? 'checkbox' : 'square-outline'}
                                size={20}
                                color={checked ? colors.success : colors.textMuted}
                              />
                              <View style={styles.flexOne}>
                                <Text
                                  style={[
                                    styles.itemText,
                                    checked && styles.itemTextDone,
                                  ]}
                                >
                                  {item.quantity ?? item.qty ?? 1}x{' '}
                                  {item.name || item.itemName}
                                </Text>
                                {item.variant ? (
                                  <Text style={styles.subText}>{item.variant}</Text>
                                ) : null}
                              </View>
                            </TouchableOpacity>
                          );
                        })
                      ) : (
                        <Text style={styles.subText}>Standard Counter Order</Text>
                      )}
                    </View>

                    <View style={styles.btnRow}>
                      {!preparing ? (
                        <Button
                          title={busyId === ordId ? 'Starting...' : 'Start Preparing'}
                          disabled={busyId === ordId}
                          onPress={() => handleStartPrep(ord)}
                          style={styles.flexOne}
                        />
                      ) : (
                        <Button
                          title={busyId === ordId ? 'Updating...' : 'Mark Ready for Pickup'}
                          disabled={busyId === ordId}
                          onPress={() => handleMarkReady(ord)}
                          style={styles.flexOne}
                        />
                      )}
                    </View>
                  </Card>
                );
              })
            )}
          </>
        ) : (
          <>
            <Card style={styles.filterCard}>
              <Input
                icon="search-outline"
                placeholder="Search completed token, #order, customer..."
                value={historySearch}
                onChangeText={setHistorySearch}
              />
              <View style={styles.chipWrap}>
                {HISTORY_DATE_FILTERS.map((df) => (
                  <TouchableOpacity
                    key={df.id}
                    style={[
                      styles.chip,
                      historyDateFilter === df.id && styles.chipActive,
                    ]}
                    onPress={() => setHistoryDateFilter(df.id)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        historyDateFilter === df.id && styles.chipTextActive,
                      ]}
                    >
                      {df.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>

            {prepHistoryOrders.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>No completed kitchen tickets found.</Text>
              </Card>
            ) : (
              prepHistoryOrders.map((ord, idx) => (
                <Card key={ord.id ?? idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.customerName}>
                        {ord.token || ord.orderNumber || `#${ord.id}`} •{' '}
                        {getCustomerDisplayName(ord)}
                      </Text>
                      <Text style={styles.subText}>
                        {formatDateTimeShort(
                          ord.prepCompletedAt || ord.orderDate || ord.createdAt
                        )}
                      </Text>
                    </View>
                    <Badge
                      text={ord.status}
                      variant={badgeVariantForStatus(ord.status)}
                    />
                  </View>
                  {Array.isArray(ord.items) && ord.items.length > 0 ? (
                    <Text style={styles.subText}>
                      {ord.items
                        .map((i) => `${i.quantity ?? 1}x ${i.name || i.itemName}`)
                        .join(', ')}
                    </Text>
                  ) : null}
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>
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
    gap: 8,
  },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.white },
  pickupStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successLight,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
  },
  pickupStripText: { fontSize: 12, fontWeight: '700', color: colors.success, flex: 1 },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
  ticketCard: {
    padding: 14,
    gap: 10,
    borderLeftWidth: 4,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  outletLabel: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
  slaNote: { fontSize: 11.5, fontWeight: '700', color: colors.success },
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
  tokenPill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  tokenPillText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  customerName: { ...typography.subtitle, color: colors.text },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  timerText: { fontSize: 12, fontWeight: '800' },
  itemsList: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.sm,
    padding: 10,
    gap: 8,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemText: { fontSize: 13.5, fontWeight: '700', color: colors.text },
  itemTextDone: { textDecorationLine: 'line-through', color: colors.textMuted },
  subText: { ...typography.caption, color: colors.textMuted },
  btnRow: { flexDirection: 'row', gap: 8 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
