import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNonTeaching } from '../context/NonTeachingContext';
import { useAuth } from '../../../context/AuthContext';
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '--'}</Text>
    </View>
  );
}

export default function NonTeachingProfileScreen({ navigation, onLogout }) {
  const { profile, setProfile } = useNonTeaching();
  const { logout } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contactForm, setContactForm] = useState({
    mobile: '',
    emergencyContact: '',
    address: '',
  });

  useEffect(() => {
    if (profile) {
      setContactForm({
        mobile: profile.mobile || '',
        emergencyContact: profile.emergencyContact || '',
        address: profile.address || '',
      });
    }
  }, [profile]);

  const handleSaveContact = async () => {
    if (!contactForm.mobile.trim() || !contactForm.emergencyContact.trim() || !contactForm.address.trim()) {
      Alert.alert('Required Fields', 'Mobile, Emergency Contact, and Residential Address cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      const res = await nonTeachingApi.updateContact(contactForm);
      if (res?.data) setProfile(res.data);
      setEditOpen(false);
      Alert.alert('Updated', 'Personal contact information updated.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to update contact details.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'End your Non-Teaching Portal session?', [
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

  const displayName = profile?.fullName || profile?.name || 'Non-Teaching Staff';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'NT';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Profile Header Hero */}
        <Card style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fullName}>{displayName}</Text>
              <Text style={styles.roleLine}>
                {profile?.designation || 'Office Assistant'} • {profile?.department || 'Administration'}
              </Text>
              <View style={styles.badgeRow}>
                <Badge text={profile?.employeeId || '--'} variant="info" />
                <Badge text={profile?.status || 'Active'} variant="success" />
              </View>
            </View>
          </View>
          <Button
            title="Edit Contact Info"
            variant="outline"
            icon="create-outline"
            onPress={() => setEditOpen(true)}
            style={{ marginTop: spacing.md }}
          />
        </Card>

        {/* Employment Details */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Employment & Role Details</Text>
          <InfoRow label="Employee ID" value={profile?.employeeId} />
          <InfoRow label="Department" value={profile?.departmentName || profile?.department} />
          <InfoRow label="Designation" value={profile?.designationName || profile?.designation} />
          <InfoRow label="Reporting Officer" value={profile?.reportingManager} />
          <InfoRow label="Joining Date" value={profile?.joiningDate} />
          <InfoRow label="Employment Type" value={profile?.employmentType} />
          <InfoRow label="Campus Branch" value={profile?.campusName} />
          <InfoRow label="Working Shift" value={profile?.shift} />
        </Card>

        {/* Personal & Contact Details */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Personal & Contact Details</Text>
          <InfoRow label="Official Email" value={profile?.email} />
          <InfoRow label="Mobile Number" value={profile?.mobile} />
          <InfoRow label="Date of Birth" value={profile?.dob} />
          <InfoRow label="Blood Group" value={profile?.bloodGroup} />
          <InfoRow label="Emergency Contact" value={profile?.emergencyContact} />
          <InfoRow label="Residential Address" value={profile?.address} />
          <InfoRow label="Qualification" value={profile?.qualification} />
        </Card>

        {/* Quick Links & Session */}
        <Card style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Shortcuts & Session</Text>
          <Button
            title="Help & Support Desk"
            variant="outline"
            icon="help-buoy-outline"
            onPress={() => navigation.navigate('NonTeachingSupport')}
            style={{ marginBottom: spacing.sm }}
          />
          <Button
            title="Settings & Security"
            variant="outline"
            icon="settings-outline"
            onPress={() => navigation.navigate('NonTeachingSettings')}
            style={{ marginBottom: spacing.sm }}
          />
          <Button
            title="Sign Out"
            variant="danger"
            icon="log-out-outline"
            onPress={handleSignOut}
          />
        </Card>
      </ScrollView>

      {/* Edit Contact Sheet */}
      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Update Contact Information</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)} style={{ padding: 4 }}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={{ padding: spacing.md }}>
              <Input
                label="Mobile Contact *"
                value={contactForm.mobile}
                onChangeText={(v) => setContactForm((p) => ({ ...p, mobile: v }))}
                keyboardType="phone-pad"
              />
              <Input
                label="Emergency Contact *"
                value={contactForm.emergencyContact}
                onChangeText={(v) => setContactForm((p) => ({ ...p, emergencyContact: v }))}
              />
              <Input
                label="Residential Address *"
                value={contactForm.address}
                onChangeText={(v) => setContactForm((p) => ({ ...p, address: v }))}
                multiline
              />
              <Button title="Save Changes" onPress={handleSaveContact} loading={saving} />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  heroCard: { marginBottom: spacing.md },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: colors.white },
  fullName: { ...typography.title, color: colors.text },
  roleLine: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: spacing.xs, marginTop: 6 },
  sectionCard: { marginBottom: spacing.md },
  sectionHeading: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  infoRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: { ...typography.caption, color: colors.textMuted, fontSize: 11 },
  infoValue: { ...typography.body, fontWeight: '600', color: colors.text, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '80%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetTitle: { ...typography.title, color: colors.text },
});
