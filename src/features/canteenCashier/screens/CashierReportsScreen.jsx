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
import Badge from '../../../components/Badge';
import { useCashier } from '../context/CashierContext';
import cashierApi, { asArray } from '../services/cashierApi';
import {
  CASHIER_REPORT_OPTIONS,
  computePaymentBreakdown,
  formatCurrencyInr,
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

const PAYMENT_FILTERS = ['ALL', 'Cash', 'UPI', 'Card', 'Wallet'];

export default function CashierReportsScreen() {
  const { assignedOutlet, assignedOutletId, refreshAssignedOutlet } = useCashier();
  const [reportId, setReportId] = useState('sales_summary');
  const [dateFilter, setDateFilter] = useState('TODAY');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [salesData, setSalesData] = useState([]);
  const [itemsData, setItemsData] = useState([]);
  const [ordersData, setOrdersData] = useState([]);
  const [ledgerData, setLedgerData] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        let outletId = assignedOutletId;
        if (!outletId) {
          const resolved = await refreshAssignedOutlet();
          outletId = resolved?.outletId ? String(resolved.outletId) : null;
        }
        const params = outletId ? { outletId } : {};
        const [sRes, iRes, oRes, lRes] = await Promise.allSettled([
          cashierApi.getSalesReport(params),
          cashierApi.getItemsReport(params),
          cashierApi.getOrders(params),
          cashierApi.getInventoryLedger(),
        ]);

        if (sRes.status === 'fulfilled') setSalesData(asArray(sRes.value.data));
        if (iRes.status === 'fulfilled') setItemsData(asArray(iRes.value.data));
        if (oRes.status === 'fulfilled') {
          const scoped = (oRes.value || []).filter(
            (o) => !outletId || !o.outletId || String(o.outletId) === String(outletId)
          );
          setOrdersData(scoped);
        }
        if (lRes.status === 'fulfilled') setLedgerData(lRes.value || []);
      } finally {
        setRefreshing(false);
      }
    },
    [assignedOutletId, refreshAssignedOutlet]
  );

  useFocusEffect(
    useCallback(() => {
      loadReports(false);
    }, [loadReports])
  );

  const filteredOrders = useMemo(() => {
    return ordersData.filter((o) => {
      if (dateFilter === 'TODAY' && !isSameIstDate(o.orderDate || o.createdAt)) {
        return false;
      }
      if (
        paymentFilter !== 'ALL' &&
        !String(o.payment?.method || o.paymentMethod || '')
          .toLowerCase()
          .includes(paymentFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [ordersData, dateFilter, paymentFilter]);

  const metrics = useMemo(() => {
    const settled = filteredOrders.filter(
      (o) => !['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase())
    );
    const cancelled = filteredOrders.filter((o) =>
      ['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase())
    );
    const totalSales = settled.reduce(
      (sum, o) => sum + Number(o.totalAmount ?? o.total ?? o.amount ?? 0),
      0
    );
    const gstEstimate = settled.reduce(
      (sum, o) => sum + Number(o.taxAmount ?? o.gstAmount ?? Number(o.totalAmount || 0) * 0.05),
      0
    );
    const refundAmt = cancelled.reduce(
      (sum, o) => sum + Number(o.totalAmount ?? o.total ?? o.amount ?? 0),
      0
    );
    return {
      totalOrders: filteredOrders.length,
      settledCount: settled.length,
      totalSales,
      gstEstimate,
      cancelledCount: cancelled.length,
      refundAmt,
      paymentBreakdown: computePaymentBreakdown(filteredOrders),
    };
  }, [filteredOrders]);

  const categoryRows = useMemo(() => {
    const map = {};
    itemsData.forEach((it) => {
      const cat = it.categoryName || it.category || 'General';
      if (!map[cat]) map[cat] = { category: cat, qty: 0, revenue: 0 };
      map[cat].qty += Number(it.quantitySold ?? it.quantity ?? it.count ?? 0);
      map[cat].revenue += Number(it.revenue ?? it.totalSales ?? it.amount ?? 0);
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [itemsData]);

  const wastageRows = useMemo(
    () =>
      ledgerData.filter((l) => {
        const type = String(l.movementType || l.type || '').toLowerCase();
        const outletOk =
          !assignedOutletId || !l.outletId || String(l.outletId) === String(assignedOutletId);
        return outletOk && (type.includes('wast') || type.includes('spoil'));
      }),
    [ledgerData, assignedOutletId]
  );

  const slotRows = useMemo(() => {
    const buckets = {};
    filteredOrders.forEach((o) => {
      const raw = o.slotName || o.timeSlot || o.orderDate || o.createdAt;
      let label = String(o.slotName || o.timeSlot || '').trim();
      if (!label && raw) {
        const d = new Date(raw);
        if (!Number.isNaN(d.getTime())) {
          const hr = d.getHours();
          label = `${String(hr).padStart(2, '0')}:00 - ${String(hr + 1).padStart(2, '0')}:00`;
        }
      }
      if (!label) label = 'Walk-in Counter';
      if (!buckets[label]) buckets[label] = { slot: label, orders: 0, sales: 0 };
      buckets[label].orders += 1;
      buckets[label].sales += Number(o.totalAmount ?? o.total ?? 0);
    });
    return Object.values(buckets);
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
      <Card style={styles.filterCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.outletHeader}>
            Outlet Locked: {assignedOutlet?.name || 'Assigned Counter'}
          </Text>
          <Badge text="Single Outlet" variant="info" />
        </View>

        <Text style={styles.label}>Report Type</Text>
        <View style={styles.chipWrap}>
          {CASHIER_REPORT_OPTIONS.map((opt) => (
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

        <Text style={styles.label}>Date & Payment Filter</Text>
        <View style={styles.chipWrap}>
          <TouchableOpacity
            style={[styles.chip, dateFilter === 'TODAY' && styles.chipActive]}
            onPress={() => setDateFilter('TODAY')}
          >
            <Text style={[styles.chipText, dateFilter === 'TODAY' && styles.chipTextActive]}>
              Today
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, dateFilter === 'ALL' && styles.chipActive]}
            onPress={() => setDateFilter('ALL')}
          >
            <Text style={[styles.chipText, dateFilter === 'ALL' && styles.chipTextActive]}>
              All Records
            </Text>
          </TouchableOpacity>
          {PAYMENT_FILTERS.map((pm) => (
            <TouchableOpacity
              key={pm}
              style={[styles.chip, paymentFilter === pm && styles.chipActive]}
              onPress={() => setPaymentFilter(pm)}
            >
              <Text style={[styles.chipText, paymentFilter === pm && styles.chipTextActive]}>
                {pm === 'ALL' ? 'All Modes' : pm}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {/* Summary KPI Grid */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Gross Sales</Text>
          <Text style={styles.kpiVal}>{formatCurrencyInr(metrics.totalSales)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Orders</Text>
          <Text style={styles.kpiVal}>{metrics.totalOrders}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Est. GST</Text>
          <Text style={styles.kpiVal}>{formatCurrencyInr(metrics.gstEstimate)}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Cancels / Refunds</Text>
          <Text style={[styles.kpiVal, { color: colors.danger }]}>
            {metrics.cancelledCount} ({formatCurrencyInr(metrics.refundAmt)})
          </Text>
        </View>
      </View>

      {reportId === 'sales_summary' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Payment Channel Reconciliation</Text>
          <ReportRow label="Cash Counter" value={formatCurrencyInr(metrics.paymentBreakdown.cash)} sub={`${metrics.paymentBreakdown.cashPct}% share`} />
          <ReportRow label="UPI / QR" value={formatCurrencyInr(metrics.paymentBreakdown.upi)} sub={`${metrics.paymentBreakdown.upiPct}% share`} />
          <ReportRow label="Card / Wallet" value={formatCurrencyInr(metrics.paymentBreakdown.cardWallet)} sub={`${metrics.paymentBreakdown.cardPct}% share`} />
          {salesData.slice(0, 6).map((row, idx) => (
            <ReportRow
              key={idx}
              label={readVal(row, 'date', 'period', 'label')}
              value={formatCurrencyInr(row.totalSales ?? row.revenue ?? row.amount ?? 0)}
              sub={`${row.orderCount ?? row.orders ?? 0} orders`}
            />
          ))}
        </Card>
      ) : null}

      {reportId === 'item_wise' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Item-Wise Sales ({itemsData.length})</Text>
          {itemsData.length === 0 ? (
            <Text style={styles.emptyText}>No item sales records returned for this outlet.</Text>
          ) : (
            itemsData.map((it, idx) => (
              <ReportRow
                key={it.id || it.menuItemId || idx}
                label={readVal(it, 'itemName', 'name')}
                value={formatCurrencyInr(it.revenue ?? it.totalSales ?? it.amount ?? 0)}
                sub={`${it.quantitySold ?? it.quantity ?? it.count ?? 0} sold`}
              />
            ))
          )}
        </Card>
      ) : null}

      {reportId === 'category_wise' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Category Breakdown</Text>
          {categoryRows.length === 0 ? (
            <Text style={styles.emptyText}>No category sales data available.</Text>
          ) : (
            categoryRows.map((c, idx) => (
              <ReportRow
                key={idx}
                label={c.category}
                value={formatCurrencyInr(c.revenue)}
                sub={`${c.qty} items sold`}
              />
            ))
          )}
        </Card>
      ) : null}

      {reportId === 'tax_gst' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Tax & GST Breakdown</Text>
          <ReportRow label="Taxable Net Revenue" value={formatCurrencyInr(Math.max(0, metrics.totalSales - metrics.gstEstimate))} sub="Outlet settled orders" />
          <ReportRow label="CGST (2.5%)" value={formatCurrencyInr(metrics.gstEstimate / 2)} sub="Estimated central tax" />
          <ReportRow label="SGST (2.5%)" value={formatCurrencyInr(metrics.gstEstimate / 2)} sub="Estimated state tax" />
          <ReportRow label="Total Tax Collected" value={formatCurrencyInr(metrics.gstEstimate)} sub="Gross GST" />
        </Card>
      ) : null}

      {reportId === 'refund_cancellation' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Cancellations & Refunds ({metrics.cancelledCount})</Text>
          {metrics.cancelledCount === 0 ? (
            <Text style={styles.emptyText}>No cancelled or refunded orders in this period.</Text>
          ) : (
            filteredOrders
              .filter((o) =>
                ['cancelled', 'refunded'].includes(String(o.status || '').toLowerCase())
              )
              .map((o, idx) => (
                <ReportRow
                  key={o.id ?? idx}
                  label={`${o.token || `#${o.id}`} (${o.status})`}
                  value={formatCurrencyInr(o.totalAmount ?? o.total ?? 0)}
                  sub={readVal(o, 'cancellationReason', 'reason', 'paymentMethod')}
                />
              ))
          )}
        </Card>
      ) : null}

      {reportId === 'wastage_report' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Kitchen Wastage Movements ({wastageRows.length})</Text>
          {wastageRows.length === 0 ? (
            <Text style={styles.emptyText}>No wastage movements logged for your outlet.</Text>
          ) : (
            wastageRows.map((w, idx) => (
              <ReportRow
                key={w.id ?? idx}
                label={readVal(w, 'ingredientName', 'itemName')}
                value={`${w.quantity ?? 0} ${w.unit || ''}`}
                sub={readVal(w, 'reason', 'remarks')}
              />
            ))
          )}
        </Card>
      ) : null}

      {reportId === 'slot_utilization' ? (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Time Slot Order Volume</Text>
          {slotRows.length === 0 ? (
            <Text style={styles.emptyText}>No order timestamps recorded for slot analysis.</Text>
          ) : (
            slotRows.map((s, idx) => (
              <ReportRow
                key={idx}
                label={s.slot}
                value={formatCurrencyInr(s.sales)}
                sub={`${s.orders} order${s.orders === 1 ? '' : 's'}`}
              />
            ))
          )}
        </Card>
      ) : null}
    </ScrollView>
  );
}

function ReportRow({ label, sub, value }) {
  return (
    <View style={styles.reportRow}>
      <View style={styles.flexOne}>
        <Text style={styles.rowTitle}>{label}</Text>
        {sub ? <Text style={styles.subText}>{sub}</Text> : null}
      </View>
      <Text style={styles.rowVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  filterCard: { padding: 14, gap: 10 },
  outletHeader: { ...typography.subtitle, color: colors.primary, flex: 1 },
  label: { ...typography.caption, fontWeight: '700', color: colors.textSecondary },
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
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
    ...shadows.small,
  },
  kpiLabel: { ...typography.caption, color: colors.textMuted },
  kpiVal: { fontSize: 16, fontWeight: '800', color: colors.text },
  card: { padding: 14, gap: 8 },
  cardTitle: { ...typography.title, fontSize: 15, color: colors.text },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowTitle: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  rowVal: { fontSize: 14, fontWeight: '800', color: colors.primary },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
