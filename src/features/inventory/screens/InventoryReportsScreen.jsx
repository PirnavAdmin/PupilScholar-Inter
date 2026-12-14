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
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import inventoryApi from '../services/inventoryApi';
import { REPORT_TYPES } from '../utils/inventoryHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function InventoryReportsScreen() {
  const [reportType, setReportType] = useState(REPORT_TYPES[0]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setError('Date To must be on or after Date From.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await inventoryApi.getReport(reportType, dateFrom, dateTo);
      setColumns(res.columns || []);
      setRows(res.rows || []);
    } catch (err) {
      setRows([]);
      setError(err?.message || 'Unable to generate report.');
    } finally {
      setLoading(false);
    }
  }, [reportType, dateFrom, dateTo]);

  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [loadReport])
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={loadReport} colors={[colors.primary]} />
      }
    >
      <Text style={styles.label}>SELECT REPORT</Text>
      <View style={styles.chipWrap}>
        {REPORT_TYPES.map((rt) => (
          <TouchableOpacity
            key={rt}
            style={[styles.chip, reportType === rt && styles.chipActive]}
            onPress={() => setReportType(rt)}
          >
            <Text style={[styles.chipText, reportType === rt && styles.chipTextActive]}>
              {rt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Card style={styles.card}>
        <Input
          label="Date From (YYYY-MM-DD)"
          placeholder="Optional start date"
          value={dateFrom}
          onChangeText={setDateFrom}
        />
        <Input
          label="Date To (YYYY-MM-DD)"
          placeholder="Optional end date"
          value={dateTo}
          onChangeText={setDateTo}
        />
        <View style={styles.btnRow}>
          <Button
            title="Reset"
            size="sm"
            variant="outline"
            onPress={() => {
              setDateFrom('');
              setDateTo('');
            }}
            style={styles.flexOne}
          />
          <Button
            title="Run Report"
            size="sm"
            onPress={loadReport}
            style={styles.flexOne}
          />
        </View>
      </Card>

      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      ) : null}

      {rows.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>
            {loading ? 'Loading live server report...' : 'No records returned for selected filters.'}
          </Text>
        </Card>
      ) : (
        rows.map((row, idx) => (
          <Card key={idx} style={styles.card}>
            {(columns.length > 0 ? columns : Object.keys(row).map((k) => ({ key: k, label: k }))).map(
              (col, cIdx) => {
                const key = typeof col === 'string' ? col : col.key || col.Key;
                const label = typeof col === 'string' ? col : col.label || col.Label || key;
                const camelKey = key ? key.charAt(0).toLowerCase() + key.slice(1) : '';
                const val = row[key] ?? row[camelKey];
                return (
                  <View key={key || cIdx} style={styles.kvRow}>
                    <Text style={styles.kvKey}>{label}</Text>
                    <Text style={styles.kvVal}>{val != null && val !== '' ? String(val) : '--'}</Text>
                  </View>
                );
              }
            )}
          </Card>
        ))
      )}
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
  card: { padding: 14, gap: 6 },
  btnRow: { flexDirection: 'row', gap: 8 },
  flexOne: { flex: 1 },
  errorCard: { padding: 14, backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' },
  errorText: { ...typography.caption, color: colors.danger },
  emptyText: { ...typography.caption, color: colors.textMuted },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  kvKey: { ...typography.caption, color: colors.textMuted, flex: 1 },
  kvVal: { ...typography.body, fontSize: 13, fontWeight: '600', color: colors.text, flex: 1, textAlign: 'right' },
});
