import React, { useMemo, useState } from 'react';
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
import { useParent, formatParentDate } from '../context/ParentContext';
import ActiveChildBanner from '../components/ActiveChildBanner';
import ParentKpiCard from '../components/ParentKpiCard';
import ParentSheetModal from '../components/ParentSheetModal';

export default function ParentAcademicsScreen({ navigation }) {
  const {
    child,
    results,
    curriculumSubjects,
    memoMap,
    fetchExamMemo,
    refreshActiveChild,
  } = useParent();

  const [tab, setTab] = useState('results');
  const [selectedExamIndex, setSelectedExamIndex] = useState(0);
  const [examPickerVisible, setExamPickerVisible] = useState(false);
  const [memoVisible, setMemoVisible] = useState(false);
  const [memoLoading, setMemoLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const resultsList = Array.isArray(results) ? results : [];
  const activeResult = resultsList[selectedExamIndex] || resultsList[0] || null;
  const activeExamId = activeResult?.examinationId || activeResult?.examId || activeResult?.id;
  const activeMemo = activeExamId ? memoMap[activeExamId] : null;

  const examOptions = useMemo(
    () =>
      resultsList.map((r, i) => ({
        label: r.examName || r.examinationName || r.title || `Examination ${i + 1}`,
        subtitle: r.examDate ? formatParentDate(r.examDate) : undefined,
        value: i,
      })),
    [resultsList]
  );

  const subjectScores = useMemo(() => {
    const raw =
      activeResult?.subjects ||
      activeResult?.subjectResults ||
      activeResult?.marks ||
      activeMemo?.subjects ||
      [];
    return Array.isArray(raw) ? raw : [];
  }, [activeResult, activeMemo]);

  const aggregateStats = useMemo(() => {
    let obtained = 0;
    let maximum = 0;
    subjectScores.forEach((s) => {
      obtained += Number(s.obtainedMarks ?? s.marksObtained ?? s.totalObtained ?? 0);
      maximum += Number(s.maxMarks ?? s.maximumMarks ?? s.totalMarks ?? 100);
    });
    const pct = maximum > 0 ? Math.round((obtained / maximum) * 1000) / 10 : Number(activeResult?.percentage ?? 0);
    return { obtained, maximum, pct };
  }, [subjectScores, activeResult]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshActiveChild();
    } finally {
      setRefreshing(false);
    }
  };

  const openOfficialMemo = async () => {
    setMemoVisible(true);
    if (activeExamId && !memoMap[activeExamId]) {
      setMemoLoading(true);
      try {
        await fetchExamMemo(activeExamId);
      } finally {
        setMemoLoading(false);
      }
    }
  };

  const shareMemo = async () => {
    const lines = [
      `Official Marks Memo - ${child?.name || 'Student'}`,
      `Examination: ${activeResult?.examName || activeResult?.examinationName || 'Assessment'}`,
      `Roll No: ${child?.roll || '—'} | Adm No: ${child?.admissionNo || '—'}`,
      '',
      ...subjectScores.map(
        (s) =>
          `${s.subjectName || s.name}: ${s.obtainedMarks ?? s.marksObtained ?? 0}/${s.maxMarks ?? s.maximumMarks ?? 100} (${s.grade || s.status || 'PASS'})`
      ),
      '',
      `Total: ${aggregateStats.obtained}/${aggregateStats.maximum} (${aggregateStats.pct}%)`,
    ];
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // Ignore user dismiss
    }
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
            title="Current SGPA"
            value={String(child?.academics?.sgpa ?? activeResult?.sgpa ?? '—')}
            subtitle={child?.semester || 'Active term'}
            icon="trophy-outline"
            color={colors.primary}
          />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Cumulative CGPA"
            value={String(child?.academics?.cgpa ?? activeResult?.cgpa ?? '—')}
            subtitle="Overall standing"
            icon="ribbon-outline"
            color={colors.success}
          />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Class Standing"
            value={String(child?.academics?.rank || child?.academics?.grade || '—')}
            subtitle={activeResult?.resultStatus || 'Academic record'}
            icon="podium-outline"
            color="#7C3AED"
          />
        </View>
        <View style={styles.kpiCell}>
          <ParentKpiCard
            title="Marks Memo"
            value="Official"
            subtitle="Tap to open memo"
            icon="document-text-outline"
            color={colors.secondary}
            onPress={openOfficialMemo}
          />
        </View>
      </View>

      <View style={styles.tabSwitch}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'results' && styles.tabBtnActive]}
          onPress={() => setTab('results')}
        >
          <Text style={[styles.tabBtnText, tab === 'results' && styles.tabBtnTextActive]}>Exam Results</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'subjects' && styles.tabBtnActive]}
          onPress={() => setTab('subjects')}
        >
          <Text style={[styles.tabBtnText, tab === 'subjects' && styles.tabBtnTextActive]}>
            Enrolled Subjects ({curriculumSubjects?.length || 0})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'results' ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Statement of Marks</Text>
            {resultsList.length > 0 && (
              <TouchableOpacity style={styles.selectorBtn} onPress={() => setExamPickerVisible(true)}>
                <Text style={styles.selectorText} numberOfLines={1}>
                  {activeResult?.examName || activeResult?.examinationName || 'Select Exam'}
                </Text>
                <Ionicons name="chevron-down" size={14} color={colors.primary} />
              </TouchableOpacity>
            )}
          </View>

          {!activeResult ? (
            <Text style={styles.emptyText}>No examination results published for this student yet.</Text>
          ) : (
            <>
              {subjectScores.map((s, idx) => {
                const obt = s.obtainedMarks ?? s.marksObtained ?? s.totalObtained ?? 0;
                const max = s.maxMarks ?? s.maximumMarks ?? s.totalMarks ?? 100;
                const passed = String(s.status || s.resultStatus || 'PASS').toLowerCase() !== 'fail';
                return (
                  <View key={s.subjectId || s.subjectCode || idx} style={styles.markCard}>
                    <View style={{ flex: 1, paddingRight: spacing.sm }}>
                      <Text style={styles.subName}>{s.subjectName || s.name || 'Subject'}</Text>
                      <Text style={styles.subMeta}>
                        {s.subjectCode || s.code || 'SUB'}
                        {s.internalMarks != null ? ` · Int: ${s.internalMarks}` : ''}
                        {s.externalMarks != null ? ` · Ext: ${s.externalMarks}` : ''}
                      </Text>
                    </View>
                    <View style={styles.scoreRight}>
                      <Text style={styles.scoreText}>{obt} / {max}</Text>
                      <View style={[styles.gradeBadge, { backgroundColor: passed ? colors.successLight : colors.dangerLight }]}>
                        <Text style={[styles.gradeText, { color: passed ? colors.success : colors.danger }]}>
                          {s.grade || (passed ? 'PASS' : 'FAIL')}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}

              <View style={styles.aggregateBox}>
                <View>
                  <Text style={styles.aggLabel}>Aggregate Total</Text>
                  <Text style={styles.aggValue}>
                    {aggregateStats.obtained} / {aggregateStats.maximum || '—'} ({aggregateStats.pct}%)
                  </Text>
                </View>
                <TouchableOpacity style={styles.memoCta} onPress={openOfficialMemo}>
                  <Ionicons name="share-outline" size={16} color={colors.white} />
                  <Text style={styles.memoCtaText}>Official Memo</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
            <Text style={[styles.cardTitle, { marginBottom: 0 }]}>Enrolled Curriculum Subjects</Text>
            {navigation ? (
              <TouchableOpacity onPress={() => navigation.navigate('ParentSyllabus')}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>Full Syllabus & Progress</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          {!curriculumSubjects || curriculumSubjects.length === 0 ? (
            <Text style={styles.emptyText}>No subjects returned for the active academic group.</Text>
          ) : (
            curriculumSubjects.map((sub, idx) => (
              <TouchableOpacity
                key={sub.id || sub.subjectId || idx}
                style={styles.markCard}
                onPress={() => setSelectedSubject(sub)}
              >
                <View style={{ flex: 1, paddingRight: spacing.sm }}>
                  <Text style={styles.subName}>{sub.subjectName || sub.name || 'Subject'}</Text>
                  <Text style={styles.subMeta}>
                    {sub.subjectCode || sub.code || 'CODE'}
                    {sub.credits ? ` · ${sub.credits} Credits` : ''}
                    {sub.subjectType ? ` · ${sub.subjectType}` : ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ))
          )}
        </View>
      )}

      <ParentSheetModal
        visible={examPickerVisible}
        title="Select Examination"
        options={examOptions}
        selectedValue={selectedExamIndex}
        onSelect={(v) => setSelectedExamIndex(v)}
        onClose={() => setExamPickerVisible(false)}
      />

      <Modal visible={memoVisible} transparent animationType="slide" onRequestClose={() => setMemoVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Official Marks Memo</Text>
              <TouchableOpacity onPress={() => setMemoVisible(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            {memoLoading ? (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: spacing.lg }} />
            ) : (
              <ScrollView style={{ maxHeight: 400 }}>
                <Text style={styles.memoHeadline}>
                  {activeResult?.examName || activeResult?.examinationName || 'Academic Marks Memo'}
                </Text>
                <Text style={styles.memoSub}>
                  {child?.name} · Roll: {child?.roll || '—'} · Adm: {child?.admissionNo || '—'}
                </Text>
                {subjectScores.map((s, idx) => (
                  <View key={idx} style={styles.memoRow}>
                    <Text style={styles.memoSubj}>{s.subjectName || s.name}</Text>
                    <Text style={styles.memoScore}>
                      {s.obtainedMarks ?? s.marksObtained ?? 0}/{s.maxMarks ?? s.maximumMarks ?? 100} ({s.grade || 'PASS'})
                    </Text>
                  </View>
                ))}
                <TouchableOpacity style={styles.shareBtn} onPress={shareMemo}>
                  <Ionicons name="share-social-outline" size={18} color={colors.white} />
                  <Text style={styles.shareBtnText}>Share / Print Marks Memo</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedSubject} transparent animationType="slide" onRequestClose={() => setSelectedSubject(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedSubject?.subjectName || selectedSubject?.name}</Text>
              <TouchableOpacity onPress={() => setSelectedSubject(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={{ gap: spacing.xs + 2, paddingBottom: spacing.md }}>
              <Text style={styles.memoSub}>Code: {selectedSubject?.subjectCode || selectedSubject?.code || '—'}</Text>
              <Text style={styles.memoSub}>Credits: {selectedSubject?.credits ?? '—'}</Text>
              <Text style={styles.memoSub}>Type: {selectedSubject?.subjectType || 'Theory / Lab'}</Text>
              <Text style={styles.memoSub}>Description: {selectedSubject?.description || 'Core curriculum subject.'}</Text>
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
  tabSwitch: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: borderRadius.md, padding: 4, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  tabBtn: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: borderRadius.sm },
  tabBtnActive: { backgroundColor: colors.primary },
  tabBtnText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  tabBtnTextActive: { color: colors.white },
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
  cardTitle: { ...typography.subtitle, color: colors.text },
  selectorBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryLight, paddingHorizontal: spacing.sm + 2, paddingVertical: 6, borderRadius: borderRadius.full, maxWidth: '55%' },
  selectorText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  emptyText: { ...typography.body, color: colors.textMuted, paddingVertical: spacing.sm },
  markCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  subName: { fontSize: 14, fontWeight: '600', color: colors.text },
  subMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  scoreRight: { alignItems: 'flex-end', gap: 4 },
  scoreText: { fontSize: 14, fontWeight: '700', color: colors.text },
  gradeBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: borderRadius.full },
  gradeText: { fontSize: 11, fontWeight: '700' },
  aggregateBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md, marginTop: spacing.sm },
  aggLabel: { fontSize: 12, color: colors.textSecondary },
  aggValue: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
  memoCta: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 4, borderRadius: borderRadius.md },
  memoCtaText: { fontSize: 13, fontWeight: '700', color: colors.white },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...typography.subtitle, color: colors.text, flex: 1 },
  memoHeadline: { fontSize: 16, fontWeight: '700', color: colors.text },
  memoSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2, marginBottom: spacing.sm },
  memoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  memoSubj: { fontSize: 13, fontWeight: '600', color: colors.text, flex: 1, paddingRight: spacing.sm },
  memoScore: { fontSize: 13, fontWeight: '700', color: colors.primary },
  shareBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.sm + 4, marginTop: spacing.md },
  shareBtnText: { fontSize: 14, fontWeight: '700', color: colors.white },
});
