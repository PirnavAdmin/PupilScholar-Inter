import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';
import { syllabusApi } from '../../../services/api';

const read = (row, ...keys) => keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '');
const id = (value) => Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : null;
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const display = (value, fallback = '—') => value == null || value === '' ? fallback : String(value);

const subjectIdsFrom = (student) => {
  const assigned = read(student, 'subjects', 'Subjects', 'studentSubjects', 'StudentSubjects', 'enrolledSubjects', 'EnrolledSubjects');
  if (!Array.isArray(assigned) || !assigned.length) return null;
  const ids = assigned
    .map((s) => id(typeof s === 'object' ? read(s, 'subjectId', 'SubjectId', 'id', 'Id') : s))
    .filter(Boolean);
  return ids.length ? new Set(ids.map(String)) : null;
};

export default function StudentSyllabusScreen({
  profileOverride,
  loadingOverride,
  onRefreshOverride,
  hideHeader = false,
} = {}) {
  const { studentProfile: authProfile, studentProfileLoading: authLoading } = useAuth();
  const studentProfile = profileOverride !== undefined ? profileOverride : authProfile;
  const studentProfileLoading = loadingOverride !== undefined ? loadingOverride : authLoading;
  const [tab, setTab] = useState('syllabus');
  const [syllabi, setSyllabi] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [progress, setProgress] = useState([]);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [details, setDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [reload, setReload] = useState(0);

  const scope = useMemo(() => ({
    campusId: id(read(studentProfile, 'campusId', 'CampusId')),
    boardId: id(read(studentProfile, 'boardId', 'BoardId')),
    academicYearId: id(read(studentProfile, 'academicYearId', 'AcademicYearId')),
    academicLevelId: id(read(studentProfile, 'academicLevelId', 'AcademicLevelId')),
    groupId: id(read(studentProfile, 'groupId', 'GroupId')),
    programId: id(read(studentProfile, 'programId', 'ProgramId')),
  }), [studentProfile]);
  const scopeKey = JSON.stringify(scope);
  const sectionId = id(read(studentProfile, 'sectionId', 'SectionId'));
  const assignedSubjectIds = useMemo(() => subjectIdsFrom(studentProfile), [studentProfile]);
  const completeScope = Object.values(scope).every(Boolean);
  const syllabusIds = useMemo(() => new Set(syllabi.map((row) => String(read(row, 'syllabusId', 'SyllabusId')))), [syllabi]);

  useEffect(() => {
    if (studentProfileLoading) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    setSyllabi([]);
    setSubjectFilter('ALL');
    setProgress([]);
    setSelectedId(null);
    setDetails(null);
    if (!completeScope) {
      setLoading(false);
      setRefreshing(false);
      setError('Your academic placement is incomplete. Please contact your college office.');
      return () => { active = false; };
    }
    syllabusApi.listPublished(scope).then((rows) => {
      if (active) {
        setSyllabi(rows.filter((row) => !assignedSubjectIds || assignedSubjectIds.has(String(read(row, 'subjectId', 'SubjectId')))));
      }
    }).catch((requestError) => {
      if (active) setError(requestError?.response?.data?.message || requestError?.response?.data?.Message || requestError.message || 'Unable to load published syllabi.');
    }).finally(() => { if (active) { setLoading(false); setRefreshing(false); } });
    return () => { active = false; };
  }, [studentProfileLoading, scopeKey, reload, assignedSubjectIds]);

  useEffect(() => {
    if (tab !== 'progress' || studentProfileLoading || !completeScope) return undefined;
    let active = true;
    setProgress([]);
    setProgressError('');
    if (!sectionId || !syllabusIds.size) {
      setProgressLoading(false);
      return () => { active = false; };
    }
    setProgressLoading(true);
    syllabusApi.listProgress(scope, sectionId).then((rows) => {
      if (!active) return;
      setProgress(rows.filter((row) => syllabusIds.has(String(read(row, 'syllabusId', 'SyllabusId')))));
    }).catch((requestError) => {
      if (active) setProgressError(requestError?.response?.data?.message || requestError?.response?.data?.Message || requestError.message || 'Unable to load syllabus progress.');
    }).finally(() => { if (active) setProgressLoading(false); });
    return () => { active = false; };
  }, [tab, studentProfileLoading, scopeKey, sectionId, syllabusIds, syllabi.length]);

  useEffect(() => {
    if (selectedId == null) return undefined;
    let active = true;
    setDetailLoading(true);
    setDetailError('');
    syllabusApi.details(selectedId).then((row) => {
      const matchesScope = Object.entries(scope).every(([key, expected]) => {
        const actual = read(row, key, key[0].toUpperCase() + key.slice(1));
        return actual != null && Number.isFinite(Number(actual)) && Number(actual) === Number(expected);
      });
      if (!matchesScope || String(read(row, 'status', 'Status') || '').trim().toLowerCase() !== 'published') {
        throw new Error('This syllabus is not available for your assigned academic placement.');
      }
      if (active) setDetails(row);
    }).catch((requestError) => {
      if (active) setDetailError(requestError?.response?.data?.message || requestError?.response?.data?.Message || requestError.message || 'Unable to load syllabus details.');
    }).finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
  }, [selectedId, scopeKey]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    if (typeof onRefreshOverride === 'function') {
      Promise.resolve(onRefreshOverride()).finally(() => setReload((value) => value + 1));
    } else {
      setReload((value) => value + 1);
      setTimeout(() => setRefreshing(false), 500);
    }
  }, [onRefreshOverride]);

  const subjectOptions = useMemo(
    () => [
      ...new Map(
        syllabi.map((r) => [
          String(read(r, 'subjectId', 'SubjectId')),
          {
            id: String(read(r, 'subjectId', 'SubjectId')),
            name: read(r, 'subjectName', 'SubjectName') || 'Subject',
          },
        ])
      ).values(),
    ],
    [syllabi]
  );

  const filteredSyllabi = useMemo(() => {
    const q = search.trim().toLowerCase();
    return syllabi.filter((row) => {
      if (subjectFilter !== 'ALL' && String(read(row, 'subjectId', 'SubjectId')) !== subjectFilter) {
        return false;
      }
      if (q) {
        const hay = `${read(row, 'subjectName', 'SubjectName') || ''} ${read(row, 'subjectCode', 'SubjectCode') || ''} ${read(row, 'title', 'Title') || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [syllabi, subjectFilter, search]);

  const completed = progress.filter((row) => read(row, 'chapterCompleted', 'ChapterCompleted') === true || String(read(row, 'status', 'Status', 'displayStatus', 'DisplayStatus') || '').toLowerCase() === 'completed').length;
  const averageProgress = progress.length ? Math.round(progress.reduce((sum, row) => sum + Math.max(0, Math.min(100, Number(read(row, 'progressPercentage', 'ProgressPercentage') || 0))), 0) / progress.length) : 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
      {!hideHeader ? (
        <View style={styles.headingRow}>
          <View style={styles.headingIcon}><Ionicons name="book" size={23} color={colors.primary} /></View>
          <View style={styles.headingText}>
            <Text style={styles.title}>My Syllabus</Text>
            <Text style={styles.subtitle}>{[read(studentProfile, 'academicLevelName', 'AcademicLevelName'), read(studentProfile, 'groupName', 'GroupName'), read(studentProfile, 'programName', 'ProgramName')].filter(Boolean).join(' · ') || 'Published subjects and teaching progress'}</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Refresh syllabus" onPress={onRefresh} style={styles.refreshButton}>
            <Ionicons name="refresh" size={19} color={colors.primary} />
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.tabRow}>
        {[['syllabus', hideHeader ? 'Published Syllabus' : 'My Syllabus', 'book-outline'], ['progress', 'Progress', 'stats-chart-outline']].map(([key, label, icon]) => (
          <TouchableOpacity key={key} onPress={() => setTab(key)} style={[styles.tabButton, tab === key && styles.tabButtonActive]} accessibilityRole="tab" accessibilityState={{ selected: tab === key }}>
            <Ionicons name={icon} size={17} color={tab === key ? colors.white : colors.primary} />
            <Text style={[styles.tabLabel, tab === key && styles.tabLabelActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {studentProfileLoading || loading ? <View style={styles.state}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Loading published syllabus…</Text></View> : null}
      {!loading && error ? <Card style={styles.stateCard}><Ionicons name="alert-circle-outline" size={24} color={colors.danger} /><Text style={styles.errorText}>{error}</Text><TouchableOpacity style={styles.retryButton} onPress={onRefresh}><Text style={styles.retryText}>Try again</Text></TouchableOpacity></Card> : null}

      {!loading && !error && tab === 'syllabus' ? <>
        {syllabi.length > 0 ? (
          <View style={styles.filterBox}>
            <Input
              icon="search-outline"
              placeholder="Search subject or syllabus title..."
              value={search}
              onChangeText={setSearch}
            />
            {subjectOptions.length > 1 ? (
              <View style={styles.chipWrap}>
                <TouchableOpacity
                  style={[styles.filterChip, subjectFilter === 'ALL' && styles.filterChipActive]}
                  onPress={() => setSubjectFilter('ALL')}
                >
                  <Text style={[styles.filterChipText, subjectFilter === 'ALL' && styles.filterChipTextActive]}>
                    All ({syllabi.length})
                  </Text>
                </TouchableOpacity>
                {subjectOptions.map((sub) => (
                  <TouchableOpacity
                    key={sub.id}
                    style={[styles.filterChip, subjectFilter === sub.id && styles.filterChipActive]}
                    onPress={() => setSubjectFilter(sub.id)}
                  >
                    <Text style={[styles.filterChipText, subjectFilter === sub.id && styles.filterChipTextActive]}>
                      {sub.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
        {!filteredSyllabi.length ? <Card style={styles.stateCard}><Ionicons name="book-outline" size={28} color={colors.textMuted} /><Text style={styles.emptyTitle}>{syllabi.length ? 'No matching syllabus' : 'No published syllabus yet'}</Text><Text style={styles.muted}>{syllabi.length ? 'Try another search term or subject filter.' : 'Your college has not published a syllabus for this academic group and program yet.'}</Text></Card> : filteredSyllabi.map((row) => {
          const rowId = read(row, 'syllabusId', 'SyllabusId');
          const expanded = String(selectedId) === String(rowId);
          return <Card key={String(rowId)} style={styles.recordCard}>
            <View style={styles.recordHeading}>
              <View style={styles.subjectIcon}><Ionicons name="document-text-outline" size={19} color={colors.primary} /></View>
              <View style={styles.recordMain}>
                <Text style={styles.subject}>{display(read(row, 'subjectName', 'SubjectName'), 'Subject')}</Text>
                <Text style={styles.recordTitle}>{display(read(row, 'title', 'Title'), 'Syllabus')}</Text>
              </View>
              <TouchableOpacity style={styles.viewButton} onPress={() => setSelectedId(expanded ? null : rowId)} accessibilityRole="button">
                <Text style={styles.viewButtonText}>{expanded ? 'Hide' : 'View'}</Text><Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <View style={styles.metadataRow}>
              <Text style={styles.metadata}>Chapters {display(read(row, 'chapterCount', 'ChapterCount'), '0')}</Text>
              <Text style={styles.metadata}>Topics {display(read(row, 'topicCount', 'TopicCount'), '0')}</Text>
              <Text style={styles.metadata}>{display(read(row, 'version', 'Version'))}</Text>
            </View>
            {expanded ? <View style={styles.detailsBox}>
              {detailLoading ? <ActivityIndicator color={colors.primary} /> : detailError ? <Text style={styles.errorText}>{detailError}</Text> : details ? <>
                {read(details, 'description', 'Description') ? <Text style={styles.description}>{read(details, 'description', 'Description')}</Text> : null}
                {(read(details, 'chapters', 'Chapters') || []).map((chapter, index) => <View key={String(read(chapter, 'chapterId', 'ChapterId') || index)} style={styles.chapter}>
                  <Text style={styles.chapterTitle}>{read(chapter, 'sequenceNo', 'SequenceNo') || index + 1}. {display(read(chapter, 'chapterName', 'ChapterName'), 'Chapter')}</Text>
                  <Text style={styles.metadata}>{display(read(chapter, 'estimatedPeriods', 'EstimatedPeriods'), '0')} periods</Text>
                  {(read(chapter, 'topics', 'Topics') || []).map((topic, topicIndex) => <Text key={String(read(topic, 'topicId', 'TopicId') || topicIndex)} style={styles.topic}>•  {display(read(topic, 'topicName', 'TopicName'))}</Text>)}
                </View>)}
              </> : null}
            </View> : null}
          </Card>;
        })}
      </> : null}

      {!loading && !error && tab === 'progress' ? progressLoading ? <View style={styles.state}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Loading teaching progress…</Text></View> : progressError ? <Card style={styles.stateCard}><Ionicons name="alert-circle-outline" size={24} color={colors.danger} /><Text style={styles.errorText}>{progressError}</Text><TouchableOpacity style={styles.retryButton} onPress={onRefresh}><Text style={styles.retryText}>Try again</Text></TouchableOpacity></Card> : !sectionId ? <Card style={styles.stateCard}><Ionicons name="alert-circle-outline" size={24} color={colors.warning} /><Text style={styles.emptyTitle}>Section not assigned</Text><Text style={styles.muted}>Your section is not available in your student profile. Please contact your college office.</Text></Card> : !progress.length ? <Card style={styles.stateCard}><Ionicons name="stats-chart-outline" size={28} color={colors.textMuted} /><Text style={styles.emptyTitle}>No progress recorded</Text><Text style={styles.muted}>Teaching progress will appear here after your faculty records it.</Text></Card> : <>
        <View style={styles.summaryRow}>
          <Card style={styles.summaryCard}><Text style={styles.summaryLabel}>Chapters</Text><Text style={styles.summaryValue}>{progress.length}</Text></Card>
          <Card style={styles.summaryCard}><Text style={styles.summaryLabel}>Completed</Text><Text style={styles.summaryValue}>{completed}</Text></Card>
          <Card style={styles.summaryCard}><Text style={styles.summaryLabel}>Overall</Text><Text style={styles.summaryValue}>{averageProgress}%</Text></Card>
        </View>
        {progress.map((row, index) => {
          const percentage = Math.max(0, Math.min(100, Number(read(row, 'progressPercentage', 'ProgressPercentage') || 0)));
          return <Card key={String(read(row, 'teachingPlanId', 'TeachingPlanId') || index)} style={styles.recordCard}>
            <Text style={styles.subject}>{display(read(row, 'subjectName', 'SubjectName'), 'Subject')}</Text>
            <Text style={styles.chapterTitle}>{display(read(row, 'chapterSequenceNo', 'ChapterSequenceNo'), String(index + 1))}. {display(read(row, 'chapterName', 'ChapterName'), 'Chapter')}</Text>
            <View style={styles.progressMeta}><Text style={styles.metadata}>{display(read(row, 'completedTopicCount', 'CompletedTopicCount'), '0')} / {display(read(row, 'topicCount', 'TopicCount'), '0')} topics</Text><Text style={styles.progressPercent}>{percentage}%</Text></View>
            <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${percentage}%` }]} /></View>
            <View style={styles.metadataRow}><Text style={styles.metadata}>{display(read(row, 'displayStatus', 'DisplayStatus', 'status', 'Status'), 'Not Started')}</Text><Text style={styles.metadata}>Due {formatDate(read(row, 'plannedCompletionDate', 'PlannedCompletionDate'))}</Text></View>
          </Card>;
        })}
      </> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  headingIcon: { width: 44, height: 44, borderRadius: borderRadius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  headingText: { flex: 1 },
  title: { ...typography.title, fontSize: 21, color: colors.text },
  subtitle: { ...typography.caption, marginTop: 3, color: colors.textSecondary },
  refreshButton: { width: 40, height: 40, borderRadius: borderRadius.full, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  tabRow: { flexDirection: 'row', backgroundColor: colors.surface, padding: 4, borderRadius: borderRadius.md, marginBottom: spacing.md },
  tabButton: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: borderRadius.sm },
  tabButtonActive: { backgroundColor: colors.primary },
  tabLabel: { ...typography.body, color: colors.primary, fontWeight: '700', fontSize: 13 },
  tabLabelActive: { color: colors.white },
  state: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  stateCard: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  muted: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 21 },
  emptyTitle: { ...typography.title, color: colors.text, textAlign: 'center' },
  errorText: { ...typography.body, color: colors.danger, textAlign: 'center', lineHeight: 21 },
  retryButton: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm, backgroundColor: colors.primary },
  retryText: { ...typography.body, color: colors.white, fontWeight: '700' },
  recordCard: { marginBottom: spacing.sm },
  recordHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  subjectIcon: { width: 38, height: 38, borderRadius: borderRadius.sm, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  recordMain: { flex: 1 },
  subject: { ...typography.body, fontWeight: '700', color: colors.text },
  recordTitle: { ...typography.caption, color: colors.textSecondary, marginTop: 3 },
  viewButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.sm },
  viewButtonText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  metadataRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.sm, paddingTop: spacing.sm },
  metadata: { ...typography.caption, color: colors.textSecondary },
  detailsBox: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.sm, paddingTop: spacing.sm },
  description: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.sm },
  chapter: { backgroundColor: colors.surface, borderRadius: borderRadius.sm, padding: spacing.sm, marginTop: spacing.xs },
  chapterTitle: { ...typography.body, color: colors.text, fontWeight: '700', marginTop: 3 },
  topic: { ...typography.caption, color: colors.textSecondary, lineHeight: 20, marginLeft: spacing.sm, marginTop: 3 },
  summaryRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  summaryCard: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xs, paddingVertical: spacing.sm },
  summaryLabel: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  summaryValue: { ...typography.title, color: colors.primary, marginTop: 4 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  progressPercent: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  progressTrack: { height: 7, borderRadius: borderRadius.full, overflow: 'hidden', backgroundColor: colors.border, marginTop: 6 },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: borderRadius.full },
  filterBox: { gap: 8, marginBottom: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  filterChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  filterChipTextActive: { color: colors.primary, fontWeight: '700' },
});
