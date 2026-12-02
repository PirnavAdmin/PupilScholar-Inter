import React, { useState } from 'react';
import {
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent } from '../context/ParentContext';
import { resolveStudentPhotoUrl } from '../services/parentApi';
import ActiveChildBanner from '../components/ActiveChildBanner';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export default function ParentChildrenScreen({ navigation }) {
  const { availableChildren, activeChildId, setActiveChildId, refreshAll } = useParent();
  const [refreshing, setRefreshing] = useState(false);
  const [quickChild, setQuickChild] = useState(null);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <Text style={styles.sectionTitle}>Enrolled Children ({availableChildren.length})</Text>

      {availableChildren.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="people-outline" size={34} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Children Linked</Text>
          <Text style={styles.emptySub}>Pull down to refresh or check with your campus administrator.</Text>
        </View>
      ) : (
        availableChildren.map((item) => {
          const isActive = item.id === activeChildId;
          const photoUri = resolveStudentPhotoUrl(item.avatar);
          const initials = String(item.name || 'S')
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('');
          const pendingFee = Number(item.fees?.pending ?? 0);

          return (
            <View key={item.id} style={[styles.childCard, isActive && styles.childCardActive]}>
              <View style={styles.topRow}>
                {photoUri ? (
                  <Image source={{ uri: photoUri }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarBox}>
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>
                )}
                <View style={{ flex: 1, paddingHorizontal: spacing.sm }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.sub}>
                    Roll: {item.roll || '—'} · Adm: {item.admissionNo || '—'}
                  </Text>
                  <Text style={styles.sub}>
                    {[item.level, item.group || item.programme, item.section ? `Sec ${item.section}` : null]
                      .filter(Boolean)
                      .join(' · ') || 'Active Student'}
                  </Text>
                </View>
                <View style={[styles.feeBadge, { backgroundColor: pendingFee > 0 ? colors.warningLight : colors.successLight }]}>
                  <Text style={[styles.feeBadgeText, { color: pendingFee > 0 ? colors.warning : colors.success }]}>
                    {pendingFee > 0 ? `Due ${formatCurrency(pendingFee)}` : 'Fee Paid'}
                  </Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>Attendance</Text>
                  <Text style={styles.metricVal}>{item.attendance?.overall ?? 0}%</Text>
                </View>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>SGPA</Text>
                  <Text style={styles.metricVal}>{item.academics?.sgpa ?? '—'}</Text>
                </View>
                <View style={styles.metricPill}>
                  <Text style={styles.metricLabel}>Mentor</Text>
                  <Text style={styles.metricVal} numberOfLines={1}>{item.mentor || 'Assigned'}</Text>
                </View>
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.btnOutline, isActive && styles.btnActiveState]}
                  onPress={() => setActiveChildId(item.id)}
                >
                  <Text style={[styles.btnOutlineText, isActive && { color: colors.success }]}>
                    {isActive ? 'Selected' : 'Set Active'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnOutline} onPress={() => setQuickChild(item)}>
                  <Text style={styles.btnOutlineText}>Quick View</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnPrimary}
                  onPress={() => {
                    setActiveChildId(item.id);
                    navigation.navigate('ParentChildDetail', { studentId: item.id });
                  }}
                >
                  <Text style={styles.btnPrimaryText}>Full Profile</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      <Modal visible={!!quickChild} transparent animationType="slide" onRequestClose={() => setQuickChild(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{quickChild?.name || 'Student Quick View'}</Text>
              <TouchableOpacity onPress={() => setQuickChild(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {quickChild && (
              <View style={{ gap: spacing.xs + 2, paddingBottom: spacing.md }}>
                <Text style={styles.modalLine}>Roll No: {quickChild.roll || '—'}</Text>
                <Text style={styles.modalLine}>Admission No: {quickChild.admissionNo || '—'}</Text>
                <Text style={styles.modalLine}>Programme: {quickChild.programme || quickChild.group || '—'}</Text>
                <Text style={styles.modalLine}>Department: {quickChild.department || '—'}</Text>
                <Text style={styles.modalLine}>Semester: {quickChild.semester || '—'}</Text>
                <Text style={styles.modalLine}>Mentor: {quickChild.mentor || '—'}</Text>
                <Text style={styles.modalLine}>Mobile: {quickChild.mobile || '—'}</Text>
                <Text style={styles.modalLine}>Email: {quickChild.email || '—'}</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  emptyCard: { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptySub: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  childCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  childCardActive: { borderColor: colors.primary, borderWidth: 1.5 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start' },
  avatarImg: { width: 48, height: 48, borderRadius: borderRadius.full, backgroundColor: colors.surface },
  avatarBox: { width: 48, height: 48, borderRadius: borderRadius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '700', color: colors.white },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  feeBadge: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: borderRadius.full },
  feeBadgeText: { fontSize: 11, fontWeight: '700' },
  metricsRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.md, marginBottom: spacing.sm },
  metricPill: { flex: 1, backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.xs + 4 },
  metricLabel: { fontSize: 11, color: colors.textSecondary },
  metricVal: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: spacing.xs },
  btnOutline: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingVertical: spacing.xs + 4, alignItems: 'center' },
  btnActiveState: { borderColor: colors.success, backgroundColor: colors.successLight },
  btnOutlineText: { fontSize: 12, fontWeight: '700', color: colors.text },
  btnPrimary: { flex: 1, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.xs + 4, alignItems: 'center' },
  btnPrimaryText: { fontSize: 12, fontWeight: '700', color: colors.white },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text },
  modalLine: { fontSize: 14, color: colors.text },
});
