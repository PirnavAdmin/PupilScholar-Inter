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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { facultyApi } from '../services/facultyApi';
import { useFaculty } from '../context/FacultyContext';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Cms3DIcon from '../components/Cms3DIcon';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const HISTORY_LIMIT = 10;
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
  if (url.includes('student-attendance') || url.includes('monthly-report')) return 'AttendanceTab';
  if (url.includes('my-attendance') || type.includes('attend') || type.includes('regulariz')) {
    return 'FacultyMyAttendance';
  }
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
  if (url.includes('canteen') || type.includes('canteen') || title.includes('canteen')) {
    return 'FacultyCanteen';
  }
  if (url.includes('holiday') || type.includes('holiday')) return 'FacultyHolidays';
  if (url.includes('profile')) return 'ProfileTab';
  if (url.includes('settings')) return 'FacultySettings';
  return item?.target || null;
}

function formatNotifTimestamp(dateValue, fallbackText) {
  if (!dateValue) return fallbackText || 'Just now';
  try {
    let raw = String(dateValue).trim();
    if (
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw) ||
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(raw)
    ) {
      raw = raw.replace(' ', 'T') + 'Z';
    }
    const dt = new Date(raw);
    if (Number.isNaN(dt.getTime())) return fallbackText || 'Just now';
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
  } catch {
    return fallbackText || 'Just now';
  }
}

function normalizeNotification(raw, idx) {
  const id = raw?.notificationId ?? raw?.id ?? `notif-${idx}`;
  const ids = Array.isArray(raw?.notificationIds) && raw.notificationIds.length > 0
    ? raw.notificationIds
    : [id];
  return {
    ...raw,
    id,
    notificationIds: ids,
    groupCount: Number(raw?.groupCount || raw?.count || ids.length || 1),
    title: raw?.title || raw?.subject || 'Notification',
    message: raw?.message || raw?.body || raw?.description || '',
    timestampLabel: formatNotifTimestamp(
      raw?.createdAt || raw?.timestamp,
      raw?.timeAgo || raw?.time
    ),
    isRead: Boolean(raw?.isRead ?? raw?.read),
    target: resolveNotificationTarget(raw),
  };
}

function icon3dForTarget(target) {
  if (target === 'FacultyExamDuties' || target === 'FacultyQuestionPapers') return 'create-exam';
  if (target === 'MarksTab') return 'marks-evaluation';
  if (target === 'FacultyPayslips') return 'payroll';
  if (target === 'FacultyLeave') return 'staff-leave';
  if (target === 'FacultyReimbursements') return 'reimbursement';
  if (target === 'TimetableTab') return 'timetable';
  if (target === 'FacultyClasses') return 'teaching-staff';
  if (target === 'FacultySyllabus') return 'subjects';
  if (target === 'AttendanceTab') return 'mark-attendance';
  if (target === 'FacultyMyAttendance') return 'staff-attendance';
  if (target === 'FacultyHolidays') return 'holiday-management';
  if (target === 'FacultyCanteen') return 'fee-management';
  if (target === 'ProfileTab') return 'teaching-staff';
  if (target === 'FacultySettings') return 'general-settings';
  return 'notifications';
}

