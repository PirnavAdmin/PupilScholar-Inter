import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFaculty } from '../context/FacultyContext';
import { useAuth } from '../../../context/AuthContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import AcademicContextModal from '../components/AcademicContextModal';
import SelectSheetModal from '../components/SelectSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const TIMEOUT_OPTIONS = [
  { label: '15 Minutes', value: '15' },
  { label: '30 Minutes', value: '30' },
  { label: '60 Minutes', value: '60' },
  { label: '120 Minutes', value: '120' },
];

export default function FacultySettingsScreen({ onLogout }) {
  const { profile, selectedCampus, selectedBoard, selectedAcademicYear } = useFaculty();
  const { logout } = useAuth();

  const [staffInfo, setStaffInfo] = useState(null);
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    smsAlerts: false,
    timetableReminder: true,
    autoLogoutTimeout: '30',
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

  const allPwdValid =
    pwdChecks.minLength &&
    pwdChecks.hasUpper &&
    pwdChecks.hasNumber &&
    pwdChecks.hasSpecial &&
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
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.container}>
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
            <Text style={styles.sectionTitle}>Academic Context</Text>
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

        {/* Preferences Card */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>Notification & App Preferences</Text>
            {savingPrefs ? <Text style={styles.savingHint}>Saving...</Text> : null}
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Email Alerts</Text>
              <Text style={styles.switchDesc}>Receive payslip, leave & exam duty notifications by email</Text>
            </View>
            <Switch
              value={Boolean(prefs.emailAlerts)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, emailAlerts: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>SMS Alerts</Text>
              <Text style={styles.switchDesc}>Urgent timetable substitution & emergency campus SMS</Text>
            </View>
            <Switch
              value={Boolean(prefs.smsAlerts)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, smsAlerts: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Timetable Reminders</Text>
              <Text style={styles.switchDesc}>Remind 10 minutes before scheduled lecture periods</Text>
            </View>
            <Switch
              value={Boolean(prefs.timetableReminder)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, timetableReminder: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <TouchableOpacity style={styles.timeoutBtn} onPress={() => setTimeoutSheetOpen(true)}>
            <View>
              <Text style={styles.switchTitle}>Auto-Logout Timeout</Text>
              <Text style={styles.switchDesc}>Idle session expiration duration</Text>
            </View>
            <View style={styles.timeoutBadge}>
              <Text style={styles.timeoutVal}>{prefs.autoLogoutTimeout || '30'} min</Text>
              <Ionicons name="chevron-down" size={16} color={colors.primary} />
            </View>
          </TouchableOpacity>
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
            {renderRule(pwdChecks.minLength, 'At least 6 characters')}
            {renderRule(pwdChecks.hasUpper, 'At least 1 uppercase letter (A-Z)')}
            {renderRule(pwdChecks.hasNumber, 'At least 1 numeric digit (0-9)')}
            {renderRule(pwdChecks.hasSpecial, 'At least 1 special character (!@#$...)')}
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
    </View>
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
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  ctxLabel: { ...typography.caption, color: colors.textSecondary },
  ctxVal: { ...typography.body, fontWeight: '600', color: colors.text },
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
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleText: { ...typography.caption, color: colors.textSecondary },
});
