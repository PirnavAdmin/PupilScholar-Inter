import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Modal, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { examCellApi } from '../services/examCellApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ExamCellProfileSettingsScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const [settings, setSettings] = useState({
    emailNotifications: true,
    marksSubmissionAlerts: true,
    certificateRequestAlerts: true,
  });
  const [saving, setSaving] = useState(false);

  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadSettings = useCallback(async () => {
    try {
      const res = await examCellApi.getSettings();
      if (res.data) setSettings((prev) => ({ ...prev, ...res.data }));
    } catch {
      // Keep defaults
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const handleSavePrefs = async () => {
    setSaving(true);
    try {
      await examCellApi.updatePreferences(settings);
      Alert.alert('Saved', 'Exam Cell preferences updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Validation', 'Enter current password and new password (min 6 chars).');
      return;
    }
    setSaving(true);
    try {
      await examCellApi.changePassword({ currentPassword, newPassword });
      setPwdModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Success', 'Password updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of Exam Cell Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => (onLogout ? onLogout() : logout()) },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.heroCard} padding={spacing.lg}>
        <View style={styles.avatarLarge}>
          <Ionicons name="document-text" size={40} color={colors.white} />
        </View>
        <Text style={styles.name}>{user?.name || 'E2E ExamCell'}</Text>
        <Text style={styles.sub}>
          Examination Incharge • ID: {user?.identifier || 'EX-INCHARGE'}
        </Text>
        <Badge text="Exam Cell Authorized" variant="success" style={{ marginTop: spacing.sm }} />
      </Card>

      <Text style={styles.sectionTitle}>Notification Settings</Text>
      <Card style={styles.card} padding={spacing.md}>
        <ToggleRow
          label="Marks Submission Alerts"
          value={settings.marksSubmissionAlerts}
          onValueChange={(v) => setSettings((s) => ({ ...s, marksSubmissionAlerts: v }))}
        />
        <ToggleRow
          label="Certificate Request Alerts"
          value={settings.certificateRequestAlerts}
          onValueChange={(v) => setSettings((s) => ({ ...s, certificateRequestAlerts: v }))}
        />
        <ToggleRow
          label="Email Digests"
          value={settings.emailNotifications}
          onValueChange={(v) => setSettings((s) => ({ ...s, emailNotifications: v }))}
        />
        <Button
          title="Save Preferences"
          variant="primary"
          loading={saving}
          onPress={handleSavePrefs}
          style={{ marginTop: spacing.sm }}
        />
        <Button
          title="Change Password"
          variant="outline"
          onPress={() => setPwdModalVisible(true)}
          style={{ marginTop: spacing.sm }}
        />
      </Card>

      <Button
        title="Sign Out"
        variant="danger"
        size="lg"
        onPress={handleLogout}
        icon={<Ionicons name="log-out-outline" size={20} color={colors.white} />}
      />

      <Modal visible={pwdModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Change Password</Text>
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
            <View style={styles.modalBtns}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setPwdModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Update"
                variant="success"
                size="sm"
                loading={saving}
                onPress={handleChangePassword}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}

function ToggleRow({ label, value, onValueChange }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={Boolean(value)}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.success }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarLarge: {
    width: 76,
    height: 76,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  name: {
    ...typography.title,
    fontSize: 20,
    fontWeight: '700',
  },
  sub: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  card: {
    marginBottom: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
