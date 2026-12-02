import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent, formatParentDate, formatTime12h } from '../context/ParentContext';
import { parentApi } from '../services/parentApi';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentSheetModal from '../components/ParentSheetModal';

export default function ParentExaminationsScreen({ navigation }) {
  const { child, examinations, refreshActiveChild } = useParent();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [hallTicketVisible, setHallTicketVisible] = useState(false);
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const examList = Array.isArray(examinations) ? examinations : [];
  const activeExam = examList[selectedIndex] || examList[0] || null;
  const activeExamId = activeExam?.id || activeExam?.examinationId;

  const examOptions = useMemo(
    () =>
      examList.map((e, idx) => ({
        label: e.examName || e.name || `Examination ${idx + 1}`,
        subtitle: e.startDate ? formatParentDate(e.startDate) : undefined,
        value: idx,
      })),
    [examList]
  );

  const loadSchedules = async (examId) => {
    if (!examId) {
      setSchedules(Array.isArray(activeExam?.schedules) ? activeExam.schedules : []);
      return;
    }
    setLoadingSchedules(true);
    try {
      const res = await parentApi.getExaminationSchedules(examId);
      const list = Array.isArray(res) ? res : (res?.schedules || res?.items || []);
      setSchedules(list);
    } catch {
      setSchedules(Array.isArray(activeExam?.schedules) ? activeExam.schedules : []);
    } finally {
      setLoadingSchedules(false);
    }
  };

  useEffect(() => {
    loadSchedules(activeExamId);
  }, [activeExamId]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshActiveChild();
      await loadSchedules(activeExamId);
    } finally {
      setRefreshing(false);
    }
  };

  const shareHallTicket = async () => {
    const lines = [
      'OFFICIAL EXAMINATION ADMIT CARD / HALL TICKET',
      `Student: ${child?.name || '—'}`,
      `Roll No: ${child?.roll || '—'} | Adm No: ${child?.admissionNo || '—'}`,
      `Programme: ${child?.programme || child?.group || '—'}`,
      `Examination: ${activeExam?.examName || activeExam?.name || 'Scheduled Exam'}`,
      '',
      ...schedules.map(
        (s) =>
          `${formatParentDate(s.examDate || s.date)} | ${s.subjectName || s.subject} (${s.subjectCode || 'SUB'}) | Hall: ${s.hallName || s.roomNumber || 'TBA'}`
      ),
    ];
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // Ignore dismiss
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <ActiveChildBanner />

      <View style={styles.admitBanner}>
        <View style={{ flex: 1 }}>
          <Text style={styles.admitTitle}>Hall Ticket / Admit Card</Text>
          <Text style={styles.admitSub}>
            {activeExam?.examName || activeExam?.name || 'Upcoming Examinations'}
          </Text>
          <View style={styles.admitActions}>
            <TouchableOpacity style={styles.admitBtn} onPress={() => setHallTicketVisible(true)}>
              <Ionicons name="id-card-outline" size={16} color={colors.primary} />
              <Text style={styles.admitBtnText}>View Hall Ticket</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.admitBtnGhost}
              onPress={() => navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'AcademicsTab' } })}
            >
              <Text style={styles.admitBtnGhostText}>Previous Results</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Exam Timetable</Text>
          {examList.length > 0 && (
            <TouchableOpacity style={styles.selectorBtn} onPress={() => setPickerVisible(true)}>
              <Text style={styles.selectorText} numberOfLines={1}>
                {activeExam?.examName || activeExam?.name || 'Choose Exam'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {loadingSchedules ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.md }} />
        ) : schedules.length === 0 ? (
          <Text style={styles.emptyText}>No examination schedule rows published yet.</Text>
        ) : (
          schedules.map((paper, idx) => (
            <TouchableOpacity
              key={paper.id || idx}
              style={styles.paperCard}
              onPress={() => setSelectedPaper(paper)}
            >
              <View style={styles.paperTop}>
                <Text style={styles.paperDate}>
                  {formatParentDate(paper.examDate || paper.date)}
                  {paper.startTime ? ` · ${formatTime12h(paper.startTime)}` : ''}
                </Text>
                <Text style={styles.paperMarks}>Max: {paper.maxMarks || paper.totalMarks || 100}</Text>
              </View>
              <Text style={styles.paperSubject}>
                {paper.subjectName || paper.subject || 'Subject Paper'}
                {paper.subjectCode ? ` (${paper.subjectCode})` : ''}
              </Text>
              <Text style={styles.paperVenue}>
                Hall: {paper.hallName || paper.roomNumber || 'TBA'}
                {paper.seatNumber ? ` · Seat: ${paper.seatNumber}` : ''}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Exam Rules & Guidelines</Text>
        <Text style={styles.ruleLine}>1. Carry your physical Student ID and digital/printed Hall Ticket.</Text>
        <Text style={styles.ruleLine}>2. Report to the examination hall at least 20 minutes before start time.</Text>
        <Text style={styles.ruleLine}>3. Electronic smartwatches and mobile phones are strictly prohibited inside the hall.</Text>
      </View>

      <ParentSheetModal
        visible={pickerVisible}
        title="Select Examination"
        options={examOptions}
        selectedValue={selectedIndex}
        onSelect={(v) => setSelectedIndex(v)}
        onClose={() => setPickerVisible(false)}
      />

      <Modal visible={hallTicketVisible} transparent animationType="slide" onRequestClose={() => setHallTicketVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Official Hall Ticket</Text>
              <TouchableOpacity onPress={() => setHallTicketVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              <View style={styles.ticketBox}>
                <Text style={styles.ticketHeader}>{activeExam?.examName || activeExam?.name || 'Examination Admit Card'}</Text>
                <Text style={styles.ticketMeta}>Student: {child?.name || '—'}</Text>
                <Text style={styles.ticketMeta}>Roll No: {child?.roll || '—'} · Adm: {child?.admissionNo || '—'}</Text>
                <Text style={styles.ticketMeta}>Programme: {child?.programme || child?.group || '—'}</Text>
                <Text style={styles.ticketMeta}>
                  Attendance Eligibility: {(child?.attendance?.overall ?? 0) >= 75 ? 'Eligible' : 'Review Required'} ({child?.attendance?.overall ?? 0}%)
                </Text>
              </View>
              {schedules.map((s, idx) => (
                <View key={idx} style={styles.ticketPaper}>
                  <Text style={styles.ticketPaperSubj}>{s.subjectName || s.subject}</Text>
                  <Text style={styles.ticketPaperMeta}>
                    {formatParentDate(s.examDate || s.date)} · Hall {s.hallName || s.roomNumber || 'TBA'}
                  </Text>
                </View>
              ))}
              <TouchableOpacity style={styles.shareBtn} onPress={shareHallTicket}>
                <Ionicons name="share-outline" size={18} color={colors.white} />
                <Text style={styles.shareBtnText}>Share / Print Hall Ticket</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedPaper} transparent animationType="slide" onRequestClose={() => setSelectedPaper(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedPaper?.subjectName || selectedPaper?.subject || 'Exam Paper'}</Text>
              <TouchableOpacity onPress={() => setSelectedPaper(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: spacing.xs + 2, paddingBottom: spacing.md }}>
              <Text style={styles.modalLine}>Date: {formatParentDate(selectedPaper?.examDate || selectedPaper?.date)}</Text>
              <Text style={styles.modalLine}>
                Timing: {selectedPaper?.startTime ? `${formatTime12h(selectedPaper.startTime)}${selectedPaper?.endTime ? ` - ${formatTime12h(selectedPaper.endTime)}` : ''}` : 'As per circular'}
              </Text>
              <Text style={styles.modalLine}>Hall / Room: {selectedPaper?.hallName || selectedPaper?.roomNumber || 'TBA'}</Text>
              <Text style={styles.modalLine}>Invigilator: {selectedPaper?.invigilatorName || 'Assigned Faculty'}</Text>
              <Text style={styles.modalLine}>Syllabus / Portions: {selectedPaper?.syllabus || selectedPaper?.remarks || 'Complete term syllabus'}</Text>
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
  admitBanner: { backgroundColor: colors.primary, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, ...shadows.md },
  admitTitle: { fontSize: 16, fontWeight: '700', color: colors.white },
  admitSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  admitActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },
  admitBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.md },
  admitBtnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  admitBtnGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.65)', paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.md },
  admitBtnGhostText: { fontSize: 13, fontWeight: '700', color: colors.white },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.xs },
  selectorBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryLight, paddingHorizontal: spacing.sm + 2, paddingVertical: 6, borderRadius: borderRadius.full, maxWidth: '55%' },
  selectorText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  emptyText: { ...typography.body, color: colors.textMuted },
  paperCard: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  paperTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  paperDate: { fontSize: 12, fontWeight: '700', color: colors.primary },
  paperMarks: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  paperSubject: { fontSize: 14, fontWeight: '700', color: colors.text },
  paperVenue: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  ruleLine: { fontSize: 13, color: colors.textSecondary, lineHeight: 20, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1 },
  modalLine: { fontSize: 14, color: colors.text },
  ticketBox: { backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.sm },
  ticketHeader: { fontSize: 15, fontWeight: '700', color: colors.primary, marginBottom: 6 },
  ticketMeta: { fontSize: 13, color: colors.text, marginTop: 2 },
  ticketPaper: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  ticketPaperSubj: { fontSize: 13, fontWeight: '700', color: colors.text },
  ticketPaperMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  shareBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, marginTop: spacing.md },
  shareBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
