import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const REPORT_TYPES = [
  { key: 'dashboard', label: 'Overview' },
  { key: 'trips', label: 'Trips' },
  { key: 'vehicles', label: 'Vehicles' },
  { key: 'drivers', label: 'Drivers' },
  { key: 'routes', label: 'Routes' },
  { key: 'students', label: 'Students' },
  { key: 'pickup-wise', label: 'Pickup-wise' },
  { key: 'seat-occupancy', label: 'Seat Occupancy' },
  { key: 'maintenance', label: 'Maintenance' },
  { key: 'monthly-cost', label: 'Monthly Cost' },
];

export default function TransportReportsScreen() {
  const [selectedReport, setSelectedReport] = useState('dashboard');
  const [reportData, setReportData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadReport = useCallback(async (type = selectedReport) => {
    try {
      const res = await transportManagerApi.getReport(type);
      setReportData(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load report.');
    }
  }, [selectedReport]);

  useFocusEffect(
    useCallback(() => {
      loadReport(selectedReport);
    }, [loadReport, selectedReport])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReport(selectedReport);
    setRefreshing(false);
  };

  const rows = reportData?.rows || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
      >
        {REPORT_TYPES.map((item) => (
          <TouchableOpacity
            key={item.key}
            onPress={() => setSelectedReport(item.key)}
            style={[
              styles.chip,
              selectedReport === item.key && styles.chipActive,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                selectedReport === item.key && styles.chipTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Card style={styles.heroCard} padding={spacing.lg}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroTitle}>{reportData?.title || 'Transport Report'}</Text>
          <Badge text="Live" variant="success" />
        </View>
        <Text style={styles.metricValue}>{reportData?.metric || '--'}</Text>
        <Text style={styles.heroSubtitle}>{reportData?.subtitle || ''}</Text>
      </Card>

      <Text style={styles.sectionTitle}>Breakdown</Text>
      {rows.map((row, idx) => (
        <Card key={idx} style={styles.rowCard} padding={spacing.md}>
          <View style={styles.rowLine}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={styles.rowValue}>{row.value}</Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  chipsScroll: {
    marginBottom: spacing.md,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  heroCard: {
    marginBottom: spacing.md,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTitle: {
    ...typography.title,
    fontSize: 16,
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primary,
    marginVertical: spacing.xs,
  },
  heroSubtitle: {
    ...typography.caption,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  rowCard: {
    marginBottom: spacing.xs + 2,
  },
  rowLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    flex: 1,
    marginRight: spacing.sm,
  },
  rowValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
});
