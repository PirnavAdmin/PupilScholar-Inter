import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import canteenManagerApi from '../services/canteenManagerApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function CanteenMgrSettingsScreen() {
  const [tab, setTab] = useState('payments'); // 'payments' | 'rules'
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [upiEnabled, setUpiEnabled] = useState(true);
  const [upiVpa, setUpiVpa] = useState('');
  const [upiMerchantName, setUpiMerchantName] = useState('');
  const [campusWalletEnabled, setCampusWalletEnabled] = useState(true);
  const [maxBalance, setMaxBalance] = useState('1000');
  const [minTopUp, setMinTopUp] = useState('50');
  const [maxTopUp, setMaxTopUp] = useState('500');
  const [cashEnabled, setCashEnabled] = useState(true);

  const [gstPercent, setGstPercent] = useState('5');
  const [packagingFee, setPackagingFee] = useState('5');
  const [enablePackagingFee, setEnablePackagingFee] = useState(true);

  const loadSettings = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const res = await canteenManagerApi.getSettings();
      const s = res.data || {};
      setUpiEnabled(s.upiEnabled ?? s.allowUpi ?? true);
      setUpiVpa(s.upiVpa || '');
      setUpiMerchantName(s.upiMerchantName || '');
      setCampusWalletEnabled(s.campusWalletEnabled ?? s.allowWallet ?? true);
      setMaxBalance(String(s.campusWalletMaxBalance ?? 1000));
      setMinTopUp(String(s.walletMinTopUpAmount ?? 50));
      setMaxTopUp(String(s.walletMaxTopUpAmount ?? 500));
      setCashEnabled(s.cashOnCounterEnabled ?? s.allowCash ?? true);
      setGstPercent(String(s.gstPercent ?? 5));
      setPackagingFee(String(s.packagingFee ?? 5));
      setEnablePackagingFee(s.enablePackagingFee !== false);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSettings(false);
    }, [loadSettings])
  );

  const handleSavePayments = async () => {
    if (upiEnabled && !upiVpa.includes('@')) {
      Alert.alert('Invalid VPA', 'Merchant VPA must contain "@".');
      return;
    }
    const maxB = Number(maxBalance);
    const minT = Number(minTopUp);
    const maxT = Number(maxTopUp);
    if (campusWalletEnabled && (minT < 50 || maxT < minT || maxB <= minT)) {
      Alert.alert('Invalid Wallet Limits', 'Ensure Min >= 50, Max Top-Up >= Min, Max Balance > Min.');
      return;
    }
    try {
      setSaving(true);
      await canteenManagerApi.updatePaymentSettings({
        upiEnabled,
        allowUpi: upiEnabled,
        upiVpa: upiVpa.trim(),
        upiMerchantName: upiMerchantName.trim(),
        campusWalletEnabled,
        allowWallet: campusWalletEnabled,
        campusWalletMaxBalance: maxB,
        walletMinTopUpAmount: minT,
        walletMaxTopUpAmount: maxT,
        cashOnCounterEnabled: cashEnabled,
        allowCash: cashEnabled,
      });
      Alert.alert('Saved', 'Payment gateway & wallet governance updated.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to save payment settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRules = async () => {
    try {
      setSaving(true);
      await canteenManagerApi.updateOrderRules({
        gstPercent: Number(gstPercent) >= 0 ? Number(gstPercent) : 5,
        packagingFee: Number(packagingFee) >= 0 ? Number(packagingFee) : 5,
        enablePackagingFee,
      });
      Alert.alert('Saved', 'Order billing & tax rules updated.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to save order rules.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadSettings(true)}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.chipWrap}>
        {[
          { key: 'payments', label: 'Payments & Wallet' },
          { key: 'rules', label: 'Order Rules & Tax' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tabPill, tab === t.key && styles.tabPillActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabPillText, tab === t.key && styles.tabPillTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'payments' ? (
        <Card style={styles.card}>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Enable UPI Payments</Text>
            <Switch value={upiEnabled} onValueChange={setUpiEnabled} />
          </View>
          <Input label="Merchant UPI VPA" value={upiVpa} onChangeText={setUpiVpa} />
          <Input label="Merchant Display Name" value={upiMerchantName} onChangeText={setUpiMerchantName} />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Enable Campus Wallet</Text>
            <Switch value={campusWalletEnabled} onValueChange={setCampusWalletEnabled} />
          </View>
          <Input label="Max Wallet Balance (INR)" keyboardType="numeric" value={maxBalance} onChangeText={setMaxBalance} />
          <Input label="Min Top-Up Amount (INR)" keyboardType="numeric" value={minTopUp} onChangeText={setMinTopUp} />
          <Input label="Max Single Top-Up (INR)" keyboardType="numeric" value={maxTopUp} onChangeText={setMaxTopUp} />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Pay Cash at Counter</Text>
            <Switch value={cashEnabled} onValueChange={setCashEnabled} />
          </View>

          <Button
            title={saving ? 'Saving...' : 'Save Payment Settings'}
            onPress={handleSavePayments}
            disabled={saving}
          />
        </Card>
      ) : (
        <Card style={styles.card}>
          <Input label="GST Rate (%)" keyboardType="numeric" value={gstPercent} onChangeText={setGstPercent} />
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Apply Takeaway Packaging Fee</Text>
            <Switch value={enablePackagingFee} onValueChange={setEnablePackagingFee} />
          </View>
          <Input label="Packaging Fee (INR)" keyboardType="numeric" value={packagingFee} onChangeText={setPackagingFee} />
          <Button
            title={saving ? 'Saving...' : 'Save Order Rules'}
            onPress={handleSaveRules}
            disabled={saving}
          />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabPillText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabPillTextActive: { color: colors.white },
  card: { padding: 14, gap: 10 },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchLabel: { ...typography.body, fontWeight: '600', color: colors.text },
});
