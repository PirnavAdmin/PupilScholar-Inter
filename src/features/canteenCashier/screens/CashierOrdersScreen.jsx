import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useCashier } from '../context/CashierContext';
import cashierApi from '../services/cashierApi';
import {
  ACTIVE_QUEUE_SET,
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateTimeShort,
  getCustomerDisplayName,
  getOrderItemsCount,
  isSameIstDate,
  readVal,
} from '../utils/cashierHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const MODES = [
  { id: 'PLACE_ORDER', label: 'Counter POS' },
  { id: 'LIVE_QUEUE', label: 'Live Queue' },
  { id: 'ORDER_HISTORY', label: 'History' },
];

const QUEUE_FILTERS = ['ALL', 'Placed', 'Accepted', 'Preparing', 'Ready for Pickup'];
const PAYMENT_FILTERS = ['ALL', 'Cash', 'UPI', 'Card', 'Wallet'];
const POS_PAYMENTS = ['Cash', 'UPI', 'Card', 'Wallet'];

export default function CashierOrdersScreen({ route }) {
  const { user } = useAuth();
  const { assignedOutlet, assignedOutletId, refreshAssignedOutlet, setOrderCounts } =
    useCashier();

  const [activeMode, setActiveMode] = useState(
    route?.params?.initialMode || 'PLACE_ORDER'
  );
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  // Catalog & Settings
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [gstPercent, setGstPercent] = useState(5);
  const [packagingFeeSetting, setPackagingFeeSetting] = useState(5);
  const [enablePackagingFee, setEnablePackagingFee] = useState(true);
  const [upiConfig, setUpiConfig] = useState({
    vpa: 'canteen.apex@icici',
    merchant: 'Campus Canteen',
  });

  // POS Catalog Filters & Cart
  const [posSearch, setPosSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [cart, setCart] = useState({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [isDineIn, setIsDineIn] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [customerName, setCustomerName] = useState('Walk-in / Counter Order');
  const [customerPhone, setCustomerPhone] = useState('9876543210');
  const [upiRefId, setUpiRefId] = useState('');

  // Orders & Modals
  const [orders, setOrders] = useState([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState('ALL');
  const [historyDateFilter, setHistoryDateFilter] = useState('TODAY');
  const [historyPaymentFilter, setHistoryPaymentFilter] = useState('ALL');
  const [detailOrder, setDetailOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [pickupCode, setPickupCode] = useState('');

  useEffect(() => {
    if (route?.params?.initialMode) {
      setActiveMode(route.params.initialMode);
    }
  }, [route?.params?.initialMode]);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        const [menuRes, catRes, ordRes, setRes] = await Promise.allSettled([
          cashierApi.getMenuItems(),
          cashierApi.getCategories(),
          cashierApi.getOrders(outletId ? { outletId } : {}),
          cashierApi.getSettings(),
        ]);

        if (menuRes.status === 'fulfilled') setMenuItems(menuRes.value || []);
        if (catRes.status === 'fulfilled') {
          setCategories(
            (catRes.value || []).filter(
              (c) => String(c.status || (c.isActive ? 'Active' : 'Inactive')).toLowerCase() === 'active'
            )
          );
        }
        if (ordRes.status === 'fulfilled') {
          const scoped = (ordRes.value || []).filter(
            (o) => !outletId || !o.outletId || String(o.outletId) === String(outletId)
          );
          setOrders(scoped);
          setOrderCounts({
            active: scoped.filter((o) =>
              ACTIVE_QUEUE_SET.has(String(o.status || '').trim().toLowerCase())
            ).length,
            placed: scoped.filter(
              (o) => String(o.status || '').trim().toLowerCase() === 'placed'
            ).length,
          });
        }
        if (setRes.status === 'fulfilled' && setRes.value?.data) {
          const s = setRes.value.data;
          const rules = s.orderRules || s.OrderRules || s;
          const pay = s.payments || s.Payments || {};
          const gst = rules.gstPercent ?? pay.gstPercent ?? 5;
          const fee = rules.packagingFee ?? 5;
          setGstPercent(Number(gst) >= 0 ? Number(gst) : 5);
          setPackagingFeeSetting(Number(fee) >= 0 ? Number(fee) : 5);
          setEnablePackagingFee(rules.enablePackagingFee !== false);
          if (pay.upiVpa || pay.upiMerchantName) {
            setUpiConfig({
              vpa: pay.upiVpa || 'canteen.apex@icici',
              merchant: pay.upiMerchantName || 'Campus Canteen',
            });
          }
        }
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet, setOrderCounts]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const outletMenu = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (
        assignedOutletId &&
        item.outletId &&
        String(item.outletId) !== String(assignedOutletId)
      ) {
        return false;
      }
      const status = String(item.status || '').toLowerCase();
      if (status === 'inactive' || status === 'archived' || status === 'deleted') {
        return false;
      }
      if (item.isPublished === false) return false;
      if (
        selectedCategory !== 'ALL' &&
        String(item.categoryName || item.category || '').toLowerCase() !==
          selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.name || item.itemName || ''} ${item.categoryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, assignedOutletId, selectedCategory, posSearch]);

  const cartEntries = useMemo(
    () => Object.values(cart).filter((e) => e && e.quantity > 0),
    [cart]
  );
  const cartCount = useMemo(
    () => cartEntries.reduce((sum, e) => sum + e.quantity, 0),
    [cartEntries]
  );
  const cartSubtotal = useMemo(
    () =>
      cartEntries.reduce(
        (sum, e) => sum + Number(e.item.price ?? e.item.unitPrice ?? 0) * e.quantity,
        0
      ),
    [cartEntries]
  );
  const packagingFee = !isDineIn && enablePackagingFee ? packagingFeeSetting : 0;
  const gstAmount = Number(((cartSubtotal * gstPercent) / 100).toFixed(2));
  const grandTotal = Number((cartSubtotal + gstAmount + packagingFee).toFixed(2));

  const updateQty = (item, delta) => {
    const key = String(item.id ?? item.menuItemId);
    const maxCap =
      item.remainingCapacity !== undefined && item.remainingCapacity !== null
        ? Number(item.remainingCapacity)
        : null;
    setCart((prev) => {
      const curr = prev[key]?.quantity || 0;
      const next = Math.max(0, curr + delta);
      if (maxCap !== null && delta > 0 && next > maxCap) {
        Alert.alert('Stock Limit', `Only ${maxCap} available for ${item.name || item.itemName}.`);
        return prev;
      }
      if (next === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: { item, quantity: next } };
    });
  };

  const handlePlaceCounterOrder = async () => {
    if (!assignedOutletId) {
      Alert.alert('Outlet Missing', 'No counter outlet is assigned to this account.');
      return;
    }
    if (cartEntries.length === 0) return;

    const cleanRef = upiRefId.trim();
    const payload = {
      outletId: Number(assignedOutletId),
      customerName: customerName.trim() || 'Walk-in / Counter Order',
      customerRole: user?.role || 'Cashier',
      status: 'Accepted',
      paymentStatus: 'Paid',
      rollNo: user?.identifier || 'POS-01',
      department: 'Canteen Counter POS',
      phone: customerPhone.trim() || '9876543210',
      email: user?.email || 'cashier@canteen.edu',
      paymentMethod,
      orderType: isDineIn ? 'Dine In' : 'Takeaway',
      packagingFee,
      transactionId: cleanRef
        ? cleanRef.startsWith('UTR-')
          ? cleanRef
          : `UTR-${cleanRef}`
        : paymentMethod === 'UPI'
          ? `TXN-POS-UPI-${Date.now()}`
          : undefined,
      paymentReference: cleanRef || undefined,
      items: cartEntries.map((entry) => ({
        menuItemId: Number(entry.item.id ?? entry.item.menuItemId),
        variantName: null,
        quantity: Number(entry.quantity),
      })),
    };

    try {
      setBusy(true);
      const res = await cashierApi.createOrder(payload);
      const token = res.data?.token || res.data?.orderNumber || 'Order Confirmed';
      setCart({});
      setUpiRefId('');
      setCheckoutOpen(false);
      setActiveMode('LIVE_QUEUE');
      await loadData(false);
      Alert.alert('Counter Order Placed', `Token: ${token}\nAmount: ${formatCurrencyInr(grandTotal)}`);
    } catch (err) {
      Alert.alert('Order Failed', err?.message || 'Unable to create counter order.');
    } finally {
      setBusy(false);
    }
  };

  const liveQueueOrders = useMemo(
    () =>
      orders.filter((o) =>
        ACTIVE_QUEUE_SET.has(String(o.status || '').trim().toLowerCase())
      ),
    [orders]
  );

  const historyOrders = useMemo(
    () =>
      orders.filter(
        (o) => !ACTIVE_QUEUE_SET.has(String(o.status || '').trim().toLowerCase())
      ),
    [orders]
  );

  const visibleOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const list = activeMode === 'LIVE_QUEUE' ? liveQueueOrders : historyOrders;
    return list
      .filter((o) => {
        if (activeMode === 'LIVE_QUEUE' && queueFilter !== 'ALL') {
          if (String(o.status || '').toLowerCase() !== queueFilter.toLowerCase()) {
            return false;
          }
        }
        if (activeMode === 'ORDER_HISTORY') {
          if (
            historyDateFilter === 'TODAY' &&
            !isSameIstDate(o.orderDate || o.createdAt)
          ) {
            return false;
          }
          if (
            historyPaymentFilter !== 'ALL' &&
            !String(o.payment?.method || o.paymentMethod || '')
              .toLowerCase()
              .includes(historyPaymentFilter.toLowerCase())
          ) {
            return false;
          }
        }
        if (q) {
          const hay = `${o.token || ''} ${o.orderNumber || ''} ${getCustomerDisplayName(o)} ${o.id || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (new Date(b.orderDate || b.createdAt || 0).getTime() || 0) -
          (new Date(a.orderDate || a.createdAt || 0).getTime() || 0)
      );
  }, [
    activeMode,
    liveQueueOrders,
    historyOrders,
    queueFilter,
    historyDateFilter,
    historyPaymentFilter,
    orderSearch,
  ]);

  const handleStatusUpdate = async (order, nextStatus) => {
    const id = order.id ?? order.orderId;
    try {
      setBusy(true);
      await cashierApi.updateOrderStatus(id, nextStatus);
      await loadData(false);
      if (detailOrder && String(detailOrder.id ?? detailOrder.orderId) === String(id)) {
        setDetailOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update order status.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !cancelReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a cancellation reason.');
      return;
    }
    const id = cancelTarget.id ?? cancelTarget.orderId;
    try {
      setBusy(true);
      await cashierApi.cancelOrder(id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason('');
      setDetailOrder(null);
      await loadData(false);
      Alert.alert('Cancelled', 'Order has been cancelled.');
    } catch (err) {
      Alert.alert('Cancel Failed', err?.message || 'Unable to cancel order.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = (order) => {
    const id = order.id ?? order.orderId;
    Alert.alert('Process Refund?', `Refund ${formatCurrencyInr(order.totalAmount ?? order.total ?? 0)} for ${order.token || `#${id}`}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm Refund',
        style: 'destructive',
        onPress: async () => {
          try {
            setBusy(true);
            await cashierApi.refundOrder(id);
            setDetailOrder(null);
            await loadData(false);
            Alert.alert('Refunded', 'Order refund completed.');
          } catch (err) {
            Alert.alert('Refund Failed', err?.message || 'Unable to process refund.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const handleVerifyPickup = async () => {
    const code = pickupCode.trim();
    if (!code) {
      Alert.alert('Code Required', 'Enter token number or pickup verification code.');
      return;
    }
    try {
      setBusy(true);
      await cashierApi.verifyPickup({
        token: code,
        pickupCode: code,
        outletId: Number(assignedOutletId),
      });
      setVerifyOpen(false);
      setPickupCode('');
      await loadData(false);
      Alert.alert('Pickup Verified', `Token ${code} verified and handed over.`);
    } catch (err) {
      Alert.alert('Verification Failed', err?.message || 'Could not verify pickup code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Wrapped Mode Selector */}
      <View style={styles.topControls}>
        <View style={styles.modeRow}>
          {MODES.map((m) => {
            const active = activeMode === m.id;
            const count =
              m.id === 'LIVE_QUEUE'
                ? liveQueueOrders.length
                : m.id === 'ORDER_HISTORY'
                  ? historyOrders.length
                  : null;
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.modeBtn, active && styles.modeBtnActive]}
                onPress={() => setActiveMode(m.id)}
              >
                <Text style={[styles.modeText, active && styles.modeTextActive]}>
                  {m.label}
                  {count !== null ? ` (${count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.content,
          activeMode === 'PLACE_ORDER' && cartCount > 0 && { paddingBottom: 96 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={[colors.primary]}
          />
        }
      >
        {activeMode === 'PLACE_ORDER' ? (
          <>
            <Card style={styles.filterCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.outletTag} numberOfLines={1}>
                  Outlet: {assignedOutlet?.name || 'Counter POS'}
                </Text>
                <TouchableOpacity onPress={() => setVerifyOpen(true)}>
                  <Text style={styles.verifyLink}>Verify Pickup Code</Text>
                </TouchableOpacity>
              </View>
              <Input
                icon="search-outline"
                placeholder="Search menu items..."
                value={posSearch}
                onChangeText={setPosSearch}
              />
              <View style={styles.chipWrap}>
                <FilterChip
                  label="All"
                  active={selectedCategory === 'ALL'}
                  onPress={() => setSelectedCategory('ALL')}
                />
                {categories.map((c, idx) => {
                  const cname = c.name || c.categoryName || '';
                  return (
                    <FilterChip
                      key={c.id ?? idx}
                      label={cname}
                      active={selectedCategory === cname}
                      onPress={() => setSelectedCategory(cname)}
                    />
                  );
                })}
              </View>
            </Card>

            {outletMenu.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>
                  No available menu items match your filter for this outlet.
                </Text>
              </Card>
            ) : (
              outletMenu.map((item, idx) => {
                const key = String(item.id ?? item.menuItemId);
                const qty = cart[key]?.quantity || 0;
                const price = Number(item.price ?? item.unitPrice ?? 0);
                const stock =
                  item.remainingCapacity !== undefined && item.remainingCapacity !== null
                    ? Number(item.remainingCapacity)
                    : null;
                const soldOut =
                  String(item.status || '').toLowerCase() === 'soldout' ||
                  (stock !== null && stock <= 0);

                return (
                  <Card key={key || idx} style={styles.menuCard}>
                    <View style={styles.rowBetween}>
                      <View style={styles.flexOne}>
                        <View style={styles.rowCenterGap}>
                          <Text style={styles.itemTitle}>
                            {item.name || item.itemName}
                          </Text>
                          {item.foodType ? (
                            <Badge
                              text={item.foodType}
                              variant={
                                String(item.foodType).toLowerCase() === 'veg'
                                  ? 'success'
                                  : 'warning'
                              }
                            />
                          ) : null}
                        </View>
                        <Text style={styles.itemMeta}>
                          {readVal(item, 'categoryName', 'category')} •{' '}
                          {stock !== null ? `${stock} left` : 'In Stock'}
                        </Text>
                        <Text style={styles.priceText}>{formatCurrencyInr(price)}</Text>
                      </View>

                      {soldOut ? (
                        <Badge text="Sold Out" variant="danger" />
                      ) : qty === 0 ? (
                        <Button
                          title="+ Add"
                          size="sm"
                          onPress={() => updateQty(item, 1)}
                        />
                      ) : (
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateQty(item, -1)}
                          >
                            <Ionicons name="remove" size={16} color={colors.primary} />
                          </TouchableOpacity>
                          <Text style={styles.stepQty}>{qty}</Text>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateQty(item, 1)}
                          >
                            <Ionicons name="add" size={16} color={colors.primary} />
                          </TouchableOpacity>
                        </View>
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
              <View style={styles.rowBetween}>
                <Input
                  icon="search-outline"
                  placeholder="Search token, customer, #order..."
                  value={orderSearch}
                  onChangeText={setOrderSearch}
                  containerStyle={styles.flexOne}
                />
                {activeMode === 'LIVE_QUEUE' ? (
                  <TouchableOpacity
                    style={styles.verifyIconBtn}
                    onPress={() => setVerifyOpen(true)}
                  >
                    <Ionicons name="qr-code-outline" size={20} color={colors.primary} />
                  </TouchableOpacity>
                ) : null}
              </View>

              {activeMode === 'LIVE_QUEUE' ? (
                <View style={styles.chipWrap}>
                  {QUEUE_FILTERS.map((st) => (
                    <FilterChip
                      key={st}
                      label={st}
                      active={queueFilter === st}
                      onPress={() => setQueueFilter(st)}
                    />
                  ))}
                </View>
              ) : (
                <>
                  <View style={styles.chipWrap}>
                    <FilterChip
                      label="Today (IST)"
                      active={historyDateFilter === 'TODAY'}
                      onPress={() => setHistoryDateFilter('TODAY')}
                    />
                    <FilterChip
                      label="All Dates"
                      active={historyDateFilter === 'ALL'}
                      onPress={() => setHistoryDateFilter('ALL')}
                    />
                  </View>
                  <View style={styles.chipWrap}>
                    {PAYMENT_FILTERS.map((pm) => (
                      <FilterChip
                        key={pm}
                        label={pm === 'ALL' ? 'All Payments' : pm}
                        active={historyPaymentFilter === pm}
                        onPress={() => setHistoryPaymentFilter(pm)}
                      />
                    ))}
                  </View>
                </>
              )}
            </Card>

            {visibleOrders.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>
                  {activeMode === 'LIVE_QUEUE'
                    ? 'No active queue orders match your filter.'
                    : 'No completed or cancelled orders match your filter.'}
                </Text>
              </Card>
            ) : (
              visibleOrders.map((ord, idx) => {
                const ordId = ord.id ?? ord.orderId;
                const status = ord.status || 'Placed';
                const statusLower = String(status).trim().toLowerCase();
                const isPlaced = statusLower === 'placed';
                const isReady = statusLower === 'ready for pickup' || statusLower === 'ready';

                return (
                  <TouchableOpacity
                    key={ordId ?? idx}
                    activeOpacity={0.85}
                    onPress={() => setDetailOrder(ord)}
                  >
                    <Card style={styles.card}>
                      <View style={styles.rowBetween}>
                        <View style={styles.flexOne}>
                          <Text style={styles.itemTitle}>
                            {ord.token || ord.orderNumber || `Order #${ordId}`}
                          </Text>
                          <Text style={styles.itemMeta}>
                            {getCustomerDisplayName(ord)} •{' '}
                            {formatDateTimeShort(ord.orderDate || ord.createdAt)}
                          </Text>
                        </View>
                        <Badge text={status} variant={badgeVariantForStatus(status)} />
                      </View>

                      <View style={styles.rowBetween}>
                        <Text style={styles.itemMeta}>
                          {getOrderItemsCount(ord)} items •{' '}
                          {ord.payment?.method || ord.paymentMethod || 'Cash'}
                        </Text>
                        <Text style={styles.priceText}>
                          {formatCurrencyInr(ord.totalAmount ?? ord.total ?? 0)}
                        </Text>
                      </View>

                      {activeMode === 'LIVE_QUEUE' && (isPlaced || isReady) ? (
                        <View style={styles.btnRow}>
                          {isPlaced ? (
                            <>
                              <Button
                                title="Reject"
                                size="sm"
                                variant="danger"
                                disabled={busy}
                                onPress={() => {
                                  setCancelTarget(ord);
                                  setCancelReason('Rejected by cashier');
                                }}
                                style={styles.flexOne}
                              />
                              <Button
                                title="Accept"
                                size="sm"
                                disabled={busy}
                                onPress={() => handleStatusUpdate(ord, 'Accepted')}
                                style={styles.flexOne}
                              />
                            </>
                          ) : null}
                          {isReady ? (
                            <Button
                              title="Confirm Pickup (Collect)"
                              size="sm"
                              disabled={busy}
                              onPress={() => handleStatusUpdate(ord, 'Completed')}
                              style={styles.flexOne}
                            />
                          ) : null}
                        </View>
                      ) : null}
                    </Card>
                  </TouchableOpacity>
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* Sticky Bottom Counter POS Bar */}
      {activeMode === 'PLACE_ORDER' && cartCount > 0 ? (
        <View style={styles.cartBar}>
          <View>
            <Text style={styles.cartBarTitle}>
              {cartCount} Item{cartCount === 1 ? '' : 's'} in POS Cart
            </Text>
            <Text style={styles.cartBarSub}>
              Total: {formatCurrencyInr(grandTotal)} (incl. GST)
            </Text>
          </View>
          <Button
            title="Checkout"
            size="sm"
            onPress={() => setCheckoutOpen(true)}
          />
        </View>
      ) : null}

      {/* POS Checkout Modal */}
      <Modal
        visible={checkoutOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCheckoutOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>Counter POS Checkout</Text>
                <TouchableOpacity onPress={() => setCheckoutOpen(false)}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Cart Items</Text>
              {cartEntries.map(({ item, quantity }) => {
                const key = String(item.id ?? item.menuItemId);
                return (
                  <View key={key} style={styles.cartLine}>
                    <View style={styles.flexOne}>
                      <Text style={styles.itemTitle}>{item.name || item.itemName}</Text>
                      <Text style={styles.itemMeta}>
                        {formatCurrencyInr(item.price ?? 0)} x {quantity}
                      </Text>
                    </View>
                    <View style={styles.stepper}>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => updateQty(item, -1)}
                      >
                        <Ionicons name="remove" size={14} color={colors.primary} />
                      </TouchableOpacity>
                      <Text style={styles.stepQty}>{quantity}</Text>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => updateQty(item, 1)}
                      >
                        <Ionicons name="add" size={14} color={colors.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}

              <Text style={styles.fieldLabel}>Order Type</Text>
              <View style={styles.chipWrap}>
                <FilterChip
                  label="Dine In"
                  active={isDineIn}
                  onPress={() => setIsDineIn(true)}
                />
                <FilterChip
                  label={`Takeaway (+${formatCurrencyInr(enablePackagingFee ? packagingFeeSetting : 0)})`}
                  active={!isDineIn}
                  onPress={() => setIsDineIn(false)}
                />
              </View>

              <Text style={styles.fieldLabel}>Payment Method</Text>
              <View style={styles.chipWrap}>
                {POS_PAYMENTS.map((pm) => (
                  <FilterChip
                    key={pm}
                    label={pm}
                    active={paymentMethod === pm}
                    onPress={() => setPaymentMethod(pm)}
                  />
                ))}
              </View>

              {paymentMethod === 'UPI' ? (
                <View style={styles.upiBox}>
                  <Text style={styles.upiTitle}>Merchant VPA: {upiConfig.vpa}</Text>
                  <Text style={styles.itemMeta}>{upiConfig.merchant}</Text>
                  <Input
                    label="UPI Ref / UTR (Optional)"
                    placeholder="e.g. 421908112233"
                    value={upiRefId}
                    onChangeText={setUpiRefId}
                  />
                </View>
              ) : null}

              <Input
                label="Customer Name"
                value={customerName}
                onChangeText={setCustomerName}
              />
              <Input
                label="Customer Phone"
                keyboardType="phone-pad"
                value={customerPhone}
                onChangeText={setCustomerPhone}
              />

              <View style={styles.billBox}>
                <BillRow label="Subtotal" val={cartSubtotal} />
                <BillRow label={`GST (${gstPercent}%)`} val={gstAmount} />
                {packagingFee > 0 ? (
                  <BillRow label="Packaging Fee" val={packagingFee} />
                ) : null}
                <View style={[styles.rowBetween, styles.billTotalRow]}>
                  <Text style={styles.modalTitle}>Payable Total</Text>
                  <Text style={styles.priceText}>{formatCurrencyInr(grandTotal)}</Text>
                </View>
              </View>

              <View style={styles.btnRow}>
                <Button
                  title="Clear Cart"
                  variant="outline"
                  onPress={() => {
                    setCart({});
                    setCheckoutOpen(false);
                  }}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Placing...' : 'Confirm & Paid'}
                  disabled={busy}
                  onPress={handlePlaceCounterOrder}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Order Detail Modal */}
      <Modal
        visible={Boolean(detailOrder)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailOrder(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>
                  {detailOrder?.token || `Order #${detailOrder?.id ?? ''}`}
                </Text>
                <Badge
                  text={detailOrder?.status || '--'}
                  variant={badgeVariantForStatus(detailOrder?.status)}
                />
              </View>
              <Text style={styles.itemMeta}>
                Customer: {getCustomerDisplayName(detailOrder)}
              </Text>
              <Text style={styles.itemMeta}>
                Payment: {detailOrder?.payment?.method || detailOrder?.paymentMethod || 'Cash'} •{' '}
                {detailOrder?.paymentStatus || 'Paid'}
              </Text>
              <Text style={styles.itemMeta}>
                Time: {formatDateTimeShort(detailOrder?.orderDate || detailOrder?.createdAt)}
              </Text>

              <Text style={styles.fieldLabel}>Ordered Items</Text>
              {Array.isArray(detailOrder?.items) && detailOrder.items.length > 0 ? (
                detailOrder.items.map((it, idx) => (
                  <View key={it.id || idx} style={styles.cartLine}>
                    <Text style={[styles.itemTitle, styles.flexOne]}>
                      {it.quantity ?? 1}x {it.name || it.itemName || 'Item'}
                    </Text>
                    <Text style={styles.priceText}>
                      {formatCurrencyInr(
                        it.totalPrice ?? it.subtotal ?? Number(it.unitPrice || it.price || 0) * Number(it.quantity || 1)
                      )}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.itemMeta}>
                  {getOrderItemsCount(detailOrder)} item(s)
                </Text>
              )}

              <View style={[styles.rowBetween, styles.billTotalRow]}>
                <Text style={styles.modalTitle}>Total</Text>
                <Text style={styles.priceText}>
                  {formatCurrencyInr(detailOrder?.totalAmount ?? detailOrder?.total ?? 0)}
                </Text>
              </View>

              <View style={[styles.btnRow, { marginTop: 12 }]}>
                {detailOrder &&
                ACTIVE_QUEUE_SET.has(String(detailOrder.status || '').toLowerCase()) ? (
                  <Button
                    title="Cancel Order"
                    variant="danger"
                    size="sm"
                    disabled={busy}
                    onPress={() => {
                      setCancelTarget(detailOrder);
                      setCancelReason('');
                    }}
                    style={styles.flexOne}
                  />
                ) : null}
                {detailOrder &&
                ['completed', 'cancelled'].includes(
                  String(detailOrder.status || '').toLowerCase()
                ) ? (
                  <Button
                    title="Refund"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onPress={() => handleRefund(detailOrder)}
                    style={styles.flexOne}
                  />
                ) : null}
                <Button
                  title="Close"
                  variant="outline"
                  size="sm"
                  onPress={() => setDetailOrder(null)}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Cancel Order Reason Modal */}
      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                Cancel Order {cancelTarget?.token || `#${cancelTarget?.id ?? ''}`}
              </Text>
              <Input
                label="Cancellation Reason *"
                placeholder="Item out of stock / Rejected by cashier"
                value={cancelReason}
                onChangeText={setCancelReason}
                multiline
              />
              <View style={styles.btnRow}>
                <Button
                  title="Back"
                  variant="outline"
                  onPress={() => setCancelTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Cancelling...' : 'Confirm Cancel'}
                  variant="danger"
                  disabled={busy}
                  onPress={handleConfirmCancel}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Verify Pickup Token Modal */}
      <Modal
        visible={verifyOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setVerifyOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Verify Customer Pickup</Text>
              <Text style={styles.itemMeta}>
                Enter the order token or pickup OTP presented at the counter.
              </Text>
              <Input
                label="Token / Pickup Code *"
                placeholder="e.g. T-104 or 4829"
                value={pickupCode}
                onChangeText={setPickupCode}
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setVerifyOpen(false)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Verifying...' : 'Verify & Handover'}
                  disabled={busy}
                  onPress={handleVerifyPickup}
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

function FilterChip({ label, active, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function BillRow({ label, val }) {
  return (
    <View style={styles.rowBetween}>
      <Text style={styles.itemMeta}>{label}</Text>
      <Text style={styles.itemTitle}>{formatCurrencyInr(val)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flexOne: { flex: 1 },
  topControls: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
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
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
  menuCard: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowCenterGap: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  outletTag: { fontSize: 12, fontWeight: '700', color: colors.primary, flex: 1 },
  verifyLink: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  verifyIconBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  itemTitle: { ...typography.subtitle, color: colors.text },
  itemMeta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  priceText: { fontSize: 15, fontWeight: '800', color: colors.primary, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 10,
  },
  stepBtn: { padding: 4 },
  stepQty: { fontSize: 14, fontWeight: '800', color: colors.primary },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  cartBar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: colors.primaryDark,
    borderRadius: borderRadius.lg,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.large,
  },
  cartBarTitle: { color: colors.white, fontSize: 14, fontWeight: '800' },
  cartBarSub: { color: colors.primaryLight, fontSize: 12, marginTop: 2 },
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
    maxHeight: '88%',
    gap: 10,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
  fieldLabel: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 6 },
  cartLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  upiBox: {
    backgroundColor: colors.secondaryLight,
    borderRadius: borderRadius.md,
    padding: 10,
    gap: 4,
  },
  upiTitle: { fontSize: 12.5, fontWeight: '700', color: colors.primaryDark },
  billBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 12,
    gap: 6,
    marginVertical: 6,
  },
  billTotalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    marginTop: 4,
  },
});
