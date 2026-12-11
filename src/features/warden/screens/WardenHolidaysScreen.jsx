import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import wardenApi, { asArray } from '../services/wardenApi';
import { formatDateShort, readVal, statusBadgeVariant } from '../utils/wardenHelpers';
import { colors, spacing, typography } from '../../../utils/theme';

export default function WardenHolidaysScreen() {
  const [holidays, setHolidays] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const res = await wardenApi.getHolidays();
      setHolidays(asArray(res.data));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return holidays.filter((h) => {
      if (!q) return true;
      return `${h?.holidayName || h?.name || ''} ${h?.description || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [holidays, search]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Input
        placeholder="Search holidays..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      {filtered.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No published holidays found.</Text>
        </Card>
      ) : (
        filtered.map((h, idx) => {
          const duty = h.myDuty || h.dutyAssignment || h.assignedDuty;
          const hostelStatus = readVal(h, 'hostelStatus', 'hostelOperationalStatus');
          return (
            <Card key={h.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(h, 'holidayName', 'name', 'title')}</Text>
                  <Text style={styles.subText}>
                    {formatDateShort(h.startDate || h.holidayDate || h.date)} •{' '}
                    {readVal(h, 'holidayType', 'type')}
                  </Text>
                </View>
                <Badge
                  label={hostelStatus === '--' ? readVal(h, 'collegeStatus', 'status') : `Hostel: ${hostelStatus}`}
                  variant={statusBadgeVariant(hostelStatus)}
                />
              </View>
              {h.hostelInstructions || h.instructions || h.description ? (
                <Text style={styles.subText}>
                  {h.hostelInstructions || h.instructions || h.description}
                </Text>
              ) : null}
              {duty ? (
                <Badge
                  label={`Duty: ${readVal(duty, 'shift', 'dutyShift', 'location')}`}
                  variant="info"
                />
              ) : null}
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