export default function FacultyNotificationsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { setUnreadNotifications } = useFaculty();
  const [items, setItems] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [allTotal, setAllTotal] = useState(0);
  const [serverUnreadCount, setServerUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [filter, setFilter] = useState('All');

  const loadNotifications = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [notifRes, histRes] = await Promise.allSettled([
        facultyApi.getNotifications({ page: 1, pageSize: 50, unreadOnly: false }),
        facultyApi.getNotificationHistory(HISTORY_LIMIT),
      ]);

      if (notifRes.status === 'fulfilled') {
        const res = notifRes.value || {};
        const rawList = Array.isArray(res.data) ? res.data : [];
        const normalized = rawList.map(normalizeNotification);
        setItems(normalized);
        setAllTotal(Number(res.totalCount ?? res.total ?? normalized.length));
        const unread =
          typeof res.unreadCount === 'number'
            ? res.unreadCount
            : normalized.filter((n) => !n.isRead).length;
        setServerUnreadCount(unread);
        setUnreadNotifications(unread);
      } else {
        setErrorMsg(notifRes.reason?.message || 'Unable to load notifications.');
      }

      if (histRes.status === 'fulfilled') {
        const rawHist = Array.isArray(histRes.value?.data)
          ? histRes.value.data
          : Array.isArray(histRes.value?.data?.data)
          ? histRes.value.data.data
          : [];
        setHistoryItems(rawHist.slice(0, HISTORY_LIMIT).map(normalizeNotification));
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load notifications.');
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
    if (filter === 'History') return historyItems;
    return items;
  }, [items, historyItems, filter]);

  const hasGrouped = useMemo(
    () => filter !== 'History' && visibleItems.some((n) => Number(n.groupCount || 1) > 1),
    [filter, visibleItems]
  );

  const handlePressNotification = async (item) => {
    if (!item.isRead && item.id) {
      try {
        const idsToMark =
          Array.isArray(item.notificationIds) && item.notificationIds.length > 0
            ? item.notificationIds
            : [item.id];
        await Promise.all(
          idsToMark.map((nid) => facultyApi.markNotificationRead(nid).catch(() => null))
        );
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

  const allLabelCount = allTotal > items.length ? allTotal : items.length;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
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
        {/* Top Filter & Mark All Read Bar (1:1 Website NotificationBell parity) */}
        <View style={styles.topBar}>
          <View style={styles.chipWrap}>
            {[
              { id: 'All', label: `All (${allLabelCount})` },
              { id: 'Unread', label: `Unread (${unreadCount})` },
              { id: 'History', label: `History (${historyItems.length})` },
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
            <TouchableOpacity style={styles.markAllBtn} onPress={handleMarkAllRead}>
              <Ionicons name="checkmark-done-outline" size={14} color={colors.primary} />
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {filter === 'History' ? (
          <View style={styles.infoNoteRow}>
            <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
            <Text style={styles.infoNoteText}>
              Showing latest {HISTORY_LIMIT} opened notifications (newest first)
            </Text>
          </View>
        ) : hasGrouped ? (
          <View style={styles.infoNoteRow}>
            <Ionicons name="layers-outline" size={14} color={colors.primary} />
            <Text style={[styles.infoNoteText, { color: colors.primary }]}>
              Repeated request notices are grouped automatically
            </Text>
          </View>
        ) : null}

        {errorMsg ? (
          <Card style={styles.errorCard}>
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
              <TouchableOpacity onPress={loadNotifications}>
                <Text style={styles.retryText}>Retry</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ) : null}

        {loading ? (
          <Card>
            <Text style={styles.emptyText}>Loading notifications...</Text>
          </Card>
        ) : visibleItems.length === 0 ? (
          <Card>
            <View style={styles.emptyBox}>
              <Cms3DIcon name="notifications" size={40} />
              <Text style={styles.emptyTitle}>You are all caught up</Text>
              <Text style={styles.emptyText}>
                {filter === 'History'
                  ? 'No opened notifications recorded yet.'
                  : filter === 'Unread'
                  ? 'No unread faculty alerts right now.'
                  : 'No faculty alerts or announcements right now.'}
              </Text>
            </View>
          </Card>
        ) : (
          visibleItems.map((item) => {
            const isOpened = filter === 'History' || item.isRead;
            return (
              <Card
                key={String(item.id)}
                style={[styles.notifCard, !isOpened && styles.unreadCard]}
                onPress={() => handlePressNotification(item)}
              >
                <View style={styles.row}>
                  <View style={[styles.iconCircle, !isOpened && styles.iconCircleUnread]}>
                    <Cms3DIcon name={icon3dForTarget(item.target)} size={22} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.title} numberOfLines={2}>
                        {item.title}
                      </Text>
                      <View style={styles.badgeGroup}>
                        {Number(item.groupCount || 1) > 1 ? (
                          <Badge text={`×${item.groupCount}`} variant="neutral" />
                        ) : null}
                        {filter === 'History' ? (
                          <Badge text="Opened" variant="success" />
                        ) : !item.isRead ? (
                          <Badge text="New" variant="info" />
                        ) : null}
                      </View>
                    </View>
                    {item.message ? (
                      <Text style={styles.message}>{item.message}</Text>
                    ) : null}
                    <Text style={styles.timeText}>{item.timestampLabel}</Text>
                  </View>
                </View>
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
  topBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    backgroundColor: '#EFF6FF',
  },
  markAllText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  infoNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.sm,
    paddingHorizontal: 2,
  },
  infoNoteText: {
    ...typography.caption,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  errorCard: {
    marginBottom: spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { ...typography.caption, color: colors.danger, flex: 1 },
  retryText: { ...typography.caption, fontWeight: '700', color: colors.primary },
  notifCard: { marginBottom: spacing.sm },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm + 4 },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleUnread: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginBottom: 4,
  },
  title: { ...typography.subtitle, fontSize: 14.5, color: colors.text, flex: 1 },
  badgeGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  message: { ...typography.caption, color: colors.textSecondary, lineHeight: 18 },
  timeText: { ...typography.caption, color: colors.textMuted, marginTop: 6, fontSize: 11 },
  emptyBox: { alignItems: 'center', paddingVertical: spacing.lg, gap: 6 },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.xs },
  emptyText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
});
