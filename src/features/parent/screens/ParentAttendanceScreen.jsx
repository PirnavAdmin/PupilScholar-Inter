import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentAttendanceScreen() {
  const { activeChild, activeChildId } = useParent();
  const [overview, setOverview] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [logs, setLogs] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeChildId) return;
    try {
      const [ovRes, subRes, logRes] = await Promise.all([
        parentApi.getAttendanceOverview(activeChildId),
        parentApi.getAttendanceSubjects(activeChildId),
        parentApi.getDailyAttendanceLogs(activeChildId),
      ]);
      setOverview(ovRes.data);
      setSubjects(Array.isArray(subRes.data) ? subRes.data : []);
      setLogs(Array.isArray(logRes.data) ? logRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load attendance register.');
    }
  }, [activeChildId]);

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

  const pct = overview?.overallPercentage ?? activeChild?.attendanceRate ?? 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.heroCard} padding={spacing.lg}>
        <Text style={styles.childLabel}>
          {activeChild?.name || 'Student'} • {activeChild?.department || 'MPC'}
        </Text>
        <View style={styles.pctRow}>
          <Text style={styles.pctText}>{pct}%</Text>
          <Badge
            text={overview?.status || 'Excellent'}
            variant={pct >= 85 ? 'success' : 'warning'}
          />
        </View>
        <Text style={styles.metaText}>
          {overview?.attendedClasses || 0} / {overview?.totalClasses || 0} Classes Attended
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Subject-wise Attendance</Text>
      {subjects.map((item, idx) => (
        <Card key={idx} style={styles.card} padding={spacing.md}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.subjectName}>{item.subjectName}</Text>
              <Text style={styles.subMeta}>
                {item.attended} / {item.total} sessions
              </Text>
            </View>
            <Badge
              text={`${item.percentage}%`}
              variant={Number(item.percentage) >= 85 ? 'success' : 'warning'}
            />
          </View>
        </Card>
      ))}

      <Text style={styles.sectionTitle}>Recent Daily Logs</Text>
      {logs.map((log, idx) => (
        <Card key={log.id || idx} style={styles.card} padding={spacing.md}>
          <View style={styles.row}>
            <View>
              <Text style={styles.subjectName}>{log.date}</Text>
              <Text style={styles.subMeta}>
                In: {log.checkIn} • Out: {log.checkOut}
              </Text>
            </View>
            <Badge
              text={log.status}
              variant={log.status === 'Present' ? 'success' : 'danger'}
            />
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
  heroCard: {
    marginBottom: spacing.md,
  },
  childLabel: {
    ...typography.subtitle,
  },
  pctRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  pctText: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.primary,
  },
  metaText: {
    ...typography.caption,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  card: {
    marginBottom: spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  subMeta: {
    ...typography.caption,
    marginTop: 2,
  },
});
