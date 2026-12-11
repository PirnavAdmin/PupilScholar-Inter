import React, { useCallback, useState } from 'react';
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
import wardenApi, { asArray } from '../services/wardenApi';
import { formatCurrencyInr, readVal, statusBadgeVariant } from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const REPORT_TYPES = [
  { key: 'occupancy', label: 'Occupancy' },
  { key: 'students', label: 'Residents' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'outpasses', label: 'Outpasses' },
  { key: 'transfers', label: 'Transfers' },
  { key: 'fees', label: 'Fee Configs' },
];

export default function WardenReportsScreen() {
  const [category, setCategory] = useState('occupancy');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReport = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      else setLoading(true);
      try {
        let res;
        if (category === 'occupancy') res = await wardenApi.getOccupancyReport();
        else if (category === 'students') res = await wardenApi.getStudentsReport();
        else if (category === 'attendance') res = await wardenApi.getAttendanceReport();
        else if (category === 'outpasses') res = await wardenApi.getOutpassReport();
        else if (category === 'transfers') res = await wardenApi.getTransferReport();
        else res = await wardenApi.getHostelFees();

        setRows(asArray(res?.data));
      } catch {
        setRows([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [category]
  );

  useFocusEffect(
    useCallback(() => {
      loadReport(false);
    }, [loadReport])
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadReport(true)}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.chipWrap}>
        {REPORT_TYPES.map((rt) => (
          <TouchableOpacity
            key={rt.key}
            style={[styles.chip, category === rt.key && styles.chipActive]}
            onPress={() => setCategory(rt.key)}
          >
            <Text style={[styles.chipText, category === rt.key && styles.chipTextActive]}>
              {rt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <Card>
          <Text style={styles.emptyText}>Loading report data...</Text>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No records returned for this report.</Text>
        </Card>
      ) : (
        rows.map((row, idx) => (
          <Card key={row.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>
                  {readVal(
                    row,
                    'blockName',
                    'studentName',
                    'roomTypeName',
                    'name'
                  )}
                </Text>
                {category === 'occupancy' ? (
                  <Text style={styles.subText}>
                    Beds: {readVal(row, 'occupiedBeds', 'occupied')} /{' '}
                    {readVal(row, 'totalBeds', 'capacity')} • Vacant:{' '}
                    {readVal(row, 'vacantBeds', 'available')}
                  </Text>
                ) : category === 'fees' ? (
                  <Text style={styles.subText}>
                    Monthly: {formatCurrencyInr(row.monthlyFee ?? row.amount ?? 0)} •{' '}
                    Caution: {formatCurrencyInr(row.cautionDeposit ?? 0)}
                  </Text>
                ) : (
                  <Text style={styles.subText}>
                    {readVal(row, 'admissionNo', 'roomNumber', 'outpassType', 'actionType')} •{' '}
                    {readVal(row, 'blockName', 'attendanceDate', 'reason')}
                  </Text>
                )}
              </View>
              {row.status ? (
                <Badge label={row.status} variant={statusBadgeVariant(row.status)} />
              ) : null}
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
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
  card: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
