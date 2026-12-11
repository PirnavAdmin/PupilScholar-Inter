import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { useAuth } from '../../../context/AuthContext';
import { studentApi } from '../../../services/api';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ProfileScreen({ onLogout }) {
  const {
    user: authUser, studentProfile: user, studentProfileLoading,
    studentProfileError, refreshStudentProfile, logout,
  } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});
  const editableFields = ['mobileNumber', 'email', 'address', 'city', 'district', 'state', 'pincode', 'bloodGroup', 'nationality', 'religion', 'fatherMobile', 'motherMobile', 'guardianMobile', 'parentGuardianEmail'];
  const studentName = user?.studentName || (authUser?.role === 'STUDENT' ? 'Student' : '');
  const academicDetails = [user?.academicLevelName, user?.groupName, user?.programName].filter(Boolean).join(' / ');
  const formatDate = (value) => {
    if (!value) return '--';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
  };
  const beginEdit = () => {
    setForm(Object.fromEntries(editableFields.map((key) => [key, user?.[key] || ''])));
    setEditing(true);
  };
  const saveProfile = async () => {
    setSaving(true);
    try {
      await studentApi.updateSelfProfile(form);
      const refreshed = await refreshStudentProfile();
      setEditing(false);
      Alert.alert('Profile updated', refreshed ? 'Your profile details were saved.' : 'Your details were saved, but the profile could not be refreshed.');
    } catch (error) {
      Alert.alert('Unable to save profile', error?.response?.data?.message || error?.response?.data?.Message || error.message || 'Please try again.');
    } finally { setSaving(false); }
  };
  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of PupilScholar?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => typeof onLogout === 'function' ? onLogout() : logout() },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {studentProfileLoading ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : null}
      {studentProfileError && !studentProfileLoading ? (
        <Card style={styles.errorCard} padding={spacing.md}>
          <Text style={styles.errorText}>{studentProfileError}</Text>
          <Button title="Retry" onPress={refreshStudentProfile} size="sm" style={styles.retryButton} />
        </Card>
      ) : null}
      <Card style={styles.profileHeaderCard} padding={spacing.lg}>
        <View style={styles.avatarLarge}>
          <Ionicons name="person" size={48} color={colors.white} />
        </View>
        <Text style={styles.nameText}>{studentName}</Text>
        <Text style={styles.roleText}>
          {[academicDetails, user?.rollNo ? `Roll No: ${user.rollNo}` : null].filter(Boolean).join(' / ') || 'Student profile'}
        </Text>
        <Badge text={user?.status || 'Student'} variant={user?.isActive === false ? 'danger' : 'success'} style={styles.badge} />
      </Card>

      <Text style={styles.sectionTitle}>Academic Particulars</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <InfoRow label="Admission No" value={user?.admissionNo} />
        <InfoRow label="Roll No" value={user?.rollNo} />
        <InfoRow label="Academic Level" value={user?.academicLevelName} />
        <InfoRow label="Group" value={user?.groupName} />
        <InfoRow label="Program" value={user?.programName} />
        <InfoRow label="Board" value={user?.boardName} />
        <InfoRow label="Academic Year" value={user?.academicYearName} />
        <InfoRow label="Campus" value={user?.campusName} />
        <InfoRow label="Admission Date" value={formatDate(user?.admissionDate)} />
        <InfoRow label="Section" value={user?.sectionName} />
        <InfoRow label="Status" value={user?.status} />
      </Card>

      <Text style={styles.sectionTitle}>Personal, Contact & Guardian Details</Text>
      <View style={styles.editHeader}>
        <Text style={styles.editHint}>{editing ? 'Update the contact details you can edit.' : 'Keep your contact details up to date.'}</Text>
        {!editing ? <Button title="Edit Profile" onPress={beginEdit} size="sm" /> : null}
      </View>
      <Card style={styles.infoCard} padding={spacing.md}>
        {editing ? editableFields.map((key) => (
          <InfoRow key={key} label={key === 'parentGuardianEmail' ? 'Guardian Email' : key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())} value={form[key]} editable onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))} />
        )) : (
          <>
            <InfoRow label="Date of Birth" value={formatDate(user?.dateOfBirth)} />
            <InfoRow label="Gender" value={user?.gender} />
            <InfoRow label="Nationality" value={user?.nationality} />
            <InfoRow label="Religion" value={user?.religion} />
            <InfoRow label="Blood Group" value={user?.bloodGroup} />
            <InfoRow label="Email" value={user?.email} />
            <InfoRow label="Mobile Phone" value={user?.mobileNumber} />
            <InfoRow label="Address" value={user?.address} />
            <InfoRow label="City / District" value={[user?.city, user?.district].filter(Boolean).join(', ')} />
            <InfoRow label="State / Pincode" value={[user?.state, user?.pincode].filter(Boolean).join(' - ')} />
            <InfoRow label="Father" value={user?.fatherName} />
            <InfoRow label="Father Mobile" value={user?.fatherMobile} />
            <InfoRow label="Mother" value={user?.motherName} />
            <InfoRow label="Mother Mobile" value={user?.motherMobile} />
            <InfoRow label="Guardian" value={user?.guardianName} />
            <InfoRow label="Guardian Mobile" value={user?.guardianMobile} />
            <InfoRow label="Guardian Email" value={user?.parentGuardianEmail} />
            <InfoRow label="Hall Ticket No" value={user?.hallTicketNumber} />
            <InfoRow label="Bus Route" value={user?.busRoute} />
            <InfoRow label="Hostel Block / Room" value={[user?.hostelBlock, user?.hostelRoom].filter(Boolean).join(' / ')} />
          </>
        )}
      </Card>
      {editing ? (
        <View style={styles.editActions}>
          <Button title="Cancel" variant="outline" onPress={() => setEditing(false)} disabled={saving} />
          <Button title="Save Changes" onPress={saveProfile} loading={saving} />
        </View>
      ) : null}

      <Button title="Sign Out" onPress={handleLogout} variant="danger" size="lg" style={styles.logoutButton}
        icon={<Ionicons name="log-out-outline" size={20} color={colors.white} />} />
    </ScrollView>
  );
}

