import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { facultyApi } from '../services/facultyApi';
import { useFaculty } from '../context/FacultyContext';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const TAB_TARGETS = new Set(['HomeTab', 'ClassesTab', 'AttendanceTab', 'MarksTab', 'ProfileTab']);

function iconForTarget(target) {
  if (target === 'FacultyExamDuties') return 'shield-checkmark-outline';
  if (target === 'MarksTab') return 'create-outline';
  if (target === 'FacultyPayslips') return 'wallet-outline';
  if (target === 'FacultyLeave') return 'calendar-outline';
  return 'notifications-outline';
}

export default function FacultyNotificationsScreen({ navigation }) {
  const { setUnreadNotifications } = useFaculty();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const loadNotifications = useCallback(async () => {
    try {
      const res = await facultyApi.getNotifications();
      const list = Array.isArray(res?.data) ? res.data : [];
      setItems(list);
      setUnreadNotifications(list.filter((n) => !n.isRead).length);
    } catch (err) {
      console.warn('Notifications load failed:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const visibleItems = useMemo(() => {
    if (filter === 'Unread') return items.filter((n) => !n.isRead);
    return items;
  }, [items, filter]);

  const unreadCount = useMemo(() => items.filter((n) => !n.isRead).length, [items]);

  const handlePressNotification = async (item) => {
    if (!item.isRead) {
      try {
        await facultyApi.markNotificationRead(item.id);
        setItems((prev) => {
          const next = prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n));
          setUnreadNotifications(next.filter((n) => !n.isRead).length);
          return next;
        });
      } catch (err) {
        console.warn('Mark read failed:', err?.message || err);
      }
    }

    if (item.target && navigation) {
      if (TAB_TARGETS.has(item.target)) {
        navigation.navigate('FacultyDrawer', {
          screen: 'FacultyTabs',
          params: { screen: item.target },
        });
      } else {
        navigation.navigate(item.target);
      }
    }
  };

  const handleMarkAllRead = async () => {
    const unread = items.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    await Promise.all(unread.map((u) => facultyApi.markNotificationRead(u.id).catch(() => null)));
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadNotifications();
            }}
          />
        }
      >
        {/* Top Filter & Mark All Read Bar */}
        <View style={styles.topBar}>
          <View style={styles.chipWrap}>
            {['All', 'Unread'].map((f) => {
              const active = filter === f;
              return (
                <TouchableOpacity
                  key={f}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setFilter(f)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {f === 'Unread' ? `Unread (${unreadCount})` : `All (${items.length})`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {unreadCount > 0 ? (
            <TouchableOpacity onPress={handleMarkAllRead}>
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading notifications...</Text>
          </Card>
        ) : visibleItems.length === 0 ? (
          <Card>
            <View style={styles.emptyBox}>
              <Ionicons name="notifications-off-outline" size={36} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>You are all caught up</Text>
              <Text style={styles.emptyText}>No {filter === 'Unread' ? 'unread ' : ''}faculty alerts right now.</Text>
            </View>
          </Card>
        ) : (
          visibleItems.map((item) => (
            <Card
              key={item.id}
              style={[styles.notifCard, !item.isRead && styles.unreadCard]}
              onPress={() => handlePressNotification(item)}
            >
              <View style={styles.row}>
                <View style={[styles.iconCircle, !item.isRead && styles.iconCircleUnread]}>
                  <Ionicons
                    name={iconForTarget(item.target)}
                    size={20}
                    color={!item.isRead ? colors.primary : colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.isRead ? <Badge text="New" variant="info" /> : null}
                  </View>
                  <Text style={styles.message}>{item.message}</Text>
                  <Text style={styles.timeText}>{item.time}</Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  chipWrap: { flexDirection: 'row', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  markAllText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  notifCard: { marginBottom: spacing.sm },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleUnread: { backgroundColor: colors.primaryLight },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 4,
  },
  title: { ...typography.subtitle, fontSize: 15, color: colors.text, flex: 1 },
  message: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
  timeText: { ...typography.caption, color: colors.textMuted, marginTop: 6, fontSize: 11 },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.lg },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptyText: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
});
