import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ProfileScreen({ navigation, route, onLogout }) {
  const { user: authUser, logout } = useAuth();
  const user = route?.params?.user || authUser || {
    name: 'Ponnapula Naveen',
    identifier: '24021001',
    role: 'STUDENT',
    stream: 'Intermediate 2nd Year (MPC)',
    email: 'naveenponnapula0@gmail.com',
    phone: '+91 98765 43210',
    admissionYear: '2025 - 2027',
    section: 'Section A',
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of PupilScholar?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => {
          if (onLogout) {
            onLogout();
          } else {
            logout();
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.profileHeaderCard} padding={spacing.lg}>
        <View style={styles.avatarLarge}>
          <Ionicons name="person" size={48} color={colors.white} />
        </View>
        <Text style={styles.nameText}>{user.name}</Text>
        <Text style={styles.roleText}>
          {user.stream} • Roll: {user.identifier}
        </Text>
        <Badge text="Active Student" variant="success" style={styles.badge} />
      </Card>

      <Text style={styles.sectionTitle}>Academic Particulars</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <InfoRow label="Admission No" value={user.identifier} />
        <InfoRow label="Stream / Group" value="MPC (Maths, Physics, Chem)" />
        <InfoRow label="Current Class" value="Inter 2nd Year (Senior Inter)" />
        <InfoRow label="Section" value={user.section} />
        <InfoRow label="Academic Batch" value={user.admissionYear} />
      </Card>

      <Text style={styles.sectionTitle}>Contact & Guardian Details</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <InfoRow label="Email" value={user.email} />
        <InfoRow label="Mobile Phone" value={user.phone} />
        <InfoRow label="Guardian Name" value="Ponnapula S." />
        <InfoRow label="Campus Bus Route" value="Route #12 (Miyapur - College)" />
      </Card>

      <Button
        title="Sign Out"
        onPress={handleLogout}
        variant="danger"
        size="lg"
        style={styles.logoutButton}
        icon={<Ionicons name="log-out-outline" size={20} color={colors.white} />}
      />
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
  profileHeaderCard: {
    alignItems: 'center',
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  nameText: {
    ...typography.title,
    fontSize: 20,
    fontWeight: '700',
  },
  roleText: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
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
    color: colors.textSecondary,
    fontSize: 13,
  },
  infoValue: {
    ...typography.body,
    fontWeight: '600',
    fontSize: 13,
  },
  logoutButton: {
    marginTop: spacing.sm,
  },
});
