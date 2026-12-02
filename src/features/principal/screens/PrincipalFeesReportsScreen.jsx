import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { principalApi, PRINCIPAL_TEAL } from '../services/principalApi';
import { colors, spacing, typography } from '../../../utils/theme';

function formatInr(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function PrincipalFeesReportsScreen() {
  const [fees, setFees] = useState(null);
  const [reports, setReports] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [feeRes, repRes] = await Promise.all([
        principalApi.getFeesSummary(),
        principalApi.getReportsOverview(),
      ]);
      setFees(feeRes.data);
      setReports(Array.isArray(repRes.data) ? repRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load fees & reports.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.feeHero} padding={spacing.lg}>
        <View style={styles.rowBetween}>
          <Text style={styles.feeLabel}>Total Fee Collected</Text>
          <Badge text={`${fees?.collectionRate ?? 0}% Rate`} variant="success" />
        </View>
        <Text style={styles.feeBig}>{formatInr(fees?.collected)}</Text>
        <Text style={styles.feePending}>
          Pending Outstanding: {formatInr(fees?.pending)}
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Executive Reports Overview</Text>
      {reports.map((rep, idx) => (
        <Card key={rep.id || idx} style={styles.repCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.repTitle}>{rep.title}</Text>
              <Text style={styles.repMeta}>{rep.meta}</Text>
            </View>
            <Text style={styles.repMetric}>{rep.metric}</Text>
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
  feeHero: {
    marginBottom: spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeLabel: {
    ...typography.subtitle,
  },
  feeBig: {
    fontSize: 30,
    fontWeight: '800',
    color: PRINCIPAL_TEAL,
    marginVertical: spacing.xs,
  },
  feePending: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '600',
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  repCard: {
    marginBottom: spacing.xs + 2,
  },
  repTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  repMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  repMetric: {
    fontSize: 18,
    fontWeight: '800',
    color: PRINCIPAL_TEAL,
  },
});
