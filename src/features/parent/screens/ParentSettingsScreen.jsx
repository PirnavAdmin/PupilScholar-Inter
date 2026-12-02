import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useAuth } from '../../../context/AuthContext';
import { parentApi } from '../services/parentApi';

const DEFAULT_PREFS = {
  smsAlerts: true,
  whatsappAlerts: true,
  emailAlerts: true,
  attendanceAlerts: true,
  feeReminders: true,
  examAlerts: true,
};

const PREF_ROWS = [
  { key: 'smsAlerts', label: 'SMS Alerts', desc: 'Receive attendance and fee alerts via SMS' },
  { key: 'whatsappAlerts', label: 'WhatsApp Updates', desc: 'Circulars and fee receipts on WhatsApp' },
  { key: 'emailAlerts', label: 'Email Digests', desc: 'Weekly academic and attendance summary' },
  { key: 'attendanceAlerts', label: 'Daily Attendance Alerts', desc: 'Instant notification when marked absent' },
  { key: 'feeReminders', label: 'Fee Due Reminders', desc: 'Alerts ahead of installment due dates' },
  { key: 'examAlerts', label: 'Exam & Result Alerts', desc: 'Schedule releases and marks publication' },
];

export default function ParentSettingsScreen({ onLogout }) {
  const { logout } = useAuth();
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState(null);

  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  useEffect(() => {
    const loadPrefs = async () => {
      try {
        const res = await parentApi.getUserPreferences();
        if (res && typeof res === 'object') {
          setPrefs((prev) => ({ ...prev, ...res }));
        }
      } catch {
        // Keep defaults on transient fetch failure
      } finally {
        setLoading(false);
      }
    };
    loadPrefs();
  }, []);

  const handleToggle = async (key) => {
    const nextPrefs = { ...prefs, [key]: !prefs[key] };
    setPrefs(nextPrefs);
    setSavingKey(key);
    try {
      await parentApi.saveUserPreferences(nextPrefs);
    } catch {
      setPrefs(prefs);
      Alert.alert('Save Failed', 'Unable to update notification preferences on the server.');
    } finally {
      setSavingKey(null);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Required', 'Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirmation do not match.');
      return;
    }
    setChangingPwd(true);
    try {
      await parentApi.changeParentPassword({ oldPassword, newPassword, confirmPassword });
      setPwdModalVisible(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Success', 'Your password has been updated.');
    } catch (e) {
      Alert.alert('Error', e?.message || 'Unable to change password.');
    } finally {
      setChangingPwd(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Do you want to sign out of Parent Portal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (typeof onLogout === 'function') onLogout();
          else logout?.();
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notification Preferences</Text>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.md }} />
        ) : (
          PREF_ROWS.map((row) => (
            <View key={row.key} style={styles.prefRow}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text style={styles.prefLabel}>{row.label}</Text>
                <Text style={styles.prefDesc}>{row.desc}</Text>
              </View>
              <Switch
                value={Boolean(prefs[row.key])}
                onValueChange={() => handleToggle(row.key)}
                disabled={savingKey === row.key}
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={prefs[row.key] ? colors.primary : colors.textMuted}
              />
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Account Security</Text>
        <TouchableOpacity style={styles.actionRow} onPress={() => setPwdModalVisible(true)}>
          <View style={styles.actionLeft}>
            <Ionicons name="key-outline" size={20} color={colors.primary} />
            <Text style={styles.actionTitle}>Change Password</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionRow, { borderTopWidth: 1, borderTopColor: colors.border }]}
          onPress={confirmLogout}
        >
          <View style={styles.actionLeft}>
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            <Text style={[styles.actionTitle, { color: colors.danger }]}>Sign Out</Text>
          </View>
        </TouchableOpacity>
      </View>

      <Modal visible={pwdModalVisible} transparent animationType="slide" onRequestClose={() => setPwdModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Parent Password</Text>
              <TouchableOpacity onPress={() => setPwdModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Current Password</Text>
            <TextInput style={styles.input} value={oldPassword} onChangeText={setOldPassword} secureTextEntry placeholder="Enter current password" />
            <Text style={styles.inputLabel}>New Password</Text>
            <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry placeholder="Enter new password" />
            <Text style={styles.inputLabel}>Confirm New Password</Text>
            <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry placeholder="Confirm new password" />
            <TouchableOpacity style={styles.saveBtn} onPress={handleChangePassword} disabled={changingPwd}>
              {changingPwd ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveBtnText}>Update Password</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.xs },
  prefRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  prefLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  prefDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm + 4 },
  actionLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actionTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text },
  inputLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.sm, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 2, fontSize: 14, color: colors.text, backgroundColor: colors.surface },
  saveBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, alignItems: 'center', marginTop: spacing.lg },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
