import React, { useEffect, useMemo, useState } from 'react';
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
import { useParent, formatParentDate } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentKpiCard from '../components/ParentKpiCard';
import ParentSheetModal from '../components/ParentSheetModal';

const MONTHS = [
  { label: 'January', value: 1 },
  { label: 'February', value: 2 },
  { label: 'March', value: 3 },
  { label: 'April', value: 4 },
  { label: 'May', value: 5 },
  { label: 'June', value: 6 },
  { label: 'July', value: 7 },
  { label: 'August', value: 8 },
  { label: 'September', value: 9 },
  { label: 'October', value: 10 },
  { label: 'November', value: 11 },
  { label: 'December', value: 12 },
];

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: 'ALL' },
  { label: 'Present', value: 'Present' },
  { label: 'Absent', value: 'Absent' },
  { label: 'Late', value: 'Late' },
  { label: 'Holiday', value: 'Holiday' },
];

export default function ParentAttendanceScreen() {
  const { child, holidays, refreshActiveChild } = useParent();
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [pickerType, setPickerType] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const yearOptions = useMemo(() => {
    const cur = new Date().getFullYear();
    return [cur - 1, cur, cur + 1].map((y) => ({ label: String(y), value: y }));
  }, []);

  const fetchDailyLogs = async (studentId, month, year) => {
    if (!studentId) {
      setLogs([]);
      return;
    }
    setLogsLoading(true);
    try {
      const res = await parentApi.getDailyAttendanceLogs(studentId, { month, year });
      const items = Array.isArray(res) ? res : (res?.logs || res?.records || res?.dailyLogs || []);
      setLogs(items);
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyLogs(child?.id, selectedMonth, selectedYear);
  }, [child?.id, selectedMonth, selectedYear]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshActiveChild();
      await fetchDailyLogs(child?.id, selectedMonth, selectedYear);
    } finally {
      setRefreshing(false);
    }
  };

  const mergedDailyLogs = useMemo(() => {
    const dayMap = new Map();
    (Array.isArray(logs) ? logs : []).forEach((item) => {
      const rawDate = item.date || item.attendanceDate || item.logDate;
      if (!rawDate) return;
      const key = String(rawDate).slice(0, 10);
      dayMap.set(key, {
        date: key,
        status: item.status || item.attendanceStatus || 'Present',
        subject: item.subjectName || item.subject || '',
        remarks: item.remarks || item.note || '',
        checkIn: item.checkInTime || item.inTime || '',
      });
    });

    (Array.isArray(holidays) ? holidays : []).forEach((h) => {
      const rawDate = h.date || h.holidayDate || h.startDate;
      if (!rawDate) return;
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) return;
      if (d.getFullYear() === Number(selectedYear) && d.getMonth() + 1 === Number(selectedMonth)) {
        const key = String(rawDate).slice(0, 10);
        if (!dayMap.has(key)) {
          dayMap.set(key, {
            date: key,
            status: 'Holiday',
            subject: h.name || h.title || 'Institute Holiday',
            remarks: h.description || 'Declared Holiday',
            checkIn: '',
          });
        }
      }
    });

    const list = Array.from(dayMap.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
    if (selectedStatus === 'ALL') return list;
    return list.filter((item) => String(item.status).toLowerCase() === selectedStatus.toLowerCase());
  }, [logs, holidays, selectedYear, selectedMonth, selectedStatus]);

  const monthStats = useMemo(() => {
    const working = mergedDailyLogs.filter((l) => String(l.status).toLowerCase() !== 'holiday');
    const present = working.filter((l) => ['present', 'late', 'half day'].includes(String(l.status).toLowerCase())).length;
    const absent = working.filter((l) => String(l.status).toLowerCase() === 'absent').length;
    const rate = working.length > 0 ? Math.round((present / working.length) * 100) : 0;
    return { working: working.length, present, absent, rate };
  }, [mergedDailyLogs]);

  const subjectRecords = child?.attendance?.subjectRecords || [];
  const overall = child?.attendance?.overall ?? 0;
  const presentDays = child?.attendance?.presentDays ?? 0;
  const absentOrLeave = (child?.attendance?.absentDays ?? 0) + (child?.attendance?.totalLeave ?? 0);

  const badgeTone = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'present') return { bg: colors.successLight, fg: colors.success };
    if (s === 'absent') return { bg: colors.dangerLight, fg: colors.danger };
    if (s === 'late' || s === 'half day') return { bg: colors.warningLight, fg: colors.warning };
    return { bg: colors.primaryLight, fg: colors.primary };
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <View style={styles.kpiGrid}>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Overall Attendance"
            value={`${overall}%`}
            subtitle={overall >= 75 ? 'Eligible for exams' : 'Below 75% threshold'}
            icon="pie-chart-outline"
            color={overall >= 75 ? colors.success : colors.danger}
          />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Present Days"
            value={String(presentDays)}
            subtitle={`Out of ${child?.attendance?.totalWorkingDays || 0} working`}
            icon="checkmark-done-outline"
            color={colors.primary}
          />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Absent / Leave"
            value={String(absentOrLeave)}
            subtitle={`Late: ${child?.attendance?.totalLate || 0}`}
            icon="close-circle-outline"
            color={colors.warning}
          />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Min. Threshold"
            value="75%"
            subtitle={overall >= 75 ? 'Requirement met' : 'Action needed'}
            icon="shield-checkmark-outline"
            color={overall >= 75 ? colors.success : colors.danger}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Subject-Wise Attendance</Text>
        {subjectRecords.length === 0 ? (
          <Text style={styles.emptyText}>No subject attendance records published yet.</Text>
        ) : (
          subjectRecords.map((sub, idx) => {
            const pct = Number(sub.percentage ?? sub.attendancePercentage ?? 0);
            const barColor = pct >= 75 ? colors.success : pct >= 65 ? colors.warning : colors.danger;
            return (
              <TouchableOpacity
                key={sub.subjectId || sub.code || idx}
                style={styles.subjectCard}
                onPress={() => setSelectedSubject(sub)}
                activeOpacity={0.75}
              >
                <View style={styles.subjectTop}>
                  <View style={{ flex: 1, paddingRight: spacing.sm }}>
                    <Text style={styles.subjectName}>{sub.subjectName || sub.name || 'Subject'}</Text>
                    <Text style={styles.subjectSub}>
                      {sub.subjectCode || sub.code || 'SUB'} · {sub.attendedClasses ?? sub.present ?? 0}/{sub.totalClasses ?? sub.total ?? 0} classes
                    </Text>
                  </View>
                  <Text style={[styles.pctText, { color: barColor }]}>{Math.round(pct)}%</Text>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: barColor }]} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Daily Attendance Logs</Text>
        <View style={styles.filterRow}>
          <TouchableOpacity style={styles.filterChip} onPress={() => setPickerType('year')}>
            <Text style={styles.filterChipText}>{selectedYear}</Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.filterChip} onPress={() => setPickerType('month')}>
            <Text style={styles.filterChipText}>
              {MONTHS.find((m) => m.value === selectedMonth)?.label || 'Month'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.filterChip} onPress={() => setPickerType('status')}>
            <Text style={styles.filterChipText}>
              {STATUS_OPTIONS.find((s) => s.value === selectedStatus)?.label || 'All'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.monthSummaryRow}>
          <View style={styles.monthStatBox}>
            <Text style={styles.monthStatLabel}>Working</Text>
            <Text style={styles.monthStatVal}>{monthStats.working}</Text>
          </View>
          <View style={styles.monthStatBox}>
            <Text style={styles.monthStatLabel}>Present</Text>
            <Text style={[styles.monthStatVal, { color: colors.success }]}>{monthStats.present}</Text>
          </View>
          <View style={styles.monthStatBox}>
            <Text style={styles.monthStatLabel}>Absent</Text>
            <Text style={[styles.monthStatVal, { color: colors.danger }]}>{monthStats.absent}</Text>
          </View>
          <View style={styles.monthStatBox}>
            <Text style={styles.monthStatLabel}>Rate</Text>
            <Text style={[styles.monthStatVal, { color: colors.primary }]}>{monthStats.rate}%</Text>
          </View>
        </View>

        {logsLoading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.md }} />
        ) : mergedDailyLogs.length === 0 ? (
          <Text style={styles.emptyText}>No daily attendance logs found for this filter.</Text>
        ) : (
          mergedDailyLogs.map((log, idx) => {
            const tone = badgeTone(log.status);
            return (
              <View key={`${log.date}-${idx}`} style={styles.logRow}>
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={styles.logDate}>{formatParentDate(log.date)}</Text>
                  <Text style={styles.logDetail} numberOfLines={2}>
                    {log.subject ? `${log.subject}` : 'Daily Attendance'}
                    {log.remarks ? ` · ${log.remarks}` : ''}
                    {log.checkIn ? ` · In: ${log.checkIn}` : ''}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: tone.bg }]}>
                  <Text style={[styles.statusPillText, { color: tone.fg }]}>{log.status}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      <ParentSheetModal
        visible={pickerType === 'year'}
        title="Select Year"
        options={yearOptions}
        selectedValue={selectedYear}
        onSelect={(v) => setSelectedYear(v)}
        onClose={() => setPickerType(null)}
      />
      <ParentSheetModal
        visible={pickerType === 'month'}
        title="Select Month"
        options={MONTHS}
        selectedValue={selectedMonth}
        onSelect={(v) => setSelectedMonth(v)}
        onClose={() => setPickerType(null)}
      />
      <ParentSheetModal
        visible={pickerType === 'status'}
        title="Filter Status"
        options={STATUS_OPTIONS}
        selectedValue={selectedStatus}
        onSelect={(v) => setSelectedStatus(v)}
        onClose={() => setPickerType(null)}
      />

      <Modal visible={!!selectedSubject} transparent animationType="slide" onRequestClose={() => setSelectedSubject(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedSubject?.subjectName || selectedSubject?.name || 'Subject'}</Text>
              <TouchableOpacity onPress={() => setSelectedSubject(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalLine}>Code: {selectedSubject?.subjectCode || selectedSubject?.code || '—'}</Text>
              <Text style={styles.modalLine}>Classes Attended: {selectedSubject?.attendedClasses ?? selectedSubject?.present ?? 0}</Text>
              <Text style={styles.modalLine}>Total Classes Held: {selectedSubject?.totalClasses ?? selectedSubject?.total ?? 0}</Text>
              <Text style={styles.modalLine}>Percentage: {Math.round(Number(selectedSubject?.percentage ?? selectedSubject?.attendancePercentage ?? 0))}%</Text>
              <Text style={styles.modalLine}>Faculty: {selectedSubject?.facultyName || selectedSubject?.teacherName || 'Assigned Faculty'}</Text>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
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
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  emptyText: { ...typography.body, color: colors.textMuted, paddingVertical: spacing.sm },
  subjectCard: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  subjectTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  subjectName: { fontSize: 14, fontWeight: '600', color: colors.text },
  subjectSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  pctText: { fontSize: 15, fontWeight: '700' },
  track: { height: 7, backgroundColor: colors.surface, borderRadius: borderRadius.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: borderRadius.full },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  filterChipText: { fontSize: 12, fontWeight: '600', color: colors.text },
  monthSummaryRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.sm, marginBottom: spacing.sm },
  monthStatBox: { alignItems: 'center', flex: 1 },
  monthStatLabel: { fontSize: 11, color: colors.textSecondary },
  monthStatVal: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
  logRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  logDate: { fontSize: 13, fontWeight: '700', color: colors.text },
  logDetail: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  statusPill: { paddingHorizontal: spacing.sm + 2, paddingVertical: 4, borderRadius: borderRadius.full },
  statusPillText: { fontSize: 11, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1 },
  modalBody: { gap: spacing.xs + 2, paddingBottom: spacing.md },
  modalLine: { fontSize: 14, color: colors.text },
});
