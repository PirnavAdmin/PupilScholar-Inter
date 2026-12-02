import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Modal,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function NonTeachingPayslipsScreen() {
  const [slips, setSlips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeSlip, setActiveSlip] = useState(null);

  const loadSlips = useCallback(async () => {
    try {
      const res = await nonTeachingApi.getPayslips();
      setSlips(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      console.warn('Payslips load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSlips();
    }, [loadSlips])
  );

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadSlips();
            }}
          />
        }
      >
        <Text style={styles.sectionTitle}>Monthly Payslips ({slips.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading salary slips...</Text>
          </Card>
        ) : slips.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No disbursed payslips found.</Text>
          </Card>
        ) : (
          slips.map((slip) => (
            <Card key={slip.payslipId} style={styles.card} onPress={() => setActiveSlip(slip)}>
              <View style={styles.topRow}>
                <View>
                  <Text style={styles.periodText}>
                    {MONTHS[slip.payrollMonth] || slip.payrollMonth} {slip.payrollYear}
                  </Text>
                  <Text style={styles.subText}>{slip.structureName || 'Non-Teaching Payroll'}</Text>
                </View>
                <Badge text={slip.payslipStatus || 'Disbursed'} variant="success" />
              </View>

              <View style={styles.amountsRow}>
                <View style={styles.amtCol}>
                  <Text style={styles.amtLabel}>Gross</Text>
                  <Text style={styles.amtVal}>{formatCurrency(slip.grossSalary)}</Text>
                </View>
                <View style={styles.amtCol}>
                  <Text style={styles.amtLabel}>Deductions</Text>
                  <Text style={[styles.amtVal, { color: colors.danger }]}>-{formatCurrency(slip.totalDeductions)}</Text>
                </View>
                <View style={styles.amtCol}>
                  <Text style={styles.amtLabel}>Net Pay</Text>
                  <Text style={[styles.amtVal, { color: colors.success }]}>{formatCurrency(slip.netSalary)}</Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={Boolean(activeSlip)} transparent animationType="slide" onRequestClose={() => setActiveSlip(null)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                Payslip • {activeSlip ? `${MONTHS[activeSlip.payrollMonth] || ''} ${activeSlip.payrollYear}` : ''}
              </Text>
              <TouchableOpacity onPress={() => setActiveSlip(null)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {activeSlip ? (
              <ScrollView contentContainerStyle={{ padding: spacing.md }}>
                <Text style={styles.detailSub}>{activeSlip.staffName} • {activeSlip.employeeId}</Text>
                <Text style={styles.groupHead}>Earnings</Text>
                {[
                  ['Basic Pay', activeSlip.basicPay],
                  ['HRA', activeSlip.hra],
                  ['Dearness Allowance (DA)', activeSlip.da],
                  ['Conveyance Allowance', activeSlip.conveyanceAllowance],
                  ['Medical Allowance', activeSlip.medicalAllowance],
                  ['Other Allowances', activeSlip.otherAllowance],
                ].map(([label, val]) => (
                  <View key={label} style={styles.lineRow}>
                    <Text style={styles.lineLabel}>{label}</Text>
                    <Text style={styles.lineVal}>{formatCurrency(val)}</Text>
                  </View>
                ))}

                <Text style={[styles.groupHead, { marginTop: spacing.md }]}>Deductions</Text>
                {[
                  ['Provident Fund (PF)', activeSlip.pf],
                  ['Professional Tax', activeSlip.professionalTax],
                  ['TDS', activeSlip.tds],
                  ['ESI', activeSlip.esi],
                  ['Insurance / Other', activeSlip.insuranceOtherDeduction],
                  [`LOP (${activeSlip.lopDays || 0} days)`, activeSlip.lopDeduction],
                ].map(([label, val]) => (
                  <View key={label} style={styles.lineRow}>
                    <Text style={styles.lineLabel}>{label}</Text>
                    <Text style={[styles.lineVal, { color: colors.danger }]}>-{formatCurrency(val)}</Text>
                  </View>
                ))}

                <View style={styles.netBox}>
                  <Text style={styles.netLabel}>Net Credited Salary</Text>
                  <Text style={styles.netVal}>{formatCurrency(activeSlip.netSalary)}</Text>
                </View>
              </ScrollView>
            ) : null}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  card: { marginBottom: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  periodText: { ...typography.title, fontSize: 17, color: colors.text },
  subText: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  amountsRow: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.sm },
  amtCol: { flex: 1, alignItems: 'center' },
  amtLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
  amtVal: { ...typography.body, fontWeight: '800', color: colors.text, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetTitle: { ...typography.title, color: colors.text },
  detailSub: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  groupHead: { ...typography.subtitle, fontSize: 14, color: colors.primary, marginBottom: 6 },
  lineRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  lineLabel: { ...typography.caption, color: colors.textSecondary },
  lineVal: { ...typography.body, fontWeight: '700', color: colors.text },
  netBox: { marginTop: spacing.md, backgroundColor: colors.successLight, padding: spacing.md, borderRadius: borderRadius.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  netLabel: { ...typography.subtitle, color: colors.text },
  netVal: { fontSize: 20, fontWeight: '800', color: colors.success },
});
