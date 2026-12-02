import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useNonTeaching } from '../context/NonTeachingContext';
import { nonTeachingApi, isRegardingNonTeachingStaff } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function priorityVariant(p) {
  const v = String(p || '').toLowerCase();
  if (v === 'urgent' || v === 'high') return 'danger';
  if (v === 'medium') return 'warning';
  return 'info';
}

export default function NonTeachingAnnouncementsScreen() {
  const { selectedCampus } = useNonTeaching();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const loadAnnouncements = useCallback(async () => {
    try {
      const res = await nonTeachingApi.getAnnouncements(selectedCampus?.id);
      const raw = Array.isArray(res?.data) ? res.data : [];
      setItems(raw.filter(isRegardingNonTeachingStaff));
    } catch (err) {
      console.warn('Announcements load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCampus?.id]);

  useFocusEffect(
    useCallback(() => {
      loadAnnouncements();
    }, [loadAnnouncements])
  );

  const categories = useMemo(() => {
    const set = new Set(items.map((a) => a.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((a) => {
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (q) {
        const hay = `${a.title || ''} ${a.content || ''} ${a.publisher || ''} ${a.referenceNo || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, categoryFilter, searchQuery]);

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadAnnouncements();
            }}
          />
        }
      >
        <Card style={styles.filterCard}>
          <Input
            label="Search Circulars & Notices"
            placeholder="Title, reference number, publisher..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            icon="search-outline"
            style={{ marginBottom: spacing.sm }}
          />
          <View style={styles.chipWrap}>
            {categories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategoryFilter(cat)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Campus Circulars ({filtered.length})</Text>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading announcements...</Text>
          </Card>
        ) : filtered.length === 0 ? (
          <Card>
            <View style={styles.emptyBox}>
              <Ionicons name="megaphone-outline" size={34} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No circulars found</Text>
              <Text style={styles.emptyText}>No announcements match your search or category.</Text>
            </View>
          </Card>
        ) : (
          filtered.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <Card
                key={item.id}
                style={styles.card}
                onPress={() => setExpandedId(expanded ? null : item.id)}
              >
                <View style={styles.topRow}>
                  <Text style={styles.refText}>{item.referenceNo || `CIR-${item.id}`}</Text>
                  <Badge text={item.priority || 'Normal'} variant={priorityVariant(item.priority)} />
                </View>
                <Text style={styles.title}>{item.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{item.category || 'Administrative'}</Text>
                  <Text style={styles.metaText}>{item.date}</Text>
                </View>
                {expanded ? (
                  <View style={styles.expandedBox}>
                    <Text style={styles.content}>{item.content || 'No additional details.'}</Text>
                    <Text style={styles.publisher}>Issued by: {item.publisher || 'Administration'}</Text>
                  </View>
                ) : (
                  <Text style={styles.preview} numberOfLines={2}>
                    {item.content}
                  </Text>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  filterCard: { marginBottom: spacing.md },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm + 4, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  sectionTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  card: { marginBottom: spacing.sm },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  refText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  title: { ...typography.subtitle, fontSize: 15, color: colors.text, marginBottom: 4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  metaText: { ...typography.caption, color: colors.textMuted },
  preview: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
  expandedBox: {
    marginTop: 6,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  content: { ...typography.body, fontSize: 13.5, color: colors.text, lineHeight: 20 },
  publisher: { ...typography.caption, color: colors.textMuted, marginTop: 8, fontWeight: '600' },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center', marginTop: 4 },
});
