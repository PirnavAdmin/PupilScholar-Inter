import React, { useState, useCallback, useMemo } from 'react';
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
  Share,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const fmtInr = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;

function monthLabel(slip) {
  if (!slip) return '--';
  if (slip.month) return slip.month;
  const m = Number(slip.payrollMonth || 1);
  const y = Number(slip.payrollYear || 2026);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
}

export default function FacultyPayslipsScreen() {
  const { profile } = useFaculty();
  const [payslips, setPayslips] = useState([]);
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [viewingSlip, setViewingSlip] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadPayslips = useCallback(async () => {
    try {
      const res = await facultyApi.getPayslips({ search: profile?.employeeId });
      let list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.items)
        ? res.data.items
        : [];
      if (list.length === 0) {
        const allRes = await facultyApi
          .getAllPayrollPayslips({
            staffId: profile?.staffId || profile?.id,
            search: profile?.employeeId,
          })
          .catch(() => null);
        const allList = Array.isArray(allRes?.data)
          ? allRes.data
          : Array.isArray(allRes?.data?.items)
          ? allRes.data.items
          : [];
        const empId = String(profile?.employeeId || '').toLowerCase();
        const stId = Number(profile?.staffId || profile?.id || 0);
        list = allList.filter(
          (p) =>
            (stId && Number(p.staffId) === stId) ||
            (empId && String(p.employeeId || '').toLowerCase() === empId)
        );
      }
      setPayslips(list);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load payslips.');
    }
  }, [profile?.employeeId, profile?.staffId, profile?.id]);

  const handleSharePayslip = async (slip) => {
    if (!slip) return;
    try {
      await Share.share({
        title: `Payslip - ${monthLabel(slip)}`,
        message: [
          `SALARY PAYSLIP (${monthLabel(slip)})`,
          `Employee: ${slip.staffName || profile?.fullName || '--'} (${slip.employeeId || profile?.employeeId || '--'})`,
          `Department: ${slip.departmentName || profile?.department || '--'}`,
          `Designation: ${slip.designation || profile?.designation || '--'}`,
          `Salary Structure: ${slip.structureName || '--'}`,
          `Gross Earnings: ${fmtInr(slip.grossSalary)}`,
          `Total Deductions: ${fmtInr(slip.totalDeductions)}`,
          `Net Pay: ${fmtInr(slip.netSalary)}`,
          `Status: ${slip.payslipStatus || 'Processed'}`,
        ].join('\n'),
      });
    } catch (err) {
      Alert.alert('Share Failed', err?.message || 'Could not share payslip summary.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPayslips();
    }, [loadPayslips])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPayslips();
    setRefreshing(false);
  };

  const years = useMemo(() => {
    return Array.from(new Set(payslips.map((p) => String(p.payrollYear)).filter(Boolean))).sort((a, b) => b.localeCompare(a));
  }, [payslips]);

  const filtered = useMemo(() => {
    if (selectedYear === 'ALL') return payslips;
    return payslips.filter((p) => String(p.payrollYear) === selectedYear);
  }, [payslips, selectedYear]);

  const current = filtered[0] || null;
  const past = filtered.slice(1);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.yearRow}>
          {['ALL', ...years].map((y) => {
            const active = selectedYear === y;
            return (
              <TouchableOpacity
                key={y}
                style={[styles.yearChip, active && styles.yearChipActive]}
                onPress={() => setSelectedYear(y)}
              >
                <Text style={[styles.yearText, active && styles.yearTextActive]}>{y === 'ALL' ? 'All Years' : y}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Card style={styles.heroCard} padding={spacing.md}>
          <View style={styles.heroHead}>
            <Text style={styles.heroTitle}>Latest Payslip</Text>
            <Badge text={current ? `${monthLabel(current)} • ${current.payslipStatus || 'Processed'}` : 'No Record'} variant="info" />
          </View>

          {current ? (
            <Text style={styles.metaLine}>
              {[current.departmentName || profile?.department, current.designation || profile?.designation, current.structureName]
                .filter(Boolean)
                .join(' • ')}
            </Text>
          ) : null}

          <View style={styles.salaryGrid}>
            <View style={styles.salaryBox}>
              <Text style={styles.salaryLbl}>Gross</Text>
              <Text style={styles.salaryVal}>{fmtInr(current?.grossSalary)}</Text>
            </View>
            <View style={styles.salaryBox}>
              <Text style={styles.salaryLbl}>Deductions</Text>
              <Text style={[styles.salaryVal, { color: colors.danger }]}>{fmtInr(current?.totalDeductions)}</Text>
            </View>
            <View style={styles.salaryBox}>
              <Text style={styles.salaryLbl}>Net Pay</Text>
              <Text style={[styles.salaryVal, { color: colors.success }]}>{fmtInr(current?.netSalary)}</Text>
            </View>
          </View>

          {current && (
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              <Button title="View Breakdown" variant="primary" style={{ flex: 1 }} onPress={() => setViewingSlip(current)} />
              <Button title="Share Slip" variant="outline" style={{ flex: 1 }} onPress={() => handleSharePayslip(current)} />
            </View>
          )}
        </Card>

        <Text style={styles.sectionTitle}>Past Payslips ({past.length})</Text>
        {past.map((p) => (
          <Card key={p.payslipId} style={styles.pastCard} padding={spacing.md} onPress={() => setViewingSlip(p)}>
            <View style={styles.pastRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pastMonth}>{monthLabel(p)}</Text>
                <Text style={styles.pastNet}>Net Pay: {fmtInr(p.netSalary)}</Text>
              </View>
              <Badge text={p.payslipStatus || 'Processed'} variant="success" />
            </View>
          </Card>
        ))}
      </ScrollView>

      <Modal visible={Boolean(viewingSlip)} transparent animationType="slide" onRequestClose={() => setViewingSlip(null)}>
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Payslip — {monthLabel(viewingSlip)}</Text>
                <Text style={styles.modalSub}>
                  {viewingSlip?.staffName} • {viewingSlip?.employeeId} • {viewingSlip?.departmentName || '--'}
                </Text>
                <Text style={styles.modalSub}>
                  {viewingSlip?.designation || '--'} • Structure: {viewingSlip?.structureName || '--'} ({viewingSlip?.payslipStatus || 'Processed'})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setViewingSlip(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={[styles.groupTitle, { color: colors.success }]}>EARNINGS</Text>
              <Card variant="outlined" padding={spacing.md} style={{ marginBottom: spacing.md }}>
                <SlipRow label="Basic Pay" val={fmtInr(viewingSlip?.basicPay)} />
                <SlipRow label="HRA" val={fmtInr(viewingSlip?.hra)} />
                <SlipRow label="Dearness Allowance (DA)" val={fmtInr(viewingSlip?.da)} />
                <SlipRow label="Conveyance" val={fmtInr(viewingSlip?.conveyanceAllowance)} />
                <SlipRow label="Medical Allowance" val={fmtInr(viewingSlip?.medicalAllowance)} />
                <SlipRow label="Other Allowance" val={fmtInr(viewingSlip?.otherAllowance)} />
                <SlipRow label="Gross Earnings" val={fmtInr(viewingSlip?.grossSalary)} bold />
              </Card>

              <Text style={[styles.groupTitle, { color: colors.danger }]}>DEDUCTIONS</Text>
              <Card variant="outlined" padding={spacing.md} style={{ marginBottom: spacing.md }}>
                <SlipRow label="Provident Fund (PF)" val={fmtInr(viewingSlip?.pf)} />
                <SlipRow label="Professional Tax (PT)" val={fmtInr(viewingSlip?.professionalTax)} />
                <SlipRow label="TDS (Income Tax)" val={fmtInr(viewingSlip?.tds)} />
                <SlipRow label="ESI" val={fmtInr(viewingSlip?.esi)} />
                <SlipRow label="Other / Insurance" val={fmtInr(viewingSlip?.insuranceOtherDeduction)} />
                {(Number(viewingSlip?.lopDeduction || 0) > 0 || Number(viewingSlip?.lopDays || 0) > 0) && (
                  <SlipRow label={`LOP (${viewingSlip?.lopDays || 0}d)`} val={fmtInr(viewingSlip?.lopDeduction)} />
                )}
                <SlipRow label="Total Deductions" val={fmtInr(viewingSlip?.totalDeductions)} bold />
              </Card>

              <Card style={styles.netBanner} padding={spacing.md}>
                <Text style={styles.netLabel}>NET SALARY PAYABLE</Text>
                <Text style={styles.netValue}>{fmtInr(viewingSlip?.netSalary)}</Text>
              </Card>

              <Button
                title="Share Payslip Summary"
                variant="outline"
                style={{ marginTop: spacing.md }}
                onPress={() => handleSharePayslip(viewingSlip)}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

function SlipRow({ label, val, bold }) {
  return (
    <View style={styles.slipRow}>
      <Text style={[styles.slipLabel, bold && styles.boldText]}>{label}</Text>
      <Text style={[styles.slipVal, bold && styles.boldText]}>{val}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  yearRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: spacing.md },
  yearChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 3, borderRadius: borderRadius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  yearChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  yearText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  metaLine: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.sm },
  yearTextActive: { color: colors.white },
  heroCard: { marginBottom: spacing.md },
  heroHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  heroTitle: { ...typography.title, fontSize: 17 },
  salaryGrid: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  salaryBox: { flex: 1, backgroundColor: colors.surface, padding: spacing.sm, borderRadius: borderRadius.sm, alignItems: 'center' },
  salaryLbl: { ...typography.caption },
  salaryVal: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2 },
  sectionTitle: { ...typography.title, fontSize: 16, marginBottom: spacing.xs },
  pastCard: { marginBottom: spacing.xs + 2 },
  pastRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pastMonth: { fontSize: 15, fontWeight: '700', color: colors.text },
  pastNet: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  modalHead: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalSub: { ...typography.caption, color: colors.textSecondary },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  groupTitle: { fontSize: 12, fontWeight: '800', marginBottom: spacing.xs },
  slipRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  slipLabel: { fontSize: 13, color: colors.textSecondary },
  slipVal: { fontSize: 13, color: colors.text, fontWeight: '600' },
  boldText: { fontWeight: '800', color: colors.text },
  netBanner: { backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  netLabel: { fontSize: 13, fontWeight: '800', color: colors.white },
  netValue: { fontSize: 18, fontWeight: '800', color: colors.white },
});
