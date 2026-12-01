import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { useAuth } from '../../../context/AuthContext';
import { useParent } from '../context/ParentContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ParentProfileScreen({ onLogout }) {
  const { user, logout } = useAuth();
  const { childrenList } = useParent();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Parent Portal?', [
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
          <Ionicons name="people" size={40} color={colors.white} />
        </View>
        <Text style={styles.name}>{user?.name || 'E2E Parent'}</Text>
        <Text style={styles.sub}>
          Parent / Guardian Account • {childrenList.length} Enrolled Children
        </Text>
        <Badge text="Verified Parent" variant="success" style={{ marginTop: spacing.sm }} />
      </Card>

      <Text style={styles.sectionTitle}>Parent Details</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <InfoRow label="Account ID" value={user?.identifier || 'PAR-001'} />
        <InfoRow label="Email" value={user?.email || 'parent@pirnav.edu'} />
        <InfoRow label="Enrolled Children" value={childrenList.map((c) => c.name).join(', ') || '--'} />
      </Card>

      <Button
        title="Sign Out"
        variant="danger"
        size="lg"
        onPress={handleLogout}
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
    textAlign: 'center',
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
});
