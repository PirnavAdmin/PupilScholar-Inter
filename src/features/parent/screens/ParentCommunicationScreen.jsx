import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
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
import { useParent } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import ActiveChildBanner from '../components/ActiveChildBanner';

export default function ParentCommunicationScreen() {
  const { child } = useParent();
  const [directory, setDirectory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const loadDirectory = async () => {
    try {
      const res = await parentApi.getStaffDirectory();
      const list = Array.isArray(res) ? res : (res?.staff || res?.items || res?.directory || []);
      setDirectory(list);
    } catch {
      setDirectory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDirectory();
    } finally {
      setRefreshing(false);
    }
  };

  const teachers = useMemo(() => {
    const items = [];
    if (child?.mentor) {
      items.push({
        id: 'mentor-primary',
        name: child.mentor,
        role: child.mentorDesignation || 'Assigned Class Mentor',
        department: child.department || child.programme || 'Mentoring',
        mobile: child.mentorMobile || '',
        email: child.mentorEmail || '',
        hours: 'Mon–Fri · 03:30 PM – 04:30 PM',
        isMentor: true,
      });
    }

    (Array.isArray(directory) ? directory : []).forEach((s, idx) => {
      const name = s.fullName || s.name || s.staffName || '';
      if (!name) return;
      if (child?.mentor && name.toLowerCase() === String(child.mentor).toLowerCase()) return;
      items.push({
        id: s.id || s.staffId || `staff-${idx}`,
        name,
        role: s.designation || s.role || 'Faculty Member',
        department: s.departmentName || s.department || s.subjectName || 'Academics',
        mobile: s.mobileNumber || s.phone || s.mobile || '',
        email: s.email || s.officialEmail || '',
        hours: s.consultationHours || 'By Appointment',
        isMentor: false,
      });
    });

    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q)
    );
  }, [child, directory, search]);

  const callPhone = (phone) => {
    if (!phone) return;
    Linking.openURL(`tel:${String(phone).replace(/\s+/g, '')}`).catch(() => {});
  };

  const openEmail = (email) => {
    if (!email) return;
    Linking.openURL(`mailto:${email}`).catch(() => {});
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search faculty by name, role, or department..."
          placeholderTextColor={colors.textMuted}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : teachers.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="chatbubbles-outline" size={34} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Faculty Contacts Found</Text>
          <Text style={styles.emptySub}>No faculty records matched your search or directory endpoint.</Text>
        </View>
      ) : (
        teachers.map((t) => (
          <View key={t.id} style={[styles.card, t.isMentor && styles.mentorCard]}>
            <View style={styles.topRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {t.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.name}>{t.name}</Text>
                  {t.isMentor && (
                    <View style={styles.mentorPill}>
                      <Text style={styles.mentorPillText}>Class Mentor</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.role}>{t.role} · {t.department}</Text>
                <Text style={styles.hours}>Hours: {t.hours}</Text>
              </View>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={[styles.actionBtn, !t.mobile && styles.disabledBtn]}
                disabled={!t.mobile}
                onPress={() => callPhone(t.mobile)}
              >
                <Ionicons name="call-outline" size={16} color={t.mobile ? colors.white : colors.textMuted} />
                <Text style={[styles.actionText, !t.mobile && { color: colors.textMuted }]}>
                  {t.mobile ? 'Call' : 'No Phone'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtnOutline, !t.email && styles.disabledBtn]}
                disabled={!t.email}
                onPress={() => openEmail(t.email)}
              >
                <Ionicons name="mail-outline" size={16} color={t.email ? colors.primary : colors.textMuted} />
                <Text style={[styles.actionOutlineText, !t.email && { color: colors.textMuted }]}>
                  {t.email ? 'Email' : 'No Email'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, height: 42, fontSize: 14, color: colors.text },
  emptyCard: { backgroundColor: colors.card, borderRadius: borderRadius.lg, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptySub: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm + 4,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  mentorCard: { borderColor: colors.primary, borderWidth: 1.5 },
  topRow: { flexDirection: 'row', gap: spacing.sm + 2, marginBottom: spacing.sm },
  avatar: { width: 44, height: 44, borderRadius: borderRadius.full, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '700', color: colors.primary },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  mentorPill: { backgroundColor: colors.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full },
  mentorPillText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  role: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  hours: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: 8 },
  actionText: { fontSize: 13, fontWeight: '700', color: colors.white },
  actionBtnOutline: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: 8 },
  actionOutlineText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  disabledBtn: { backgroundColor: colors.surface, borderColor: colors.border },
});
