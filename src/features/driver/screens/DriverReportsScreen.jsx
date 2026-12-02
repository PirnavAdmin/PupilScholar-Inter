import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const FILTERS = ['All', 'Completed', 'Delayed'];

export default function DriverReportsScreen() {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = useCallback(async () => {
    try {
      const res = await driverApi.getTripReports();
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load trip reports.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const filteredLogs = useMemo(() => {
    if (filter === 'All') return logs;
    return logs.filter(
      (item) => String(item.status || '').toLowerCase() === filter.toLowerCase()
    );
  }, [logs, filter]);

  const totalKm = logs.reduce((sum, l) => sum + (Number(l.distanceKm) || 0), 0);

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredLogs}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View>
            <Card style={styles.summaryCard} padding={spacing.md}>
              <View style={styles.summaryRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{logs.length}</Text>
                  <Text style={styles.statLabel}>Logged Trips</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statVal}>{totalKm.toFixed(1)} km</Text>
                  <Text style={styles.statLabel}>Total Distance</Text>
                </View>
              </View>
            </Card>

            <View style={styles.filterRow}>
              {FILTERS.map((f) => (
                <TouchableOpacity
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[styles.filterChip, filter === f && styles.filterActive]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      filter === f && styles.filterTextActive,
                    ]}
                  >
                    {f}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Card style={styles.logCard} padding={spacing.md}>
            <View style={styles.topRow}>
              <Text style={styles.tripTitle}>{item.tripName}</Text>
              <Badge
                text={item.status}
                variant={item.status === 'Completed' ? 'success' : 'warning'}
              />
            </View>
            <Text style={styles.meta}>
              {item.date} • {item.routeName}
            </Text>
            <Text style={styles.meta}>
              Students Picked: {item.studentsPicked} • {item.distanceKm} km ({item.duration})
            </Text>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  summaryCard: {
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  statLabel: {
    ...typography.caption,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  filterActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.white,
  },
  logCard: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  tripTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
});
