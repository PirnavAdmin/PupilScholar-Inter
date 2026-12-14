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
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useSuperAdmin } from '../context/SuperAdminContext';
import superAdminMobileApi from '../services/superAdminMobileApi';
import {
  badgeVariantForStatus,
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

export function SaAdminsScreen({ navigation }) {
  const { admins, users, colleges, loading, refreshPlatform } = useSuperAdmin();
  const [mode, setMode] = useState('admins'); // 'admins' | 'users'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const source = mode === 'admins' ? admins : users;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return source.filter((u) => {
      const status =
        u.accountStatus || u.status || (u.active === false ? 'Inactive' : 'Active');
      if (
        statusFilter !== 'ALL' &&
        String(status).toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${u.name || u.fullName || ''} ${u.email || ''} ${u.collegeName || ''} ${u.role || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [source, search, statusFilter]);

  const handleToggleAccess = (u) => {
    const id = u.userId || u.id;
    const isActive =
      String(u.accountStatus || u.status || '').toLowerCase() === 'active' ||
      u.active === true;
    const nextStatus = isActive ? 'Inactive' : 'Active';
    Alert.alert(
      `${isActive ? 'Disable' : 'Enable'} Account?`,
      `Change access status for ${u.name || u.fullName} to ${nextStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: nextStatus,
          onPress: async () => {
            try {
              setBusy(true);
              await superAdminMobileApi.updateUserStatus(id, nextStatus);
              await refreshPlatform();
            } catch (err) {
              Alert.alert('Error', err?.message || 'Unable to update user status.');
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleResendCreds = async (u) => {
    const id = u.userId || u.id;
    try {
      setBusy(true);
      await superAdminMobileApi.resendCollegeAdminCredentials(id);
      Alert.alert('Sent', `Welcome credentials resent to ${u.email}.`);
    } catch (err) {
      Alert.alert('Failed', err?.message || 'Unable to resend credentials.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetTarget || newPassword.length < 8) {
      Alert.alert('Validation', 'Enter a new password of at least 8 characters.');
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.resetUserPassword(
        resetTarget.userId || resetTarget.id,
        newPassword
      );
      setResetTarget(null);
      setNewPassword('');
      Alert.alert('Updated', 'User password reset successfully.');
    } catch (err) {
      Alert.alert('Reset Failed', err?.message || 'Unable to reset password.');
    } finally {
      setBusy(false);
    }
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
      <View style={styles.chipWrap}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'admins' && styles.modeBtnActive]}
          onPress={() => setMode('admins')}
        >
          <Text style={[styles.modeText, mode === 'admins' && styles.modeTextActive]}>
            College Admins ({admins.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'users' && styles.modeBtnActive]}
          onPress={() => setMode('users')}
        >
          <Text style={[styles.modeText, mode === 'users' && styles.modeTextActive]}>
            Global Users ({users.length})
          </Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.filterCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionHeader}>Accounts ({filtered.length})</Text>
          <Button
            title="+ Add Admin"
            size="sm"
            onPress={() => navigation.navigate('SaAddCollegeAdmin')}
          />
        </View>
        <Input
          icon="search-outline"
          placeholder="Search name, email, college..."
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.chipWrap}>
          {['ALL', 'Active', 'Inactive'].map((st) => (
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
          <Text style={styles.emptyText}>No accounts match your filter.</Text>
        </Card>
      ) : (
        filtered.map((u, idx) => {
          const st =
            u.accountStatus || u.status || (u.active === false ? 'Inactive' : 'Active');
          const cName =
            u.collegeName ||
            colleges.find((c) => String(c.collegeId || c.id) === String(u.collegeId))?.name ||
            '--';
          return (
            <Card key={u.id ?? u.userId ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(u, 'fullName', 'name')}</Text>
                  <Text style={styles.subText}>{readVal(u, 'email')}</Text>
                  <Text style={styles.subText}>
                    {u.role || 'CollegeAdmin'} • {cName}
                  </Text>
                </View>
                <Badge text={st} variant={badgeVariantForStatus(st)} />
              </View>

              <View style={styles.btnRow}>
                <Button
                  title={String(st).toLowerCase() === 'active' ? 'Suspend' : 'Activate'}
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onPress={() => handleToggleAccess(u)}
                  style={styles.flexOne}
                />
                {mode === 'admins' ? (
                  <Button
                    title="Resend Creds"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onPress={() => handleResendCreds(u)}
                    style={styles.flexOne}
                  />
                ) : null}
                <Button
                  title="Reset PW"
                  size="sm"
                  disabled={busy}
                  onPress={() => {
                    setResetTarget(u);
                    setNewPassword('');
                  }}
                  style={styles.flexOne}
                />
              </View>
            </Card>
          );
        })
      )}

      {/* Reset Password Modal */}
      <Modal
        visible={Boolean(resetTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setResetTarget(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                Reset Password: {resetTarget?.name || resetTarget?.fullName}
              </Text>
              <Input
                label="New Password (min 8 chars) *"
                isPassword
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <View style={styles.btnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setResetTarget(null)}
                  style={styles.flexOne}
                />
                <Button
                  title={busy ? 'Resetting...' : 'Update Password'}
                  disabled={busy}
                  onPress={handleResetPassword}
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

export function SaAddCollegeAdminScreen({ route, navigation }) {
  const { colleges, refreshPlatform } = useSuperAdmin();
  const [collegeId, setCollegeId] = useState(
    route?.params?.collegeId || String(colleges[0]?.collegeId || colleges[0]?.id || '')
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!collegeId || !fullName.trim() || !isValidEmail(email) || !isValidIndianMobile(phone)) {
      Alert.alert(
        'Validation',
        'Select a college and enter valid name, email, and 10-digit Indian mobile.'
      );
      return;
    }
    if (password && password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters.');
      return;
    }
    if (password && password !== confirmPassword) {
      Alert.alert('Mismatch', 'Password and Confirm Password do not match.');
      return;
    }
    try {
      setBusy(true);
      await superAdminMobileApi.createCollegeAdmin({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        collegeId: Number(collegeId) || collegeId,
        username: username.trim() || undefined,
        password: password || undefined,
        active: true,
        sendWelcomeEmail,
      });
      await refreshPlatform();
      Alert.alert('Admin Created', `College Admin ${fullName.trim()} added.`);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Failed', err?.message || 'Unable to create college admin.');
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
          <Text style={styles.modalTitle}>Assign Institution</Text>
          <View style={styles.chipWrap}>
            {colleges.map((c) => {
              const cid = String(c.collegeId || c.id);
              const active = cid === String(collegeId);
              return (
                <TouchableOpacity
                  key={cid}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCollegeId(cid)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.modalTitle}>Administrator Details</Text>
          <Input label="Full Name *" value={fullName} onChangeText={setFullName} />
          <Input
            label="Email *"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Input
            label="Mobile (10 digits) *"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
          <Input
            label="Username (Optional)"
            value={username}
            onChangeText={setUsername}
          />
          <Input
            label="Initial Password (Optional - auto-generated if empty)"
            isPassword
            value={password}
            onChangeText={setPassword}
          />
          {password ? (
            <Input
              label="Confirm Password *"
              isPassword
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
          ) : null}

          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setSendWelcomeEmail((p) => !p)}
          >
            <Text style={styles.subText}>Send Welcome Email with Login Credentials</Text>
            <Badge
              text={sendWelcomeEmail ? 'Enabled' : 'Disabled'}
              variant={sendWelcomeEmail ? 'success' : 'neutral'}
            />
          </TouchableOpacity>
        </Card>

        <Button
          title={busy ? 'Creating Admin...' : 'Create College Admin'}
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
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeBtn: {
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeText: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
  modeTextActive: { color: colors.white },
  filterCard: { padding: 14, gap: 10 },
  sectionHeader: { ...typography.title, fontSize: 15, color: colors.text },
  card: { padding: 14, gap: 8 },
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
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
  },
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
});