function InfoRow({ label, value, editable = false, onChangeText }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      {editable ? <TextInput value={value || ''} onChangeText={onChangeText} style={styles.infoInput} /> : <Text style={styles.infoValue}>{value || '--'}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  profileHeaderCard: { alignItems: 'center', backgroundColor: colors.card, marginBottom: spacing.md },
  avatarLarge: { width: 80, height: 80, borderRadius: borderRadius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  nameText: { ...typography.title, fontSize: 20, fontWeight: '700' },
  roleText: { ...typography.body, color: colors.textSecondary, marginTop: 2, textAlign: 'center' },
  badge: { marginTop: spacing.sm },
  sectionTitle: { ...typography.title, marginBottom: spacing.sm, marginTop: spacing.xs },
  infoCard: { marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  infoLabel: { ...typography.subtitle, color: colors.textSecondary, fontSize: 13, flex: 1 },
  infoValue: { ...typography.body, fontWeight: '600', fontSize: 13, flex: 1, textAlign: 'right' },
  logoutButton: { marginTop: spacing.sm },
  loading: { marginVertical: spacing.md },
  errorCard: { marginBottom: spacing.md },
  errorText: { ...typography.body, color: colors.danger },
  retryButton: { marginTop: spacing.sm, alignSelf: 'flex-start' },
  editHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  editHint: { ...typography.body, color: colors.textSecondary, flex: 1, marginRight: spacing.sm },
  infoInput: { ...typography.body, fontWeight: '600', fontSize: 13, flex: 1, textAlign: 'right', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, color: colors.text },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginBottom: spacing.md },
});