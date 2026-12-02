import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { examCellApi } from '../services/examCellApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ExamCellHolidaysReportsScreen() {
  const [segment, setSegment] = useState('REPORTS'); // 'REPORTS' | 'HOLIDAYS'
  const [reports, setReports] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [repRes, holRes] = await Promise.all([
        examCellApi.getReports(),
        examCellApi.getHolidays(),
      ]);
      setReports(Array.isArray(repRes.data) ? repRes.data : []);
      setHolidays(Array.isArray(holRes.data) ? holRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load reports & holidays.');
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
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {[
            { key: 'REPORTS', label: 'Exam Reports' },
            { key: 'HOLIDAYS', label: 'Holiday Management' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSegment(tab.key)}
              style={[styles.segmentBtn, segment === tab.key && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  segment === tab.key && styles.segmentTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {segment === 'REPORTS'
          ? reports.map((r, idx) => (
              <Card key={r.id || idx} style={styles.card} padding={spacing.md}>
                <Text style={styles.title}>{r.title}</Text>
                <Text style={styles.metric}>{r.metric}</Text>
                <Text style={styles.meta}>{r.subtitle}</Text>
              </Card>
            ))
          : holidays.map((h, idx) => (
              <Card key={h.id || idx} style={styles.card} padding={spacing.md}>
                <View style={styles.topRow}>
                  <Text style={styles.title}>{h.title || h.holidayName}</Text>
                  <Badge text={h.category || 'Holiday'} variant="info" />
                </View>
                <Text style={styles.meta}>
                  {h.startDate}
                  {h.endDate ? ` → ${h.endDate}` : ''}
                </Text>
              </Card>
            ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerPanel: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  metric: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    marginVertical: 4,
  },
  meta: {
    ...typography.caption,
  },
});
