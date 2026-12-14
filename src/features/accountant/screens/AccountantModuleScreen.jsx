import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { accountantApi } from '../services/accountantApi';
import { colors, spacing, borderRadius, shadows } from '../../../utils/theme';

const MODULES = {
  AccountantDashboard: ['Dashboard', 'Your campus finance overview', 'grid-outline', accountantApi.dashboard],
  AccountantFees: ['Fee Management', 'Fee structures, collections and outstanding balances', 'cash-outline', accountantApi.feeManagement],
  AccountantPayments: ['Payment History', 'Recorded fee payments', 'receipt-outline', accountantApi.payments],
  AccountantPayroll: ['Payroll', 'Monthly payroll summaries and payslips', 'wallet-outline', accountantApi.payroll],
  AccountantAttendanceImpact: ['Attendance Impact', 'Monthly staff attendance figures for payroll review', 'pulse-outline', accountantApi.attendanceImpact],
  AccountantReimbursements: ['Reimbursements', 'Staff claims and their current status', 'card-outline', accountantApi.reimbursements],
  AccountantReports: ['Financial Reports', 'Fee collection report for your campus context', 'bar-chart-outline', accountantApi.reports],
  AccountantAttendance: ['My Attendance', 'Your attendance records', 'calendar-outline', accountantApi.attendance],
  AccountantLeave: ['Staff Leave', 'Leave categories and requests', 'calendar-number-outline', accountantApi.leave],
  AccountantHolidays: ['Holidays', 'Campus holiday calendar', 'sunny-outline', accountantApi.holidays],
  AccountantProfile: ['My Profile', 'Your authenticated staff profile', 'person-outline', accountantApi.profile],
  AccountantSettings: ['Settings', 'Payment gateway configuration', 'settings-outline', accountantApi.settings],
};

