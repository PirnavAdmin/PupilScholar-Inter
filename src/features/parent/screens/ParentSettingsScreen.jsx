import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Modal, Alert } from 'react-native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { parentApi } from '../services/parentApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentSettingsScreen() {
  const [attendanceAlerts, setAttendanceAlerts] = useState(true);
  const [feeReminders, setFeeReminders] = useState(true);
  const [examNotifications, setExamNotifications] = useState(true);

  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Validation', 'Enter current password and new password (min 6 chars).');
      return;
    }
    setSaving(true);
    try {
      await parentApi.changePassword({ currentPassword, newPassword });
      setPwdModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Success', 'Parent account password updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Parent Alert Preferences</Text>
      <Card style={styles.card} padding={spacing.md}>
        <SettingRow
          label="Daily Attendance SMS / Push"
          value={attendanceAlerts}
          onValueChange={setAttendanceAlerts}
        />
        <SettingRow
          label="Fee Due & Receipt Alerts"
          value={feeReminders}
          onValueChange={setFeeReminders}
        />
        <SettingRow
          label="Exam Schedules & Results"
          value={examNotifications}
          onValueChange={setExamNotifications}
        />
      </Card>

      <Text style={styles.sectionTitle}>Account Security</Text>
      <Card style={styles.card} padding={spacing.md}>
        <Button
          title="Change Password"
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

function SettingRow({ label, value, onValueChange }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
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
