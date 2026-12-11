import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Alert,
  Linking,
  Image,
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
import {
  canteenApi,
  isOrderCancelEligible,
  buildUpiIntentUri,
} from '../services/canteenApi';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const FEEDBACK_CATEGORIES = [
  'Food Quality & Taste',
  'Packaging & Hygiene',
  'Service Speed',
  'Billing & Wallet',
];

const ACTIVE_ORDER_STATUSES = new Set([
  'placed',
  'accepted',
  'preparing',
  'ready for pickup',
  'ready',
  'pending',
]);

function statusVariant(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'completed' || s === 'approved' || s === 'paid') return 'success';
  if (s === 'cancelled' || s === 'rejected' || s === 'refunded' || s === 'soldout') {
    return 'danger';
  }
  if (s === 'preparing' || s === 'ready for pickup' || s === 'ready' || s === 'accepted') {
    return 'info';
  }
  return 'warning';
}

function formatCurrency(val) {
  const num = Number(val || 0);
  return `Rs ${num.toFixed(2)}`;
}

function formatDateTime(val) {
  if (!val) return '--';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function StarRow({ label, value, onChange }) {
  return (
    <View style={styles.ratingRow}>
      <Text style={styles.ratingLabel}>{label}</Text>
      <View style={styles.starRow}>
        {[1, 2, 3, 4, 5].map((n) => (
          <TouchableOpacity
            key={n}
            onPress={() => onChange(n)}
            style={styles.starTouch}
            activeOpacity={0.7}
          >
            <Ionicons
              name={n <= value ? 'star' : 'star-outline'}
              size={22}
              color={n <= value ? '#F59E0B' : colors.textMuted}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function CampusCanteenScreen({ route }) {
  const { user } = useAuth();
  const initialTab = route?.params?.initialTab;

  const [activeTab, setActiveTab] = useState(
    initialTab && ['menu', 'cart', 'orders', 'wallet'].includes(initialTab)
      ? initialTab
      : 'menu'
  );

  // Live API datasets
  const [outlets, setOutlets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [slots, setSlots] = useState([]);
  const [paymentConfig, setPaymentConfig] = useState({
    upiEnabled: true,
    upiVpa: '',
    upiMerchantName: 'Campus Canteen',
    campusWalletEnabled: true,
    campusWalletMaxBalance: 1000,
    walletMinTopUpAmount: 50,
    walletMaxTopUpAmount: 500,
    cashOnCounterEnabled: true,
    minOrderAmount: 10,
    gstPercent: 0,
    packagingFee: 0,
  });
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [topUps, setTopUps] = useState([]);
  const [orders, setOrders] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Menu filters
  const [selectedOutletId, setSelectedOutletId] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedDiet, setSelectedDiet] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailItem, setDetailItem] = useState(null);

  // Cart & checkout state
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('Takeaway');
  const [paymentMethod, setPaymentMethod] = useState('WALLET');
  const [upiRefId, setUtrRefId] = useState('');
  const [cookingNotes, setCookingNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Orders & rating state
  const [orderSubTab, setOrderSubTab] = useState('active');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const [ratingTarget, setRatingTarget] = useState(null);
  const [overallRating, setOverallRating] = useState(5);
  const [tasteRating, setTasteRating] = useState(5);
  const [hygieneRating, setHygieneRating] = useState(5);
  const [feedbackCategory, setFeedbackCategory] = useState(FEEDBACK_CATEGORIES[0]);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Wallet state & modals
  const [walletSubTab, setWalletSubTab] = useState('transactions');
  const [txnFilter, setTxnFilter] = useState('ALL');
  const [topUpModal, setTopUpModal] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState('200');
  const [topUpUtr, setTopUpUtr] = useState('');
  const [topUpRemarks, setTopUpRemarks] = useState('');
  const [submittingTopUp, setSubmittingTopUp] = useState(false);

  const [transferModal, setTransferModal] = useState(false);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [recipientMatches, setRecipientMatches] = useState([]);
  const [selectedRecipient, setSelectedRecipient] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    if (route?.params?.initialTab) {
      const next = route.params.initialTab;
      if (['menu', 'cart', 'orders', 'wallet'].includes(next)) {
        setActiveTab(next);
      }
    }
  }, [route?.params?.initialTab]);

  const loadAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');

    try {
      const results = await Promise.allSettled([
        canteenApi.getOutlets(),
        canteenApi.getCategories(),
        canteenApi.getMenuItems(),
        canteenApi.getSlots(),
        canteenApi.getPaymentConfig(),
        canteenApi.getMyWallet(),
        canteenApi.getMyOrders(user),
        canteenApi.getMyTransactions({ page: 1, pageSize: 25 }),
        canteenApi.getMyTopUpRequests(),
        canteenApi.getMyFeedback(user),
      ]);

      const [
        outletRes,
        catRes,
        menuRes,
        slotRes,
        cfgRes,
        walletRes,
        orderRes,
        txnRes,
        topUpRes,
        fbRes,
      ] = results;

      if (outletRes.status === 'fulfilled') setOutlets(outletRes.value);
      if (catRes.status === 'fulfilled') setCategories(catRes.value);
      if (menuRes.status === 'fulfilled') setMenuItems(menuRes.value);
      if (slotRes.status === 'fulfilled') setSlots(slotRes.value);
      if (cfgRes.status === 'fulfilled' && cfgRes.value) {
        setPaymentConfig((prev) => ({ ...prev, ...cfgRes.value }));
      }
      if (walletRes.status === 'fulfilled') setWallet(walletRes.value);
      if (orderRes.status === 'fulfilled') setOrders(orderRes.value);
      if (txnRes.status === 'fulfilled') setTransactions(txnRes.value?.items || []);
      if (topUpRes.status === 'fulfilled') setTopUps(topUpRes.value || []);
      if (fbRes.status === 'fulfilled') setFeedbackList(fbRes.value || []);

      const failedCount = results.filter((r) => r.status === 'rejected').length;
      if (failedCount === results.length) {
        const firstErr = results[0].reason;
        setLoadError(
          firstErr?.response?.data?.message ||
            firstErr?.message ||
            'Unable to connect to Campus Canteen server.'
        );
      }
    } catch (err) {
      setLoadError(err?.message || 'Unable to load Campus Canteen data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadAllData(false);
    }, [loadAllData])
  );

  // Search transfer recipients cleanly with debounce
  useEffect(() => {
    if (!transferModal || recipientQuery.trim().length < 2) {
      setRecipientMatches([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const matches = await canteenApi.searchTransferRecipients(recipientQuery.trim());
        setRecipientMatches(Array.isArray(matches) ? matches : []);
      } catch {
        setRecipientMatches([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [recipientQuery, transferModal]);

  const categoryChips = useMemo(() => {
    const names = new Set();
    (categories || []).forEach((c) => {
      const label = typeof c === 'string' ? c : c?.name;
      if (label) names.add(label);
    });
    (menuItems || []).forEach((it) => {
      if (it.category) names.add(it.category);
    });
    return ['ALL', ...Array.from(names)];
  }, [categories, menuItems]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (menuItems || []).filter((item) => {
      if (
        selectedOutletId !== 'ALL' &&
        String(item.outletId) !== String(selectedOutletId)
      ) {
        return false;
      }
      if (
        selectedCategory !== 'ALL' &&
        String(item.category).toLowerCase() !== String(selectedCategory).toLowerCase()
      ) {
        return false;
      }
      if (selectedDiet !== 'ALL') {
        const ft = String(item.foodType || '').toLowerCase();
        if (selectedDiet === 'VEG' && ft.includes('non')) return false;
        if (selectedDiet === 'NON_VEG' && !ft.includes('non')) return false;
      }
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description} ${item.code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, selectedOutletId, selectedCategory, selectedDiet, searchQuery]);

  const cartQtyMap = useMemo(() => {
    const map = {};
    cart.forEach((c) => {
      map[String(c.id)] = c.quantity;
    });
    return map;
  }, [cart]);

  const cartCount = useMemo(
    () => cart.reduce((sum, it) => sum + Number(it.quantity || 0), 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 0), 0),
    [cart]
  );

  const packagingFee = useMemo(() => {
    if (cart.length === 0 || orderType === 'Dine In') return 0;
    const outletObj = outlets.find((o) => String(o.id) === String(cart[0]?.outletId));
    return Number(outletObj?.packagingFee ?? paymentConfig?.packagingFee ?? 0);
  }, [cart, orderType, outlets, paymentConfig]);

  const gstAmount = useMemo(() => {
    const gstPct = Number(paymentConfig?.gstPercent ?? 0);
    if (!gstPct || subtotal <= 0) return 0;
    return Number(((subtotal * gstPct) / 100).toFixed(2));
  }, [subtotal, paymentConfig]);

  const grandTotal = useMemo(
    () => Number((subtotal + packagingFee + gstAmount).toFixed(2)),
    [subtotal, packagingFee, gstAmount]
  );

  const walletBalance = Number(wallet?.balance ?? 0);

  const activeOrders = useMemo(
    () =>
      (orders || []).filter((o) =>
        ACTIVE_ORDER_STATUSES.has(String(o.status || '').trim().toLowerCase())
      ),
    [orders]
  );

  const historyOrders = useMemo(
    () =>
      (orders || []).filter(
        (o) => !ACTIVE_ORDER_STATUSES.has(String(o.status || '').trim().toLowerCase())
      ),
    [orders]
  );

  const ratedOrderIds = useMemo(() => {
    const set = new Set();
    (feedbackList || []).forEach((f) => {
      if (f?.orderId) set.add(String(f.orderId));
    });
    return set;
  }, [feedbackList]);

  const filteredTxns = useMemo(() => {
    if (txnFilter === 'ALL') return transactions;
    return (transactions || []).filter((t) => {
      const tp = String(t?.type || t?.transactionType || '').toUpperCase();
      return tp === txnFilter;
    });
  }, [transactions, txnFilter]);

  // Cart manipulation enforcing single-outlet orders cleanly
  const updateCartItem = (item, delta) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex((c) => String(c.id) === String(item.id));
      if (existingIdx === -1) {
        if (delta <= 0) return prev;
        if (item.isSoldOut) {
          Alert.alert('Sold Out', `${item.name} is currently out of stock.`);
          return prev;
        }
        if (prev.length > 0 && String(prev[0].outletId) !== String(item.outletId)) {
          Alert.alert(
            'Single Outlet Cart',
            'Clear existing cart items or order from the same canteen outlet?',
            [
              { text: 'Keep Current', style: 'cancel' },
              {
                text: 'Switch Outlet',
                onPress: () => setCart([{ ...item, quantity: 1 }]),
              },
            ]
          );
          return prev;
        }
        return [...prev, { ...item, quantity: 1 }];
      }

      const nextQty = Number(prev[existingIdx].quantity || 0) + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== existingIdx);
      }
      if (nextQty > Number(item.remainingCapacity || 100)) {
        Alert.alert('Stock Limit', `Only ${item.remainingCapacity} left for ${item.name}.`);
        return prev;
      }
      return prev.map((it, i) => (i === existingIdx ? { ...it, quantity: nextQty } : it));
    });
  };

  const handleOpenUpiApp = async (amountVal, noteText) => {
    const vpa = wallet?.upiVpa || paymentConfig?.upiVpa;
    if (!vpa) {
      Alert.alert('UPI Unavailable', 'Canteen Merchant VPA is not configured on the server.');
      return;
    }
    const uri = buildUpiIntentUri({
      vpa,
      merchantName: wallet?.upiMerchantName || paymentConfig?.upiMerchantName || 'Campus Canteen',
      amount: amountVal,
      note: noteText,
    });
    try {
      await Linking.openURL(uri);
    } catch {
      Alert.alert(
        'No UPI App Detected',
        `Pay ${formatCurrency(amountVal)} manually to VPA: ${vpa} and paste the UTR number below.`
      );
    }
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    const minOrder = Number(paymentConfig?.minOrderAmount ?? 0);
    if (minOrder > 0 && subtotal < minOrder) {
      Alert.alert('Minimum Order', `Minimum order subtotal is ${formatCurrency(minOrder)}.`);
      return;
    }
    if (paymentMethod === 'UPI' && (!upiRefId.trim() || upiRefId.trim().length < 6)) {
      Alert.alert('UTR Required', 'Please enter a valid 6+ character UPI UTR / Reference ID.');
      return;
    }

    try {
      setPlacingOrder(true);
      const created = await canteenApi.createOrder({
        outletId: cart[0]?.outletId || 1,
        items: cart,
        orderType,
        packagingFee,
        totalAmount: grandTotal,
        notes: cookingNotes,
        paymentMethod,
        upiRefId,
        walletBalance,
        user,
      });

      setCart([]);
      setCookingNotes('');
      setUtrRefId('');
      setActiveTab('orders');
      setOrderSubTab('active');
      await loadAllData(true);
      Alert.alert(
        'Order Confirmed',
        `Token ${created?.token || ''} placed successfully at ${created?.counterNumber || 'Counter 01'}.`
      );
    } catch (err) {
      Alert.alert(
        'Order Failed',
        err?.response?.data?.message || err?.message || 'Unable to place canteen order.'
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a cancellation reason.');
      return;
    }
    try {
      setCancelling(true);
      await canteenApi.cancelOrder(cancelTarget.id, cancelReason);
      setCancelTarget(null);
      setCancelReason('');
      await loadAllData(true);
      Alert.alert('Order Cancelled', 'Your order has been cancelled.');
    } catch (err) {
      Alert.alert(
        'Cancellation Failed',
        err?.response?.data?.message || err?.message || 'Unable to cancel order.'
      );
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitFeedback = async () => {
    try {
      setSubmittingFeedback(true);
      await canteenApi.submitFeedback({
        outletId: ratingTarget?.outletId || 1,
        orderId: ratingTarget?.id,
        orderToken: ratingTarget?.token,
        rating: overallRating,
        tasteRating,
        hygieneRating,
        category: feedbackCategory,
        comment: feedbackComment,
        user,
      });
      setRatingTarget(null);
      setFeedbackComment('');
      await loadAllData(true);
      Alert.alert('Thank You', 'Your feedback has been submitted to Canteen Administration.');
    } catch (err) {
      Alert.alert(
        'Submission Failed',
        err?.response?.data?.message || err?.message || 'Could not submit feedback.'
      );
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleSubmitTopUp = async () => {
    const amt = Number(topUpAmount || 0);
    const minAmt = Number(wallet?.minTopUpAmount ?? paymentConfig?.walletMinTopUpAmount ?? 50);
    const maxAmt = Number(wallet?.maxTopUpAmount ?? paymentConfig?.walletMaxTopUpAmount ?? 500);
    const maxBal = Number(wallet?.maxBalance ?? paymentConfig?.campusWalletMaxBalance ?? 1000);

    if (Number.isNaN(amt) || amt < minAmt || amt > maxAmt) {
      Alert.alert('Invalid Amount', `Top-up amount must be between Rs ${minAmt} and Rs ${maxAmt}.`);
      return;
    }
    if (walletBalance + amt > maxBal) {
      Alert.alert('Limit Exceeded', `Maximum allowed wallet balance is Rs ${maxBal}.`);
      return;
    }
    if (!topUpUtr.trim() || topUpUtr.trim().length < 6) {
      Alert.alert('UTR Required', 'Please enter your valid UPI Transaction / UTR number.');
      return;
    }

    try {
      setSubmittingTopUp(true);
      await canteenApi.submitTopUpRequest({
        amount: amt,
        utrNumber: topUpUtr.trim(),
        paymentMode: 'UPI',
        remarks: topUpRemarks.trim(),
      });
      setTopUpModal(false);
      setTopUpUtr('');
      setTopUpRemarks('');
      setWalletSubTab('topups');
      await loadAllData(true);
      Alert.alert(
        'Request Submitted',
        'Your wallet recharge request has been sent for Canteen Cashier/Admin approval.'
      );
    } catch (err) {
      Alert.alert(
        'Top-Up Error',
        err?.response?.data?.message || err?.message || 'Unable to submit top-up request.'
      );
    } finally {
      setSubmittingTopUp(false);
    }
  };

  const handleTransferBalance = async () => {
    const recipient = (selectedRecipient || recipientQuery).trim();
    const amt = Number(transferAmount || 0);
    if (!recipient) {
      Alert.alert('Recipient Required', 'Search or enter recipient email, Roll No, or Staff ID.');
      return;
    }
    if (Number.isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive amount.');
      return;
    }
    if (amt > walletBalance) {
      Alert.alert('Insufficient Balance', `Available balance is ${formatCurrency(walletBalance)}.`);
      return;
    }

    try {
      setTransferring(true);
      await canteenApi.transferBalance({
        recipientIdentifier: recipient,
        amount: amt,
        note: transferNote,
      });
      setTransferModal(false);
      setSelectedRecipient('');
      setRecipientQuery('');
      setTransferAmount('');
      setTransferNote('');
      await loadAllData(true);
      Alert.alert('Transfer Successful', `${formatCurrency(amt)} sent to ${recipient}.`);
    } catch (err) {
      Alert.alert(
        'Transfer Failed',
        err?.response?.data?.message || err?.message || 'Could not complete wallet transfer.'
      );
    } finally {
      setTransferring(false);
    }
  };

  const displayedOrders = orderSubTab === 'active' ? activeOrders : historyOrders;

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAllData(true)}
            colors={[colors.primary]}
          />
        }
      >
        {/* Hero Wallet & Quick Strip */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroLeft}>
              <Text style={styles.heroEyebrow}>CAMPUS CANTEEN WALLET</Text>
              <Text style={styles.heroBalance}>{formatCurrency(walletBalance)}</Text>
              <Text style={styles.heroSub}>
                {activeOrders.length} active order{activeOrders.length === 1 ? '' : 's'}
                {wallet?.isFrozen ? ' • Wallet Frozen' : ''}
              </Text>
            </View>
            <View style={styles.heroActions}>
              <TouchableOpacity
                style={styles.heroBtnLight}
                onPress={() => {
                  setActiveTab('wallet');
                  setTopUpModal(true);
                }}
              >
                <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                <Text style={styles.heroBtnLightText}>Top Up</Text>
              </TouchableOpacity>
              {cartCount > 0 ? (
                <TouchableOpacity
                  style={styles.heroBtnAccent}
                  onPress={() => setActiveTab('cart')}
                >
                  <Ionicons name="cart-outline" size={16} color={colors.white} />
                  <Text style={styles.heroBtnAccentText}>Cart ({cartCount})</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>

        {loadError ? (
          <Card style={styles.errorCard}>
            <View style={styles.errorRow}>
              <Ionicons name="cloud-offline-outline" size={20} color={colors.danger} />
              <Text style={styles.errorText}>{loadError}</Text>
            </View>
            <Button title="Retry Live Fetch" size="sm" variant="danger" onPress={() => loadAllData(false)} />
          </Card>
        ) : null}

        {/* Sub-Tabs (Wrapped cleanly, no horizontal scrolling) */}
        <View style={styles.tabWrap}>
          {[
            { key: 'menu', label: 'Menu', icon: 'restaurant-outline' },
            { key: 'cart', label: `Cart (${cartCount})`, icon: 'cart-outline' },
            { key: 'orders', label: `Orders (${orders.length})`, icon: 'receipt-outline' },
            { key: 'wallet', label: 'Wallet', icon: 'wallet-outline' },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={15}
                  color={active ? colors.white : colors.textSecondary}
                />
                <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ---------------- MENU TAB ---------------- */}
        {activeTab === 'menu' ? (
          <View style={styles.sectionStack}>
            <Input
              placeholder="Search dishes, beverages, codes..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              icon="search-outline"
              style={styles.searchInput}
            />

            {outlets.length > 0 ? (
              <View style={styles.filterGroup}>
                <Text style={styles.filterHeading}>OUTLET</Text>
                <View style={styles.chipWrap}>
                  <TouchableOpacity
                    style={[styles.chip, selectedOutletId === 'ALL' && styles.chipActive]}
                    onPress={() => setSelectedOutletId('ALL')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedOutletId === 'ALL' && styles.chipTextActive,
                      ]}
                    >
                      All Outlets
                    </Text>
                  </TouchableOpacity>
                  {outlets.map((o) => {
                    const isAct = String(selectedOutletId) === String(o.id);
                    return (
                      <TouchableOpacity
                        key={String(o.id)}
                        style={[styles.chip, isAct && styles.chipActive]}
                        onPress={() => setSelectedOutletId(String(o.id))}
                      >
                        <Text style={[styles.chipText, isAct && styles.chipTextActive]}>
                          {o.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View style={styles.filterGroup}>
              <Text style={styles.filterHeading}>DIET & CATEGORY</Text>
              <View style={styles.chipWrap}>
                {[
                  { key: 'ALL', label: 'All Diet' },
                  { key: 'VEG', label: 'Veg Only' },
                  { key: 'NON_VEG', label: 'Non-Veg' },
                ].map((d) => (
                  <TouchableOpacity
                    key={d.key}
                    style={[styles.chip, selectedDiet === d.key && styles.chipActive]}
                    onPress={() => setSelectedDiet(d.key)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selectedDiet === d.key && styles.chipTextActive,
                      ]}
                    >
                      {d.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.chipWrap}>
                {categoryChips.map((cat) => {
                  const isAct = selectedCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.chip, isAct && styles.chipActive]}
                      onPress={() => setSelectedCategory(cat)}
                    >
                      <Text style={[styles.chipText, isAct && styles.chipTextActive]}>
                        {cat === 'ALL' ? 'All Categories' : cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {slots.length > 0 ? (
              <Card style={styles.slotBanner}>
                <View style={styles.slotHeader}>
                  <Ionicons name="time-outline" size={16} color={colors.secondary} />
                  <Text style={styles.slotTitle}>Service Timings</Text>
                </View>
                <View style={styles.chipWrap}>
                  {slots.slice(0, 4).map((sl, i) => (
                    <Badge
                      key={sl.id ?? i}
                      label={`${sl.name || sl.slotName || 'Slot'}: ${sl.startTime || ''}-${sl.endTime || ''}`}
                      variant="info"
                    />
                  ))}
                </View>
              </Card>
            ) : null}

            {loading ? (
              <Card>
                <Text style={styles.emptyText}>Loading live canteen menu...</Text>
              </Card>
            ) : filteredMenu.length === 0 ? (
              <Card>
                <Text style={styles.emptyTitle}>No matching dishes found</Text>
                <Text style={styles.emptyText}>
                  Try clearing search or category filters to view live items.
                </Text>
              </Card>
            ) : (
              filteredMenu.map((item) => {
                const qty = cartQtyMap[String(item.id)] || 0;
                const isVeg = !String(item.foodType || '').toLowerCase().includes('non');
                return (
                  <Card key={String(item.id)} style={styles.menuCard}>
                    <TouchableOpacity
                      style={styles.menuRow}
                      onPress={() => setDetailItem(item)}
                      activeOpacity={0.85}
                    >
                      {item.imageUrl ? (
                        <Image
                          source={{ uri: item.imageUrl }}
                          style={styles.menuImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.menuImagePlaceholder}>
                          <Ionicons name="fast-food-outline" size={26} color={colors.primary} />
                        </View>
                      )}

                      <View style={styles.menuInfo}>
                        <View style={styles.menuTitleRow}>
                          <View
                            style={[
                              styles.dietDot,
                              { borderColor: isVeg ? colors.success : colors.danger },
                            ]}
                          >
                            <View
                              style={[
                                styles.dietDotInner,
                                { backgroundColor: isVeg ? colors.success : colors.danger },
                              ]}
                            />
                          </View>
                          <Text style={styles.menuName} numberOfLines={2}>
                            {item.name}
                          </Text>
                        </View>

                        <Text style={styles.menuMeta}>
                          {item.category} • {item.outletName} • {item.prepTime}
                        </Text>

                        {item.description ? (
                          <Text style={styles.menuDesc} numberOfLines={2}>
                            {item.description}
                          </Text>
                        ) : null}

                        <View style={styles.menuBottomRow}>
                          <View style={styles.priceWrap}>
                            <Text style={styles.menuPrice}>{formatCurrency(item.price)}</Text>
                            {item.isSoldOut ? (
                              <Badge label="Sold Out" variant="danger" />
                            ) : (
                              <Text style={styles.stockText}>
                                {item.remainingCapacity} left
                              </Text>
                            )}
                          </View>

                          {item.isSoldOut ? null : qty === 0 ? (
                            <TouchableOpacity
                              style={styles.addBtn}
                              onPress={() => updateCartItem(item, 1)}
                            >
                              <Ionicons name="add" size={16} color={colors.white} />
                              <Text style={styles.addBtnText}>Add</Text>
                            </TouchableOpacity>
                          ) : (
                            <View style={styles.stepper}>
                              <TouchableOpacity
                                style={styles.stepBtn}
                                onPress={() => updateCartItem(item, -1)}
                              >
                                <Ionicons name="remove" size={15} color={colors.primary} />
                              </TouchableOpacity>
                              <Text style={styles.stepQty}>{qty}</Text>
                              <TouchableOpacity
                                style={styles.stepBtn}
                                onPress={() => updateCartItem(item, 1)}
                              >
                                <Ionicons name="add" size={15} color={colors.primary} />
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  </Card>
                );
              })
            )}
          </View>
        ) : null}

        {/* ---------------- CART & CHECKOUT TAB ---------------- */}
        {activeTab === 'cart' ? (
          <View style={styles.sectionStack}>
            {cart.length === 0 ? (
              <Card>
                <Text style={styles.emptyTitle}>Your canteen cart is empty</Text>
                <Text style={styles.emptyText}>
                  Browse today's live menu to add snacks, meals, or beverages.
                </Text>
                <View style={styles.topSpacer}>
                  <Button title="Browse Live Menu" onPress={() => setActiveTab('menu')} />
                </View>
              </Card>
            ) : (
              <>
                <Card>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionHeading}>Cart Items ({cartCount})</Text>
                    <TouchableOpacity onPress={() => setCart([])}>
                      <Text style={styles.clearLink}>Clear All</Text>
                    </TouchableOpacity>
                  </View>

                  {cart.map((item) => (
                    <View key={String(item.id)} style={styles.cartItemRow}>
                      <View style={styles.cartItemInfo}>
                        <Text style={styles.cartItemName}>{item.name}</Text>
                        <Text style={styles.cartItemSub}>
                          {formatCurrency(item.price)} x {item.quantity} ={' '}
                          {formatCurrency(item.price * item.quantity)}
                        </Text>
                      </View>
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => updateCartItem(item, -1)}
                        >
                          <Ionicons name="remove" size={15} color={colors.primary} />
                        </TouchableOpacity>
                        <Text style={styles.stepQty}>{item.quantity}</Text>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => updateCartItem(item, 1)}
                        >
                          <Ionicons name="add" size={15} color={colors.primary} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </Card>

                <Card>
                  <Text style={styles.sectionHeading}>Dining Preference</Text>
                  <View style={styles.chipWrap}>
                    {['Takeaway', 'Dine In'].map((mode) => (
                      <TouchableOpacity
                        key={mode}
                        style={[styles.chip, orderType === mode && styles.chipActive]}
                        onPress={() => setOrderType(mode)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            orderType === mode && styles.chipTextActive,
                          ]}
                        >
                          {mode}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={styles.topSpacer}>
                    <Input
                      label="Cooking / Pickup Notes (Optional)"
                      placeholder="e.g. Less spicy, extra chutney"
                      value={cookingNotes}
                      onChangeText={setCookingNotes}
                    />
                  </View>

                  <Text style={styles.sectionHeading}>Payment Method</Text>
                  <View style={styles.chipWrap}>
                    {paymentConfig?.campusWalletEnabled !== false ? (
                      <TouchableOpacity
                        style={[styles.chip, paymentMethod === 'WALLET' && styles.chipActive]}
                        onPress={() => setPaymentMethod('WALLET')}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            paymentMethod === 'WALLET' && styles.chipTextActive,
                          ]}
                        >
                          Wallet ({formatCurrency(walletBalance)})
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    {paymentConfig?.upiEnabled !== false ? (
                      <TouchableOpacity
                        style={[styles.chip, paymentMethod === 'UPI' && styles.chipActive]}
                        onPress={() => setPaymentMethod('UPI')}
                      >
                        <Text
                          style={[styles.chipText, paymentMethod === 'UPI' && styles.chipTextActive]}
                        >
                          UPI / QR
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    {paymentConfig?.cashOnCounterEnabled !== false ? (
                      <TouchableOpacity
                        style={[styles.chip, paymentMethod === 'CASH' && styles.chipActive]}
                        onPress={() => setPaymentMethod('CASH')}
                      >
                        <Text
                          style={[styles.chipText, paymentMethod === 'CASH' && styles.chipTextActive]}
                        >
                          Pay at Counter
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {paymentMethod === 'WALLET' && walletBalance < grandTotal ? (
                    <View style={styles.warnBox}>
                      <Text style={styles.warnText}>
                        Insufficient Wallet Balance. Top up or pick UPI / Cash.
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          setActiveTab('wallet');
                          setTopUpModal(true);
                        }}
                      >
                        <Text style={styles.linkText}>Request Wallet Top-Up</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {paymentMethod === 'UPI' ? (
                    <View style={styles.upiBox}>
                      <Text style={styles.upiLabel}>
                        Merchant VPA: {wallet?.upiVpa || paymentConfig?.upiVpa || 'Configured at Counter'}
                      </Text>
                      <Button
                        title={`Pay ${formatCurrency(grandTotal)} via UPI App`}
                        variant="outline"
                        size="sm"
                        onPress={() => handleOpenUpiApp(grandTotal, 'Canteen Order Payment')}
                        style={styles.upiBtn}
                      />
                      <Input
                        label="UPI UTR / Transaction Ref"
                        placeholder="Enter 12-digit UTR number"
                        value={upiRefId}
                        onChangeText={setUtrRefId}
                      />
                    </View>
                  ) : null}
                </Card>

                <Card>
                  <Text style={styles.sectionHeading}>Bill Summary</Text>
                  <View style={styles.billRow}>
                    <Text style={styles.billLabel}>Item Subtotal</Text>
                    <Text style={styles.billValue}>{formatCurrency(subtotal)}</Text>
                  </View>
                  {packagingFee > 0 ? (
                    <View style={styles.billRow}>
                      <Text style={styles.billLabel}>Packaging Fee</Text>
                      <Text style={styles.billValue}>{formatCurrency(packagingFee)}</Text>
                    </View>
                  ) : null}
                  {gstAmount > 0 ? (
                    <View style={styles.billRow}>
                      <Text style={styles.billLabel}>
                        GST ({paymentConfig?.gstPercent}%)
                      </Text>
                      <Text style={styles.billValue}>{formatCurrency(gstAmount)}</Text>
                    </View>
                  ) : null}
                  <View style={styles.billTotalRow}>
                    <Text style={styles.billTotalLabel}>Grand Total</Text>
                    <Text style={styles.billTotalValue}>{formatCurrency(grandTotal)}</Text>
                  </View>

                  <Button
                    title={placingOrder ? 'Submitting Order...' : `Place Order • ${formatCurrency(grandTotal)}`}
                    onPress={handlePlaceOrder}
                    disabled={placingOrder || (paymentMethod === 'WALLET' && walletBalance < grandTotal)}
                    style={styles.topSpacer}
                  />
                </Card>
              </>
            )}
          </View>
        ) : null}

        {/* ---------------- ORDERS TAB ---------------- */}
        {activeTab === 'orders' ? (
          <View style={styles.sectionStack}>
            <View style={styles.chipWrap}>
              <TouchableOpacity
                style={[styles.chip, orderSubTab === 'active' && styles.chipActive]}
                onPress={() => setOrderSubTab('active')}
              >
                <Text
                  style={[
                    styles.chipText,
                    orderSubTab === 'active' && styles.chipTextActive,
                  ]}
                >
                  Active Orders ({activeOrders.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chip, orderSubTab === 'history' && styles.chipActive]}
                onPress={() => setOrderSubTab('history')}
              >
                <Text
                  style={[
                    styles.chipText,
                    orderSubTab === 'history' && styles.chipTextActive,
                  ]}
                >
                  Order History ({historyOrders.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.chip}
                onPress={() => {
                  setRatingTarget({ id: 'General Feedback', token: '', outletId: 1 });
                  setOverallRating(5);
                  setTasteRating(5);
                  setHygieneRating(5);
                }}
              >
                <Text style={styles.chipText}>General Feedback</Text>
              </TouchableOpacity>
            </View>

            {displayedOrders.length === 0 ? (
              <Card>
                <Text style={styles.emptyTitle}>
                  No {orderSubTab === 'active' ? 'active' : 'past'} orders found
                </Text>
                <Text style={styles.emptyText}>
                  Orders placed from this account will appear here with live kitchen status.
                </Text>
              </Card>
            ) : (
              displayedOrders.map((ord) => {
                const canCancel = isOrderCancelEligible(ord.status);
                const isCompleted = String(ord.status || '').toLowerCase() === 'completed';
                const alreadyRated = ratedOrderIds.has(String(ord.id));

                return (
                  <Card key={String(ord.id)}>
                    <View style={styles.orderHeaderRow}>
                      <View>
                        <Text style={styles.orderToken}>Token {ord.token}</Text>
                        <Text style={styles.orderMeta}>
                          {ord.outletName} • {formatDateTime(ord.orderDate)}
                        </Text>
                      </View>
                      <Badge label={ord.status} variant={statusVariant(ord.status)} />
                    </View>

                    <View style={styles.orderItemsBox}>
                      {(ord.items || []).map((it, i) => (
                        <Text key={it.id ?? i} style={styles.orderItemLine}>
                          • {it.quantity}x {it.name}
                          {it.variantName ? ` (${it.variantName})` : ''}
                        </Text>
                      ))}
                      {ord.notes ? (
                        <Text style={styles.orderNoteText}>Note: {ord.notes}</Text>
                      ) : null}
                      {ord.cancellationReason ? (
                        <Text style={styles.orderCancelText}>
                          Cancelled: {ord.cancellationReason}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.orderFooterRow}>
                      <View>
                        <Text style={styles.orderTotal}>{formatCurrency(ord.totalAmount)}</Text>
                        <Text style={styles.orderPayText}>
                          {ord.paymentMethod} • {ord.paymentStatus} • {ord.counterNumber}
                        </Text>
                      </View>

                      <View style={styles.orderActionWrap}>
                        {canCancel ? (
                          <Button
                            title="Cancel"
                            size="sm"
                            variant="danger"
                            onPress={() => {
                              setCancelTarget(ord);
                              setCancelReason('');
                            }}
                          />
                        ) : null}
                        {isCompleted && !alreadyRated ? (
                          <Button
                            title="Rate"
                            size="sm"
                            variant="outline"
                            onPress={() => {
                              setRatingTarget(ord);
                              setOverallRating(5);
                              setTasteRating(5);
                              setHygieneRating(5);
                            }}
                          />
                        ) : isCompleted && alreadyRated ? (
                          <Badge label="Rated" variant="success" />
                        ) : null}
                      </View>
                    </View>
                  </Card>
                );
              })
            )}
          </View>
        ) : null}

        {/* ---------------- WALLET TAB ---------------- */}
        {activeTab === 'wallet' ? (
          <View style={styles.sectionStack}>
            <Card>
              <Text style={styles.sectionHeading}>Campus Wallet Controls</Text>
              <Text style={styles.walletSubText}>
                Available: {formatCurrency(walletBalance)} / Max Limit:{' '}
                {formatCurrency(
                  wallet?.maxBalance ?? paymentConfig?.campusWalletMaxBalance ?? 1000
                )}
              </Text>
              <View style={styles.walletBtnRow}>
                <Button
                  title="Request Top-Up"
                  size="sm"
                  onPress={() => setTopUpModal(true)}
                  style={styles.flexOneBtn}
                />
                <Button
                  title="Transfer Balance"
                  size="sm"
                  variant="outline"
                  onPress={() => setTransferModal(true)}
                  style={styles.flexOneBtn}
                />
              </View>
            </Card>

            <View style={styles.chipWrap}>
              <TouchableOpacity
                style={[styles.chip, walletSubTab === 'transactions' && styles.chipActive]}
                onPress={() => setWalletSubTab('transactions')}
              >
                <Text
                  style={[
                    styles.chipText,
                    walletSubTab === 'transactions' && styles.chipTextActive,
                  ]}
                >
                  Ledger ({transactions.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chip, walletSubTab === 'topups' && styles.chipActive]}
                onPress={() => setWalletSubTab('topups')}
              >
                <Text
                  style={[
                    styles.chipText,
                    walletSubTab === 'topups' && styles.chipTextActive,
                  ]}
                >
                  Top-Up Requests ({topUps.length})
                </Text>
              </TouchableOpacity>
            </View>

            {walletSubTab === 'transactions' ? (
              <Card>
                <View style={styles.chipWrap}>
                  {['ALL', 'CREDIT', 'DEBIT'].map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.chip, txnFilter === t && styles.chipActive]}
                      onPress={() => setTxnFilter(t)}
                    >
                      <Text style={[styles.chipText, txnFilter === t && styles.chipTextActive]}>
                        {t === 'ALL' ? 'All Entries' : t === 'CREDIT' ? 'Credits' : 'Debits'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {filteredTxns.length === 0 ? (
                  <Text style={styles.emptyText}>No wallet transactions recorded yet.</Text>
                ) : (
                  filteredTxns.map((tx, idx) => {
                    const isCredit =
                      String(tx?.type || tx?.transactionType || '').toUpperCase() === 'CREDIT';
                    return (
                      <View key={tx.id ?? idx} style={styles.txnRow}>
                        <View style={styles.txnInfo}>
                          <Text style={styles.txnTitle}>
                            {tx.description || tx.category || (isCredit ? 'Wallet Credit' : 'Wallet Debit')}
                          </Text>
                          <Text style={styles.txnSub}>
                            {formatDateTime(tx.createdAt || tx.timestamp)}
                            {tx.referenceNumber ? ` • Ref: ${tx.referenceNumber}` : ''}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.txnAmt,
                            { color: isCredit ? colors.success : colors.danger },
                          ]}
                        >
                          {isCredit ? '+' : '-'}
                          {formatCurrency(Math.abs(Number(tx.amount || 0)))}
                        </Text>
                      </View>
                    );
                  })
                )}
              </Card>
            ) : (
              <Card>
                {topUps.length === 0 ? (
                  <Text style={styles.emptyText}>No wallet top-up requests submitted yet.</Text>
                ) : (
                  topUps.map((req, idx) => (
                    <View key={req.id ?? idx} style={styles.txnRow}>
                      <View style={styles.txnInfo}>
                        <Text style={styles.txnTitle}>
                          {formatCurrency(req.amount)} • {req.paymentMode || 'UPI'}
                        </Text>
                        <Text style={styles.txnSub}>
                          UTR: {req.utrNumber || '--'} • {formatDateTime(req.createdAt || req.requestedAt)}
                        </Text>
                        {req.remarks ? (
                          <Text style={styles.txnSub}>Note: {req.remarks}</Text>
                        ) : null}
                      </View>
                      <Badge
                        label={req.status || 'Pending'}
                        variant={statusVariant(req.status || 'Pending')}
                      />
                    </View>
                  ))
                )}
              </Card>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Item Detail Modal */}
      <Modal
        visible={Boolean(detailItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{detailItem?.name}</Text>
              <TouchableOpacity onPress={() => setDetailItem(null)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.menuMeta}>
              {detailItem?.category} • {detailItem?.outletName} • {detailItem?.servingSize}
            </Text>
            {detailItem?.description ? (
              <Text style={styles.modalBodyText}>{detailItem.description}</Text>
            ) : null}
            <View style={styles.billTotalRow}>
              <Text style={styles.billTotalLabel}>Price</Text>
              <Text style={styles.billTotalValue}>{formatCurrency(detailItem?.price)}</Text>
            </View>
            {detailItem && !detailItem.isSoldOut ? (
              <Button
                title="Add to Cart"
                onPress={() => {
                  updateCartItem(detailItem, 1);
                  setDetailItem(null);
                }}
              />
            ) : (
              <Button title="Close" variant="outline" onPress={() => setDetailItem(null)} />
            )}
          </View>
        </View>
      </Modal>

      {/* Cancel Order Modal */}
      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Cancel Order {cancelTarget?.token}</Text>
            <Text style={styles.modalSubText}>
              Eligible before preparation starts. Wallet refunds credit back automatically.
            </Text>
            <Input
              label="Cancellation Reason"
              placeholder="e.g. Ordered wrong item, schedule changed"
              value={cancelReason}
              onChangeText={setCancelReason}
            />
            <View style={styles.modalBtnRow}>
              <Button
                title="Keep Order"
                variant="outline"
                onPress={() => setCancelTarget(null)}
                style={styles.flexOneBtn}
              />
              <Button
                title={cancelling ? 'Cancelling...' : 'Confirm Cancel'}
                variant="danger"
                onPress={handleConfirmCancel}
                disabled={cancelling}
                style={styles.flexOneBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Rate Order Modal */}
      <Modal
        visible={Boolean(ratingTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setRatingTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {ratingTarget?.token ? `Rate Order ${ratingTarget.token}` : 'Canteen Feedback'}
            </Text>
            <StarRow label="Overall" value={overallRating} onChange={setOverallRating} />
            <StarRow label="Taste" value={tasteRating} onChange={setTasteRating} />
            <StarRow label="Hygiene" value={hygieneRating} onChange={setHygieneRating} />

            <View style={styles.chipWrap}>
              {FEEDBACK_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, feedbackCategory === cat && styles.chipActive]}
                  onPress={() => setFeedbackCategory(cat)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      feedbackCategory === cat && styles.chipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.topSpacer}>
              <Input
                label="Comments (Optional)"
                placeholder="Share what went well or needs improvement"
                value={feedbackComment}
                onChangeText={setFeedbackComment}
              />
            </View>

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setRatingTarget(null)}
                style={styles.flexOneBtn}
              />
              <Button
                title={submittingFeedback ? 'Sending...' : 'Submit'}
                onPress={handleSubmitFeedback}
                disabled={submittingFeedback}
                style={styles.flexOneBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Wallet Top-Up Modal */}
      <Modal
        visible={topUpModal}
        transparent
        animationType="slide"
        onRequestClose={() => setTopUpModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <Text style={styles.modalTitle}>Request Wallet Top-Up</Text>
              <Text style={styles.modalSubText}>
                VPA: {wallet?.upiVpa || paymentConfig?.upiVpa || 'Canteen Official VPA'}
              </Text>
              <View style={styles.chipWrap}>
                {['100', '200', '500'].map((amt) => (
                  <TouchableOpacity
                    key={amt}
                    style={[styles.chip, topUpAmount === amt && styles.chipActive]}
                    onPress={() => setTopUpAmount(amt)}
                  >
                    <Text style={[styles.chipText, topUpAmount === amt && styles.chipTextActive]}>
                      Rs {amt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.topSpacer}>
                <Input
                  label="Top-Up Amount (INR)"
                  keyboardType="numeric"
                  value={topUpAmount}
                  onChangeText={setTopUpAmount}
                />
                <Button
                  title={`Pay Rs ${Number(topUpAmount || 0)} via UPI App`}
                  variant="outline"
                  size="sm"
                  onPress={() => handleOpenUpiApp(Number(topUpAmount || 0), 'Campus Wallet Top-Up')}
                  style={styles.upiBtn}
                />
                <Input
                  label="UTR / Transaction Ref *"
                  placeholder="Enter 12-digit UTR number"
                  value={topUpUtr}
                  onChangeText={setTopUpUtr}
                />
                <Input
                  label="Remarks (Optional)"
                  placeholder="Payment note"
                  value={topUpRemarks}
                  onChangeText={setTopUpRemarks}
                />
              </View>

              <View style={styles.modalBtnRow}>
                <Button
                  title="Close"
                  variant="outline"
                  onPress={() => setTopUpModal(false)}
                  style={styles.flexOneBtn}
                />
                <Button
                  title={submittingTopUp ? 'Submitting...' : 'Submit Request'}
                  onPress={handleSubmitTopUp}
                  disabled={submittingTopUp}
                  style={styles.flexOneBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Transfer Balance Modal */}
      <Modal
        visible={transferModal}
        transparent
        animationType="slide"
        onRequestClose={() => setTransferModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <Text style={styles.modalTitle}>Transfer Wallet Balance</Text>
              <Input
                label="Recipient (Email / Roll No / Staff ID)"
                placeholder="Search name, email or ID..."
                value={recipientQuery}
                onChangeText={(txt) => {
                  setRecipientQuery(txt);
                  setSelectedRecipient('');
                }}
              />
              {recipientMatches.length > 0 ? (
                <View style={styles.suggestionBox}>
                  {recipientMatches.slice(0, 4).map((rec, i) => {
                    const ident = rec.email || rec.identifier || rec.rollNo || rec.fullName;
                    return (
                      <TouchableOpacity
                        key={rec.userId ?? i}
                        style={styles.suggestionItem}
                        onPress={() => {
                          setSelectedRecipient(ident);
                          setRecipientQuery(ident);
                          setRecipientMatches([]);
                        }}
                      >
                        <Text style={styles.suggestionTitle}>
                          {rec.fullName || rec.name || ident}
                        </Text>
                        <Text style={styles.suggestionSub}>{ident}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}

              <Input
                label="Amount (INR)"
                keyboardType="numeric"
                placeholder="Enter amount"
                value={transferAmount}
                onChangeText={setTransferAmount}
              />
              <Input
                label="Note (Optional)"
                placeholder="e.g. Lunch split"
                value={transferNote}
                onChangeText={setTransferNote}
              />

              <View style={styles.modalBtnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setTransferModal(false)}
                  style={styles.flexOneBtn}
                />
                <Button
                  title={transferring ? 'Sending...' : 'Send Money'}
                  onPress={handleTransferBalance}
                  disabled={transferring}
                  style={styles.flexOneBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadows.large,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  heroLeft: {
    flex: 1,
    minWidth: 160,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: 0.8,
  },
  heroBalance: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.white,
    marginTop: 2,
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.86)',
    marginTop: 2,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  heroBtnLight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
  },
  heroBtnLightText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  heroBtnAccent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.md,
  },
  heroBtnAccentText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
  },
  errorCard: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    gap: spacing.sm,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    flex: 1,
  },
  tabWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
  },
  tabPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabPillTextActive: {
    color: colors.white,
  },
  sectionStack: {
    gap: spacing.sm,
  },
  searchInput: {
    marginBottom: 4,
  },
  filterGroup: {
    gap: 6,
  },
  filterHeading: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.7,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  slotBanner: {
    gap: 8,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotTitle: {
    ...typography.subtitle,
    fontSize: 13,
    color: colors.text,
  },
  menuCard: {
    padding: 14,
  },
  menuRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  menuImage: {
    width: 78,
    height: 78,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
  },
  menuImagePlaceholder: {
    width: 78,
    height: 78,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuInfo: {
    flex: 1,
    gap: 4,
  },
  menuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dietDot: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietDotInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  menuName: {
    ...typography.subtitle,
    color: colors.text,
    flex: 1,
  },
  menuMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  menuDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  menuBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  stockText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  addBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
  },
  stepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  stepQty: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    minWidth: 20,
    textAlign: 'center',
  },
  emptyTitle: {
    ...typography.subtitle,
    color: colors.text,
    marginBottom: 4,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  topSpacer: {
    marginTop: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionHeading: {
    ...typography.subtitle,
    color: colors.text,
    marginBottom: 6,
  },
  clearLink: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  cartItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  cartItemInfo: {
    flex: 1,
  },
  cartItemName: {
    ...typography.body,
    fontWeight: '600',
  },
  cartItemSub: {
    ...typography.caption,
    color: colors.textMuted,
  },
  warnBox: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.warningLight,
    gap: 4,
  },
  warnText: {
    ...typography.caption,
    color: '#92400E',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  upiBox: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  upiLabel: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '600',
  },
  upiBtn: {
    marginBottom: 4,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  billLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  billValue: {
    ...typography.body,
    fontWeight: '600',
  },
  billTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  billTotalLabel: {
    ...typography.subtitle,
    color: colors.text,
  },
  billTotalValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  orderHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  orderToken: {
    ...typography.title,
    fontSize: 16,
    color: colors.primary,
  },
  orderMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  orderItemsBox: {
    marginVertical: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    gap: 3,
  },
  orderItemLine: {
    ...typography.body,
    fontSize: 13,
  },
  orderNoteText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
  },
  orderCancelText: {
    ...typography.caption,
    color: colors.danger,
    marginTop: 4,
  },
  orderFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  orderTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  orderPayText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  orderActionWrap: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  walletSubText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  walletBtnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexOneBtn: {
    flex: 1,
  },
  txnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  txnInfo: {
    flex: 1,
  },
  txnTitle: {
    ...typography.body,
    fontWeight: '600',
    fontSize: 13,
  },
  txnSub: {
    ...typography.caption,
    color: colors.textMuted,
  },
  txnAmt: {
    fontSize: 14,
    fontWeight: '800',
  },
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
    maxHeight: '86%',
    ...shadows.large,
  },
  modalScrollContent: {
    gap: spacing.sm,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    ...typography.title,
    color: colors.text,
  },
  modalSubText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  modalBodyText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  starRow: {
    flexDirection: 'row',
    gap: 4,
  },
  starTouch: {
    padding: 2,
  },
  suggestionBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
  },
  suggestionItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  suggestionTitle: {
    ...typography.body,
    fontWeight: '600',
    fontSize: 13,
  },
  suggestionSub: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
