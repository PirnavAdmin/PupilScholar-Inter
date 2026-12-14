import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { useSuperAdmin } from '../context/SuperAdminContext';
import superAdminMobileApi from '../services/superAdminMobileApi';
import {
  ERP_MODULES_LIST,
  badgeVariantForStatus,
  formatCurrencyInr,
  formatDateShort,
  formatDateTimeShort,
  isValidEmail,
  parseActivityMessage,
  readVal,
  redactSensitiveFields,
} from '../utils/superAdminHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

export function SaPaymentsScreen() {
  const { payments, colleges, loading, refreshPlatform } = useSuperAdmin();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [detailTarget, setDetailTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const collegeName = (cid) =>
    colleges.find((c) => String(c.collegeId || c.id) === String(cid))?.name ||
    `College #${cid || '--'}`;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (
        statusFilter !== 'ALL' &&
        String(p.status || '').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.invoice || p.invoiceNumber || ''} ${collegeName(p.collegeId)} ${p.id || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [payments, colleges, statusFilter, search]);

  const handleVerify = (p) => {
    const pid = p.paymentId || p.id;
    Alert.alert(
      'Verify Payment?',
      `Confirm payment verification for ${p.invoice || p.invoiceNumber || `INV-${pid}`} (${formatCurrencyInr(p.amount)})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Verify Payment',
          onPress: async () => {
            try {
              setBusy(true);
              await superAdminMobileApi.verifyPayment(pid);
              setDetailTarget(null);
              await refreshPlatform();
              Alert.alert('Verified', 'Payment marked verified.');
            } catch (err) {
              Alert.alert('Verification Failed', err?.message || 'Unable to verify payment.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refreshPlatform} colors={[colors.primary]} />
      }
    >
      <Card style={styles.filterCard}>
        <Input
          icon="search-outline"
          placeholder="Search invoice, college..."
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.chipWrap}>
          {['ALL', 'Pending', 'Paid', 'Verified', 'Failed'].map((st) => (
            <TouchableOpacity
              key={st}
              style={[styles.chip, statusFilter === st && styles.chipActive]}
              onPress={() => setStatusFilter(st)}
            >
              <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
                {st}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No payments or invoices found.</Text>
        </Card>
      ) : (
        filtered.map((p, idx) => {
          const canVerify = ['pending', 'unverified', 'submitted'].includes(
            String(p.status || '').toLowerCase()
          );
          return (
            <TouchableOpacity
              key={p.id ?? p.paymentId ?? idx}
              activeOpacity={0.85}
              onPress={() => setDetailTarget(p)}
            >
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.title}>
                      {p.invoice || p.invoiceNumber || `INV-${p.id}`}
                    </Text>
                    <Text style={styles.subText}>{collegeName(p.collegeId)}</Text>
                    <Text style={styles.subText}>
                      {formatDateShort(p.date || p.paymentDate || p.createdAt)}
                    </Text>
                  </View>
                  <View style={styles.rightCol}>
                    <Text style={styles.price}>{formatCurrencyInr(p.amount)}</Text>
                    <Badge text={readVal(p, 'status')} variant={badgeVariantForStatus(p.status)} />
                  </View>
                </View>
                {canVerify ? (
                  <Button
                    title="Verify Payment"
                    size="sm"
                    disabled={busy}
                    onPress={() => handleVerify(p)}
                  />
                ) : null}
              </Card>
            </TouchableOpacity>
          );
        })
      )}

      <Modal
        visible={Boolean(detailTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView>
              <Text style={styles.modalTitle}>Invoice & Payment Details</Text>
              {detailTarget
                ? Object.entries(redactSensitiveFields(detailTarget)).map(([k, v]) => (
                    <View key={k} style={styles.detailRow}>
                      <Text style={styles.subText}>{k}</Text>
                      <Text style={styles.detailVal}>
                        {typeof v === 'object' ? JSON.stringify(v) : String(v ?? '--')}
                      </Text>
                    </View>
                  ))
                : null}
              <Button title="Close" variant="outline" onPress={() => setDetailTarget(null)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

export function SaModulesScreen() {
  const { plans, loading, refreshPlatform } = useSuperAdmin();
  const [selectedPlanId, setSelectedPlanId] = useState(() =>
    String(plans[0]?.planId || plans[0]?.id || '')
  );
  const [draftModules, setDraftModules] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!selectedPlanId && plans.length > 0) {
      setSelectedPlanId(String(plans[0].planId || plans[0].id));
    }
  }, [plans, selectedPlanId]);

  const currentPlan = useMemo(
    () =>
      plans.find((p) => String(p.planId || p.id) === String(selectedPlanId)) || plans[0],
    [plans, selectedPlanId]
  );

  const activeSet = useMemo(
    () => new Set(draftModules ?? currentPlan?.modules ?? []),
    [draftModules, currentPlan]
  );

  const toggleMod = (modName) => {
    const next = new Set(activeSet);
    if (next.has(modName)) next.delete(modName);
    else next.add(modName);
    setDraftModules([...next]);
  };

  const handleSave = async () => {
    if (!currentPlan || !draftModules) return;
    const pid = currentPlan.planId || currentPlan.id;
    try {
      setBusy(true);
      await Promise.all(
        ERP_MODULES_LIST.map((mod) =>
          superAdminMobileApi.updatePlanModule(pid, mod, draftModules.includes(mod))
        )
      );
      setDraftModules(null);
      await refreshPlatform();
      Alert.alert('Saved', `Module access updated for ${currentPlan.name}.`);
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to update module permissions.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refreshPlatform} colors={[colors.primary]} />
      }
    >
      <Card style={styles.filterCard}>
        <Text style={styles.title}>Select Plan to Configure Modules</Text>
        <View style={styles.chipWrap}>
          {plans.map((p) => {
            const pid = String(p.planId || p.id);
            const active = pid === String(currentPlan?.planId || currentPlan?.id);
            return (
              <TouchableOpacity
                key={pid}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => {
                  setSelectedPlanId(pid);
                  setDraftModules(null);
                }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      {currentPlan ? (
        <Card style={styles.card}>
          <Text style={styles.title}>{currentPlan.name} — Enabled Modules</Text>
          {ERP_MODULES_LIST.map((mod) => {
            const enabled = activeSet.has(mod);
            return (
              <View key={mod} style={styles.switchRow}>
                <Text style={styles.title}>{mod}</Text>
                <Switch
                  value={enabled}
                  onValueChange={() => toggleMod(mod)}
                  trackColor={{ true: colors.primary }}
                />
              </View>
            );
          })}
          {draftModules ? (
            <View style={styles.btnRow}>
              <Button
                title="Reset"
                variant="outline"
                onPress={() => setDraftModules(null)}
                style={styles.flexOne}
              />
              <Button
                title={busy ? 'Saving...' : 'Save Module Access'}
                disabled={busy}
                onPress={handleSave}
                style={styles.flexOne}
              />
            </View>
          ) : null}
        </Card>
      ) : (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No subscription plans loaded yet.</Text>
        </Card>
      )}
    </ScrollView>
  );
}

export function SaAuditLogsScreen() {
  const { activities, plans, colleges, loading, refreshPlatform } = useSuperAdmin();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [detailTarget, setDetailTarget] = useState(null);

  const moduleOptions = useMemo(() => {
    const set = new Set(activities.map((a) => a.module || a.entityName).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [activities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities
      .filter((a) => {
        const mod = a.module || a.entityName || 'Platform';
        if (moduleFilter !== 'ALL' && mod !== moduleFilter) return false;
        if (q) {
          const msg = parseActivityMessage(a.message || a.description || a.action, a.actionType, plans);
          const hay = `${msg} ${a.performedBy || a.userName || ''} ${mod}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.at || b.createdAt || b.timestamp || 0) -
          new Date(a.at || a.createdAt || a.timestamp || 0)
      );
  }, [activities, moduleFilter, search, plans]);

  const collegeLabel = (cid) =>
    colleges.find((c) => String(c.collegeId || c.id) === String(cid))?.name ||
    (cid ? `COL-${cid}` : 'All Colleges');

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={refreshPlatform} colors={[colors.primary]} />
      }
    >
      <Card style={styles.filterCard}>
        <Input
          icon="search-outline"
          placeholder="Search audit activity, actor, module..."
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.chipWrap}>
          {moduleOptions.slice(0, 8).map((mod) => (
            <TouchableOpacity
              key={mod}
              style={[styles.chip, moduleFilter === mod && styles.chipActive]}
              onPress={() => setModuleFilter(mod)}
            >
              <Text style={[styles.chipText, moduleFilter === mod && styles.chipTextActive]}>
                {mod}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {filtered.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No platform audit logs matched.</Text>
        </Card>
      ) : (
        filtered.slice(0, 50).map((act, idx) => (
          <TouchableOpacity
            key={act.id ?? idx}
            activeOpacity={0.85}
            onPress={() => setDetailTarget(act)}
          >
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>
                    {parseActivityMessage(act.message || act.description || act.action, act.actionType, plans)}
                  </Text>
                  <Text style={styles.subText}>
                    {readVal(act, 'performedBy', 'userName')} • {collegeLabel(act.collegeId)}
                  </Text>
                  <Text style={styles.subText}>
                    {formatDateTimeShort(act.at || act.createdAt || act.timestamp)}
                  </Text>
                </View>
                <Badge text={readVal(act, 'module', 'entityName')} variant="info" />
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}

      <Modal
        visible={Boolean(detailTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView>
              <Text style={styles.modalTitle}>Redacted Audit Record</Text>
              {detailTarget
                ? Object.entries(redactSensitiveFields(detailTarget)).map(([k, v]) => (
                    <View key={k} style={styles.detailRow}>
                      <Text style={styles.subText}>{k}</Text>
                      <Text style={styles.detailVal}>
                        {typeof v === 'object' ? JSON.stringify(v) : String(v ?? '--')}
                      </Text>
                    </View>
                  ))
                : null}
              <Button title="Close" variant="outline" onPress={() => setDetailTarget(null)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

export function SaSettingsScreen() {
  const { settings, loading, refreshPlatform } = useSuperAdmin();
  const [platformName, setPlatformName] = useState(settings?.platformName || 'PIRNAV CMS');
  const [supportEmail, setSupportEmail] = useState(settings?.supportEmail || '');
  const [renewalDays, setRenewalDays] = useState(String(settings?.renewalDays ?? 30));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPlatformName(settings?.platformName || 'PIRNAV CMS');
    setSupportEmail(settings?.supportEmail || '');
    setRenewalDays(String(settings?.renewalDays ?? 30));
  }, [settings]);

  const handleSave = async () => {
    const daysNum = Number(renewalDays);
    if (!platformName.trim() || !isValidEmail(supportEmail) || !Number.isInteger(daysNum) || daysNum < 0) {
      Alert.alert(
        'Validation',
        'Enter valid Platform Name, Support Email, and whole-number Renewal Reminder Days.'
      );
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.updateSettings({
        platformName: platformName.trim(),
        supportEmail: supportEmail.trim(),
        renewalDays: daysNum,
      });
      await refreshPlatform();
      Alert.alert('Saved', 'Global platform settings updated.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save platform settings.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.root}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshPlatform} colors={[colors.primary]} />
        }
      >
        <Card style={styles.card}>
          <Text style={styles.title}>Platform Identity & Renewal Reminders</Text>
          <Input label="Platform Name *" value={platformName} onChangeText={setPlatformName} />
          <Input
            label="Support Email *"
            keyboardType="email-address"
            value={supportEmail}
            onChangeText={setSupportEmail}
          />
          <Input
            label="Renewal Reminder Threshold (Days) *"
            keyboardType="numeric"
            value={renewalDays}
            onChangeText={setRenewalDays}
          />
          <Button
            title={busy ? 'Saving...' : 'Save Global Settings'}
            disabled={busy}
            onPress={handleSave}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function SaProfileScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const { profile } = useSuperAdmin();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handlePasswordUpdate = async () => {
    if (newPassword.length < 8 || newPassword !== confirmPassword) {
      Alert.alert('Invalid Password', 'Ensure new password is 8+ characters and matches.');
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Updated', 'Super Admin password changed successfully.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Text style={styles.title}>Super Administrator Profile</Text>
        <Text style={styles.subText}>
          Name: {profile?.fullName || profile?.name || user?.name || 'Super Admin'}
        </Text>
        <Text style={styles.subText}>Email: {profile?.email || user?.email || '--'}</Text>
        <Text style={styles.subText}>Role: {profile?.role || 'SuperAdmin'} • Platform Scope</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Update Security Password</Text>
        <Input label="Current Password" isPassword value={currentPassword} onChangeText={setCurrentPassword} />
        <Input label="New Password (8+ chars)" isPassword value={newPassword} onChangeText={setNewPassword} />
        <Input label="Confirm New Password" isPassword value={confirmPassword} onChangeText={setConfirmPassword} />
        <Button title={busy ? 'Updating...' : 'Change Password'} disabled={busy} onPress={handlePasswordUpdate} />
      </Card>

      <Button
        title="Sign Out of Super Admin"
        variant="danger"
        onPress={() => (typeof onLogout === 'function' ? onLogout() : logout())}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  filterCard: { padding: 14, gap: 10 },
  card: { padding: 14, gap: 8 },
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
  price: { fontSize: 15, fontWeight: '800', color: colors.primary },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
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
    gap: 8,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
  detailRow: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 2,
  },
  detailVal: { ...typography.body, fontSize: 13, color: colors.text },
});
