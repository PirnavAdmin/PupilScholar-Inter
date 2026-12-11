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

const TAB_TARGETS = new Set([
  'HomeTab',
  'TimetableTab',
  'AttendanceTab',
  'MarksTab',
  'ProfileTab',
]);

function resolveNotificationTarget(item) {
  const url = String(item?.actionUrl || item?.target || '').toLowerCase();
  const type = String(item?.type || item?.category || '').toLowerCase();
  const title = String(item?.title || '').toLowerCase();

  if (url.includes('timetable')) return 'TimetableTab';
  if (url.includes('syllabus')) return 'FacultySyllabus';
  if (url.includes('question-paper') || url.includes('previous-year')) return 'FacultyQuestionPapers';
  if (url.includes('classes')) return 'FacultyClasses';
  if (url.includes('student-attendance')) return 'AttendanceTab';
  if (url.includes('my-attendance') || type.includes('attendance')) return 'FacultyMyAttendance';
  if (url.includes('marks') || type.includes('evaluation') || title.includes('marks')) {
    return 'MarksTab';
  }
  if (url.includes('exam-duties') || url.includes('duties') || type.includes('duty')) {
    return 'FacultyExamDuties';
  }
  if (url.includes('leave') || type.includes('leave')) return 'FacultyLeave';
  if (url.includes('payslip') || url.includes('payroll') || type.includes('payroll')) {
    return 'FacultyPayslips';
  }
  if (url.includes('reimbursement') || type.includes('claim')) return 'FacultyReimbursements';
  if (url.includes('canteen') || type.includes('canteen') || title.includes('canteen')) return 'FacultyCanteen';
  if (url.includes('holiday') || type.includes('holiday')) return 'FacultyHolidays';
  if (url.includes('profile')) return 'ProfileTab';
  if (url.includes('settings')) return 'FacultySettings';
  return item?.target || null;
}

function normalizeNotification(raw, idx) {
  const id = raw?.notificationId ?? raw?.id ?? `notif-${idx}`;
  const created = raw?.createdAt || raw?.timestamp;
  const formattedTime =
    raw?.timeAgo ||
    raw?.time ||
    (created ? new Date(created).toLocaleString() : 'Just now');
  return {
    ...raw,
    id,
    title: raw?.title || raw?.subject || 'Notification',
    message: raw?.message || raw?.body || raw?.description || '',
    time: formattedTime,
    isRead: Boolean(raw?.isRead ?? raw?.read),
    target: resolveNotificationTarget(raw),
  };
}

function iconForTarget(target) {
  if (target === 'FacultyExamDuties') return 'shield-checkmark-outline';
  if (target === 'MarksTab') return 'create-outline';
  if (target === 'FacultyPayslips') return 'wallet-outline';
  if (target === 'FacultyLeave') return 'calendar-outline';
  if (target === 'FacultyReimbursements') return 'receipt-outline';
  if (target === 'TimetableTab') return 'time-outline';
  if (target === 'FacultyClasses') return 'book-outline';
  if (target === 'AttendanceTab' || target === 'FacultyMyAttendance') return 'checkbox-outline';
  return 'notifications-outline';
}

export default function FacultyNotificationsScreen({ navigation }) {
  const { setUnreadNotifications } = useFaculty();
  const [items, setItems] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [serverUnreadCount, setServerUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');

  const loadNotifications = useCallback(async () => {
    try {
      const [notifRes, histRes] = await Promise.allSettled([
        facultyApi.getNotifications({ page: 1, pageSize: 50, unreadOnly: false }),
        facultyApi.getNotificationHistory(30),
      ]);

      if (notifRes.status === 'fulfilled') {
        const res = notifRes.value || {};
        const rawList = Array.isArray(res.data) ? res.data : [];
        const normalized = rawList.map(normalizeNotification);
        setItems(normalized);
        const unread =
          typeof res.unreadCount === 'number'
            ? res.unreadCount
            : normalized.filter((n) => !n.isRead).length;
        setServerUnreadCount(unread);
        setUnreadNotifications(unread);
      }

      if (histRes.status === 'fulfilled') {
        const rawHist = Array.isArray(histRes.value?.data)
          ? histRes.value.data
          : Array.isArray(histRes.value?.data?.data)
          ? histRes.value.data.data
          : [];
        setHistoryItems(rawHist.map(normalizeNotification));
      }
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

  const unreadCount = useMemo(() => {
    const localUnread = items.filter((n) => !n.isRead).length;
    return Math.max(localUnread, serverUnreadCount);
  }, [items, serverUnreadCount]);

  const visibleItems = useMemo(() => {
    if (filter === 'Unread') return items.filter((n) => !n.isRead);
    if (filter === 'History') return historyItems.length > 0 ? historyItems : items;
    return items;
  }, [items, historyItems, filter]);

  const handlePressNotification = async (item) => {
    if (!item.isRead && item.id) {
      try {
        await facultyApi.markNotificationRead(item.id);
        setItems((prev) => {
          const next = prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n));
          const remaining = next.filter((n) => !n.isRead).length;
          setServerUnreadCount(remaining);
          setUnreadNotifications(remaining);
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
    if (unreadCount === 0) return;
    try {
      await facultyApi.markAllNotificationsRead();
    } catch {
      const unread = items.filter((n) => !n.isRead);
      await Promise.all(
        unread.map((u) => facultyApi.markNotificationRead(u.id).catch(() => null))
      );
    }
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setServerUnreadCount(0);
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
            {[
              { id: 'All', label: `All (${items.length})` },
              { id: 'Unread', label: `Unread (${unreadCount})` },
              { id: 'History', label: `History (${historyItems.length || items.length})` },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setFilter(tab.id)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {tab.label}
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
              <Text style={styles.emptyText}>
                No {filter === 'Unread' ? 'unread ' : filter === 'History' ? 'historical ' : ''}faculty alerts right now.
              </Text>
            </View>
          </Card>
        ) : (
          visibleItems.map((item) => (
            <Card
              key={String(item.id)}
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
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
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
