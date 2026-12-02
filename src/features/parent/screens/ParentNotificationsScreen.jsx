import React, { useMemo, useState } from 'react';
import {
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
import { useParent, formatParentDate } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';

const FILTERS = ['All', 'Unread', 'Fees', 'Examinations', 'Academics'];

export default function ParentNotificationsScreen({ navigation }) {
  const { notifications, setNotifications, refreshAll } = useParent();
  const [filter, setFilter] = useState('All');
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const list = Array.isArray(notifications) ? notifications : [];
    return list.filter((n) => {
      if (filter === 'Unread' && n.read) return false;
      if (filter !== 'All' && filter !== 'Unread') {
        const cat = String(n.category || n.type || '').toLowerCase();
        if (!cat.includes(filter.toLowerCase().slice(0, 4))) return false;
      }
      return true;
    });
  }, [notifications, filter]);

  const markRead = async (item) => {
    if (!item?.id) return;
    setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
    try {
      await parentApi.markNotificationRead(item.id);
    } catch {
      // Ignore silent sync error
    }
  };

  const markAllRead = async () => {
    const unread = (Array.isArray(notifications) ? notifications : []).filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await Promise.all(unread.map((u) => (u.id ? parentApi.markNotificationRead(u.id).catch(() => {}) : Promise.resolve())));
  };

  const navigateRelated = (item) => {
    setSelectedNotif(null);
    const cat = String(item?.category || item?.type || '').toLowerCase();
    if (cat.includes('fee')) navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'FeesTab' } });
    else if (cat.includes('exam')) navigation.navigate('ParentExaminations');
    else if (cat.includes('attend')) navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'AttendanceTab' } });
    else navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'AcademicsTab' } });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Notifications ({filtered.length})</Text>
        <TouchableOpacity onPress={markAllRead}>
          <Text style={styles.markAllText}>Mark All Read</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipWrap}>
        {FILTERS.map((f) => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="notifications-off-outline" size={34} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>You're All Caught Up</Text>
          <Text style={styles.emptySub}>No alerts match this filter right now.</Text>
        </View>
      ) : (
        filtered.map((n, idx) => (
          <TouchableOpacity
            key={n.id || idx}
            style={[styles.card, !n.read && styles.unreadCard]}
            onPress={() => {
              markRead(n);
              setSelectedNotif(n);
            }}
          >
            <View style={styles.cardTop}>
              <View style={styles.catRow}>
                {!n.read && <View style={styles.dot} />}
                <Text style={styles.catLabel}>{n.category || n.type || 'Alert'}</Text>
              </View>
              <Text style={styles.dateText}>{formatParentDate(n.createdAt || n.date)}</Text>
            </View>
            <Text style={styles.title}>{n.title || 'Portal Notification'}</Text>
            <Text style={styles.message} numberOfLines={2}>
              {n.message || n.description || 'Tap to view notification details.'}
            </Text>
          </TouchableOpacity>
        ))
      )}

      <Modal visible={!!selectedNotif} transparent animationType="slide" onRequestClose={() => setSelectedNotif(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>{selectedNotif?.title || 'Notification'}</Text>
              <TouchableOpacity onPress={() => setSelectedNotif(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMeta}>
              {selectedNotif?.category || 'General'} · {formatParentDate(selectedNotif?.createdAt || selectedNotif?.date)}
            </Text>
            <Text style={styles.modalBody}>
              {selectedNotif?.message || selectedNotif?.description || 'No message body provided.'}
            </Text>
            <TouchableOpacity style={styles.actionBtn} onPress={() => navigateRelated(selectedNotif)}>
              <Text style={styles.actionBtnText}>Open Related Section</Text>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  heading: { ...typography.subtitle, color: colors.text },
  markAllText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chip: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm + 4, paddingVertical: 6 },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  chipTextActive: { color: colors.white },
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
  unreadCard: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  catLabel: { fontSize: 11, fontWeight: '700', color: colors.primary },
  dateText: { fontSize: 11, color: colors.textSecondary },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  message: { fontSize: 13, color: colors.textSecondary, marginTop: 3 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1, paddingRight: spacing.sm },
  modalMeta: { fontSize: 12, color: colors.primary, fontWeight: '600', marginBottom: spacing.sm },
  modalBody: { fontSize: 14, color: colors.text, lineHeight: 21, marginBottom: spacing.md },
  actionBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, alignItems: 'center' },
  actionBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
