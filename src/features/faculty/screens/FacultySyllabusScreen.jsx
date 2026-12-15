import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Modal,
  SafeAreaView,
  Switch,
  Alert,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import KpiStatCard from '../components/KpiStatCard';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const SUB_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'setup', label: 'Syllabus Setup' },
  { key: 'plans', label: 'Teaching Plan' },
  { key: 'progress', label: 'Progress Tracking' },
];

const unwrapList = (raw, keys = []) => {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const k of ['items', 'Items', 'data', 'plans', 'records', ...keys]) {
      if (Array.isArray(raw[k])) return raw[k];
    }
  }
  return [];
};

const statusVariant = (st) => {
  const s = String(st || '').toLowerCase();
  if (s === 'published' || s === 'completed') return 'success';
  if (s === 'delayed') return 'danger';
  if (s === 'in progress') return 'info';
  return 'warning';
};

export default function FacultySyllabusScreen() {
  const insets = useSafeAreaInsets();
  const { selectedCampus, selectedBoard, selectedAcademicYear } = useFaculty();
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [overview, setOverview] = useState(null);
  const [syllabi, setSyllabi] = useState([]);
  const [plans, setPlans] = useState([]);
  const [progressRows, setProgressRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [detailSyllabus, setDetailSyllabus] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [trackingPlan, setTrackingPlan] = useState(null);
  const [completedTopicIds, setCompletedTopicIds] = useState([]);
  const [chapterCompleted, setChapterCompleted] = useState(false);
  const [actualPeriods, setActualPeriods] = useState('');
  const [actualDate, setActualDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  const scopeParams = useMemo(() => {
    const p = {};
    const cId = selectedCampus?.id ?? selectedCampus?.campusId;
    const bId = selectedBoard?.boardId ?? selectedBoard?.id;
    const yId = selectedAcademicYear?.academicYearId ?? selectedAcademicYear?.id;
    if (cId) p.campusId = cId;
    if (bId) p.boardId = bId;
    if (yId) p.academicYearId = yId;
    return p;
  }, [selectedCampus, selectedBoard, selectedAcademicYear]);

  const loadData = useCallback(async () => {
    try {
      const params = { ...scopeParams, pageNumber: 1, pageSize: 50 };
      const [ovRes, listRes, planRes, progRes] = await Promise.allSettled([
        facultyApi.getSyllabusOverview(scopeParams),
        facultyApi.getSyllabusList(params),
        facultyApi.getSyllabusTeachingPlans(params),
        facultyApi.getSyllabusProgress(params),
      ]);

      if (ovRes.status === 'fulfilled') setOverview(ovRes.value?.data || null);
      if (listRes.status === 'fulfilled') {
        setSyllabi(unwrapList(listRes.value?.data, ['syllabi']));
      }
      if (planRes.status === 'fulfilled') {
        const raw = planRes.value?.data;
        setPlans(unwrapList(raw?.plans || raw, ['teachingPlans']));
      }
      if (progRes.status === 'fulfilled') {
        setProgressRows(unwrapList(progRes.value?.data, ['progress']));
      }
    } catch (err) {
      console.warn('Syllabus load error:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scopeParams]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
  };

  const openSyllabusDetail = async (row) => {
    const id = row.syllabusId ?? row.id;
    setDetailSyllabus(row);
    if (!id) return;
    setDetailLoading(true);
    try {
      const res = await facultyApi.getSyllabusDetails(id);
      if (res?.data) setDetailSyllabus(res.data);
    } catch {
      // keep card data if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  };

  const openProgressEditor = async (row) => {
    const planId = row.teachingPlanId ?? row.id;
    let source = row;
    if (planId) {
      try {
        const res = await facultyApi.getSyllabusTeachingPlan(planId);
        if (res?.data) source = { ...row, ...res.data };
      } catch {
        // use row topics if already attached
      }
    }
    const topics = Array.isArray(source.topics) ? source.topics : [];
    setTrackingPlan({ ...source, topics });
    setCompletedTopicIds(
      topics.filter((t) => t.isCompleted).map((t) => t.topicId ?? t.id)
    );
    setChapterCompleted(Boolean(source.chapterCompleted || source.status === 'Completed'));
    setActualPeriods(source.actualPeriods != null ? String(source.actualPeriods) : '');
    setActualDate(source.actualCompletionDate ? String(source.actualCompletionDate).slice(0, 10) : '');
    setRemarks(source.teachingRemarks || '');
  };

  const toggleTopic = (topicId) => {
    setCompletedTopicIds((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  const handleSaveProgress = async () => {
    const planId = trackingPlan?.teachingPlanId ?? trackingPlan?.id;
    if (!planId) return;
    setSavingProgress(true);
    try {
      await facultyApi.updateSyllabusProgress(planId, {
        completedTopicIds,
        chapterCompleted,
        actualPeriods: actualPeriods.trim() ? Number(actualPeriods) : null,
        actualCompletionDate: actualDate.trim() || null,
        teachingRemarks: remarks.trim(),
      });
      setTrackingPlan(null);
      await loadData();
      Alert.alert('Saved', 'Syllabus chapter progress updated.');
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Could not update progress.');
    } finally {
      setSavingProgress(false);
    }
  };

  const filteredSyllabi = useMemo(() => {
    const q = search.trim().toLowerCase();
    return syllabi.filter((s) => {
      if (statusFilter !== 'All' && String(s.status || '') !== statusFilter) return false;
      if (!q) return true;
      return `${s.title || ''} ${s.subjectName || ''} ${s.programName || ''} ${s.academicLevelName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [syllabi, search, statusFilter]);

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      const st = p.displayStatus || p.status || '';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      return `${p.subjectName || ''} ${p.chapterName || ''} ${p.sectionName || ''} ${p.facultyName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [plans, search, statusFilter]);

  const ovSummary = overview?.kpis || overview?.summary || overview || {};
  const sectionSummaries = Array.isArray(overview?.sectionProgress?.items)
    ? overview.sectionProgress.items
    : unwrapList(overview?.sectionProgress || overview?.sectionSummary || overview?.sections || []);
  const filterStatuses =
    activeTab === 'setup'
      ? ['All', 'Published', 'Draft', 'Inactive']
      : ['All', 'Not Started', 'In Progress', 'Completed', 'Delayed'];

  return (
    <View style={styles.root}>
      {/* Wrapped Sub-tab Switcher */}
      <View style={styles.tabWrap}>
        {SUB_TABS.map((t) => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabPill, active && styles.tabPillActive]}
              onPress={() => {
                setActiveTab(t.key);
                setStatusFilter('All');
              }}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {loading ? (
          <Card style={styles.centerBox}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.mutedText}>Loading syllabus records...</Text>
          </Card>
        ) : activeTab === 'overview' ? (
          <>
            <View style={styles.kpiGrid}>
              <KpiStatCard
                title="Total Subjects"
                value={ovSummary.totalSubjects ?? ovSummary.totalSyllabi ?? syllabi.length}
                subtitle={`${syllabi.length} syllabi`}
                icon="book-outline"
                icon3d="subjects"
                color={colors.primary}
              />
              <KpiStatCard
                title="Planned Chapters"
                value={ovSummary.totalChapters ?? ovSummary.totalTeachingPlans ?? plans.length}
                subtitle="Assigned plans"
                icon="layers-outline"
                icon3d="timetable"
                color={colors.secondary}
              />
              <KpiStatCard
                title="Avg Completion"
                value={`${ovSummary.overallSyllabusCompletionPercentage ?? ovSummary.averageCompletionPercentage ?? ovSummary.completionPercentage ?? 0}%`}
                subtitle="Chapter progress"
                icon="checkmark-circle-outline"
                icon3d="results"
                color={colors.success}
              />
              <KpiStatCard
                title="Delayed Teaching Plans"
                value={ovSummary.delayedTeachingPlans ?? ovSummary.delayedCount ?? ovSummary.delayedPlans ?? 0}
                subtitle="Needs attention"
                icon="alert-circle-outline"
                icon3d="reports-analytics"
                color={colors.danger}
              />
            </View>

            <Card padding={spacing.md}>
              <Text style={[styles.sectionHeading, { marginBottom: spacing.xs }]}>
                Section Progress Summary ({sectionSummaries.length})
              </Text>
              {sectionSummaries.length === 0 ? (
                <Text style={styles.mutedText}>
                  No section-wise syllabus summary records yet.
                </Text>
              ) : (
                sectionSummaries.map((sec, i) => {
                  const pct = Math.min(100, Math.max(0, Number(sec.progressPercentage ?? sec.completionPercentage ?? 0)));
                  const isLast = i === sectionSummaries.length - 1;
                  return (
                    <View key={sec.sectionId || i} style={[styles.itemRow, !isLast && styles.rowDivider]}>
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>
                            {sec.sectionName || 'Section'} • {sec.subjectName || 'Subject'}
                          </Text>
                          <Text style={styles.itemSub}>
                            Completed {sec.completedChapters ?? 0} / {sec.totalChapters ?? 0} chapters
                          </Text>
                        </View>
                        <Badge text={`${pct}%`} variant={pct >= 75 ? 'success' : pct >= 40 ? 'info' : 'warning'} />
                      </View>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${pct}%` }]} />
                      </View>
                    </View>
                  );
                })
              )}
            </Card>
          </>
        ) : (
          <>
            <Card padding={spacing.md} style={{ marginBottom: spacing.md }}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search title, subject, chapter, section..."
                  placeholderTextColor={colors.textMuted}
                />
              </View>

              <View style={[styles.chipWrap, { marginBottom: 0 }]}>
                {filterStatuses.map((st) => {
                  const active = statusFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setStatusFilter(st)}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Card>

            {activeTab === 'setup' && (
              <Card padding={spacing.md}>
                <Text style={[styles.sectionHeading, { marginBottom: spacing.xs }]}>
                  Syllabi ({filteredSyllabi.length})
                </Text>
                {filteredSyllabi.length === 0 ? (
                  <View style={styles.centerBox}>
                    <Text style={styles.mutedText}>No syllabus definitions match your filter.</Text>
                  </View>
                ) : (
                  filteredSyllabi.map((s, idx) => {
                    const isLast = idx === filteredSyllabi.length - 1;
                    return (
                      <TouchableOpacity
                        key={s.syllabusId || s.id || idx}
                        style={[styles.itemRow, !isLast && styles.rowDivider]}
                        activeOpacity={0.75}
                        onPress={() => openSyllabusDetail(s)}
                      >
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.itemTitle}>{s.title || s.subjectName}</Text>
                            <Text style={styles.itemSub}>
                              {[s.subjectName, s.programName, s.academicLevelName]
                                .filter(Boolean)
                                .join(' • ')}
                            </Text>
                          </View>
                          <Badge text={s.status || 'Published'} variant={statusVariant(s.status)} />
                        </View>
                        <View style={styles.metaFooter}>
                          <Text style={styles.metaText}>
                            Chapters: {s.chapterCount ?? (Array.isArray(s.chapters) ? s.chapters.length : '--')}
                            {s.version ? ` • v${s.version}` : ''}
                          </Text>
                          {s.hasPdf || s.pdfFileName ? (
                            <TouchableOpacity
                              onPress={() =>
                                Linking.openURL(facultyApi.getSyllabusPdfUrl(s.syllabusId ?? s.id)).catch(() =>
                                  Alert.alert('Unavailable', 'Could not open Syllabus PDF.')
                                )
                              }
                            >
                              <Text style={styles.linkText}>Open PDF</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </Card>
            )}

            {activeTab === 'plans' && (
              <Card padding={spacing.md}>
                <Text style={[styles.sectionHeading, { marginBottom: spacing.xs }]}>
                  Teaching Plans ({filteredPlans.length})
                </Text>
                {filteredPlans.length === 0 ? (
                  <View style={styles.centerBox}>
                    <Text style={styles.mutedText}>No teaching plans match your filter.</Text>
                  </View>
                ) : (
                  filteredPlans.map((p, idx) => {
                    const pct = Math.min(100, Math.max(0, Number(p.progressPercentage ?? 0)));
                    const st = p.displayStatus || p.status || 'Not Started';
                    const isLast = idx === filteredPlans.length - 1;
                    return (
                      <View key={p.teachingPlanId || idx} style={[styles.itemRow, !isLast && styles.rowDivider]}>
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.itemTitle}>{p.chapterName || p.syllabusTitle}</Text>
                            <Text style={styles.itemSub}>
                              {p.subjectName} • {p.sectionName}
                            </Text>
                          </View>
                          <Badge text={st} variant={statusVariant(st)} />
                        </View>
                        <Text style={styles.metaText}>
                          {String(p.plannedStartDate || '').slice(0, 10)} →{' '}
                          {String(p.plannedCompletionDate || '').slice(0, 10)} •{' '}
                          {p.estimatedPeriods ?? 0} periods
                        </Text>
                        <View style={styles.progressTrack}>
                          <View style={[styles.progressFill, { width: `${pct}%` }]} />
                        </View>
                      </View>
                    );
                  })
                )}
              </Card>
            )}

            {activeTab === 'progress' && (
              <Card padding={spacing.md}>
                <Text style={[styles.sectionHeading, { marginBottom: spacing.xs }]}>
                  Chapter Progress ({(progressRows.length ? progressRows : filteredPlans).length})
                </Text>
                {(progressRows.length ? progressRows : filteredPlans).length === 0 ? (
                  <View style={styles.centerBox}>
                    <Text style={styles.mutedText}>No progress tracking rows available.</Text>
                  </View>
                ) : (
                  (progressRows.length ? progressRows : filteredPlans).map((row, idx, arr) => {
                    const pct = Math.min(100, Math.max(0, Number(row.progressPercentage ?? 0)));
                    const st = row.displayStatus || row.status || 'In Progress';
                    const isLast = idx === arr.length - 1;
                    return (
                      <View key={row.teachingPlanId || idx} style={[styles.itemRow, !isLast && styles.rowDivider]}>
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.itemTitle}>{row.chapterName || row.subjectName}</Text>
                            <Text style={styles.itemSub}>
                              {row.subjectName} • {row.sectionName}
                            </Text>
                          </View>
                          <Badge text={`${pct}% • ${st}`} variant={statusVariant(st)} />
                        </View>
                        <Button
                          title="Update Progress"
                          variant="outline"
                          size="sm"
                          style={{ marginTop: spacing.sm }}
                          onPress={() => openProgressEditor(row)}
                        />
                      </View>
                    );
                  })
                )}
              </Card>
            )}
          </>
        )}
      </ScrollView>

      {/* Syllabus Detail Modal */}
      <Modal
        visible={Boolean(detailSyllabus)}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailSyllabus(null)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{detailSyllabus?.title || 'Syllabus Details'}</Text>
                <Text style={styles.itemSub}>
                  {detailSyllabus?.subjectName} {detailSyllabus?.textbookReference ? `• ${detailSyllabus.textbookReference}` : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDetailSyllabus(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody}>
              {detailLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                (detailSyllabus?.chapters || []).map((ch, idx) => (
                  <View key={ch.chapterId || idx} style={styles.chapterBox}>
                    <Text style={styles.chapterTitle}>
                      {idx + 1}. {ch.chapterName} ({ch.estimatedPeriods ?? 0} periods)
                    </Text>
                    {(ch.topics || []).map((t, ti) => (
                      <Text key={t.topicId || ti} style={styles.topicText}>
                        • {t.topicName}
                      </Text>
                    ))}
                  </View>
                ))
              )}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>

      {/* Update Chapter Progress Modal */}
      <Modal
        visible={Boolean(trackingPlan)}
        transparent
        animationType="slide"
        onRequestClose={() => setTrackingPlan(null)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSheet}>
            <View style={styles.modalHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Update Syllabus Progress</Text>
                <Text style={styles.itemSub}>
                  {trackingPlan?.chapterName} • {trackingPlan?.sectionName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setTrackingPlan(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
              {(trackingPlan?.topics || []).length > 0 && (
                <>
                  <Text style={styles.fieldLabel}>Completed Topics</Text>
                  {trackingPlan.topics.map((t, i) => {
                    const tid = t.topicId ?? t.id;
                    const checked = completedTopicIds.includes(tid);
                    return (
                      <TouchableOpacity
                        key={tid || i}
                        style={styles.topicCheckRow}
                        onPress={() => toggleTopic(tid)}
                      >
                        <Ionicons
                          name={checked ? 'checkbox' : 'square-outline'}
                          size={20}
                          color={checked ? colors.success : colors.textMuted}
                        />
                        <Text style={styles.topicCheckText}>{t.topicName}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}

              <View style={styles.switchRow}>
                <Text style={styles.fieldLabel}>Mark Chapter Completed</Text>
                <Switch
                  value={chapterCompleted}
                  onValueChange={setChapterCompleted}
                  trackColor={{ false: colors.border, true: colors.success }}
                />
              </View>

              <Input
                label="Actual Periods Taken"
                keyboardType="number-pad"
                value={actualPeriods}
                onChangeText={setActualPeriods}
                placeholder="e.g. 6"
              />
              <Input
                label="Completion Date (YYYY-MM-DD)"
                value={actualDate}
                onChangeText={setActualDate}
                placeholder="2026-12-11"
              />
              <Input
                label="Teaching Remarks"
                value={remarks}
                onChangeText={setRemarks}
                placeholder="Notes on class coverage..."
              />
              <Button
                title="Save Progress"
                variant="success"
                loading={savingProgress}
                onPress={handleSaveProgress}
              />
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  tabWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  tabPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabTextActive: { color: colors.white },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionHeading: { ...typography.title, fontSize: 16, marginBottom: spacing.sm },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    marginBottom: spacing.sm,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  filterChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  filterChipTextActive: { color: colors.white },
  itemRow: { paddingVertical: spacing.sm + 4 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  itemSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  metaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metaText: { ...typography.caption, color: colors.textSecondary, marginTop: 6 },
  linkText: { ...typography.caption, color: colors.primary, fontWeight: '700' },
  progressTrack: {
    height: 7,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  progressFill: { height: '100%', backgroundColor: colors.success, borderRadius: borderRadius.full },
  centerBox: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.xs },
  mutedText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.card, borderTopLeftRadius: borderRadius.xl, borderTopRightRadius: borderRadius.xl, maxHeight: '85%' },
  modalHead: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { ...typography.title, fontSize: 17 },
  modalBody: { padding: spacing.md, paddingBottom: spacing.xl },
  chapterBox: { paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  chapterTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 4 },
  topicText: { ...typography.caption, color: colors.textSecondary, marginLeft: spacing.sm, lineHeight: 19 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  topicCheckRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8 },
  topicCheckText: { ...typography.body, flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: spacing.sm },
});
