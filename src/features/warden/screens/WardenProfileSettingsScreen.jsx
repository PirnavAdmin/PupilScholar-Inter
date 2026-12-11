import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import wardenApi from '../services/wardenApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function WardenProfileSettingsScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const [outpassAlerts, setOutpassAlerts] = useState(true);
  const [attendanceReminders, setAttendanceReminders] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);

  const handlePasswordChange = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirm password do not match.');
      return;
    }
    try {
      setBusy(true);
      await wardenApi.changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Updated', 'Warden password changed successfully.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to update password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Text style={styles.title}>Warden Account Profile</Text>
        <Text style={styles.rowText}>Name: {user?.name || user?.fullName || 'Hostel Warden'}</Text>
        <Text style={styles.rowText}>Employee ID: {user?.identifier || user?.staffId || '--'}</Text>
        <Text style={styles.rowText}>Email: {user?.email || '--'}</Text>
        <Text style={styles.rowText}>Campus: {user?.campusName || 'Main Campus'}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Operational Alerts</Text>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>New Student Outpass & Leave Requests</Text>
          <Switch value={outpassAlerts} onValueChange={setOutpassAlerts} />
        </View>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>Daily Night Roll-Call Reminders</Text>
          <Switch value={attendanceReminders} onValueChange={setAttendanceReminders} />
        </View>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>Email Summary for Hostel Complaints</Text>
          <Switch value={emailAlerts} onValueChange={setEmailAlerts} />
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Change Security Password</Text>
        <Input
          label="Current Password"
          isPassword
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <Input
          label="New Password"
          isPassword
          value={newPassword}
          onChangeText={setNewPassword}
        />
        <Input
          label="Confirm New Password"
          isPassword
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <Button
          title={busy ? 'Updating...' : 'Update Password'}
          onPress={handlePasswordChange}
          disabled={busy}
        />
      </Card>

      <Button
        title="Sign Out of Warden Portal"
        variant="danger"
        onPress={() => (typeof onLogout === 'function' ? onLogout() : logout())}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 8 },
  title: { ...typography.subtitle, color: colors.text, marginBottom: 4 },
  rowText: { ...typography.body, fontSize: 13, color: colors.textSecondary },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  prefLabel: { ...typography.body, fontSize: 13, flex: 1, paddingRight: 8 },
});
