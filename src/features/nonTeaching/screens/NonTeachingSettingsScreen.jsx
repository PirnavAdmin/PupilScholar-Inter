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
import { useNonTeaching } from '../context/NonTeachingContext';
import { useAuth } from '../../../context/AuthContext';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import OptionSheetModal from '../components/OptionSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const TIMEOUT_OPTIONS = [
  { label: '15 Minutes', value: '15' },
  { label: '30 Minutes', value: '30' },
  { label: '60 Minutes', value: '60' },
  { label: '120 Minutes', value: '120' },
];

export default function NonTeachingSettingsScreen({ onLogout }) {
  const { campuses, selectedCampus, setSelectedCampus } = useNonTeaching();
  const { logout } = useAuth();

  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    smsAlerts: false,
    shiftReminder: true,
    autoLogoutTimeout: '30',
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const [campusSheetOpen, setCampusSheetOpen] = useState(false);
  const [timeoutSheetOpen, setTimeoutSheetOpen] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await nonTeachingApi.getSettings();
        if (res?.data?.preferences) {
          setPrefs((p) => ({ ...p, ...res.data.preferences }));
        }
      } catch (err) {
        console.warn('Settings load error:', err?.message || err);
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
      await nonTeachingApi.updatePreferences(nextPrefs);
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to save preferences.');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async () => {
    if (!allPwdValid) {
      Alert.alert('Invalid Password', 'Please meet all password requirements.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await nonTeachingApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', res?.data?.message || 'Password updated.');
    } catch (err) {
      Alert.alert('Password Error', err?.message || 'Unable to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your current session?', [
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

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Active Campus Card */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>Active Campus Branch</Text>
            <Button title="Switch" size="sm" variant="secondary" onPress={() => setCampusSheetOpen(true)} />
          </View>
          <Text style={styles.campusName}>{selectedCampus?.name || 'Main Campus (HQ)'}</Text>
        </Card>

        {/* Preferences Card */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>Alerts & Shift Preferences</Text>
            {savingPrefs ? <Text style={styles.savingHint}>Saving...</Text> : null}
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Email Alerts</Text>
              <Text style={styles.switchDesc}>Receive payslip, leave & ticket updates via email</Text>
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
              <Text style={styles.switchDesc}>Urgent estate & operational circulars</Text>
            </View>
            <Switch
              value={Boolean(prefs.smsAlerts)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, smsAlerts: v })}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.switchTitle}>Shift Punch Reminders</Text>
              <Text style={styles.switchDesc}>Alert before shift cutoff to avoid missed checkout</Text>
            </View>
            <Switch
              value={Boolean(prefs.shiftReminder)}
              onValueChange={(v) => handleSavePrefs({ ...prefs, shiftReminder: v })}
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

        {/* Change Password */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { marginBottom: spacing.md }]}>Change Password</Text>
          <Input label="Current Password" value={currentPassword} onChangeText={setCurrentPassword} isPassword />
          <Input label="New Password" value={newPassword} onChangeText={setNewPassword} isPassword />
          <Input
            label="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword
            error={confirmPassword && newPassword !== confirmPassword ? 'Passwords do not match' : undefined}
          />
          <View style={styles.rulesBox}>
            {renderRule(pwdChecks.minLength, 'At least 6 characters')}
            {renderRule(pwdChecks.hasUpper, 'At least 1 uppercase letter (A-Z)')}
            {renderRule(pwdChecks.hasNumber, 'At least 1 numeric digit (0-9)')}
            {renderRule(pwdChecks.hasSpecial, 'At least 1 special character')}
          </View>
          <Button title="Update Password" onPress={handleChangePassword} loading={savingPwd} disabled={!allPwdValid} />
        </Card>

        <Card style={styles.card}>
          <Button title="Sign Out" variant="danger" icon="log-out-outline" onPress={handleSignOut} />
        </Card>
      </ScrollView>

      <OptionSheetModal
        visible={campusSheetOpen}
        title="Switch Active Campus"
        options={campuses.map((c) => ({ label: c.name, subtitle: c.code, value: c.id, raw: c }))}
        selectedValue={selectedCampus?.id}
        onSelect={(item) => setSelectedCampus(item.raw)}
        onClose={() => setCampusSheetOpen(false)}
        searchable={false}
      />

      <OptionSheetModal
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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { ...typography.subtitle, color: colors.text },
  campusName: { ...typography.body, fontWeight: '700', color: colors.primary },
  savingHint: { ...typography.caption, color: colors.secondary, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  switchTitle: { ...typography.body, fontWeight: '600', color: colors.text },
  switchDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  timeoutBtn: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: spacing.md },
  timeoutBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryLight, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: borderRadius.md },
  timeoutVal: { ...typography.caption, fontWeight: '700', color: colors.primary },
  rulesBox: { backgroundColor: colors.surface, padding: spacing.sm, borderRadius: borderRadius.md, marginBottom: spacing.md, gap: 4 },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleText: { ...typography.caption, color: colors.textSecondary },
});
