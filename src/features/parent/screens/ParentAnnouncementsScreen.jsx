import React, { useMemo, useState } from 'react';
import {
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
import { useParent, formatParentDate } from '../context/ParentContext';

const CATEGORIES = ['All', 'Examinations', 'Academic', 'Holidays', 'Events'];

export default function ParentAnnouncementsScreen() {
  const { announcements, events, refreshAll } = useParent();
  const [tab, setTab] = useState('circulars');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [rsvpMap, setRsvpMap] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const filteredCirculars = useMemo(() => {
    const list = Array.isArray(announcements) ? announcements : [];
    const q = search.trim().toLowerCase();
    return list.filter((n) => {
      const cat = String(n.category || n.noticeType || 'Academic').toLowerCase();
      if (category !== 'All' && !cat.includes(category.toLowerCase().slice(0, 4))) return false;
      if (!q) return true;
      const hay = `${n.title || ''} ${n.subject || ''} ${n.description || ''} ${n.content || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [announcements, category, search]);

  const eventList = useMemo(() => (Array.isArray(events) ? events : []), [events]);

  const toggleRsvp = (id) => {
    setRsvpMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.tabSwitch}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'circulars' && styles.tabBtnActive]}
          onPress={() => setTab('circulars')}
        >
          <Text style={[styles.tabText, tab === 'circulars' && styles.tabTextActive]}>
            Circulars & Notices ({filteredCirculars.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'events' && styles.tabBtnActive]}
          onPress={() => setTab('events')}
        >
          <Text style={[styles.tabText, tab === 'events' && styles.tabTextActive]}>
            Events & PTM ({eventList.length})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'circulars' ? (
        <>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search circulars & notices..."
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <View style={styles.chipWrap}>
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {filteredCirculars.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="megaphone-outline" size={32} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No Circulars Found</Text>
              <Text style={styles.emptySub}>Try selecting "All" or pulling down to refresh.</Text>
            </View>
          ) : (
            filteredCirculars.map((item, idx) => (
              <TouchableOpacity
                key={item.id || idx}
                style={styles.card}
                onPress={() => setSelectedItem({ kind: 'circular', data: item })}
              >
                <View style={styles.cardTop}>
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>{item.category || item.noticeType || 'Circular'}</Text>
                  </View>
                  <Text style={styles.dateText}>{formatParentDate(item.publishedDate || item.createdAt)}</Text>
                </View>
                <Text style={styles.title}>{item.title || item.subject || 'Notice'}</Text>
                <Text style={styles.preview} numberOfLines={2}>
                  {item.description || item.content || item.message || 'Tap to view full circular details.'}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </>
      ) : eventList.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="calendar-clear-outline" size={32} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Campus Events Listed</Text>
          <Text style={styles.emptySub}>Upcoming PTM and college events will appear here.</Text>
        </View>
      ) : (
        eventList.map((ev, idx) => {
          const evId = ev.id || `ev-${idx}`;
          const joined = Boolean(rsvpMap[evId]);
          return (
            <View key={evId} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.catBadge, { backgroundColor: colors.successLight }]}>
                  <Text style={[styles.catBadgeText, { color: colors.success }]}>{ev.eventType || ev.category || 'Campus Event'}</Text>
                </View>
                <Text style={styles.dateText}>{formatParentDate(ev.eventDate || ev.startDate || ev.date)}</Text>
              </View>
              <Text style={styles.title}>{ev.title || ev.eventName || 'Event'}</Text>
              <Text style={styles.preview} numberOfLines={2}>
                {ev.description || ev.venue || 'Tap details for schedule and location.'}
              </Text>
              <View style={styles.eventActions}>
                <TouchableOpacity
                  style={styles.detailBtn}
                  onPress={() => setSelectedItem({ kind: 'event', data: ev })}
                >
                  <Text style={styles.detailBtnText}>Details</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.rsvpBtn, joined && styles.rsvpJoined]}
                  onPress={() => toggleRsvp(evId)}
                >
                  <Ionicons name={joined ? 'checkmark-circle' : 'calendar-outline'} size={15} color={joined ? colors.success : colors.white} />
                  <Text style={[styles.rsvpText, joined && { color: colors.success }]}>
                    {joined ? 'Attending' : 'RSVP Attend'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })
      )}

      <Modal visible={!!selectedItem} transparent animationType="slide" onRequestClose={() => setSelectedItem(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                {selectedItem?.data?.title || selectedItem?.data?.eventName || selectedItem?.data?.subject || 'Details'}
              </Text>
              <TouchableOpacity onPress={() => setSelectedItem(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              <Text style={styles.modalMeta}>
                {formatParentDate(selectedItem?.data?.publishedDate || selectedItem?.data?.startDate || selectedItem?.data?.createdAt)}
                {selectedItem?.data?.venue ? ` · Venue: ${selectedItem.data.venue}` : ''}
              </Text>
              <Text style={styles.modalBody}>
                {selectedItem?.data?.description || selectedItem?.data?.content || selectedItem?.data?.message || 'No further details provided.'}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  tabSwitch: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: borderRadius.md, padding: 4, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  tabBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: borderRadius.sm },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { color: colors.white },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm + 4,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, height: 42, fontSize: 14, color: colors.text },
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
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  catBadge: { backgroundColor: colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: borderRadius.full },
  catBadgeText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  dateText: { fontSize: 11, color: colors.textSecondary },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  preview: { fontSize: 13, color: colors.textSecondary, marginTop: 4, lineHeight: 19 },
  eventActions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  detailBtn: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingVertical: 8, alignItems: 'center' },
  detailBtnText: { fontSize: 12, fontWeight: '700', color: colors.text },
  rsvpBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: 8 },
  rsvpJoined: { backgroundColor: colors.successLight, borderWidth: 1, borderColor: colors.success },
  rsvpText: { fontSize: 12, fontWeight: '700', color: colors.white },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1, paddingRight: spacing.sm },
  modalMeta: { fontSize: 12, fontWeight: '600', color: colors.primary, marginBottom: spacing.sm },
  modalBody: { fontSize: 14, color: colors.text, lineHeight: 21, paddingBottom: spacing.md },
});
