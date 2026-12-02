import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { driverApi } from '../services/driverApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function DriverProfileSettingsScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [phone, setPhone] = useState('');
  const [gpsAlerts, setGpsAlerts] = useState(true);
  const [saving, setSaving] = useState(false);

  // Change Password Modal
  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      const res = await driverApi.getProfile();
      setProfile(res.data);
      setPhone(res.data?.phone || '');
      setGpsAlerts(Boolean(res.data?.gpsAlertsEnabled ?? true));
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load driver profile.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleSaveContact = async () => {
    setSaving(true);
    try {
      await driverApi.updateContact({ phone });
      await driverApi.updatePreferences({ gpsAlertsEnabled: gpsAlerts });
      Alert.alert('Saved', 'Driver contact and preferences updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || newPassword.length < 6) {
      Alert.alert('Validation', 'Enter current password and a new password (min 6 chars).');
      return;
    }
    setSaving(true);
    try {
      await driverApi.changePassword({ currentPassword, newPassword });
      setPwdModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Success', 'Your password has been updated.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of Driver Portal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => (onLogout ? onLogout() : logout()),
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.heroCard} padding={spacing.lg}>
        <View style={styles.avatarLarge}>
          <Ionicons name="bus" size={44} color={colors.white} />
        </View>
        <Text style={styles.name}>{profile?.name || user?.name || 'Driver'}</Text>
        <Text style={styles.sub}>
          ID: {profile?.id || user?.identifier || '--'}
          {profile?.assignedRoute ? ` • ${profile.assignedRoute}` : ''}
        </Text>
        <Badge text="Certified Transport Crew" variant="success" style={{ marginTop: spacing.sm }} />
      </Card>

      <Text style={styles.sectionTitle}>License & Assignment</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <InfoRow label="License No" value={profile?.licenseNumber || '--'} />
        <InfoRow label="License Expiry" value={profile?.licenseExpiry || '--'} />
        <InfoRow label="Vehicle" value={profile?.assignedVehicle || '--'} />
        <InfoRow label="Attendant" value={profile?.assignedAttendant || '--'} />
      </Card>

      <Text style={styles.sectionTitle}>Contact & Settings</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <Input
          label="Mobile Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          icon="call-outline"
        />

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>GPS & Trip Alerts</Text>
          <Switch
            value={gpsAlerts}
            onValueChange={setGpsAlerts}
            trackColor={{ false: colors.border, true: colors.success }}
            thumbColor={colors.white}
          />
        </View>

        <Button
          title="Save Changes"
          variant="primary"
          loading={saving}
          onPress={handleSaveContact}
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

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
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
  infoCard: {
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    ...typography.subtitle,
    fontSize: 13,
  },
  infoValue: {
    ...typography.body,
    fontWeight: '600',
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  switchLabel: {
    fontSize: 15,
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
