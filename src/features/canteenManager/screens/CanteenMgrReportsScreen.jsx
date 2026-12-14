import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import { useCanteenManager } from '../context/CanteenManagerContext';
import canteenManagerApi, { asArray } from '../services/canteenManagerApi';
import {
  REPORT_OPTIONS,
  formatCurrencyInr,
  readVal,
} from '../utils/canteenManagerHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function CanteenMgrReportsScreen() {
  const { selectedOutletId } = useCanteenManager();
  const [reportId, setReportId] = useState('sales_summary');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [salesData, setSalesData] = useState([]);
  const [itemsData, setItemsData] = useState([]);
  const [ordersData, setOrdersData] = useState([]);
  const [outletSales, setOutletSales] = useState([]);
  const [ledgerData, setLedgerData] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const params = selectedOutletId !== 'ALL' ? { outletId: selectedOutletId } : {};
      const [sRes, iRes, oRes, osRes, lRes] = await Promise.allSettled([
        canteenManagerApi.getSalesReport(params),
        canteenManagerApi.getItemsReport(params),
        canteenManagerApi.getOrders(),
        canteenManagerApi.getOutletSales(),
        canteenManagerApi.getInventoryLedger(),
      ]);
      if (sRes.status === 'fulfilled') setSalesData(asArray(sRes.value.data));
      if (iRes.status === 'fulfilled') setItemsData(asArray(iRes.value.data));
      if (oRes.status === 'fulfilled') setOrdersData(oRes.value);
      if (osRes.status === 'fulfilled') setOutletSales(asArray(osRes.value.data));
      if (lRes.status === 'fulfilled') setLedgerData(lRes.value);
    } finally {
      setRefreshing(false);
    }
  }, [selectedOutletId]);

  useFocusEffect(
    useCallback(() => {
      loadReports(false);
    }, [loadReports])
  );

  const filteredOrders = useMemo(
    () =>
      ordersData.filter((o) => {
        if (
          selectedOutletId !== 'ALL' &&
          String(o.outletId ?? '') !== String(selectedOutletId)
        ) {
          return false;
        }
        if (
          paymentFilter !== 'ALL' &&
          !String(o.paymentMethod || '').toLowerCase().includes(paymentFilter.toLowerCase())
        ) {
          return false;
        }
        return true;
      }),
    [ordersData, selectedOutletId, paymentFilter]
  );

  const summary = useMemo(() => {
    const completed = filteredOrders.filter(
      (o) => !['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase())
    );
    const totalSales = completed.reduce((s, o) => s + Number(o.totalAmount ?? o.amount ?? 0), 0);
    const cancelled = filteredOrders.filter((o) =>
      ['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase())
    );
    const refundAmt = cancelled.reduce((s, o) => s + Number(o.totalAmount ?? o.amount ?? 0), 0);
    return {
      totalOrders: filteredOrders.length,
      totalSales,
      cancelledCount: cancelled.length,
      refundAmt,
    };
  }, [filteredOrders]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadReports(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Text style={styles.label}>REPORT TYPE</Text>
      <View style={styles.chipWrap}>
        {REPORT_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.id}
            style={[styles.chip, reportId === opt.id && styles.chipActive]}
            onPress={() => setReportId(opt.id)}
          >
            <Text style={[styles.chipText, reportId === opt.id && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>PAYMENT FILTER</Text>
      <View style={styles.chipWrap}>
        {['ALL', 'Wallet', 'UPI', 'Cash'].map((pm) => (
          <TouchableOpacity
            key={pm}
            style={[styles.chip, paymentFilter === pm && styles.chipActive]}
            onPress={() => setPaymentFilter(pm)}
          >
            <Text style={[styles.chipText, paymentFilter === pm && styles.chipTextActive]}>
              {pm}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.summaryGrid}>
        <Card style={styles.sumTile}>
          <Text style={styles.sumLabel}>Revenue</Text>
          <Text style={styles.sumVal}>{formatCurrencyInr(summary.totalSales)}</Text>
        </Card>
        <Card style={styles.sumTile}>
          <Text style={styles.sumLabel}>Orders</Text>
          <Text style={styles.sumVal}>{summary.totalOrders}</Text>
        </Card>
        <Card style={styles.sumTile}>
          <Text style={styles.sumLabel}>Cancellations</Text>
          <Text style={[styles.sumVal, { color: colors.danger }]}>
            {summary.cancelledCount} ({formatCurrencyInr(summary.refundAmt)})
          </Text>
        </Card>
      </View>

      {reportId === 'item_wise' || reportId === 'category_wise' ? (
        itemsData.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>No item analytics returned from backend.</Text>
          </Card>
        ) : (
          itemsData.map((r, i) => (
            <Card key={i} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(r, 'itemName', 'name', 'category')}</Text>
                  <Text style={styles.subText}>Qty Sold: {readVal(r, 'quantity', 'totalSold')}</Text>
                </View>
                <Text style={styles.sumVal}>{formatCurrencyInr(r.revenue ?? r.totalAmount ?? 0)}</Text>
              </View>
            </Card>
          ))
        )
      ) : reportId === 'outlet_wise' ? (
        outletSales.map((o, i) => (
          <Card key={i} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(o, 'outletName', 'name')}</Text>
                <Text style={styles.subText}>Orders: {readVal(o, 'orderCount', 'orders')}</Text>
              </View>
              <Text style={styles.sumVal}>{formatCurrencyInr(o.revenue ?? o.totalSales ?? 0)}</Text>
            </View>
          </Card>
        ))
      ) : reportId === 'wastage_report' ? (
        ledgerData
          .filter((l) => String(l.movementType || '').toLowerCase() === 'wastage')
          .map((l, i) => (
            <Card key={i} style={styles.card}>
              <Text style={styles.title}>{readVal(l, 'ingredientName', 'itemName')}</Text>
              <Text style={styles.subText}>
                Wasted Qty: {l.quantity} • Reason: {readVal(l, 'reason')}
              </Text>
            </Card>
          ))
      ) : (salesData.length > 0 ? salesData : filteredOrders.slice(0, 25)).map((row, idx) => (
        <Card key={row.id ?? idx} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flexOne}>
              <Text style={styles.title}>
                {readVal(row, 'date', 'token', 'orderNumber', 'outletName')}
              </Text>
              <Text style={styles.subText}>
                {readVal(row, 'paymentMethod', 'customerName')} • {readVal(row, 'status', 'orderCount')}
              </Text>
            </View>
            <Text style={styles.sumVal}>
              {formatCurrencyInr(row.totalRevenue ?? row.totalAmount ?? row.amount ?? 0)}
            </Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  label: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.7 },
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
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sumTile: { flexBasis: '47%', flexGrow: 1, padding: 12 },
  sumLabel: { ...typography.caption, color: colors.textMuted },
  sumVal: { fontSize: 15, fontWeight: '800', color: colors.primary, marginTop: 2 },
  card: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
