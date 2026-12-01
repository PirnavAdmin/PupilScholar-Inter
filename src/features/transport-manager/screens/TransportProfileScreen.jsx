import React from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function TransportProfileScreen({ onLogout }) {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of Transport Manager Portal?', [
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
          <Ionicons name="git-network" size={42} color={colors.white} />
        </View>
        <Text style={styles.name}>{user?.name || 'K. Venkatesh'}</Text>
        <Text style={styles.role}>
          Transport & Fleet Manager • ID: {user?.identifier || 'TM-201'}
        </Text>
        <Badge text="Authorized Manager" variant="success" style={{ marginTop: spacing.sm }} />
      </Card>

      <Text style={styles.sectionTitle}>Department & Access Scope</Text>
      <Card style={styles.infoCard} padding={spacing.md}>
        <InfoRow label="Role" value="Transport Manager" />
        <InfoRow label="Email" value={user?.email || 'transport.mgr@pupilscholar.edu'} />
        <InfoRow label="Managed Fleet" value="Campus Buses & Vans" />
        <InfoRow label="API Server" value="CMS-Inter (.NET 8 • Port 5167)" />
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
  role: {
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
