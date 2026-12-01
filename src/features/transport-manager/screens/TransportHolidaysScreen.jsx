import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function TransportHolidaysScreen() {
  const [holidays, setHolidays] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadHolidays = useCallback(async () => {
    try {
      const res = await transportManagerApi.getHolidays();
      const raw = Array.isArray(res.data) ? res.data : [];
      const filtered = raw.filter((h) => {
        const start = String(h.startDate || h.holidayDate || '').slice(0, 10);
        const end = String(h.endDate || start).slice(0, 10);
        if (start && (!end || start === end)) {
          const d = new Date(`${start}T00:00:00`);
          if (!Number.isNaN(d.getTime()) && d.getDay() === 0) return false;
        }
        return true;
      });
      setHolidays(filtered);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load holidays.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHolidays();
    }, [loadHolidays])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHolidays();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={holidays}
        keyExtractor={(item, idx) => String(item.id || item.holidayId || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Upcoming Holidays ({holidays.length})</Text>
        }
        renderItem={({ item }) => {
          const start = item.startDate || item.holidayDate || '';
          const end = item.endDate || start;
          const dateRange = end && end !== start ? `${start} → ${end}` : start;
          return (
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.title}>{item.title || item.holidayName}</Text>
                <Badge
                  text={item.daysLeft ? `In ${item.daysLeft} Days` : item.category || 'Holiday'}
                  variant="info"
                />
              </View>
              <Text style={styles.meta}>
                {dateRange} • {item.category || 'Campus Holiday'}
              </Text>
            </Card>
          );
        }}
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
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  card: {
    marginBottom: spacing.xs + 2,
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
    flex: 1,
    marginRight: spacing.sm,
  },
  meta: {
    ...typography.caption,
  },
});
