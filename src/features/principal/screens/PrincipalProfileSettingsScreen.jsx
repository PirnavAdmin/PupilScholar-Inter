import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Modal, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { principalApi, PRINCIPAL_TEAL } from '../services/principalApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function PrincipalProfileSettingsScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const [settings, setSettings] = useState({
    leaveApprovalAlerts: true,
    dailySummaryDigest: true,
    feeMilestoneAlerts: true,
  });
  const [saving, setSaving] = useState(false);

  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadSettings = useCallback(async () => {
    try {
      const res = await principalApi.getSettings();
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
      await principalApi.updatePreferences(settings);
      Alert.alert('Saved', 'Principal alert preferences updated.');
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
      await principalApi.changePassword({ currentPassword, newPassword });
      setPwdModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Updated', 'Password changed successfully.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Principal Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => (onLogout ? onLogout() : logout()) },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.heroCard} padding={spacing.lg}>
        <View style={styles.avatarLarge}>
          <Ionicons name="ribbon" size={40} color={colors.white} />
        </View>
        <Text style={styles.name}>{user?.name || 'Principal'}</Text>
        <Text style={styles.sub}>
          Principal{user?.campusName ? ` • ${user.campusName}` : ''}
        </Text>
        <Badge text="Campus Head" variant="success" style={{ marginTop: spacing.sm }} />
      </Card>

      <Text style={styles.sectionTitle}>Executive Alert Preferences</Text>
      <Card style={styles.card} padding={spacing.md}>
        <ToggleRow
          label="Staff Leave Approval Alerts"
          value={settings.leaveApprovalAlerts}
          onValueChange={(v) => setSettings((s) => ({ ...s, leaveApprovalAlerts: v }))}
        />
        <ToggleRow
          label="Daily Campus Summary Digest"
          value={settings.dailySummaryDigest}
          onValueChange={(v) => setSettings((s) => ({ ...s, dailySummaryDigest: v }))}
        />
        <ToggleRow
          label="Fee Collection Milestones"
          value={settings.feeMilestoneAlerts}
          onValueChange={(v) => setSettings((s) => ({ ...s, feeMilestoneAlerts: v }))}
        />

        <Button
          title="Save Preferences"
          variant="primary"
          loading={saving}
          onPress={handleSavePrefs}
          style={{ marginTop: spacing.sm, backgroundColor: PRINCIPAL_TEAL }}
        />
        <Button
          title="Change Password"
          variant="outline"
          onPress={() => setPwdModalOpen(true)}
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

      <Modal visible={pwdModalOpen} transparent animationType="slide">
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
                onPress={() => setPwdModalOpen(false)}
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
        trackColor={{ false: colors.border, true: PRINCIPAL_TEAL }}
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
    backgroundColor: PRINCIPAL_TEAL,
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
