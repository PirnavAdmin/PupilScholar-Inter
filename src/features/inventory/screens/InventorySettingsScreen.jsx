import React from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import { useInventory } from '../context/InventoryContext';
import { colors, spacing, typography } from '../../../utils/theme';

export default function InventorySettingsScreen() {
  const { loading, refreshInventory } = useInventory();

  const handleReload = async () => {
    await refreshInventory();
    Alert.alert('Synced', 'Live inventory catalog and ledger reloaded from server.');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <Text style={styles.title}>Notification Preferences</Text>
        <Text style={styles.subText}>
          Portal alert preferences follow your institutional role settings.
        </Text>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>Low Stock Alert Badge</Text>
          <Switch value disabled />
        </View>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>Pending Purchase Order Alerts</Text>
          <Switch value disabled />
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Server Data Sync</Text>
        <Text style={styles.subText}>
          Reload items, suppliers, categories, purchase orders, and live ledger entries from the backend.
        </Text>
        <Button
          title={loading ? 'Reloading...' : 'Reload Live Inventory'}
          onPress={handleReload}
          disabled={loading}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  card: { padding: 14, gap: 8 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  prefLabel: { ...typography.body, fontSize: 13, color: colors.text },
});
