import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { principalApi, PRINCIPAL_TEAL } from '../services/principalApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function PrincipalAttendanceScreen() {
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await principalApi.getDashboard();
      setData(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load attendance overview.');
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

  const stu = data?.studentAttendance || {};
  const stf = data?.staffAttendance || {};
  const classes = data?.classOverview || [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Card style={styles.card} padding={spacing.lg}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.label}>Student Attendance Today</Text>
            <Text style={styles.bigPct}>{stu.percentage ?? 0}%</Text>
          </View>
          <Badge text={`${stu.present ?? 0} / ${stu.total ?? 0}`} variant="success" />
        </View>
        <Text style={styles.meta}>
          Absent: {stu.absent ?? 0} • Half Day / Late: {stu.leave ?? 0}
        </Text>
      </Card>

      <Card style={styles.card} padding={spacing.lg}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.label}>Staff Attendance Today</Text>
            <Text style={styles.bigPct}>{stf.percentage ?? 0}%</Text>
          </View>
          <Badge text={`${stf.present ?? 0} / ${stf.total ?? 0}`} variant="info" />
        </View>
        <Text style={styles.meta}>
          Absent: {stf.absent ?? 0} • Late: {stf.late ?? 0} • On Leave: {stf.leave ?? 0}
        </Text>
      </Card>

      <Text style={styles.sectionTitle}>Class-wise Attendance Breakdown</Text>
      {classes.map((c) => (
        <Card key={c.className} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.classTitle}>{c.className}</Text>
              <Text style={styles.meta}>
                Present: {c.present} • Absent: {c.absent} • Total: {c.students}
              </Text>
            </View>
            <Badge text={`${c.rate}%`} variant="success" />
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    ...typography.subtitle,
  },
  bigPct: {
    fontSize: 30,
    fontWeight: '800',
    color: PRINCIPAL_TEAL,
    marginVertical: 4,
  },
  meta: {
    ...typography.caption,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  listCard: {
    marginBottom: spacing.xs + 2,
  },
  classTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
});
