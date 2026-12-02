import React, { useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useAuth } from '../../../context/AuthContext';
import { useParent } from '../context/ParentContext';

export default function ParentProfileScreen({ navigation, onLogout }) {
  const { logout } = useAuth();
  const { parentUser, availableChildren, setContactOverrides, refreshAll } = useParent();

  const [refreshing, setRefreshing] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [mobile, setMobile] = useState(parentUser?.mobile || '');
  const [email, setEmail] = useState(parentUser?.email || '');
  const [address, setAddress] = useState(parentUser?.address || '');

  const initials = String(parentUser?.name || 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const openEditModal = () => {
    setMobile(parentUser?.mobile || '');
    setEmail(parentUser?.email || '');
    setAddress(parentUser?.address || '');
    setEditVisible(true);
  };

  const handleSaveOverrides = () => {
    setContactOverrides({
      mobile: mobile.trim(),
      email: email.trim(),
      address: address.trim(),
    });
    setEditVisible(false);
    Alert.alert('Updated', 'Guardian contact details updated locally for this session.');
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of the Parent Portal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          if (typeof onLogout === 'function') onLogout();
          else logout?.();
        },
      },
    ]);
  };

  const rows = [
    { label: 'Primary Mobile', value: parentUser?.mobile || '—', icon: 'call-outline' },
    { label: 'Alternate Mobile', value: parentUser?.altMobile || '—', icon: 'phone-portrait-outline' },
    { label: 'Primary Email', value: parentUser?.email || '—', icon: 'mail-outline' },
    { label: 'Alternate Email', value: parentUser?.altEmail || '—', icon: 'at-outline' },
    { label: 'Emergency Helpline', value: parentUser?.emergencyPhone || '—', icon: 'medkit-outline' },
    { label: 'Aadhaar (Masked)', value: parentUser?.aadhaarMasked || '—', icon: 'card-outline' },
    { label: 'Residential Address', value: parentUser?.address || '—', icon: 'location-outline' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.heroCard}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.heroName}>{parentUser?.name || 'Parent / Guardian'}</Text>
        <Text style={styles.heroRole}>{parentUser?.relation || 'Guardian'}</Text>
        <View style={styles.verifiedPill}>
          <Ionicons name="shield-checkmark" size={14} color={colors.success} />
          <Text style={styles.verifiedText}>Verified Guardian</Text>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={openEditModal}>
          <Ionicons name="create-outline" size={16} color={colors.primary} />
          <Text style={styles.editBtnText}>Edit Contact Info</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Guardian Contact Details</Text>
        {rows.map((r) => (
          <View key={r.label} style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name={r.icon} size={17} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>{r.label}</Text>
              <Text style={styles.detailValue}>{r.value}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Linked Children ({availableChildren.length})</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ParentChildren')}>
            <Text style={styles.linkText}>Manage All</Text>
          </TouchableOpacity>
        </View>
        {availableChildren.length === 0 ? (
          <Text style={styles.emptyText}>No children linked yet.</Text>
        ) : (
          availableChildren.map((ch) => (
            <TouchableOpacity
              key={ch.id}
              style={styles.childRow}
              onPress={() => navigation.navigate('ParentChildDetail', { studentId: ch.id })}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.childName}>{ch.name}</Text>
                <Text style={styles.childMeta}>
                  {ch.roll || ch.admissionNo || 'Student'} · {ch.programme || ch.group || 'Enrolled'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.card}>
        <TouchableOpacity
          style={styles.actionRow}
          onPress={() => navigation.navigate('ParentSettings')}
        >
          <View style={styles.actionLeft}>
            <Ionicons name="settings-outline" size={20} color={colors.primary} />
            <Text style={styles.actionTitle}>Settings & Password Security</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionRow, { borderTopWidth: 1, borderTopColor: colors.border }]}
          onPress={confirmLogout}
        >
          <View style={styles.actionLeft}>
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
            <Text style={[styles.actionTitle, { color: colors.danger }]}>Sign Out</Text>
          </View>
        </TouchableOpacity>
      </View>

      <Modal visible={editVisible} transparent animationType="slide" onRequestClose={() => setEditVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Guardian Contact Info</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.inputLabel}>Primary Mobile</Text>
            <TextInput style={styles.input} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" placeholder="Enter mobile number" />
            <Text style={styles.inputLabel}>Primary Email</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="Enter email address" />
            <Text style={styles.inputLabel}>Residential Address</Text>
            <TextInput style={[styles.input, { height: 74, textAlignVertical: 'top' }]} value={address} onChangeText={setAddress} multiline placeholder="Enter residential address" />
            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveOverrides}>
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  avatarCircle: { width: 72, height: 72, borderRadius: borderRadius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  avatarText: { fontSize: 26, fontWeight: '700', color: colors.white },
  heroName: { ...typography.title, color: colors.text },
  heroRole: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  verifiedPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.successLight, paddingHorizontal: spacing.sm + 4, paddingVertical: 4, borderRadius: borderRadius.full, marginTop: spacing.sm },
  verifiedText: { fontSize: 12, fontWeight: '700', color: colors.success },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.md, borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 4 },
  editBtnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.xs },
  linkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  emptyText: { ...typography.body, color: colors.textMuted },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.sm },
  detailIcon: { width: 32, height: 32, borderRadius: borderRadius.sm, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { fontSize: 11, color: colors.textSecondary },
  detailValue: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 2 },
  childRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  childName: { fontSize: 14, fontWeight: '600', color: colors.text },
  childMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm + 2 },
  actionLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  actionTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text },
  inputLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, marginTop: spacing.sm, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.sm + 2, fontSize: 14, color: colors.text, backgroundColor: colors.surface },
  saveBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, alignItems: 'center', marginTop: spacing.lg },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
