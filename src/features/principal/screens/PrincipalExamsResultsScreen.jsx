import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { principalApi, PRINCIPAL_TEAL } from '../services/principalApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function PrincipalExamsResultsScreen() {
  const [exams, setExams] = useState([]);
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [exRes, stRes] = await Promise.all([
        principalApi.getExaminations(),
        principalApi.getResultStatistics(),
      ]);
      setExams(Array.isArray(exRes.data) ? exRes.data : []);
      setStats(stRes.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load exams & statistics.');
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

  const streams = stats?.streams || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.card} padding={spacing.lg}>
        <Text style={styles.label}>Overall Published Pass Rate</Text>
        <Text style={styles.bigVal}>{stats?.passPercentage ?? 0}%</Text>

        {streams.map((st) => (
          <View key={st.label} style={styles.streamRow}>
            <Text style={styles.streamName}>{st.label}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${st.current}%` }]} />
            </View>
            <Text style={styles.streamPct}>{st.current}%</Text>
          </View>
        ))}
      </Card>

      <Text style={styles.sectionTitle}>Upcoming Examinations ({exams.length})</Text>
      {exams.map((ex, idx) => (
        <Card key={ex.id || idx} style={styles.listCard} padding={spacing.md}>
          <View style={styles.topRow}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.title}>{ex.subject || ex.name}</Text>
              <Text style={styles.meta}>
                {ex.classes || ex.group || 'Intermediate'} • {ex.room || 'Hall A'}
              </Text>
              <Text style={styles.dateText}>
                {ex.date || ex.startDate} • {ex.time || '09:30 AM'}
              </Text>
            </View>
            <Badge text={`${ex.students ?? '--'} Students`} variant="info" />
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
  card: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.subtitle,
  },
  bigVal: {
    fontSize: 30,
    fontWeight: '800',
    color: PRINCIPAL_TEAL,
    marginVertical: spacing.xs,
  },
  streamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 6,
  },
  streamName: {
    width: 48,
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  track: {
    flex: 1,
    height: 7,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: PRINCIPAL_TEAL,
  },
  streamPct: {
    width: 44,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    color: PRINCIPAL_TEAL,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  listCard: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: PRINCIPAL_TEAL,
    marginTop: 2,
  },
});
