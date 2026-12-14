import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useParent, formatParentDate, formatTime12h } from '../context/ParentContext';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentKpiCard from '../components/ParentKpiCard';

const formatCurrency = (val) => {
  const num = Number(val || 0);
  return `₹${num.toLocaleString('en-IN')}`;
};

export default function ParentHomeScreen({ navigation }) {
  const {
    loading,
    error,
    child,
    childFee,
    results,
    examinations,
    announcements,
    unreadNotifications,
    refreshAll,
  } = useParent();

  const [refreshing, setRefreshing] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  const upcomingExams = useMemo(() => {
    const list = Array.isArray(examinations) ? examinations : [];
    const now = Date.now();
    const filtered = list.filter((e) => {
      const dt = e?.startDate || e?.examDate || e?.date;
      if (!dt) return true;
      const t = new Date(dt).getTime();
      return Number.isNaN(t) || t >= now - 86400000;
    });
    return filtered.slice(0, 3);
  }, [examinations]);

  const nextExam = upcomingExams[0] || (Array.isArray(examinations) ? examinations[0] : null);
  const latestResult = Array.isArray(results) && results.length > 0 ? results[0] : null;
  const recentNotices = (Array.isArray(announcements) ? announcements : []).slice(0, 3);

  const attendancePct = child?.attendance?.overall ?? 0;
  const sgpaVal = child?.academics?.sgpa ?? latestResult?.sgpa ?? latestResult?.gpa ?? '—';
  const pendingFee = childFee?.pending ?? child?.fees?.pending ?? 0;
  const totalFee = childFee?.total ?? child?.fees?.total ?? 0;
  const paidFee = childFee?.paid ?? child?.fees?.paid ?? 0;
  const feePaidPct = totalFee > 0 ? Math.min(100, Math.round((paidFee / totalFee) * 100)) : 0;

  const quickActions = [
    { label: 'Pay Fee', icon: 'card-outline', color: colors.success, onPress: () => navigation.navigate('ParentPayFee') },
    { label: 'Syllabus', icon: 'book-outline', color: '#4F46E5', onPress: () => navigation.navigate('ParentSyllabus') },
    { label: 'Hall Ticket', icon: 'document-text-outline', color: colors.primary, onPress: () => navigation.navigate('ParentExaminations') },
    { label: 'Documents', icon: 'folder-open-outline', color: colors.secondary, onPress: () => navigation.navigate('ParentDocuments') },
    { label: 'Timetable', icon: 'calendar-outline', color: '#7C3AED', onPress: () => navigation.navigate('ParentTimetable') },
    { label: 'Notices', icon: 'megaphone-outline', color: colors.warning, onPress: () => navigation.navigate('ParentAnnouncements') },
    { label: 'Teachers', icon: 'chatbubbles-outline', color: '#0891B2', onPress: () => navigation.navigate('ParentCommunication') },
  ];

  if (loading && !child) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.centerText}>Loading parent dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <View style={styles.topUtilityRow}>
        <Text style={styles.sectionHeading}>Parent Overview</Text>
        <TouchableOpacity
          style={styles.notifPill}
          onPress={() => navigation.navigate('ParentNotifications')}
          activeOpacity={0.75}
        >
          <Ionicons name="notifications-outline" size={16} color={colors.primary} />
          <Text style={styles.notifPillText}>
            Alerts{unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      <ActiveChildBanner showYearPill />

      {!!error && (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      {!child ? (
        <View style={styles.emptyCard}>
          <Ionicons name="people-outline" size={36} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Student Linked</Text>
          <Text style={styles.emptySub}>
            No enrolled children were returned for this parent account yet. Pull down to refresh or contact administration.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCell}>
              <ParentKpiCard
                title="Attendance"
                value={`${attendancePct}%`}
                subtitle={`${child.attendance?.presentDays || 0}/${child.attendance?.totalWorkingDays || 0} days`}
                icon="checkmark-circle-outline"
                color={attendancePct >= 75 ? colors.success : colors.danger}
                onPress={() => navigation.navigate('AttendanceTab')}
              />
            </View>
            <View style={styles.kpiCell}>
              <ParentKpiCard
                title="Academic SGPA"
                value={String(sgpaVal)}
                subtitle={child.academics?.grade ? `Grade: ${child.academics.grade}` : 'View results'}
                icon="school-outline"
                color={colors.primary}
                onPress={() => navigation.navigate('AcademicsTab')}
              />
            </View>
            <View style={styles.kpiCell}>
              <ParentKpiCard
                title="Pending Fees"
                value={formatCurrency(pendingFee)}
                subtitle={pendingFee > 0 ? 'Tap to view ledger' : 'All dues cleared'}
                icon="wallet-outline"
                color={pendingFee > 0 ? colors.warning : colors.success}
                onPress={() => navigation.navigate('FeesTab')}
              />
            </View>
            <View style={styles.kpiCell}>
              <ParentKpiCard
                title="Upcoming Exam"
                value={nextExam ? (nextExam.examName || nextExam.name || 'Scheduled') : 'None'}
                subtitle={nextExam?.startDate ? formatParentDate(nextExam.startDate) : 'Check timetable'}
                icon="reader-outline"
                color="#7C3AED"
                onPress={() => navigation.navigate('ParentExaminations')}
              />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Student Summary</Text>
              <TouchableOpacity onPress={() => setProfileModalVisible(true)}>
                <Text style={styles.linkText}>Quick Profile</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.summaryRows}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Programme / Group</Text>
                <Text style={styles.summaryValue}>{child.programme || child.group || '—'}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Section / Semester</Text>
                <Text style={styles.summaryValue}>
                  {child.section ? `Sec ${child.section}` : '—'}{child.semester ? ` · ${child.semester}` : ''}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Class Mentor</Text>
                <Text style={styles.summaryValue}>{child.mentor || 'Not assigned'}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.outlineButton}
              onPress={() => navigation.navigate('ParentChildDetail', { studentId: child.id })}
            >
              <Text style={styles.outlineButtonText}>Open Full Student Profile</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Fee Collection Status</Text>
              <Text style={[styles.statusBadge, { color: pendingFee > 0 ? colors.warning : colors.success }]}>
                {pendingFee > 0 ? 'Balance Due' : 'Paid'}
              </Text>
            </View>
            <View style={styles.feeNumbersRow}>
              <View>
                <Text style={styles.feeCaption}>Paid</Text>
                <Text style={styles.feeVal}>{formatCurrency(paidFee)}</Text>
              </View>
              <View>
                <Text style={styles.feeCaption}>Pending</Text>
                <Text style={[styles.feeVal, { color: pendingFee > 0 ? colors.danger : colors.success }]}>
                  {formatCurrency(pendingFee)}
                </Text>
              </View>
              <View>
                <Text style={styles.feeCaption}>Total</Text>
                <Text style={styles.feeVal}>{formatCurrency(totalFee)}</Text>
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${feePaidPct}%` }]} />
            </View>
            <View style={styles.feeFooterRow}>
              <Text style={styles.feeCaption}>{feePaidPct}% collected</Text>
              {pendingFee > 0 && (
                <TouchableOpacity
                  style={styles.payNowBtn}
                  onPress={() => navigation.navigate('ParentPayFee')}
                >
                  <Ionicons name="card-outline" size={15} color={colors.white} />
                  <Text style={styles.payNowBtnText}>Pay Online</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={[styles.cardTitle, { marginBottom: spacing.sm }]}>Quick Actions</Text>
            <View style={styles.actionsGrid}>
              {quickActions.map((item) => (
                <TouchableOpacity
                  key={item.label}
                  style={styles.actionTile}
                  onPress={item.onPress}
                  activeOpacity={0.75}
                >
                  <View style={[styles.actionIcon, { backgroundColor: `${item.color}18` }]}>
                    <Ionicons name={item.icon} size={20} color={item.color} />
                  </View>
                  <Text style={styles.actionLabel}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Examinations & Hall Ticket</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ParentExaminations')}>
                <Text style={styles.linkText}>View All</Text>
              </TouchableOpacity>
            </View>
            {upcomingExams.length === 0 ? (
              <Text style={styles.mutedLine}>No examination schedules published yet.</Text>
            ) : (
              upcomingExams.map((ex, idx) => (
                <View key={ex.id || idx} style={styles.listRow}>
                  <View style={styles.listRowLeft}>
                    <Text style={styles.listTitle}>{ex.examName || ex.name || 'Examination'}</Text>
                    <Text style={styles.listSub}>
                      {ex.startDate ? formatParentDate(ex.startDate) : 'Date TBA'}
                      {ex.examType ? ` · ${ex.examType}` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.miniAction}
                    onPress={() => navigation.navigate('ParentExaminations')}
                  >
                    <Text style={styles.miniActionText}>Admit Card</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Recent Circulars</Text>
              <TouchableOpacity onPress={() => navigation.navigate('ParentAnnouncements')}>
                <Text style={styles.linkText}>All Notices</Text>
              </TouchableOpacity>
            </View>
            {recentNotices.length === 0 ? (
              <Text style={styles.mutedLine}>No active circulars found.</Text>
            ) : (
              recentNotices.map((notice, idx) => (
                <TouchableOpacity
                  key={notice.id || idx}
                  style={styles.listRow}
                  onPress={() => setSelectedNotice(notice)}
                >
                  <View style={styles.listRowLeft}>
                    <Text style={styles.listTitle} numberOfLines={1}>
                      {notice.title || notice.subject || 'Notice'}
                    </Text>
                    <Text style={styles.listSub} numberOfLines={1}>
                      {notice.category || 'Circular'} · {formatParentDate(notice.publishedDate || notice.createdAt)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              ))
            )}
          </View>
        </>
      )}

      <Modal visible={profileModalVisible} transparent animationType="slide" onRequestClose={() => setProfileModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Quick Student Snapshot</Text>
              <TouchableOpacity onPress={() => setProfileModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {child && (
              <View style={styles.modalBody}>
                <Text style={styles.modalLine}><Text style={styles.bold}>Name: </Text>{child.name}</Text>
                <Text style={styles.modalLine}><Text style={styles.bold}>Admission No: </Text>{child.admissionNo || '—'}</Text>
                <Text style={styles.modalLine}><Text style={styles.bold}>Roll No: </Text>{child.roll || '—'}</Text>
                <Text style={styles.modalLine}><Text style={styles.bold}>Programme: </Text>{child.programme || child.group || '—'}</Text>
                <Text style={styles.modalLine}><Text style={styles.bold}>Mobile: </Text>{child.mobile || '—'}</Text>
                <Text style={styles.modalLine}><Text style={styles.bold}>Email: </Text>{child.email || '—'}</Text>
                <Text style={styles.modalLine}><Text style={styles.bold}>Mentor: </Text>{child.mentor || '—'}</Text>
                {!!child.mentorMobile && (
                  <Text style={styles.modalLine}><Text style={styles.bold}>Mentor Phone: </Text>{child.mentorMobile}</Text>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedNotice} transparent animationType="slide" onRequestClose={() => setSelectedNotice(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                {selectedNotice?.title || selectedNotice?.subject || 'Circular'}
              </Text>
              <TouchableOpacity onPress={() => setSelectedNotice(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              <Text style={styles.noticeMeta}>
                {selectedNotice?.category || 'General'} · {formatParentDate(selectedNotice?.publishedDate || selectedNotice?.createdAt)}
                {selectedNotice?.publishedAt ? ` · ${formatTime12h(selectedNotice.publishedAt)}` : ''}
              </Text>
              <Text style={styles.noticeBody}>
                {selectedNotice?.description || selectedNotice?.content || selectedNotice?.message || 'No description provided.'}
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
  centerState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.background },
  centerText: { ...typography.body, color: colors.textSecondary, marginTop: spacing.sm },
  topUtilityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionHeading: { ...typography.title, color: colors.text },
  notifPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
  },
  notifPillText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerLight,
    borderRadius: borderRadius.md,
    padding: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  errorBannerText: { flex: 1, fontSize: 13, color: colors.danger },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: { ...typography.subtitle, color: colors.text, marginTop: spacing.sm },
  emptySub: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.xs },
  kpiCell: { width: '48.5%' },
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
  cardTitle: { ...typography.subtitle, color: colors.text },
  linkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  summaryRows: { gap: spacing.xs + 2, marginBottom: spacing.sm },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  summaryLabel: { fontSize: 13, color: colors.textSecondary },
  summaryValue: { fontSize: 13, fontWeight: '600', color: colors.text, flexShrink: 1, textAlign: 'right' },
  outlineButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
  },
  outlineButtonText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  statusBadge: { fontSize: 12, fontWeight: '700' },
  feeNumbersRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  feeCaption: { fontSize: 12, color: colors.textSecondary },
  feeVal: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
  progressTrack: { height: 8, backgroundColor: colors.surface, borderRadius: borderRadius.full, overflow: 'hidden', marginBottom: spacing.sm },
  progressFill: { height: '100%', backgroundColor: colors.success, borderRadius: borderRadius.full },
  feeFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: borderRadius.md,
  },
  payNowBtnText: { fontSize: 13, fontWeight: '700', color: colors.white },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  actionTile: {
    width: '31.5%',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
  },
  actionIcon: { width: 40, height: 40, borderRadius: borderRadius.full, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  actionLabel: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
  mutedLine: { ...typography.body, color: colors.textMuted },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  listRowLeft: { flex: 1, paddingRight: spacing.sm },
  listTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  listSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  miniAction: { backgroundColor: colors.primaryLight, paddingHorizontal: spacing.sm + 2, paddingVertical: 6, borderRadius: borderRadius.md },
  miniActionText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1, paddingRight: spacing.sm },
  modalBody: { gap: spacing.xs + 2, paddingBottom: spacing.md },
  modalLine: { fontSize: 14, color: colors.text },
  bold: { fontWeight: '700' },
  noticeMeta: { fontSize: 12, color: colors.primary, fontWeight: '600', marginBottom: spacing.sm },
  noticeBody: { fontSize: 14, color: colors.text, lineHeight: 21, paddingBottom: spacing.md },
});
