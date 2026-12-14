import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import inventoryApi from '../services/inventoryApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function InventoryProfileScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const { profile, refreshInventory } = useInventory();

  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingPhone, setSavingPhone] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (profile?.phone) setPhone(profile.phone);
  }, [profile?.phone]);

  const handleSavePhone = async () => {
    if (!phone.trim() || phone.trim().length < 10) {
      Alert.alert('Invalid Phone', 'Enter a valid 10+ digit contact phone number.');
      return;
    }
    try {
      setSavingPhone(true);
      await inventoryApi.updateContactPhone(phone.trim());
      await refreshInventory();
      Alert.alert('Saved', 'Contact phone updated successfully.');
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Unable to update phone.');
    } finally {
      setSavingPhone(false);
    }
  };

  const handlePasswordChange = async () => {
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New password and confirm password must match.');
      return;
    }
    try {
      setSavingPwd(true);
      await inventoryApi.changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Updated', 'Security password updated.');
    } catch (err) {
      Alert.alert('Failed', err?.message || 'Unable to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Text style={styles.title}>Store Manager Profile</Text>
        <Text style={styles.rowText}>
          Employee ID: {profile?.employeeId || user?.identifier || '--'}
        </Text>
        <Text style={styles.rowText}>
          Name: {profile?.name || user?.name || user?.fullName || '--'}
        </Text>
        <Text style={styles.rowText}>Email: {profile?.email || user?.email || '--'}</Text>
        <Text style={styles.rowText}>
          Department: {profile?.department || 'Stores & Inventory'}
        </Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Update Contact Phone</Text>
        <Input
          label="Phone Number"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          placeholder="10-digit mobile number"
        />
        <Button
          title={savingPhone ? 'Saving...' : 'Save Contact Info'}
          onPress={handleSavePhone}
          disabled={savingPhone}
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Change Password</Text>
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
          title={savingPwd ? 'Updating...' : 'Update Password'}
          onPress={handlePasswordChange}
          disabled={savingPwd}
        />
      </Card>

      <Button
        title="Sign Out of Inventory Portal"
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
});
