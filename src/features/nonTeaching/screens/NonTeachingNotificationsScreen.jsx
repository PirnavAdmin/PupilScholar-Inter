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
import { nonTeachingApi } from '../services/nonTeachingApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const TAB_TARGETS = new Set(['HomeTab', 'TasksTab', 'AttendanceTab', 'LeaveTab', 'ProfileTab']);

function iconForTarget(target) {
  if (target === 'TasksTab') return 'list-outline';
  if (target === 'NonTeachingSupport') return 'help-buoy-outline';
  if (target === 'NonTeachingPayslips') return 'wallet-outline';
  if (target === 'LeaveTab') return 'calendar-outline';
  return 'notifications-outline';
}

export default function NonTeachingNotificationsScreen({ navigation }) {
  const { setUnreadNotifications } = useNonTeaching();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const loadNotifications = useCallback(async () => {
    try {
      const res = await nonTeachingApi.getNotifications();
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

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const unreadCount = useMemo(() => items.filter((n) => !n.isRead).length, [items]);
  const visible = useMemo(
    () => (filter === 'Unread' ? items.filter((n) => !n.isRead) : items),
    [items, filter]
  );

  const handlePress = async (item) => {
    if (!item.isRead) {
      await nonTeachingApi.markNotificationRead(item.id).catch(() => null);
      setItems((prev) => {
        const next = prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n));
        setUnreadNotifications(next.filter((n) => !n.isRead).length);
        return next;
      });
    }
    if (item.target && navigation) {
      if (TAB_TARGETS.has(item.target)) {
        navigation.navigate('NonTeachingDrawer', {
          screen: 'NonTeachingTabs',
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
    await Promise.all(unread.map((u) => nonTeachingApi.markNotificationRead(u.id).catch(() => null)));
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
            <Text style={styles.emptyText}>Loading alerts...</Text>
          </Card>
        ) : visible.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No alerts to show.</Text>
          </Card>
        ) : (
          visible.map((item) => (
            <Card
              key={item.id}
              style={[styles.card, !item.isRead && styles.unreadCard]}
              onPress={() => handlePress(item)}
            >
              <View style={styles.row}>
                <View style={[styles.iconCircle, !item.isRead && styles.iconUnread]}>
                  <Ionicons
                    name={iconForTarget(item.target)}
                    size={20}
                    color={!item.isRead ? colors.primary : colors.textSecondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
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
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  chipWrap: { flexDirection: 'row', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  markAllText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  card: { marginBottom: spacing.sm },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  iconCircle: { width: 40, height: 40, borderRadius: borderRadius.full, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  iconUnread: { backgroundColor: colors.primaryLight },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs, marginBottom: 4 },
  title: { ...typography.subtitle, fontSize: 15, color: colors.text, flex: 1 },
  message: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
  timeText: { ...typography.caption, color: colors.textMuted, marginTop: 6, fontSize: 11 },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
});
