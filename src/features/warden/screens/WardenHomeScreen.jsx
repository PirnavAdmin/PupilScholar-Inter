import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import { useAuth } from '../../../context/AuthContext';
import { useWarden } from '../context/WardenContext';
import wardenApi, { asArray } from '../services/wardenApi';
import { formatDateShort, readVal, statusBadgeVariant } from '../utils/wardenHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

export default function WardenHomeScreen({ navigation }) {
  const { user } = useAuth();
  const { refreshWardenContext } = useWarden();

  const [dashboard, setDashboard] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [outpasses, setOutpasses] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadOverview = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      setError('');
      try {
        const [dashRes, blockRes, allocRes, outRes, trRes] = await Promise.allSettled([
          wardenApi.getDashboard(),
          wardenApi.getBlocks(),
          wardenApi.getStudentAllocations(),
          wardenApi.getOutpasses(),
          wardenApi.getTransfers(),
        ]);

        if (dashRes.status === 'fulfilled') setDashboard(dashRes.value.data || {});
        if (blockRes.status === 'fulfilled') setBlocks(asArray(blockRes.value.data));
        if (allocRes.status === 'fulfilled') setAllocations(asArray(allocRes.value.data));
        if (outRes.status === 'fulfilled') setOutpasses(asArray(outRes.value.data));
        if (trRes.status === 'fulfilled') setTransfers(asArray(trRes.value.data));

        if (
          [dashRes, blockRes, allocRes, outRes].every((r) => r.status === 'rejected')
        ) {
          setError(dashRes.reason?.message || 'Unable to reach Hostel backend server.');
        }
        refreshWardenContext();
      } catch (err) {
        setError(err?.message || 'Failed to load Hostel dashboard.');
      } finally {
        setRefreshing(false);
      }
    },
    [refreshWardenContext]
  );

  useFocusEffect(
    useCallback(() => {
      loadOverview(false);
    }, [loadOverview])
  );

  const metrics = useMemo(() => {
    const totalBeds =
      Number(dashboard?.totalBeds ?? 0) ||
      blocks.reduce((sum, b) => sum + Number(b?.totalBeds ?? b?.capacity ?? 0), 0);
    const activeStudents = allocations.filter((a) =>
      /active|allocated/i.test(String(a?.status || ''))
    ).length;
    const occupiedBeds = Number(dashboard?.occupiedBeds ?? 0) || activeStudents;
    const vacantBeds = Math.max(0, totalBeds - occupiedBeds);
    const occupancyPct =
      totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    const pendingOutpasses = outpasses.filter(
      (o) => String(o?.status || '').toLowerCase() === 'pending'
    );
    const openTransfers = transfers.filter(
      (t) => !/completed|rejected|cancelled/i.test(String(t?.status || ''))
    );
    return {
      totalBlocks: Number(dashboard?.totalBlocks ?? blocks.length),
      totalBeds,
      occupiedBeds,
      vacantBeds,
      occupancyPct,
      pendingOutpasses,
      openTransfers,
    };
  }, [dashboard, blocks, allocations, outpasses, transfers]);

  const displayName = user?.name || user?.fullName || 'Hostel Warden';

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadOverview(true)}
          colors={[colors.primary]}
        />
      }
    >
      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View style={styles.heroAvatar}>
            <Ionicons name="bed-outline" size={24} color={colors.white} />
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroEyebrow}>HOSTEL WARDEN PORTAL</Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.heroSub}>
              {metrics.totalBlocks} Blocks • {metrics.occupiedBeds}/{metrics.totalBeds} Beds Occupied
            </Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.min(100, metrics.occupancyPct)}%` },
            ]}
          />
        </View>
        <Text style={styles.progressLabel}>
          {metrics.occupancyPct}% Overall Bed Occupancy • {metrics.vacantBeds} Vacant Beds
        </Text>
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Button
            title="Retry"
            size="sm"
            variant="danger"
            onPress={() => loadOverview(false)}
          />
        </Card>
      ) : null}

      {/* KPI Grid (Wrapped 2-col layout) */}
      <View style={styles.kpiGrid}>
        {[
          {
            label: 'Total Blocks',
            value: String(metrics.totalBlocks),
            sub: 'Active residences',
            icon: 'business-outline',
            tone: colors.primary,
            onPress: () => navigation.navigate('RoomsTab'),
          },
          {
            label: 'Vacant Beds',
            value: String(metrics.vacantBeds),
            sub: `Of ${metrics.totalBeds} total`,
            icon: 'bed-outline',
            tone: colors.success,
            onPress: () => navigation.navigate('WardenAllocations'),
          },
          {
            label: 'Pending Outpasses',
            value: String(metrics.pendingOutpasses.length),
            sub: 'Awaiting approval',
            icon: 'exit-outline',
            tone: colors.warning,
            onPress: () => navigation.navigate('OutpassTab'),
          },
          {
            label: 'Active Transfers',
            value: String(metrics.openTransfers.length),
            sub: 'Room swaps / vacate',
            icon: 'swap-horizontal-outline',
            tone: colors.secondary,
            onPress: () => navigation.navigate('WardenTransfers'),
          },
        ].map((kpi) => (
          <TouchableOpacity
            key={kpi.label}
            style={styles.kpiTile}
            onPress={kpi.onPress}
            activeOpacity={0.85}
          >
            <View style={styles.kpiTop}>
              <Ionicons name={kpi.icon} size={18} color={kpi.tone} />
              <Text style={[styles.kpiValue, { color: kpi.tone }]}>{kpi.value}</Text>
            </View>
            <Text style={styles.kpiLabel}>{kpi.label}</Text>
            <Text style={styles.kpiSub}>{kpi.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Operations */}
      <Text style={styles.sectionTitle}>Quick Hostel Actions</Text>
      <View style={styles.quickGrid}>
        {[
          {
            label: 'Roll Call',
            icon: 'checkmark-done-outline',
            route: 'AttendanceTab',
          },
          {
            label: 'Approve Outpass',
            icon: 'document-text-outline',
            route: 'OutpassTab',
          },
          {
            label: 'Allocate Bed',
            icon: 'person-add-outline',
            route: 'WardenAllocations',
          },
          {
            label: 'My Duty Punch',
            icon: 'finger-print-outline',
            route: 'WardenMyAttendance',
          },
          {
            label: 'Reports & Fees',
            icon: 'bar-chart-outline',
            route: 'WardenReports',
          },
          {
            label: 'Reimbursements',
            icon: 'receipt-outline',
            route: 'WardenReimbursements',
          },
        ].map((act) => (
          <TouchableOpacity
            key={act.label}
            style={styles.quickBtn}
            onPress={() => navigation.navigate(act.route)}
            activeOpacity={0.8}
          >
            <Ionicons name={act.icon} size={20} color={colors.primary} />
            <Text style={styles.quickLabel}>{act.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Block Occupancy List */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Hostel Blocks Overview</Text>
        <TouchableOpacity onPress={() => navigation.navigate('RoomsTab')}>
          <Text style={styles.seeAllText}>Rooms & Beds</Text>
        </TouchableOpacity>
      </View>
      {blocks.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No hostel blocks configured yet.</Text>
        </Card>
      ) : (
        blocks.slice(0, 5).map((blk, idx) => {
          const total = Number(blk?.totalBeds ?? blk?.capacity ?? 0);
          const occ = Number(blk?.occupiedBeds ?? 0);
          return (
            <Card key={blk.id ?? idx} style={styles.listCard}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.itemTitle}>
                    {readVal(blk, 'blockName', 'name')}
                  </Text>
                  <Text style={styles.itemSub}>
                    {readVal(blk, 'blockType', 'category', 'gender')} •{' '}
                    {readVal(blk, 'totalFloors', 'floors')} Floors •{' '}
                    {readVal(blk, 'totalRooms', 'roomsCount')} Rooms
                  </Text>
                </View>
                <Badge
                  label={`${occ}/${total} Beds`}
                  variant={occ >= total && total > 0 ? 'warning' : 'success'}
                />
              </View>
            </Card>
          );
        })
      )}

      {/* Pending Outpasses Preview */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Pending Outpass Approvals</Text>
        <TouchableOpacity onPress={() => navigation.navigate('OutpassTab')}>
          <Text style={styles.seeAllText}>Review All</Text>
        </TouchableOpacity>
      </View>
      {metrics.pendingOutpasses.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No pending student outpass requests.</Text>
        </Card>
      ) : (
        metrics.pendingOutpasses.slice(0, 4).map((req, idx) => (
          <Card key={req.id ?? idx} style={styles.listCard}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.itemTitle}>
                  {readVal(req, 'studentName', 'name')}
                </Text>
                <Text style={styles.itemSub}>
                  {readVal(req, 'outpassType', 'leaveType', 'type')} •{' '}
                  {formatDateShort(req.fromDate || req.departureDate)} ->{' '}
                  {formatDateShort(req.toDate || req.expectedReturnDate)}
                </Text>
                <Text style={styles.itemNote} numberOfLines={2}>
                  {readVal(req, 'reason', 'purpose')}
                </Text>
              </View>
              <Badge
                label={readVal(req, 'status')}
                variant={statusBadgeVariant(req.status)}
              />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.large,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  heroAvatar: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 0.8,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
  },
  progressTrack: {
    height: 7,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#34D399',
  },
  progressLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
    gap: 8,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  kpiTile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
    ...shadows.small,
  },
  kpiTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  kpiLabel: {
    ...typography.subtitle,
    fontSize: 13,
    color: colors.text,
  },
  kpiSub: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 15,
    color: colors.text,
    marginTop: spacing.xs,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  quickBtn: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
    ...shadows.small,
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  listCard: {
    padding: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
  itemTitle: {
    ...typography.subtitle,
    color: colors.text,
  },
  itemSub: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  itemNote: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
