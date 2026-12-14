import React, { useMemo, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useSuperAdmin } from '../context/SuperAdminContext';
import superAdminMobileApi from '../services/superAdminMobileApi';
import {
  ERP_MODULES_LIST,
  INDIAN_STATES,
  badgeVariantForStatus,
  formatDateShort,
  isValidEmail,
  isValidIndianMobile,
  readVal,
} from '../utils/superAdminHelpers';
import {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
} from '../../../utils/theme';

const STATUS_FILTERS = ['ALL', 'Active', 'Pending', 'Inactive'];

export function SaCollegesScreen({ navigation }) {
  const { colleges, users, loading, refreshPlatform } = useSuperAdmin();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [detailTarget, setDetailTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', code: '', email: '', phone: '', address: '' });
  const [busy, setBusy] = useState(false);

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return colleges
      .map((c) => {
        const cid = String(c.collegeId || c.id);
        const matchedAdmins = users.filter((u) => {
          const role = String(u.role || '').toLowerCase().replace(/[\s_-]/g, '');
          return (
            (role === 'collegeadmin' || role === 'admin') &&
            (String(u.collegeId || '') === cid ||
              String(u.collegeName || '').toLowerCase() === String(c.name || '').toLowerCase())
          );
        });
        return { ...c, _admins: matchedAdmins };
      })
      .filter((c) => {
        if (
          statusFilter !== 'ALL' &&
          String(c.status || '').toLowerCase() !== statusFilter.toLowerCase()
        ) {
          return false;
        }
        if (q) {
          const hay = `${c.name} ${c.code} ${c.email || ''} ${c._admins.map((a) => a.name).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [colleges, users, search, statusFilter]);

  const openEdit = (col) => {
    setEditTarget(col);
    setEditForm({
      name: col.name || '',
      code: col.code || '',
      email: col.email || '',
      phone: col.phone || col.contact || '',
      address: col.address || col.state || '',
    });
    setDetailTarget(null);
  };

  const handleSaveEdit = async () => {
    if (!editForm.name.trim() || !isValidEmail(editForm.email)) {
      Alert.alert('Validation', 'Enter valid college name and official email.');
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.updateCollege(editTarget.collegeId || editTarget.id, editForm);
      setEditTarget(null);
      await refreshPlatform();
      Alert.alert('Updated', 'College profile saved.');
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update college.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleStatus = (col) => {
    const isActive = String(col.status || '').toLowerCase() === 'active';
    const next = isActive ? 'Inactive' : 'Active';
    Alert.alert(
      `${isActive ? 'Suspend' : 'Activate'} Institution?`,
      `Change ${col.name} status to ${next}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: next,
          style: isActive ? 'destructive' : 'default',
          onPress: async () => {
            try {
              setBusy(true);
              await superAdminMobileApi.updateCollegeStatus(col.collegeId || col.id, next);
              setDetailTarget(null);
              await refreshPlatform();
            } catch (err) {
              Alert.alert('Failed', err?.message || 'Unable to change status.');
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
        <RefreshControl
          refreshing={loading}
          onRefresh={refreshPlatform}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.filterCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionHeader}>Institutions ({enriched.length})</Text>
          <Button
            title="+ Register"
            size="sm"
            onPress={() => navigation.navigate('SaRegisterCollege')}
          />
        </View>
        <Input
          icon="search-outline"
          placeholder="Search college name, code, admin..."
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.chipWrap}>
          {STATUS_FILTERS.map((st) => (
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

      {enriched.length === 0 ? (
        <Card style={styles.card}>
          <Text style={styles.emptyText}>No institutions match your filter.</Text>
        </Card>
      ) : (
        enriched.map((col, idx) => (
          <TouchableOpacity
            key={col.id || idx}
            activeOpacity={0.85}
            onPress={() => setDetailTarget(col)}
          >
            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{col.name}</Text>
                  <Text style={styles.subText}>
                    Code: {col.code} • Plan: {col.plan || '--'}
                  </Text>
                  <Text style={styles.subText}>
                    Admins: {col._admins.length > 0 ? col._admins.map((a) => a.name).join(', ') : 'Not Assigned'}
                  </Text>
                </View>
                <Badge text={col.status} variant={badgeVariantForStatus(col.status)} />
              </View>
            </Card>
          </TouchableOpacity>
        ))
      )}

      {/* College Detail Modal */}
      <Modal
        visible={Boolean(detailTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>{detailTarget?.name}</Text>
                <Badge
                  text={detailTarget?.status || 'Active'}
                  variant={badgeVariantForStatus(detailTarget?.status)}
                />
              </View>
              <Text style={styles.subText}>Code: {detailTarget?.code || '--'}</Text>
              <Text style={styles.subText}>Trust: {readVal(detailTarget, 'trustSociety')}</Text>
              <Text style={styles.subText}>Plan: {detailTarget?.plan || '--'}</Text>
              <Text style={styles.subText}>
                Campuses: {detailTarget?.campuses ?? '--'} • Students: {detailTarget?.students ?? 0}
              </Text>
              <Text style={styles.subText}>
                Renewal: {formatDateShort(detailTarget?.renewal)}
              </Text>

              <View style={[styles.btnRow, { marginTop: 12 }]}>
                <Button
                  title="Edit"
                  size="sm"
                  variant="outline"
                  onPress={() => openEdit(detailTarget)}
                  style={styles.flexOne}
                />
                <Button
                  title={
                    String(detailTarget?.status || '').toLowerCase() === 'active'
                      ? 'Suspend'
                      : 'Activate'
                  }
                  size="sm"
                  variant={
                    String(detailTarget?.status || '').toLowerCase() === 'active'
                      ? 'danger'
                      : 'primary'
                  }
                  disabled={busy}
                  onPress={() => handleToggleStatus(detailTarget)}
                  style={styles.flexOne}
                />
              </View>
              <View style={[styles.btnRow, { marginTop: 8 }]}>
                <Button
                  title="Assign Admin"
                  size="sm"
                  onPress={() => {
                    const cid = detailTarget?.collegeId || detailTarget?.id;
                    setDetailTarget(null);
                    navigation.navigate('SaAddCollegeAdmin', { collegeId: String(cid) });
                  }}
                  style={styles.flexOne}
                />
                <Button
                  title="Close"
                  size="sm"
                  variant="outline"
                  onPress={() => setDetailTarget(null)}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit College Modal */}
      <Modal
        visible={Boolean(editTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setEditTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Edit Institution</Text>
              <Input
                label="College Name *"
                value={editForm.name}
                onChangeText={(v) => setEditForm((p) => ({ ...p, name: v }))}
              />
              <Input
                label="Code"
                value={editForm.code}
                onChangeText={(v) => setEditForm((p) => ({ ...p, code: v }))}
              />
              <Input
                label="Official Email *"
                keyboardType="email-address"
                value={editForm.email}
                onChangeText={(v) => setEditForm((p) => ({ ...p, email: v }))}
              />
              <Input
                label="Phone"
                keyboardType="phone-pad"
                value={editForm.phone}
                onChangeText={(v) => setEditForm((p) => ({ ...p, phone: v }))}
              />
              <Input
                label="Address / State"
                value={editForm.address}
                onChangeText={(v) => setEditForm((p) => ({ ...p, address: v }))}
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setEditTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Saving...' : 'Save Changes'}
                  disabled={busy}
                  onPress={handleSaveEdit}
                  style={styles.flexOne}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

export function SaRegisterCollegeScreen({ navigation }) {
  const { plans, refreshPlatform } = useSuperAdmin();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [trustSociety, setTrustSociety] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('Andhra Pradesh');
  const [address, setAddress] = useState('');
  const [selectedModules, setSelectedModules] = useState(['Academic', 'Fees', 'Exams']);
  const [planName, setPlanName] = useState(() => plans[0]?.name || 'Standard');
  const [busy, setBusy] = useState(false);

  const toggleModule = (mod) => {
    setSelectedModules((prev) =>
      prev.includes(mod) ? prev.filter((m) => m !== mod) : [...prev, mod]
    );
  };

  const handleSubmit = async () => {
    if (!name.trim() || !isValidEmail(email) || !isValidIndianMobile(phone)) {
      Alert.alert(
        'Validation',
        'Provide a valid college name, official email, and 10-digit Indian mobile.'
      );
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.createCollege({
        name: name.trim(),
        collegeName: name.trim(),
        code: code.trim() || undefined,
        trustSociety: trustSociety.trim() || undefined,
        email: email.trim(),
        phone: phone.trim(),
        state,
        address: address.trim() || state,
        modules: selectedModules,
        planName,
        status: 'Active',
      });
      await refreshPlatform();
      Alert.alert('College Registered', `${name.trim()} added to the platform.`);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Registration Failed', err?.message || 'Unable to register institution.');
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
      >
        <Card style={styles.card}>
          <Text style={styles.modalTitle}>1. Institution Identity</Text>
          <Input label="College / Institution Name *" value={name} onChangeText={setName} />
          <Input label="College Code (Auto if blank)" value={code} onChangeText={setCode} />
          <Input label="Trust / Society Name" value={trustSociety} onChangeText={setTrustSociety} />
          <Input label="Official Email *" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <Input label="Contact Phone (10 digits) *" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
          <Input label="City / Street Address" value={address} onChangeText={setAddress} />

          <Text style={styles.label}>State</Text>
          <View style={styles.chipWrap}>
            {INDIAN_STATES.slice(0, 12).map((st) => (
              <TouchableOpacity
                key={st}
                style={[styles.chip, state === st && styles.chipActive]}
                onPress={() => setState(st)}
              >
                <Text style={[styles.chipText, state === st && styles.chipTextActive]}>{st}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.modalTitle}>2. Subscription Plan & Modules</Text>
          <Text style={styles.label}>Select Plan</Text>
          <View style={styles.chipWrap}>
            {(plans.length > 0 ? plans.map((p) => p.name) : ['Free', 'Standard', 'Enterprise']).map(
              (pn) => (
                <TouchableOpacity
                  key={pn}
                  style={[styles.chip, planName === pn && styles.chipActive]}
                  onPress={() => setPlanName(pn)}
                >
                  <Text style={[styles.chipText, planName === pn && styles.chipTextActive]}>
                    {pn}
                  </Text>
                </TouchableOpacity>
              )
            )}
          </View>

          <Text style={styles.label}>Enabled ERP Modules</Text>
          <View style={styles.chipWrap}>
            {ERP_MODULES_LIST.map((mod) => {
              const on = selectedModules.includes(mod);
              return (
                <TouchableOpacity
                  key={mod}
                  style={[styles.chip, on && styles.chipActive]}
                  onPress={() => toggleModule(mod)}
                >
                  <Text style={[styles.chipText, on && styles.chipTextActive]}>
                    {on ? '✓ ' : ''}
                    {mod}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Button
          title={busy ? 'Registering College...' : 'Register & Activate College'}
          disabled={busy}
          onPress={handleSubmit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  flexOne: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  filterCard: { padding: 14, gap: 10 },
  sectionHeader: { ...typography.title, fontSize: 15, color: colors.text },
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
  label: { ...typography.caption, fontWeight: '700', color: colors.textSecondary, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  btnRow: { flexDirection: 'row', gap: 8 },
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
    maxHeight: '88%',
    gap: 8,
    ...shadows.large,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
