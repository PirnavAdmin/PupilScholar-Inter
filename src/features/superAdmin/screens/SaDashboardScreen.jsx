import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useSuperAdmin } from '../context/SuperAdminContext';
import {
  formatDateTimeShort,
  parseActivityMessage,
  readVal,
} from '../utils/superAdminHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const QUICK_TILES = [
  { label: 'Enquiries', icon: 'mail-unread-outline', route: 'SaEnquiries', color: '#0284C7' },
  { label: 'Modules', icon: 'grid-outline', route: 'SaModules', color: '#7C3AED' },
  { label: 'Landing Config', icon: 'color-palette-outline', route: 'SaLandingConfig', color: '#EA580C' },
  { label: 'Payments', icon: 'card-outline', route: 'SaPayments', color: '#16A34A' },
  { label: 'Audit Logs', icon: 'list-outline', route: 'SaAuditLogs', color: '#1E3A8A' },
  { label: 'Global Settings', icon: 'settings-outline', route: 'SaSettings', color: '#475569' },
];

export default function SaDashboardScreen({ navigation }) {
  const {
    colleges,
    admins,
    plans,
    subscriptions,
    renewals,
    activities,
    settings,
    dashboard,
    loading,
    error,
    pendingPaymentsCount,
    expiringCount,
    refreshPlatform,
  } = useSuperAdmin();

  const activeCollegesCount = useMemo(
    () =>
      colleges.filter((c) => String(c.status || '').toLowerCase() === 'active').length,
    [colleges]
  );

  const activePlansCount = useMemo(
    () => plans.filter((p) => p.active).length,
    [plans]
  );

  const planDistribution = useMemo(() => {
    const counts = {};
    subscriptions.forEach((s) => {
      const pname = s.plan || s.planName || 'Unassigned';
      counts[pname] = (counts[pname] || 0) + 1;
    });
    return Object.entries(counts);
  }, [subscriptions]);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={refreshPlatform}
          colors={[colors.primary]}
        />
      }
    >
      {/* Hero Workspace Banner */}
      <View style={styles.heroCard}>
        <View style={styles.rowBetween}>
          <View style={styles.flexOne}>
            <Text style={styles.heroEyebrow}>PLATFORM WORKSPACE</Text>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {settings?.platformName || 'PIRNAV CMS'}
            </Text>
            <Text style={styles.heroSub}>
              SaaS Multi-Tenant Console • {colleges.length} Institutions
            </Text>
          </View>
          <View style={styles.livePill}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: error ? colors.danger : '#22C55E' },
              ]}
            />
            <Text style={styles.liveText}>{error ? 'Sync Error' : 'Live'}</Text>
          </View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.heroBtnPrimary}
            onPress={() => navigation.navigate('SaRegisterCollege')}
          >
            <Ionicons name="add-circle" size={17} color={colors.primary} />
            <Text style={styles.heroBtnPrimaryText}>Register College</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.heroBtnSecondary}
            onPress={() => navigation.navigate('SaAddCollegeAdmin')}
          >
            <Ionicons name="person-add-outline" size={16} color={colors.white} />
            <Text style={styles.heroBtnSecondaryText}>Add Admin</Text>
          </TouchableOpacity>
        </View>
      </View>

      {error ? (
        <Card style={styles.errorBanner}>
          <Ionicons name="warning-outline" size={18} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={refreshPlatform}>
            <Text style={styles.linkText}>Retry</Text>
          </TouchableOpacity>
        </Card>
      ) : null}

      {/* 2x2 Platform KPI Grid */}
      <View style={styles.kpiGrid}>
        <KpiCard
          icon="business-outline"
          tint="#1E3A8A"
          bg="#E8F0FE"
          label="Total Colleges"
          value={dashboard?.totalColleges ?? colleges.length}
          sub={`${activeCollegesCount} active tenants`}
        />
        <KpiCard
          icon="people-outline"
          tint="#0284C7"
          bg="#E0F2FE"
          label="College Admins"
          value={dashboard?.totalAdmins ?? admins.length}
          sub="Portal administrators"
        />
        <KpiCard
          icon="layers-outline"
          tint="#7C3AED"
          bg="#F3E8FF"
          label="Active Plans"
          value={activePlansCount}
          sub={`${subscriptions.length} subscriptions`}
        />
        <KpiCard
          icon="card-outline"
          tint={pendingPaymentsCount > 0 ? '#D97706' : '#16A34A'}
          bg={pendingPaymentsCount > 0 ? '#FEF3C7' : '#DCFCE7'}
          label="Pending Verify"
          value={pendingPaymentsCount}
          sub={`${expiringCount} expiring soon`}
        />
      </View>

      {/* Alerts: Renewals & Payments */}
      {expiringCount > 0 || pendingPaymentsCount > 0 ? (
        <Card style={styles.alertCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Attention Required</Text>
            <Badge text="Action" variant="warning" />
          </View>
          {expiringCount > 0 ? (
            <TouchableOpacity
              style={styles.alertRow}
              onPress={() =>
                navigation.navigate('SubscriptionsTab', { initialMode: 'renewals' })
              }
            >
              <Ionicons name="time-outline" size={18} color={colors.warning} />
              <Text style={styles.alertText}>
                {expiringCount} college subscription{expiringCount === 1 ? '' : 's'} expiring
                within {settings?.renewalDays || 30} days
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
          {pendingPaymentsCount > 0 ? (
            <TouchableOpacity
              style={styles.alertRow}
              onPress={() => navigation.navigate('SaPayments')}
            >
              <Ionicons name="cash-outline" size={18} color={colors.danger} />
              <Text style={styles.alertText}>
                {pendingPaymentsCount} pending invoice payment
                {pendingPaymentsCount === 1 ? '' : 's'} awaiting verification
              </Text>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </Card>
      ) : null}

      {/* Subscription Plan Distribution */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Subscription Distribution</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SubscriptionsTab')}>
            <Text style={styles.linkText}>Manage Billing</Text>
          </TouchableOpacity>
        </View>
        {planDistribution.length === 0 ? (
          <Text style={styles.emptyText}>No active college subscriptions recorded yet.</Text>
        ) : (
          planDistribution.map(([planName, count]) => (
            <View key={planName} style={styles.distRow}>
              <Text style={styles.distName}>{planName}</Text>
              <Badge text={`${count} college${count === 1 ? '' : 's'}`} variant="info" />
            </View>
          ))
        )}
      </Card>

      {/* Quick Operations */}
      <Text style={styles.sectionTitle}>Platform Administration</Text>
      <View style={styles.quickGrid}>
        {QUICK_TILES.map((t) => (
          <TouchableOpacity
            key={t.route}
            style={styles.quickTile}
            onPress={() => navigation.navigate(t.route)}
          >
            <View style={[styles.quickIcon, { backgroundColor: `${t.color}18` }]}>
              <Ionicons name={t.icon} size={20} color={t.color} />
            </View>
            <Text style={styles.quickLabel}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Recent Platform Audit Logs */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Recent Activity ({activities.length})</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SaAuditLogs')}>
            <Text style={styles.linkText}>View Logs</Text>
          </TouchableOpacity>
        </View>
        {activities.length === 0 ? (
          <Text style={styles.emptyText}>No recent platform audit events returned.</Text>
        ) : (
          activities.slice(0, 5).map((act, idx) => (
            <View key={act.id ?? idx} style={styles.actRow}>
              <View style={styles.flexOne}>
                <Text style={styles.actTitle} numberOfLines={2}>
                  {parseActivityMessage(
                    act.message || act.description || act.action,
                    act.actionType,
                    plans
                  )}
                </Text>
                <Text style={styles.subText}>
                  {readVal(act, 'performedBy', 'userName')} •{' '}
                  {formatDateTimeShort(act.at || act.createdAt || act.timestamp)}
                </Text>
              </View>
              <Badge text={readVal(act, 'module', 'entityName')} variant="neutral" />
            </View>
          ))
        )}
      </Card>
    </ScrollView>
  );
}

function KpiCard({ icon, tint, bg, label, value, sub }) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiSub}>{sub}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    gap: 12,
    ...shadows.small,
  },
  heroEyebrow: { fontSize: 10, fontWeight: '700', color: colors.primaryLight, letterSpacing: 0.9 },
  heroTitle: { ...typography.header, color: colors.white, fontSize: 20, marginTop: 2 },
  heroSub: { ...typography.caption, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.white,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  heroBtnPrimaryText: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  heroBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  heroBtnSecondaryText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  errorBanner: {
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerLight,
    borderColor: '#FECACA',
  },
  errorText: { ...typography.caption, color: colors.danger, flex: 1 },
  linkText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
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
  kpiIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kpiValue: { fontSize: 20, fontWeight: '800', color: colors.text },
  kpiLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  kpiSub: { fontSize: 11, color: colors.textMuted },
  alertCard: {
    padding: 14,
    gap: 8,
    borderColor: colors.warning,
    borderWidth: 1,
    backgroundColor: '#FFFBEB',
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
  },
  alertText: { ...typography.caption, color: colors.text, fontWeight: '600', flex: 1 },
  card: { padding: 14, gap: 8 },
  cardTitle: { ...typography.title, fontSize: 15, color: colors.text },
  distRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  distName: { ...typography.subtitle, color: colors.text },
  sectionTitle: { ...typography.title, fontSize: 15, color: colors.text, marginTop: 4 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickTile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadows.small,
  },
  quickIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, fontWeight: '600', color: colors.text, flex: 1 },
  actRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actTitle: { ...typography.body, fontSize: 13, fontWeight: '600', color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
