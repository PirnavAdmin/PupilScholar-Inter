import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { facultyApi } from '../services/facultyApi';
import { useFaculty } from '../context/FacultyContext';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Badge from '../../../components/Badge';
import KpiStatCard from '../components/KpiStatCard';
import SelectSheetModal from '../components/SelectSheetModal';
import Cms3DIcon from '../components/Cms3DIcon';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const TYPE_OPTIONS = [
  { label: 'All Types', value: 'ALL' },
  { label: 'National Holiday', value: 'National' },
  { label: 'Festival Holiday', value: 'Festival' },
  { label: 'Special Holiday', value: 'Special' },
  { label: 'Other', value: 'Other' },
];

const matchesHolidayType = (holidayType, filterVal) => {
  if (filterVal === 'ALL') return true;
  return String(holidayType || '').toLowerCase().includes(String(filterVal).toLowerCase());
};

const STATUS_FILTERS = ['All', 'Active', 'Upcoming', 'Completed', 'Inactive'];

function isSundaySingleDayHoliday(h) {
  if (!h?.startDate) return false;
  const start = new Date(h.startDate);
  const end = h.endDate ? new Date(h.endDate) : start;
  if (Number.isNaN(start.getTime())) return false;
  return start.toDateString() === end.toDateString() && start.getDay() === 0;
}

function resolveHolidayStatus(h) {
  if (h.lifecycleStatus) return h.lifecycleStatus;
  const today = new Date().toISOString().split('T')[0];
  if (h.endDate && h.endDate < today) return 'Completed';
  if (h.startDate && h.endDate && h.startDate <= today && today <= h.endDate) return 'Active';
  return 'Upcoming';
}

function statusVariant(status) {
  if (status === 'Active') return 'success';
  if (status === 'Upcoming') return 'info';
  if (status === 'Completed') return 'neutral';
  return 'warning';
}

