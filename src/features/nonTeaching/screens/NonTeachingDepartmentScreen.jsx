import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNonTeaching } from '../context/NonTeachingContext';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Badge from '../../../components/Badge';
import MetricGridCard from '../components/MetricGridCard';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const DEPT_OPTIONS = [
  { label: 'Administration & Office', value: 'ADMINISTRATION', subtitle: 'Visitors, couriers & files' },
  { label: 'Transport & Fleet', value: 'TRANSPORT', subtitle: 'Buses, fuel slips & garage' },
  { label: 'Security & Vigilance', value: 'SECURITY', subtitle: 'Gates, passes & CCTV' },
  { label: 'Maintenance & Facilities', value: 'MAINTENANCE', subtitle: 'Electrical, plumbing & estate' },
];

const STATUS_FILTERS = ['ALL', 'Completed', 'In Progress'];

function resolveDefaultDept(deptStr) {
  const raw = String(deptStr || '').toUpperCase();
  if (raw.includes('TRANS')) return 'TRANSPORT';
  if (raw.includes('SEC')) return 'SECURITY';
  if (raw.includes('MAINT') || raw.includes('FACIL') || raw.includes('CLEAN')) return 'MAINTENANCE';
  return 'ADMINISTRATION';
}

function deptIcon(code) {
  if (code === 'TRANSPORT') return 'bus-outline';
  if (code === 'SECURITY') return 'shield-checkmark-outline';
  if (code === 'MAINTENANCE') return 'construct-outline';
  return 'business-outline';
}

export default function NonTeachingDepartmentScreen() {
  const { profile } = useNonTeaching();
  const [activeDept, setActiveDept] = useState(() => resolveDefaultDept(profile?.department));
  const [deptData, setDeptData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptSheetOpen, setDeptSheetOpen] = useState(false);

  const loadDept = useCallback(async () => {
    try {
      const res = await nonTeachingApi.getDepartmentPortalData(activeDept);
      setDeptData(res?.data || null);
    } catch (err) {
      console.warn('Department portal load error:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeDept]);

  useEffect(() => {
    loadDept();
  }, [loadDept]);

  const filteredRecords = useMemo(() => {
    const recs = Array.isArray(deptData?.records) ? deptData.records : [];
    const q = searchQuery.trim().toLowerCase();
    return recs.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.id || ''} ${r.title || ''} ${r.party || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deptData, statusFilter, searchQuery]);

  const activeLabel = DEPT_OPTIONS.find((d) => d.value === activeDept)?.label || activeDept;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDept();
            }}
          />
        }
      >
        {/* Department Switcher */}
        <Card style={styles.headerCard}>
          <TouchableOpacity style={styles.deptSelector} onPress={() => setDeptSheetOpen(true)}>
            <View style={styles.deptIconBox}>
              <Ionicons name={deptIcon(activeDept)} size={22} color={colors.white} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.deptLabel}>Active Department Portal</Text>
              <Text style={styles.deptName}>{deptData?.name || activeLabel}</Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={colors.primary} />
          </TouchableOpacity>
          {deptData?.description ? (
            <Text style={styles.deptDesc}>{deptData.description}</Text>
          ) : null}
        </Card>

        {/* Department Metrics Grid */}
        <View style={styles.kpiGrid}>
          {(deptData?.metrics || []).map((m, idx) => (
            <View key={idx} style={styles.kpiCell}>
              <MetricGridCard
                title={m.label}
                value={m.val}
                subtitle={m.sub}
                icon={deptIcon(activeDept)}
                color={idx % 2 === 0 ? colors.primary : colors.secondary}
              />
            </View>
          ))}
        </View>

        {/* Register Filters */}
        <Card style={styles.filterCard}>
          <Input
            label="Search Operational Register"
            placeholder="Entry ID, item, or party..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            icon="search-outline"
            style={{ marginBottom: spacing.sm }}
          />
          <View style={styles.chipWrap}>
            {STATUS_FILTERS.map((st) => {
              const active = statusFilter === st;
              return (
                <TouchableOpacity
                  key={st}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setStatusFilter(st)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {st === 'ALL' ? 'All Statuses' : st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Daily Operational Register ({filteredRecords.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading department logs...</Text>
          </Card>
        ) : filteredRecords.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No operational entries match these filters.</Text>
          </Card>
        ) : (
          filteredRecords.map((row) => (
            <Card key={row.id} style={styles.logCard}>
              <View style={styles.logTop}>
                <Badge text={row.id} variant="info" />
                <Badge
                  text={row.status}
                  variant={row.status === 'Completed' ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.logTitle}>{row.title}</Text>
              <View style={styles.logMetaRow}>
                <Text style={styles.logMeta}>Party: {row.party}</Text>
                <Text style={styles.logMeta}>Time: {row.time}</Text>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <OptionSheetModal
        visible={deptSheetOpen}
        title="Select Department Module"
        options={DEPT_OPTIONS}
        selectedValue={activeDept}
        onSelect={(item) => {
          setActiveDept(item.value);
          setStatusFilter('ALL');
          setSearchQuery('');
        }}
        onClose={() => setDeptSheetOpen(false)}
        searchable={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  headerCard: { marginBottom: spacing.md },
  deptSelector: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  deptIconBox: {
    width: 42,
    height: 42,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deptLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
  deptName: { ...typography.subtitle, fontSize: 15, color: colors.text },
  deptDesc: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.sm, lineHeight: 18 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs, marginBottom: spacing.xs },
  kpiCell: { width: '50%', paddingHorizontal: spacing.xs, marginBottom: spacing.sm },
  filterCard: { marginBottom: spacing.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm + 4, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  logCard: { marginBottom: spacing.sm },
  logTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  logTitle: { ...typography.body, fontWeight: '700', color: colors.text, marginBottom: 4 },
  logMetaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  logMeta: { ...typography.caption, color: colors.textSecondary },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
});
