import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import { useAuth } from '../../../context/AuthContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import AcademicContextModal from '../components/AcademicContextModal';
import SelectSheetModal from '../components/SelectSheetModal';
import Cms3DIcon from '../components/Cms3DIcon';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const TIMEOUT_OPTIONS = [
  { label: '15 Minutes', value: '15' },
  { label: '30 Minutes (Recommended)', value: '30' },
  { label: '1 Hour', value: '60' },
  { label: '2 Hours', value: '120' },
];

const ACCENT_OPTIONS = [
  { label: 'Royal Blue', value: '#1E3A8A' },
  { label: 'Olive Green', value: '#6F8400' },
  { label: 'Forest Green', value: '#355E3B' },
  { label: 'Deep Teal', value: '#0F766E' },
  { label: 'Royal Violet', value: '#6D28D9' },
];

export default function FacultySettingsScreen({ onLogout }) {
  const insets = useSafeAreaInsets();
  const { profile, selectedCampus, selectedBoard, selectedAcademicYear } = useFaculty();
  const { logout } = useAuth();

  const [staffInfo, setStaffInfo] = useState(null);
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    smsAlerts: false,
    timetableReminder: true,
    autoLogoutTimeout: '30',
    themeMode: 'light',
    accentColor: colors.primary,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const [contextModalOpen, setContextModalOpen] = useState(false);
  const [timeoutSheetOpen, setTimeoutSheetOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await facultyApi.getSettings();
        const data = res?.data || {};
        if (data.preferences) {
          setPrefs((p) => ({ ...p, ...data.preferences }));
        }
        const info = data.staffInfo || data.profile || data.staff || (data.fullName ? data : null);
        if (info) setStaffInfo(info);
      } catch (err) {
        console.warn('Settings load failed:', err?.message || err);
      }
    })();
  }, []);

  const pwdChecks = useMemo(() => {
    const val = newPassword || '';
    return {
      minLength: val.length >= 6,
      hasUpper: /[A-Z]/.test(val),
      hasNumber: /[0-9]/.test(val),
      hasSpecial: /[^A-Za-z0-9]/.test(val),
    };
  }, [newPassword]);

  const metCount = Object.values(pwdChecks).filter(Boolean).length;
  const strengthLabel =
    !newPassword ? '' : metCount <= 1 ? 'Weak' : metCount <= 3 ? 'Medium' : 'Strong';
  const strengthColor =
    metCount <= 1 ? colors.danger : metCount <= 3 ? colors.warning : colors.success;
  const strengthPercent = (metCount / 4) * 100;

  const allPwdValid =
    pwdChecks.minLength &&
    pwdChecks.hasUpper &&
    pwdChecks.hasNumber &&
    pwdChecks.hasSpecial &&
    newPassword !== currentPassword &&
    newPassword === confirmPassword &&
    Boolean(currentPassword);

  const handleSavePrefs = async (nextPrefs) => {
    setPrefs(nextPrefs);
    setSavingPrefs(true);
    try {
      await facultyApi.updatePreferences(nextPrefs);
    } catch (err) {
      Alert.alert('Preference Update Failed', err?.message || 'Unable to save settings.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword) {
      Alert.alert('Required', 'Please enter your current password.');
      return;
    }
    if (!pwdChecks.minLength || !pwdChecks.hasUpper || !pwdChecks.hasNumber || !pwdChecks.hasSpecial) {
      Alert.alert('Weak Password', 'Please satisfy all password strength requirements.');
      return;
    }
    if (newPassword === currentPassword) {
      Alert.alert('Invalid Password', 'New password cannot be the same as your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await facultyApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', res?.data?.message || 'Password updated successfully.');
    } catch (err) {
      Alert.alert('Password Error', err?.message || 'Failed to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your current faculty session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (typeof onLogout === 'function') onLogout();
          else logout();
        },
      },
    ]);
  };

  const renderRule = (met, text) => (
    <View style={styles.ruleRow}>
      <Ionicons
        name={met ? 'checkmark-circle' : 'ellipse-outline'}
        size={16}
        color={met ? colors.success : colors.textMuted}
      />
      <Text style={[styles.ruleText, met && { color: colors.success }]}>{text}</Text>
    </View>
  );

  const infoCard = staffInfo || profile || {};

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Staff Account Info Card (from v1/staff/settings) */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { marginBottom: spacing.sm }]}>Staff Profile Info</Text>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Full Name</Text>
            <Text style={styles.ctxVal}>{infoCard.fullName || '--'}</Text>
          </View>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Employee ID</Text>
            <Text style={styles.ctxVal}>{infoCard.employeeId || '--'}</Text>
          </View>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Department / Role</Text>
            <Text style={styles.ctxVal}>
              {[infoCard.department, infoCard.designation].filter(Boolean).join(' • ') || '--'}
            </Text>
          </View>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Mobile / Email</Text>
            <Text style={styles.ctxVal}>
              {[infoCard.mobile, infoCard.personalEmail || infoCard.email].filter(Boolean).join(' • ') || '--'}
            </Text>
          </View>
          <View style={[styles.ctxRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.ctxLabel}>Emergency Contact</Text>
            <Text style={styles.ctxVal}>
              {infoCard.emergencyContact?.mobile || infoCard.emergencyContactMobile || '--'}
            </Text>
          </View>
        </Card>

        {/* Academic Context Card */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Cms3DIcon name="board" size={20} />
              <Text style={styles.sectionTitle}>Academic Context</Text>
            </View>
            <Button
              title="Switch"
              size="sm"
              variant="secondary"
              onPress={() => setContextModalOpen(true)}
            />
          </View>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Campus</Text>
            <Text style={styles.ctxVal}>{selectedCampus?.name || 'Main Campus'}</Text>
          </View>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Board</Text>
            <Text style={styles.ctxVal}>{selectedBoard?.code || selectedBoard?.name || 'BIEAP'}</Text>
          </View>
          <View style={[styles.ctxRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.ctxLabel}>Academic Year</Text>
            <Text style={styles.ctxVal}>{selectedAcademicYear?.name || '2026-2027'}</Text>
          </View>
        </Card>

        {/* General Settings Card */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Cms3DIcon name="general-settings" size={20} />
              <Text style={styles.sectionTitle}>General Settings</Text>
            </View>
            {savingPrefs ? <Text style={styles.savingHint}>Saving...</Text> : null}
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Email Attendance Alerts</Text>
              <Text style={styles.switchDesc}>Receive daily student absent roll-call confirmation emails</Text>
            </View>
            <Switch
              value={Boolean(prefs.emailAlerts)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, emailAlerts: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>SMS Urgent Alerts</Text>
              <Text style={styles.switchDesc}>Receive SMS for urgent administrative and exam duty notices</Text>
            </View>
            <Switch
              value={Boolean(prefs.smsAlerts)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, smsAlerts: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Timetable Slot Reminders</Text>
              <Text style={styles.switchDesc}>Send advance 15-minute reminders before lecture commencement</Text>
            </View>
            <Switch
              value={Boolean(prefs.timetableReminder)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, timetableReminder: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <TouchableOpacity style={styles.timeoutBtn} onPress={() => setTimeoutSheetOpen(true)}>
            <View>
              <Text style={styles.switchTitle}>Auto-Logout Inactivity Duration</Text>
              <Text style={styles.switchDesc}>Idle session expiration duration</Text>
            </View>
            <View style={styles.timeoutBadge}>
              <Text style={styles.timeoutVal}>{prefs.autoLogoutTimeout || '30'} min</Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} />
            </View>
          </TouchableOpacity>
        </Card>

        {/* Themes & Appearance Card (matching Web FacultySettings.jsx) */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="color-palette-outline" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Themes &amp; Appearance</Text>
            </View>
          </View>
          <View style={styles.ctxRow}>
            <Text style={styles.ctxLabel}>Display Mode</Text>
            <View style={styles.modeWrap}>
              {['light', 'dark'].map((mode) => {
                const active = (prefs.themeMode || 'light') === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.modeChip, active && styles.modeChipActive]}
                    onPress={() => handleSavePrefs({ ...prefs, themeMode: mode })}
                  >
                    <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>
                      {mode === 'light' ? 'Light' : 'Dark'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
          <Text style={[styles.ctxLabel, { marginTop: spacing.sm, marginBottom: spacing.xs }]}>
            Accent Color Palette
          </Text>
          <View style={styles.paletteRow}>
            {ACCENT_OPTIONS.map((opt) => {
              const selected = (prefs.accentColor || colors.primary) === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[styles.swatchChip, selected && { borderColor: opt.value, backgroundColor: `${opt.value}14` }]}
                  onPress={() => handleSavePrefs({ ...prefs, accentColor: opt.value })}
                >
                  <View style={[styles.swatchDot, { backgroundColor: opt.value }]} />
                  <Text style={styles.swatchText}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        {/* Change Password Card */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { marginBottom: spacing.md }]}>Change Password</Text>
          <Input
            label="Current Password"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            isPassword
          />
          <Input
            label="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            isPassword
          />
          <Input
            label="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Passwords do not match'
                : undefined
            }
          />

          <View style={styles.rulesBox}>
            {newPassword.length > 0 && (
              <View style={{ marginBottom: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={styles.ruleText}>Password Strength</Text>
                  <Text style={[styles.ruleText, { color: strengthColor, fontWeight: '700' }]}>
                    {strengthLabel}
                  </Text>
                </View>
                <View style={styles.strengthTrack}>
                  <View
                    style={[
                      styles.strengthFill,
                      { width: `${strengthPercent}%`, backgroundColor: strengthColor },
                    ]}
                  />
                </View>
              </View>
            )}
            {renderRule(pwdChecks.minLength, 'At least 6 characters')}
            {renderRule(pwdChecks.hasUpper, 'At least 1 uppercase letter (A-Z)')}
            {renderRule(pwdChecks.hasNumber, 'At least 1 numeric digit (0-9)')}
            {renderRule(pwdChecks.hasSpecial, 'At least 1 special character (!@#$...)')}
            {confirmPassword.length > 0 && (
              <Text
                style={[
                  styles.ruleText,
                  {
                    marginTop: 4,
                    fontWeight: '700',
                    color: newPassword === confirmPassword ? colors.success : colors.danger,
                  },
                ]}
              >
                {newPassword === confirmPassword ? '✓ Passwords match' : '✕ Passwords do not match'}
              </Text>
            )}
          </View>

          <Button
            title="Update Password"
            onPress={handleChangePassword}
            loading={savingPwd}
            disabled={!allPwdValid}
          />
        </Card>

        {/* Session Card */}
        <Card style={styles.card}>
          <Button
            title="Sign Out"
            variant="danger"
            icon="log-out-outline"
            onPress={handleSignOut}
          />
        </Card>
      </ScrollView>

      <AcademicContextModal visible={contextModalOpen} onClose={() => setContextModalOpen(false)} />
      <SelectSheetModal
        visible={timeoutSheetOpen}
        title="Auto-Logout Timeout"
        options={TIMEOUT_OPTIONS}
        selectedValue={String(prefs.autoLogoutTimeout || '30')}
        onSelect={(item) => handleSavePrefs({ ...prefs, autoLogoutTimeout: item.value })}
        onClose={() => setTimeoutSheetOpen(false)}
        searchable={false}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { marginBottom: spacing.md },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: { ...typography.subtitle, color: colors.text },
  savingHint: { ...typography.caption, color: colors.secondary, fontWeight: '600' },
  ctxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  ctxLabel: { ...typography.caption, color: colors.textSecondary },
  ctxVal: { ...typography.body, fontWeight: '600', color: colors.text, flexShrink: 1, maxWidth: '62%', textAlign: 'right' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  switchTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  switchDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  timeoutBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
  },
  timeoutBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
  },
  timeoutVal: { ...typography.caption, fontWeight: '700', color: colors.primary },
  rulesBox: {
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  strengthTrack: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleText: { ...typography.caption, color: colors.textSecondary },
  modeWrap: { flexDirection: 'row', gap: 6 },
  modeChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  modeChipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  modeChipTextActive: { color: colors.white },
  paletteRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  swatchDot: { width: 12, height: 12, borderRadius: 6 },
  swatchText: { ...typography.caption, fontWeight: '600', color: colors.text },
});