export default function FacultyHolidaysScreen() {
  const insets = useSafeAreaInsets();
  const { selectedCampus } = useFaculty();
  const [holidays, setHolidays] = useState([]);
  const [serverSummary, setServerSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [typeSheetOpen, setTypeSheetOpen] = useState(false);
  const [monthSheetOpen, setMonthSheetOpen] = useState(false);
  const [detailHoliday, setDetailHoliday] = useState(null);

  const loadHolidays = useCallback(async () => {
    try {
      const params = { campusId: selectedCampus?.id || selectedCampus?.campusId };
      const [holRes, sumRes] = await Promise.allSettled([
        facultyApi.getHolidays(params),
        facultyApi.getHolidaysSummary(params),
      ]);
      const raw =
        holRes.status === 'fulfilled' && Array.isArray(holRes.value?.data)
          ? holRes.value.data
          : [];
      const cleaned = raw
        .filter((h) => !isSundaySingleDayHoliday(h))
        .map((h) => ({ ...h, lifecycleStatus: resolveHolidayStatus(h) }))
        .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
      setHolidays(cleaned);
      if (sumRes.status === 'fulfilled' && sumRes.value?.data) {
        setServerSummary(sumRes.value.data);
      }
    } catch (err) {
      console.warn('Holidays load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCampus]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const monthOptions = useMemo(() => {
    const map = new Map();
    holidays.forEach((h) => {
      if (!h.startDate) return;
      const ym = String(h.startDate).slice(0, 7);
      if (!map.has(ym)) {
        const dt = new Date(h.startDate);
        const label = Number.isNaN(dt.getTime())
          ? ym
          : dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
        map.set(ym, label);
      }
    });
    return [
      { label: 'All Months', value: 'ALL' },
      ...Array.from(map.entries()).map(([value, label]) => ({ label, value })),
    ];
  }, [holidays]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return holidays.filter((h) => {
      if (!matchesHolidayType(h.holidayType, selectedType)) return false;
      if (selectedStatus !== 'All' && h.lifecycleStatus !== selectedStatus) return false;
      if (selectedMonth !== 'ALL' && !String(h.startDate).startsWith(selectedMonth)) return false;
      const startIso = String(h.startDate || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(fromDate.trim()) && startIso < fromDate.trim()) return false;
      if (/^\d{4}-\d{2}-\d{2}$/.test(toDate.trim()) && startIso > toDate.trim()) return false;
      if (q) {
        const hay = `${h.holidayName || ''} ${h.holidayType || ''} ${h.appliesTo || ''} ${h.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [holidays, search, selectedType, selectedStatus, selectedMonth, fromDate, toDate]);

  const stats = useMemo(() => {
    const useServerSummary =
      serverSummary &&
      typeof serverSummary.total === 'number' &&
      serverSummary.total === holidays.length &&
      holidays.length > 0;
    const total = useServerSummary
      ? serverSummary.total
      : serverSummary?.totalHolidays ?? holidays.length;
    const national = useServerSummary
      ? serverSummary.national
      : serverSummary?.nationalHolidays ??
        holidays.filter((h) => matchesHolidayType(h.holidayType, 'National')).length;
    const festival = useServerSummary
      ? serverSummary.festival
      : serverSummary?.festivalHolidays ??
        holidays.filter((h) => matchesHolidayType(h.holidayType, 'Festival')).length;
    const upcoming = useServerSummary
      ? serverSummary.upcoming
      : serverSummary?.upcomingHolidays ??
        holidays.filter((h) => h.lifecycleStatus === 'Upcoming' || h.lifecycleStatus === 'Active').length;
    const completed = useServerSummary
      ? serverSummary.completed
      : serverSummary?.completedHolidays ??
        holidays.filter((h) => h.lifecycleStatus === 'Completed').length;
    return { total, national, festival, upcoming, completed };
  }, [holidays, serverSummary]);

  const activeTypeLabel = TYPE_OPTIONS.find((t) => t.value === selectedType)?.label || 'All Types';
  const activeMonthLabel = monthOptions.find((m) => m.value === selectedMonth)?.label || 'All Months';

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadHolidays();
            }}
          />
        }
      >
        {/* Summary KPI Grid (2-column wrapped, matching Web My Holidays) */}
        <View style={styles.kpiGrid}>
          <KpiStatCard
            title="Total Holidays"
            value={stats.total}
            subtitle="Excluding Sundays"
            icon="calendar-outline"
            icon3d="holiday-total"
            color={colors.primary}
          />
          <KpiStatCard
            title="National Holidays"
            value={stats.national}
            subtitle="Gazetted holidays"
            icon="flag-outline"
            icon3d="holiday-national"
            color={colors.info || colors.secondary}
          />
          <KpiStatCard
            title="Festival Holidays"
            value={stats.festival}
            subtitle="Cultural closures"
            icon="sparkles-outline"
            icon3d="holiday-festival"
            color={colors.warning}
          />
          <KpiStatCard
            title="Upcoming Holidays"
            value={stats.upcoming}
            subtitle="Remaining this year"
            icon="time-outline"
            icon3d="holiday-upcoming"
            color="#7C3AED"
          />
          <KpiStatCard
            title="Completed Holidays"
            value={stats.completed}
            subtitle="Observed so far"
            icon="checkmark-done-outline"
            icon3d="holiday-completed"
            color={colors.success}
            fullWidth
          />
        </View>

        {/* Filter Card */}
        <Card style={styles.filterCard}>
          <Input
            label="Search Holidays"
            placeholder="Holiday name, audience, or note..."
            value={search}
            onChangeText={setSearch}
            icon="search-outline"
            style={{ marginBottom: spacing.sm }}
          />

          <View style={styles.pickerRow}>
            <View style={{ flex: 1 }}>
              <Input
                label="From Date (Optional)"
                placeholder="YYYY-MM-DD"
                value={fromDate}
                onChangeText={setFromDate}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label="To Date (Optional)"
                placeholder="YYYY-MM-DD"
                value={toDate}
                onChangeText={setToDate}
              />
            </View>
          </View>

          <View style={styles.pickerRow}>
            <TouchableOpacity style={styles.pickerBtn} onPress={() => setTypeSheetOpen(true)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerLabel}>Holiday Type</Text>
                <Text style={styles.pickerVal} numberOfLines={1}>
                  {activeTypeLabel}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.pickerBtn} onPress={() => setMonthSheetOpen(true)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pickerLabel}>Month</Text>
                <Text style={styles.pickerVal} numberOfLines={1}>
                  {activeMonthLabel}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.chipWrap}>
            {STATUS_FILTERS.map((st) => {
              const active = selectedStatus === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setSelectedStatus(st)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{st}</Text>
                </TouchableOpacity>
              );
            })}
            {(search.trim() ||
              selectedType !== 'ALL' ||
              selectedMonth !== 'ALL' ||
              selectedStatus !== 'All' ||
              fromDate.trim() ||
              toDate.trim()) ? (
              <TouchableOpacity
                onPress={() => {
                  setSearch('');
                  setSelectedType('ALL');
                  setSelectedMonth('ALL');
                  setSelectedStatus('All');
                  setFromDate('');
                  setToDate('');
                }}
                style={[styles.chip, { borderColor: colors.danger, backgroundColor: colors.dangerLight }]}
              >
                <Text style={[styles.chipText, { color: colors.danger }]}>Reset Filters</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Card>

        {/* Unified Holiday List Card */}
        <Card padding={spacing.md}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.sm }}>
            <Cms3DIcon name="holiday-management" size={20} />
            <Text style={styles.sectionTitle}>
              Holiday List ({filtered.length})
            </Text>
          </View>

          {loading ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Loading academic holidays...</Text>
            </View>
          ) : filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-clear-outline" size={36} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No holidays match these filters</Text>
              <Text style={styles.emptyText}>Try clearing the search query or selecting All Months.</Text>
            </View>
          ) : (
            filtered.map((item, idx) => {
              const dt = new Date(item.startDate);
              const dayNum = Number.isNaN(dt.getTime()) ? '--' : dt.getDate();
              const monStr = Number.isNaN(dt.getTime())
                ? ''
                : dt.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase();
              const isMulti = item.endDate && item.endDate !== item.startDate;
              const isLast = idx === filtered.length - 1;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.cardRow, styles.holidayRow, !isLast && styles.holidayDivider]}
                  activeOpacity={0.75}
                  onPress={() => setDetailHoliday(item)}
                >
                  <View style={styles.dateBox}>
                    <Text style={styles.dateMonth}>{monStr}</Text>
                    <Text style={styles.dateDay}>{dayNum}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.holidayTitle} numberOfLines={2}>
                        {item.holidayName}
                      </Text>
                      <Badge
                        text={item.lifecycleStatus}
                        variant={statusVariant(item.lifecycleStatus)}
                      />
                    </View>
                    <Text style={styles.metaText}>
                      {item.holidayType} • {isMulti ? `${item.startDate} to ${item.endDate}` : item.startDate}
                    </Text>
                    {item.appliesTo ? (
                      <Text style={styles.appliesText} numberOfLines={1}>
                        Applies to: {item.appliesTo}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </Card>
      </ScrollView>

      <SelectSheetModal
        visible={typeSheetOpen}
        title="Filter by Holiday Type"
        options={TYPE_OPTIONS}
        selectedValue={selectedType}
        onSelect={(item) => setSelectedType(item.value)}
        onClose={() => setTypeSheetOpen(false)}
        searchable={false}
      />

      <SelectSheetModal
        visible={monthSheetOpen}
        title="Filter by Month"
        options={monthOptions}
        selectedValue={selectedMonth}
        onSelect={(item) => setSelectedMonth(item.value)}
        onClose={() => setMonthSheetOpen(false)}
        searchable={false}
      />

      {/* Detail Modal */}
      <Modal
        visible={Boolean(detailHoliday)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailHoliday(null)}
      >
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Holiday Details</Text>
              <TouchableOpacity onPress={() => setDetailHoliday(null)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {detailHoliday ? (
              <ScrollView contentContainerStyle={{ padding: spacing.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
                  <Text style={styles.detailName}>{detailHoliday.holidayName}</Text>
                  <Badge
                    text={detailHoliday.lifecycleStatus}
                    variant={statusVariant(detailHoliday.lifecycleStatus)}
                  />
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailVal}>{detailHoliday.holidayType}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailVal}>
                    {detailHoliday.endDate && detailHoliday.endDate !== detailHoliday.startDate
                      ? `${detailHoliday.startDate} to ${detailHoliday.endDate}`
                      : detailHoliday.startDate}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Applies To</Text>
                  <Text style={styles.detailVal}>{detailHoliday.appliesTo || 'All Staff & Students'}</Text>
                </View>
                <View style={{ marginTop: spacing.md }}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailDesc}>
                    {detailHoliday.description || 'Official institutional holiday.'}
                  </Text>
                </View>
              </ScrollView>
            ) : null}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  filterCard: { marginBottom: spacing.md },
  pickerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  pickerLabel: { ...typography.caption, color: colors.textMuted, fontSize: 11 },
  pickerVal: { ...typography.body, fontWeight: '600', color: colors.text, fontSize: 13 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  holidayRow: { paddingVertical: spacing.sm + 2 },
  holidayDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dateBox: {
    width: 54,
    height: 58,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateMonth: { ...typography.caption, fontWeight: '700', color: colors.primary, fontSize: 11 },
  dateDay: { fontSize: 20, fontWeight: '800', color: colors.primaryDark },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: 4,
  },
  holidayTitle: { ...typography.subtitle, fontSize: 15, color: colors.text, flex: 1 },
  metaText: { ...typography.caption, color: colors.textSecondary },
  appliesText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '75%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: { ...typography.title, color: colors.text },
  detailName: { ...typography.title, color: colors.text, flex: 1, marginRight: spacing.sm },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  detailVal: { ...typography.body, color: colors.text, fontWeight: '600' },
  detailDesc: { ...typography.body, color: colors.textSecondary, marginTop: 6, lineHeight: 20 },
});
