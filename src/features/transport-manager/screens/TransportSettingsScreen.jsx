import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Modal, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { transportManagerApi } from '../services/transportManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function TransportSettingsScreen() {
  const [settings, setSettings] = useState({
    emailAlerts: true,
    complianceAlerts: true,
    gpsDelayAlerts: true,
    autoRefreshDashboard: true,
  });
  const [saving, setSaving] = useState(false);

  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadSettings = useCallback(async () => {
    try {
      const res = await transportManagerApi.getSettings();
      if (res.data) setSettings((prev) => ({ ...prev, ...res.data }));
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load settings.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSettings();
    }, [loadSettings])
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await transportManagerApi.updatePreferences(settings);
      Alert.alert('Saved', 'Transport manager preferences updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Validation', 'Enter current password and new password (min 6 chars).');
      return;
    }
    setSaving(true);
    try {
      await transportManagerApi.changePassword({ currentPassword, newPassword });
      setPwdModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Updated', 'Password changed successfully.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Notification & Fleet Preferences</Text>
      <Card style={styles.card} padding={spacing.md}>
        <SettingToggle
          label="Regulatory Compliance Alerts"
          value={settings.complianceAlerts}
          onValueChange={(val) => setSettings((s) => ({ ...s, complianceAlerts: val }))}
        />
        <SettingToggle
          label="GPS Delay & Route Alerts"
          value={settings.gpsDelayAlerts}
          onValueChange={(val) => setSettings((s) => ({ ...s, gpsDelayAlerts: val }))}
        />
        <SettingToggle
          label="Email Summary Digests"
          value={settings.emailAlerts}
          onValueChange={(val) => setSettings((s) => ({ ...s, emailAlerts: val }))}
        />
        <SettingToggle
          label="Auto-Refresh Dashboard"
          value={settings.autoRefreshDashboard}
          onValueChange={(val) => setSettings((s) => ({ ...s, autoRefreshDashboard: val }))}
        />

        <Button
          title="Save Preferences"
          variant="primary"
          loading={saving}
          onPress={handleSave}
          style={{ marginTop: spacing.md }}
        />
      </Card>

      <Text style={styles.sectionTitle}>Security</Text>
      <Card style={styles.card} padding={spacing.md}>
        <Button
          title="Change Account Password"
          variant="outline"
          onPress={() => setPwdModalVisible(true)}
        />
      </Card>

      <Modal visible={pwdModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <Input
              label="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              isPassword
              icon="lock-closed-outline"
            />
            <Input
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              isPassword
              icon="key-outline"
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
                onPress={handlePasswordChange}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
}

function SettingToggle({ label, value, onValueChange }) {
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
    flex: 1,
    marginRight: spacing.sm,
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