const FIELD_LABELS = {
  studentName: 'Student', admissionNo: 'Admission No.', studentFeeId: 'Fee account', feeTypeName: 'Fee type',
  totalPayable: 'Total payable', totalPaid: 'Paid', outstandingBalance: 'Outstanding', balance: 'Balance',
  amount: 'Amount', paidAmount: 'Paid', paymentAmount: 'Amount', paymentDate: 'Date', paidDate: 'Date',
  paymentMethod: 'Method', paymentMode: 'Method', receiptNumber: 'Receipt', receiptNo: 'Receipt',
  staffName: 'Staff member', employeeName: 'Staff member', payrollMonth: 'Month', payrollYear: 'Year',
  grossSalary: 'Gross salary', totalDeductions: 'Deductions', netSalary: 'Net salary', payslipStatus: 'Status',
  status: 'Status', dueDate: 'Due date', nextDueDate: 'Next due date', installmentNumber: 'Installment',
  categoryName: 'Category', leaveTypeName: 'Leave type', fromDate: 'From', toDate: 'To',
  holidayName: 'Holiday', date: 'Date', description: 'Description', claimAmount: 'Claim amount',
};
const HIDDEN_FIELDS = new Set(['id', 'Id', 'errors', 'schedules', 'items', 'details', 'data', 'Data', 'createdAt', 'updatedAt', 'campusId', 'boardId', 'academicYearId']);
const titleCase = value => String(value).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, letter => letter.toUpperCase());
const get = (record, ...keys) => {
  if (!record || typeof record !== 'object') return undefined;
  for (const key of keys) {
    const actual = Object.keys(record).find(item => item.toLowerCase() === key.toLowerCase());
    const value = actual ? record[actual] : undefined;
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
};
const asRows = value => {
  let current = value;
  for (let depth = 0; depth < 5 && current && !Array.isArray(current); depth += 1) {
    const nested = get(current, 'data', 'items', 'records', 'results', '$values');
    if (nested == null || nested === current) break;
    current = nested;
  }
  return Array.isArray(current) ? current : [];
};
const rowKeys = {
  payments: ['payments', 'items', 'records', 'results'], payslips: ['payslips', 'items', 'records', 'results'],
  types: ['feeTypes', 'types', 'items', 'records', 'results'], structures: ['structures', 'feeStructures', 'items', 'records', 'results'],
  collection: ['collection', 'accounts', 'items', 'records', 'results'], due: ['dues', 'due', 'items', 'records', 'results'],
  ledger: ['ledger', 'entries', 'items', 'records', 'results'], claims: ['claims', 'reimbursements', 'items', 'records', 'results'],
  details: ['details', 'staffRows', 'rows', 'items', 'records', 'results'], history: ['history', 'attendance', 'items', 'records', 'results'],
  categories: ['categories', 'leaveCategories', 'items', 'records', 'results'], holidays: ['holidays', 'items', 'records', 'results'],
};
const rowsFrom = (data, keys) => {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    const value = get(data, key);
    if (Array.isArray(value)) return value;
    const nested = asRows(value);
    if (nested.length) return nested;
  }
  return [];
};
const money = value => value == null || value === '' ? '—' : `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const displayValue = value => {
  if (value == null || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return '';
  return String(value);
};
const pickName = row => get(row, 'studentName', 'staffName', 'employeeName', 'name', 'title', 'feeTypeName', 'holidayName', 'leaveTypeName', 'receiptNumber') || 'Record';
const statusTone = value => /paid|approved|completed|active|present|success/i.test(String(value || '')) ? styles.statusGood : /pending|due|submitted|progress/i.test(String(value || '')) ? styles.statusPending : styles.statusNeutral;

function Metric({ label, value, icon, tone, onPress }) {
  const content = <>
    <View style={styles.metricIcon}><Ionicons name={icon} size={19} color={colors.primary} /></View>
    <Text style={styles.metricLabel}>{label}</Text><Text numberOfLines={1} style={styles.metricValue}>{value}</Text>
  </>;
  return onPress
    ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.metric, tone && styles[`metric_${tone}`], pressed && styles.pressed]}>{content}<Text style={styles.metricAction}>View records  ›</Text></Pressable>
    : <View style={[styles.metric, tone && styles[`metric_${tone}`]]}>{content}</View>;
}

function DataSection({ title, subtitle, rows, empty, compact = false, maxRows = Infinity, onViewAll, expanded = false }) {
  const shownRows = Number.isFinite(maxRows) ? rows.slice(0, maxRows) : rows;
  return <View style={styles.card}>
    <View style={styles.sectionHead}><Text style={styles.sectionTitle}>{title}</Text><View style={styles.sectionActions}>{rows.length > 0 && <Text style={styles.count}>{rows.length}</Text>}{onViewAll && (expanded || rows.length > maxRows) && <Pressable accessibilityRole="button" onPress={onViewAll} hitSlop={8} style={styles.viewAll}><Text style={styles.viewAllText}>{expanded ? 'Show less' : 'View all'}</Text><Ionicons name={expanded ? 'chevron-up' : 'arrow-forward'} size={14} color={colors.primary} /></Pressable>}</View></View>
    {!!subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
    {!rows.length ? <Text style={styles.empty}>{empty}</Text> : shownRows.map((row, index) => <RecordRow key={`${String(get(row, 'id', 'paymentId', 'feePaymentId', 'payslipId', 'studentFeeId', 'staffId') ?? title)}-${index}`} row={row} compact={compact} />)}
  </View>;
}

function RecordRow({ row, compact }) {
  const name = String(pickName(row));
  const entries = Object.entries(row || {}).filter(([key, value]) => !HIDDEN_FIELDS.has(key) && value != null && value !== '' && displayValue(value) && !/^(studentName|staffName|employeeName|name|title|feeTypeName|holidayName|leaveTypeName|receiptNumber)$/i.test(key));
  const important = entries.filter(([key]) => /amount|balance|status|date|month|year|admission|method|receipt|group|program|subject|department|designation|employeeId/i.test(key)).slice(0, compact ? 2 : 4);
  return <View style={styles.record}>
    <View style={styles.recordMark}><Ionicons name="document-text-outline" size={17} color={colors.primary} /></View>
    <View style={styles.recordBody}><Text numberOfLines={2} style={styles.recordTitle}>{name}</Text>
      {important.length > 0 ? <View style={styles.recordDetails}>{important.map(([key, value]) => <View key={key} style={styles.detailPill}><Text style={styles.detailLabel}>{FIELD_LABELS[key] || titleCase(key)} </Text><Text style={/amount|balance|salary/i.test(key) ? styles.detailMoney : styles.detailValue} numberOfLines={1}>{/amount|balance|salary/i.test(key) ? money(value) : displayValue(value)}</Text></View>)}</View> : <Text style={styles.recordSubtitle}>{get(row, 'description', 'remarks', 'referenceNumber') || 'Details provided by the service'}</Text>}
    </View>
    {get(row, 'status', 'paymentStatus', 'payslipStatus') != null && <Text style={[styles.status, statusTone(get(row, 'status', 'paymentStatus', 'payslipStatus'))]}>{String(get(row, 'status', 'paymentStatus', 'payslipStatus'))}</Text>}
  </View>;
}

function Dashboard({ data, navigation }) {
  const dash = get(data, 'dashboard') || {};
  const dueRows = rowsFrom(get(data, 'due'), rowKeys.due).filter(item => Number(get(item, 'balance', 'outstandingAmount', 'pendingAmount', 'dueAmount', 'amount') || 0) > 0);
  const payments = rowsFrom(dash, ['recentPayments', 'payments']);
  const collectedRaw = get(dash, 'totalCollected', 'collected', 'totalPaid', 'totalAmountCollected');
  const collectedAccounts = rowsFrom(get(data, 'collection'), rowKeys.collection);
  const collected = collectedRaw ?? (collectedAccounts.length ? collectedAccounts.reduce((sum, row) => sum + Number(get(row, 'paid', 'totalPaid', 'paidAmount') || 0), 0) : undefined);
  const pendingRaw = get(dash, 'totalOutstanding', 'outstanding', 'pendingAmount', 'totalDue');
  const pending = pendingRaw ?? (dueRows.length ? dueRows.reduce((sum, row) => sum + Number(get(row, 'balance', 'outstandingAmount', 'pendingAmount', 'dueAmount', 'amount') || 0), 0) : undefined);
  const payroll = get(data, 'payroll') || {};
  const payrollTotal = get(payroll, 'totalNetSalary', 'totalPayroll', 'netSalary', 'totalAmount');
  const errors = get(data, 'errors') || {};
  const errorText = key => errors[key] ? String(errors[key]).replace(/^GET \/api\/[^:]+:\s*/, '') : null;
  return <>
    <View style={styles.metricGrid}>
      <Metric label="Fee collected" value={collected == null ? 'Unavailable' : money(collected)} icon="cash-outline" />
      <Metric label="Pending dues" value={pending == null ? 'Unavailable' : money(pending)} icon="time-outline" tone="orange" />
      <Metric label="Payroll" value={payrollTotal == null ? 'Unavailable' : money(payrollTotal)} icon="wallet-outline" tone="blue" />
      <Metric label="Recent payments" value={get(data, 'dashboard') == null ? 'Unavailable' : payments.length} icon="receipt-outline" tone="purple" onPress={() => navigation.navigate('AccountantPayments')} />
    </View>
    {!!errorText('dashboard') && <Notice text={`Financial overview: ${errorText('dashboard')}`} />}
    {!!errorText('collection') && <Notice text={`Fee accounts: ${errorText('collection')}`} />}
    {!!errorText('due') && <Notice text={`Pending dues: ${errorText('due')}`} />}
    {!!errorText('payroll') && <Notice text={`Payroll: ${errorText('payroll')}`} />}
    <DataSection title="Pending fee dues" subtitle="Students with outstanding balances" rows={dueRows} empty={errorText('due') ? 'Pending dues are unavailable.' : 'No outstanding dues were returned.'} maxRows={3} onViewAll={() => navigation.navigate('AccountantFees')} />
    <DataSection title="Recent payments" subtitle="Latest saved fee transactions" rows={payments} empty={errorText('dashboard') ? 'Recent payments are unavailable.' : 'No recent payments were returned.'} compact maxRows={2} onViewAll={() => navigation.navigate('AccountantPayments')} />
  </>;
}

function Notice({ text }) { return <View style={styles.notice}><Ionicons name="alert-circle-outline" size={17} color={colors.warning} /><Text style={styles.noticeText}>{text}</Text></View>; }

const FEE_TABS = [
  ['types', 'Fee types', 'pricetag-outline', rowKeys.types],
  ['structures', 'Structures', 'albums-outline', rowKeys.structures],
  ['collection', 'Collection', 'cash-outline', rowKeys.collection],
  ['due', 'Dues', 'time-outline', rowKeys.due],
  ['ledger', 'Ledger', 'list-outline', rowKeys.ledger],
];

function FeeSections({ data, activeTab, onTabChange, showAll, onToggleAll }) {
  const tabsRef = useRef(null);
  const scrollOffset = useRef(0);
  const viewportWidth = useRef(0);
  const contentWidth = useRef(0);
  const [hasMoreTabs, setHasMoreTabs] = useState(true);
  const selected = FEE_TABS.find(([key]) => key === activeTab) || FEE_TABS[0];
  const rows = rowsFrom(get(data, selected[0]), selected[3]);
  const sectionError = get(get(data, 'errors'), selected[0]);
  const syncTabOverflow = (offset = scrollOffset.current) => {
    const canScroll = contentWidth.current > viewportWidth.current + 2;
    const hasMore = canScroll && offset + viewportWidth.current < contentWidth.current - 8;
    setHasMoreTabs(current => current === hasMore ? current : hasMore);
  };
  const moveTabs = () => {
    if (!contentWidth.current || !viewportWidth.current) return;
    const maxOffset = Math.max(0, contentWidth.current - viewportWidth.current);
    const nextOffset = hasMoreTabs ? Math.min(maxOffset, scrollOffset.current + Math.max(150, viewportWidth.current * 0.65)) : 0;
    tabsRef.current?.scrollTo({ x: nextOffset, animated: true });
    scrollOffset.current = nextOffset;
    syncTabOverflow(nextOffset);
  };
  return <>
    <View style={styles.feeTabRail}>
      <ScrollView
        ref={tabsRef}
        horizontal
        style={styles.feeTabsScroller}
        showsHorizontalScrollIndicator
        scrollEventThrottle={16}
        onLayout={event => { viewportWidth.current = event.nativeEvent.layout.width; syncTabOverflow(); }}
        onContentSizeChange={width => { contentWidth.current = width; syncTabOverflow(); }}
        onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.x; syncTabOverflow(scrollOffset.current); }}
        contentContainerStyle={styles.feeTabs}
      >
        {FEE_TABS.map(([key, label, icon]) => {
          const selectedTab = activeTab === key;
          const count = rowsFrom(get(data, key), FEE_TABS.find(tab => tab[0] === key)?.[3] || []).length;
          return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: selectedTab }} onPress={() => onTabChange(key)} style={[styles.feeTab, selectedTab && styles.feeTabActive]}>
            <Ionicons name={icon} size={16} color={selectedTab ? colors.white : colors.primary} />
            <Text style={[styles.feeTabLabel, selectedTab && styles.feeTabLabelActive]}>{label}</Text>
            <Text style={[styles.feeTabCount, selectedTab && styles.feeTabCountActive]}>{count}</Text>
          </Pressable>;
        })}
      </ScrollView>
      {hasMoreTabs && <Pressable accessibilityRole="button" accessibilityLabel="Scroll to more fee tabs" onPress={moveTabs} style={styles.feeScrollHint}>
        <Text style={styles.feeScrollHintText}>More</Text><Ionicons name="chevron-forward" size={16} color={colors.primary} />
      </Pressable>}
      {!hasMoreTabs && scrollOffset.current > 8 && <Pressable accessibilityRole="button" accessibilityLabel="Scroll back to first fee tab" onPress={moveTabs} style={styles.feeScrollHint}>
        <Ionicons name="chevron-back" size={16} color={colors.primary} /><Text style={styles.feeScrollHintText}>Back</Text>
      </Pressable>}
    </View>
    {!!sectionError && <Notice text={`${selected[1]} unavailable: ${String(sectionError)}`} />}
    <DataSection title={selected[1]} subtitle={`Showing ${showAll ? 'all' : 'up to 3'} ${selected[1].toLowerCase()} records`} rows={rows} empty={sectionError ? `${selected[1]} could not be loaded.` : `No ${selected[1].toLowerCase()} records were returned.`} maxRows={showAll ? Infinity : 3} onViewAll={onToggleAll} expanded={showAll} />
  </>;
}

function DetailCard({ title, data }) {
  let source = data;
  if (source && typeof source === 'object' && !Array.isArray(source)) source = get(source, 'profile', 'summary', 'data') || source;
  const entries = source && typeof source === 'object' && !Array.isArray(source)
    ? Object.entries(source).filter(([key, value]) => !HIDDEN_FIELDS.has(key) && value != null && displayValue(value) && !Array.isArray(value)).slice(0, 30) : [];
  return <View style={styles.card}><Text style={styles.sectionTitle}>{title}</Text>{entries.length ? entries.map(([key, value]) => <View key={key} style={styles.detailLine}><Text style={styles.detailKey}>{FIELD_LABELS[key] || titleCase(key)}</Text><Text style={styles.detailText}>{displayValue(value)}</Text></View>) : <Text style={styles.empty}>No details were returned.</Text>}</View>;
}

export default function AccountantModuleScreen({ route, navigation }) {
  const module = MODULES[route.name] || MODULES.AccountantDashboard;
  const [period, setPeriod] = useState(() => ({ month: new Date().getMonth() + 1, year: new Date().getFullYear() }));
  const [payrollTab, setPayrollTab] = useState('staff');
  const [feeTab, setFeeTab] = useState('types');
  const [showAllFeeRows, setShowAllFeeRows] = useState(false);
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const load = useCallback(async () => {
    setState(current => ({ ...current, loading: true, error: '' }));
    try {
      const params = route.name === 'AccountantPayroll'
        ? { month: period.month, year: period.year, payrollMonth: period.month, payrollYear: period.year, ...(payrollTab === 'staff' ? { scope: 'staff' } : {}) }
        : undefined;
      const data = route.name === 'AccountantPayroll' ? await accountantApi.payroll(params, payrollTab) : await module[3]();
      setState({ loading: false, error: '', data });
    } catch (error) {
      setState(current => ({ ...current, loading: false, error: error.message || 'Could not load this screen.' }));
    }
  }, [module, route.name, period.month, period.year, payrollTab]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const errors = useMemo(() => get(state.data, 'errors') || {}, [state.data]);
  const payrollSummary = get(state.data, 'summary') || {};
  const payrollRows = rowsFrom(get(state.data, 'payslips'), rowKeys.payslips);

  return <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={state.loading} onRefresh={load} tintColor={colors.primary} />}>
    <View style={styles.pageHeader}><View style={styles.headerIcon}><Ionicons name={module[2]} size={23} color={colors.primary} /></View><View style={styles.headerCopy}><Text style={styles.eyebrow}>ACCOUNTANT PORTAL</Text><Text style={styles.heading}>{module[0]}</Text><Text style={styles.subtitle}>{module[1]}</Text></View></View>
    {state.loading && !state.data && <View style={styles.state}><ActivityIndicator color={colors.primary} size="large" /><Text style={styles.muted}>Loading your data…</Text></View>}
    {!!state.error && <View style={styles.error}><Ionicons name="cloud-offline-outline" size={22} color={colors.danger} /><Text style={styles.errorTitle}>Unable to load this screen</Text><Text style={styles.errorText}>{state.error}</Text><Pressable style={styles.retry} onPress={load}><Text style={styles.retryText}>Try again</Text></Pressable></View>}
    {route.name === 'AccountantDashboard' && state.data && <Dashboard data={state.data} navigation={navigation} />}
    {route.name === 'AccountantFees' && state.data && <FeeSections data={state.data} activeTab={feeTab} onTabChange={tab => { setFeeTab(tab); setShowAllFeeRows(false); }} showAll={showAllFeeRows} onToggleAll={() => setShowAllFeeRows(value => !value)} />}
    {route.name === 'AccountantPayments' && state.data && <DataSection title="All payments" subtitle="Fee payment records returned by the payment history service" rows={rowsFrom(state.data, rowKeys.payments)} empty="No payment records were returned." maxRows={Infinity} />}
    {route.name === 'AccountantPayroll' && <>
      <View style={styles.segment}><Pressable onPress={() => setPayrollTab('staff')} style={[styles.segmentButton, payrollTab === 'staff' && styles.segmentActive]}><Text style={[styles.segmentText, payrollTab === 'staff' && styles.segmentTextActive]}>Staff Payroll</Text></Pressable><Pressable onPress={() => setPayrollTab('me')} style={[styles.segmentButton, payrollTab === 'me' && styles.segmentActive]}><Text style={[styles.segmentText, payrollTab === 'me' && styles.segmentTextActive]}>My Payroll</Text></Pressable></View>
      <View style={styles.period}><Pressable accessibilityLabel="Previous month" style={styles.periodButton} onPress={() => setPeriod(p => p.month === 1 ? { month: 12, year: p.year - 1 } : { ...p, month: p.month - 1 })}><Ionicons name="chevron-back" size={18} color={colors.primary} /></Pressable><Text style={styles.periodText}>{new Date(period.year, period.month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</Text><Pressable accessibilityLabel="Next month" style={styles.periodButton} onPress={() => setPeriod(p => p.month === 12 ? { month: 1, year: p.year + 1 } : { ...p, month: p.month + 1 })}><Ionicons name="chevron-forward" size={18} color={colors.primary} /></Pressable></View>
      {state.data && <View style={styles.metricGrid}><Metric label={payrollTab === 'me' ? 'Net salary' : 'Total payroll'} value={get(payrollSummary, 'totalNetSalary', 'totalPayroll') == null ? '—' : money(get(payrollSummary, 'totalNetSalary', 'totalPayroll'))} icon="wallet-outline" /><Metric label="Payslips" value={payrollTab === 'me' ? payrollRows.length : get(payrollSummary, 'totalPayslips') ?? payrollRows.length} icon="document-text-outline" tone="blue" /><Metric label="Pending" value={get(payrollSummary, 'pendingPayslips') ?? '—'} icon="time-outline" tone="orange" /><Metric label="Paid" value={get(payrollSummary, 'paidPayslips') ?? '—'} icon="checkmark-circle-outline" tone="purple" /></View>}
      {Object.entries(errors).map(([key, message]) => <Notice key={key} text={`${titleCase(key)}: ${message}`} />)}
      {state.data && <DataSection title={payrollTab === 'me' ? 'My payslips' : 'Staff payroll records'} rows={payrollRows} empty="No payslips were returned for this month." />}
    </>}
    {route.name === 'AccountantAttendanceImpact' && state.data && <DataSection title="Monthly attendance" rows={rowsFrom(state.data, rowKeys.details)} empty="No attendance report rows were returned." />}
    {route.name === 'AccountantReimbursements' && state.data && <><View style={styles.metricGrid}><Metric label="Claims" value={get(state.data, 'totalClaims', 'claimCount') ?? rowsFrom(state.data, rowKeys.claims).length} icon="documents-outline" /><Metric label="Pending" value={get(state.data, 'pendingClaims') ?? '—'} icon="time-outline" tone="orange" /><Metric label="Approved" value={get(state.data, 'approvedClaims') ?? '—'} icon="checkmark-circle-outline" tone="blue" /><Metric label="Amount" value={get(state.data, 'totalAmount') == null ? '—' : money(get(state.data, 'totalAmount'))} icon="cash-outline" tone="purple" /></View><DataSection title="Claims" rows={rowsFrom(state.data, rowKeys.claims)} empty="No reimbursement claims were returned." /></>}
    {route.name === 'AccountantReports' && state.data && <><DetailCard title="Collection summary" data={state.data} /><DataSection title="Report details" rows={rowsFrom(state.data, ['details', 'rows', 'items', 'records'])} empty="No report detail rows were returned." /></>}
    {route.name === 'AccountantAttendance' && state.data && <DataSection title="Attendance history" rows={rowsFrom(state.data, rowKeys.history)} empty="No attendance entries were returned." />}
    {route.name === 'AccountantLeave' && state.data && <><DetailCard title="Staff profile" data={get(state.data, 'profile')} /><DataSection title="Leave categories" rows={rowsFrom(get(state.data, 'categories'), rowKeys.categories)} empty="No leave categories were returned." /><DataSection title="Leave requests" rows={rowsFrom(get(state.data, 'history'), rowKeys.history)} empty="No leave requests were returned." /></>}
    {route.name === 'AccountantHolidays' && state.data && <DataSection title="Campus holidays" rows={rowsFrom(state.data, rowKeys.holidays)} empty="No holidays were returned." />}
    {route.name === 'AccountantProfile' && state.data && <DetailCard title="Personal information" data={state.data} />}
    {route.name === 'AccountantSettings' && state.data && <DetailCard title="Payment gateway configuration" data={state.data} />}
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background }, content: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: 36 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md }, headerIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md }, headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 3 }, heading: { color: colors.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.5 }, subtitle: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, marginTop: 3 },
  state: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 10 }, muted: { color: colors.textMuted, fontSize: 13 }, error: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.danger, borderRadius: borderRadius.lg, padding: spacing.md, alignItems: 'flex-start', gap: 7, ...shadows.small }, errorTitle: { color: colors.danger, fontSize: 16, fontWeight: '800' }, errorText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 }, retry: { marginTop: 5, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingHorizontal: 16, paddingVertical: 10 }, retryText: { color: colors.white, fontWeight: '700' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }, metric: { width: '47%', minHeight: 112, backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadows.small }, metric_blue: { borderTopColor: colors.secondary, borderTopWidth: 3 }, metric_orange: { borderTopColor: colors.warning, borderTopWidth: 3 }, metric_purple: { borderTopColor: '#7C3AED', borderTopWidth: 3 }, metricIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: 7 }, metricLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' }, metricValue: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 4 }, metricAction: { color: colors.primary, fontSize: 10, fontWeight: '800', marginTop: 7 }, pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadows.small }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionActions: { flexDirection: 'row', alignItems: 'center', gap: 8 }, sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800', flex: 1 }, sectionSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 3, marginBottom: 8 }, count: { color: colors.primary, backgroundColor: colors.primaryLight, borderRadius: borderRadius.full, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3, fontSize: 11, fontWeight: '800' }, viewAll: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 4, paddingLeft: 3 }, viewAllText: { color: colors.primary, fontSize: 11, fontWeight: '800' }, empty: { color: colors.textMuted, fontSize: 13, lineHeight: 19, paddingVertical: spacing.md }, more: { color: colors.textMuted, fontSize: 12, paddingTop: spacing.sm }, moreButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 10, marginTop: 4, borderRadius: borderRadius.md, backgroundColor: colors.primaryLight }, moreButtonText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  record: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border, gap: 10 }, recordMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }, recordBody: { flex: 1, minWidth: 0 }, recordTitle: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 19 }, recordSubtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 4 }, recordDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 7 }, detailPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5, maxWidth: '100%' }, detailLabel: { color: colors.textMuted, fontSize: 10 }, detailValue: { color: colors.textSecondary, fontSize: 10, fontWeight: '600', flexShrink: 1 }, detailMoney: { color: colors.primary, fontSize: 10, fontWeight: '800' }, status: { overflow: 'hidden', borderRadius: borderRadius.full, paddingHorizontal: 8, paddingVertical: 4, fontSize: 10, fontWeight: '700', textTransform: 'capitalize', maxWidth: 82 }, statusGood: { color: colors.success, backgroundColor: colors.successLight }, statusPending: { color: colors.warning, backgroundColor: colors.warningLight }, statusNeutral: { color: colors.textSecondary, backgroundColor: colors.border },
  feeTabRail: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }, feeTabsScroller: { flex: 1, minWidth: 0 }, feeTabs: { alignItems: 'center', gap: 8, paddingBottom: 4, paddingRight: 8 }, feeTab: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white }, feeTabActive: { backgroundColor: colors.primary, borderColor: colors.primary }, feeTabLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' }, feeTabLabelActive: { color: colors.white }, feeTabCount: { minWidth: 19, textAlign: 'center', color: colors.primary, backgroundColor: colors.primaryLight, borderRadius: borderRadius.full, paddingHorizontal: 5, paddingVertical: 2, fontSize: 10, fontWeight: '800' }, feeTabCountActive: { color: colors.primary, backgroundColor: colors.white }, feeScrollHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1, minHeight: 38, paddingLeft: 6, paddingRight: 2, backgroundColor: colors.background }, feeScrollHintText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.warningLight, borderRadius: borderRadius.md, padding: spacing.sm, marginBottom: spacing.sm }, noticeText: { flex: 1, color: colors.textSecondary, fontSize: 12, lineHeight: 17 }, segment: { flexDirection: 'row', padding: 4, borderRadius: borderRadius.md, backgroundColor: colors.primaryLight, marginBottom: spacing.sm }, segmentButton: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, borderRadius: 9 }, segmentActive: { backgroundColor: colors.primary }, segmentText: { color: colors.primary, fontWeight: '700', fontSize: 12 }, segmentTextActive: { color: colors.white }, period: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: 5, marginBottom: spacing.md }, periodButton: { width: 38, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.primaryLight }, periodText: { color: colors.text, fontWeight: '800', fontSize: 14 }, detailLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }, detailKey: { flex: 1, color: colors.textMuted, fontSize: 12 }, detailText: { flex: 1, textAlign: 'right', color: colors.text, fontWeight: '600', fontSize: 12 },
});
