import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useSuperAdmin } from '../context/SuperAdminContext';
import superAdminMobileApi from '../services/superAdminMobileApi';
import {
  badgeVariantForStatus,
  calculateDaysRemaining,
  formatCurrencyInr,
  formatDateShort,
  readVal,
} from '../utils/superAdminHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const MODES = [
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'plans', label: 'Plans' },
  { id: 'renewals', label: 'Renewals' },
];

export default function SaSubscriptionsScreen({ route }) {
  const { subscriptions, plans, renewals, loading, refreshPlatform } = useSuperAdmin();
  const [mode, setMode] = useState(route?.params?.initialMode || 'subscriptions');
  const [search, setSearch] = useState('');
  const [annualPreview, setAnnualPreview] = useState(false);
  const [userCountTarget, setUserCountTarget] = useState('300');
  const [renewalFilter, setRenewalFilter] = useState('30');

  // Modals
  const [changePlanTarget, setChangePlanTarget] = useState(null);
  const [selectedPlanName, setSelectedPlanName] = useState('');
  const [planFormTarget, setPlanFormTarget] = useState(null);
  const [planName, setPlanName] = useState('');
  const [planPrice, setPlanPrice] = useState('');
  const [planLimit, setPlanLimit] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (route?.params?.initialMode) {
      setMode(route.params.initialMode);
    }
  }, [route?.params?.initialMode]);

  const filteredSubs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subscriptions.filter((s) => {
      if (!q) return true;
      const hay = `${s.name || s.collegeName || ''} ${s.code || s.collegeCode || ''} ${s.plan || s.planName || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [subscriptions, search]);

  const recommendedPlan = useMemo(() => {
    const target = Number(userCountTarget || 0);
    if (target <= 0) return null;
    return (
      plans
        .filter((p) => p.active && Number(p.maxUsers) >= target)
        .sort((a, b) => Number(a.maxUsers) - Number(b.maxUsers))[0] || null
    );
  }, [plans, userCountTarget]);

  const renewalRows = useMemo(() => {
    const base = renewals.length > 0 ? renewals : subscriptions;
    const maxDays = Number(renewalFilter || 30);
    return base
      .map((r) => ({
        ...r,
        _daysLeft:
          r.daysRemaining ??
          r.days ??
          calculateDaysRemaining(r.renewalDate || r.renewal),
      }))
      .filter((r) => {
        if (renewalFilter === 'EXPIRED') return r._daysLeft !== null && r._daysLeft < 0;
        return r._daysLeft !== null && r._daysLeft <= maxDays;
      })
      .sort((a, b) => (a._daysLeft ?? 999) - (b._daysLeft ?? 999));
  }, [renewals, subscriptions, renewalFilter]);

  const handleRenew = (sub, days = 30) => {
    const cid = sub.collegeId || sub.id;
    Alert.alert(
      'Renew Subscription?',
      `Extend ${sub.collegeName || sub.name} subscription by ${days} days?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Renew +${days}d`,
          onPress: async () => {
            try {
              setBusy(true);
              await superAdminMobileApi.renewCollegeSubscription(cid, days);
              await refreshPlatform();
              Alert.alert('Renewed', `Extended by ${days} days.`);
            } catch (err) {
              Alert.alert('Renewal Failed', err?.message || 'Unable to renew.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleCancelSub = (sub) => {
    const cid = sub.collegeId || sub.id;
    Alert.alert(
      'Cancel Subscription?',
      `Cancel active plan for ${sub.collegeName || sub.name}?`,
      [
        { text: 'Back', style: 'cancel' },
        {
          text: 'Cancel Plan',
          style: 'destructive',
          onPress: async () => {
            try {
              setBusy(true);
              await superAdminMobileApi.cancelCollegeSubscription(cid);
              await refreshPlatform();
            } catch (err) {
              Alert.alert('Failed', err?.message || 'Unable to cancel subscription.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleChangePlan = async () => {
    if (!changePlanTarget || !selectedPlanName) return;
    const cid = changePlanTarget.collegeId || changePlanTarget.id;
    try {
      setBusy(true);
      await superAdminMobileApi.changeCollegePlan(cid, selectedPlanName);
      setChangePlanTarget(null);
      await refreshPlatform();
      Alert.alert('Updated', `Plan changed to ${selectedPlanName}.`);
    } catch (err) {
      Alert.alert('Change Failed', err?.message || 'Unable to change plan.');
    } finally {
      setBusy(false);
    }
  };

  const openPlanEditor = (plan = null) => {
    setPlanFormTarget(plan || {});
    setPlanName(plan?.name || '');
    setPlanPrice(plan ? String(plan.monthlyPrice ?? plan.price ?? 0) : '');
    setPlanLimit(plan ? String(plan.maxUsers ?? plan.limit ?? 100) : '500');
  };

  const handleSavePlan = async () => {
    const priceNum = Number(planPrice || 0);
    const limitNum = Number(planLimit || 0);
    if (planName.trim().length < 2 || priceNum < 0 || limitNum <= 0) {
      Alert.alert('Validation', 'Enter valid plan name, non-negative price, and user limit.');
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.savePlan(
        {
          name: planName.trim(),
          price: priceNum,
          limit: limitNum,
          durationDays: 30,
          active: true,
        },
        planFormTarget?.planId || null
      );
      setPlanFormTarget(null);
      await refreshPlatform();
      Alert.alert('Saved', `Plan ${planName.trim()} saved.`);
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save plan.');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePlanStatus = async (plan) => {
    const next = plan.active ? 'Inactive' : 'Active';
    try {
      setBusy(true);
      await superAdminMobileApi.updatePlanStatus(plan.planId || plan.id, next);
      await refreshPlatform();
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to toggle plan status.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.topBar}>
        <View style={styles.modeRow}>
          {MODES.map((m) => (
            <TouchableOpacity
              key={m.id}
              style={[styles.modeBtn, mode === m.id && styles.modeBtnActive]}
              onPress={() => setMode(m.id)}
            >
              <Text style={[styles.modeText, mode === m.id && styles.modeTextActive]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshPlatform}
            colors={[colors.primary]}
          />
        }
      >
        {mode === 'subscriptions' ? (
          <>
            <Card style={styles.filterCard}>
              <Input
                icon="search-outline"
                placeholder="Search college, code, plan..."
                value={search}
                onChangeText={setSearch}
              />
            </Card>
            {filteredSubs.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>No college subscriptions matched.</Text>
              </Card>
            ) : (
              filteredSubs.map((s, idx) => {
                const limit = Number(s.limit ?? s.accountLimit ?? 0);
                const active = Number(s.active ?? s.activeAccounts ?? 0);
                const pct = limit > 0 ? Math.min(100, Math.round((active / limit) * 100)) : 0;
                const status = s.subscriptionStatus || s.status || 'Active';
                return (
                  <Card key={s.id ?? idx} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={styles.flexOne}>
                        <Text style={styles.title}>{s.collegeName || s.name}</Text>
                        <Text style={styles.subText}>
                          Plan: {s.plan || s.planName || '--'} • Renewal:{' '}
                          {formatDateShort(s.renewalDate || s.renewal)}
                        </Text>
                      </View>
                      <Badge text={status} variant={badgeVariantForStatus(status)} />
                    </View>

                    {limit > 0 ? (
                      <View style={styles.usageBox}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.subText}>
                            Seats: {active} / {limit}
                          </Text>
                          <Text style={styles.subText}>{pct}%</Text>
                        </View>
                        <View style={styles.progressTrack}>
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${pct}%`,
                                backgroundColor: pct > 90 ? colors.danger : colors.primary,
                              },
                            ]}
                          />
                        </View>
                      </View>
                    ) : null}

                    <View style={styles.btnRow}>
                      <Button
                        title="Change Plan"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onPress={() => {
                          setChangePlanTarget(s);
                          setSelectedPlanName(s.plan || s.planName || plans[0]?.name || '');
                        }}
                        style={styles.flexOne}
                      />
                      <Button
                        title="Renew +30d"
                        size="sm"
                        disabled={busy}
                        onPress={() => handleRenew(s, 30)}
                        style={styles.flexOne}
                      />
                      <Button
                        title="Cancel"
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onPress={() => handleCancelSub(s)}
                        style={styles.flexOne}
                      />
                    </View>
                  </Card>
                );
              })
            )}
          </>
        ) : null}

        {mode === 'plans' ? (
          <>
            <Card style={styles.filterCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>SaaS Plans ({plans.length})</Text>
                <Button title="+ Create Plan" size="sm" onPress={() => openPlanEditor(null)} />
              </View>
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[styles.chip, !annualPreview && styles.chipActive]}
                  onPress={() => setAnnualPreview(false)}
                >
                  <Text style={[styles.chipText, !annualPreview && styles.chipTextActive]}>
                    Monthly (30d)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.chip, annualPreview && styles.chipActive]}
                  onPress={() => setAnnualPreview(true)}
                >
                  <Text style={[styles.chipText, annualPreview && styles.chipTextActive]}>
                    Yearly (Save 20%)
                  </Text>
                </TouchableOpacity>
              </View>
              <Input
                label="Find Plan by Expected User Seats"
                keyboardType="numeric"
                value={userCountTarget}
                onChangeText={setUserCountTarget}
              />
              {recommendedPlan ? (
                <Text style={styles.recommendNote}>
                  Recommended: {recommendedPlan.name} (up to {recommendedPlan.maxUsers} users)
                </Text>
              ) : null}
            </Card>

            {plans.map((p, idx) => {
              const displayPrice = annualPreview
                ? Math.round(Number(p.monthlyPrice) * 12 * 0.8)
                : Number(p.monthlyPrice);
              return (
                <Card key={p.id || idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>
                        {p.name}
                        {recommendedPlan?.id === p.id ? ' (Recommended)' : ''}
                      </Text>
                      <Text style={styles.subText}>
                        Max {p.maxUsers} Users • {annualPreview ? '365 Days' : `${p.durationDays} Days`}
                      </Text>
                    </View>
                    <View style={styles.rightCol}>
                      <Text style={styles.price}>{formatCurrencyInr(displayPrice)}</Text>
                      <Badge
                        text={p.active ? 'Active' : 'Inactive'}
                        variant={p.active ? 'success' : 'danger'}
                      />
                    </View>
                  </View>
                  <View style={styles.btnRow}>
                    <Button
                      title="Edit Plan"
                      size="sm"
                      variant="outline"
                      onPress={() => openPlanEditor(p)}
                      style={styles.flexOne}
                    />
                    <Button
                      title={p.active ? 'Deactivate' : 'Activate'}
                      size="sm"
                      variant={p.active ? 'danger' : 'primary'}
                      disabled={busy}
                      onPress={() => handleTogglePlanStatus(p)}
                      style={styles.flexOne}
                    />
                  </View>
                </Card>
              );
            })}
          </>
        ) : null}

        {mode === 'renewals' ? (
          <>
            <Card style={styles.filterCard}>
              <Text style={styles.title}>Upcoming & Overdue Renewals</Text>
              <View style={styles.chipWrap}>
                {[
                  { id: '7', label: 'Within 7d' },
                  { id: '30', label: 'Within 30d' },
                  { id: 'EXPIRED', label: 'Expired' },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.id}
                    style={[styles.chip, renewalFilter === opt.id && styles.chipActive]}
                    onPress={() => setRenewalFilter(opt.id)}
                  >
                    <Text
                      style={[styles.chipText, renewalFilter === opt.id && styles.chipTextActive]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Card>

            {renewalRows.length === 0 ? (
              <Card style={styles.card}>
                <Text style={styles.emptyText}>No subscriptions match this renewal window.</Text>
              </Card>
            ) : (
              renewalRows.map((r, idx) => (
                <Card key={r.id ?? idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.title}>{readVal(r, 'collegeName', 'name')}</Text>
                      <Text style={styles.subText}>
                        Plan: {r.plan || r.planName || '--'} • Renewal:{' '}
                        {formatDateShort(r.renewalDate || r.renewal)}
                      </Text>
                    </View>
                    <Badge
                      text={
                        r._daysLeft < 0
                          ? `Expired ${Math.abs(r._daysLeft)}d`
                          : `${r._daysLeft}d left`
                      }
                      variant={r._daysLeft <= 7 ? 'danger' : 'warning'}
                    />
                  </View>
                  <View style={styles.btnRow}>
                    <Button
                      title="Renew +30d"
                      size="sm"
                      disabled={busy}
                      onPress={() => handleRenew(r, 30)}
                      style={styles.flexOne}
                    />
                    <Button
                      title="Renew +365d"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onPress={() => handleRenew(r, 365)}
                      style={styles.flexOne}
                    />
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}
      </ScrollView>

      {/* Change Plan Modal */}
      <Modal
        visible={Boolean(changePlanTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setChangePlanTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Change Plan: {changePlanTarget?.collegeName || changePlanTarget?.name}
            </Text>
            <View style={styles.chipWrap}>
              {plans.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.chip, selectedPlanName === p.name && styles.chipActive]}
                  onPress={() => setSelectedPlanName(p.name)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedPlanName === p.name && styles.chipTextActive,
                    ]}
                  >
                    {p.name} ({formatCurrencyInr(p.monthlyPrice)})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.btnRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setChangePlanTarget(null)}
                style={styles.flexOne}
              />
              <Button
                title={busy ? 'Updating...' : 'Confirm Change'}
                disabled={busy}
                onPress={handleChangePlan}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Create / Edit Plan Modal */}
      <Modal
        visible={Boolean(planFormTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setPlanFormTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                {planFormTarget?.planId ? 'Edit Plan' : 'Create Subscription Plan'}
              </Text>
              <Input label="Plan Name *" value={planName} onChangeText={setPlanName} />
              <Input
                label="Monthly Price (INR) *"
                keyboardType="numeric"
                value={planPrice}
                onChangeText={setPlanPrice}
              />
              <Input
                label="Max User Seats *"
                keyboardType="numeric"
                value={planLimit}
                onChangeText={setPlanLimit}
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setPlanFormTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Saving...' : 'Save Plan'}
                  disabled={busy}
                  onPress={handleSavePlan}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flexOne: { flex: 1 },
  topBar: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: spacing.md,
  },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.white },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  price: { fontSize: 16, fontWeight: '800', color: colors.primary },
  recommendNote: { fontSize: 12, fontWeight: '700', color: colors.success },
  usageBox: { gap: 4 },
  progressTrack: {
    height: 7,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: borderRadius.full },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.5)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '85%',
    gap: 10,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
