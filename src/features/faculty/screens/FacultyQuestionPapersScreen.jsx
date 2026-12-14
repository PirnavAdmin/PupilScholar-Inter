import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Linking,
  Share,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import { facultyApi } from '../services/facultyApi';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import KpiStatCard from '../components/KpiStatCard';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const unwrapList = (raw, keys = []) => {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    for (const k of ['items', 'Items', 'data', 'records', 'papers', ...keys]) {
      if (Array.isArray(raw[k])) return raw[k];
    }
  }
  return [];
};

const formatSize = (bytes) => {
  const b = Number(bytes || 0);
  if (!b) return '';
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

export default function FacultyQuestionPapersScreen() {
  const insets = useSafeAreaInsets();
  const { selectedCampus, selectedBoard, selectedAcademicYear } = useFaculty();
  const [papers, setPapers] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPapers = useCallback(async () => {
    try {
      const params = {};
      const cId = selectedCampus?.id ?? selectedCampus?.campusId;
      const bId = selectedBoard?.boardId ?? selectedBoard?.id;
      const yId = selectedAcademicYear?.academicYearId ?? selectedAcademicYear?.id;
      if (cId) params.campusId = cId;
      if (bId) params.boardId = bId;
      if (yId) params.academicYearId = yId;

      const res = await facultyApi.getPreviousYearPapers(params);
      setPapers(unwrapList(res?.data));
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to load question papers.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCampus, selectedBoard, selectedAcademicYear]);

  useEffect(() => {
    loadPapers();
  }, [loadPapers]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPapers();
  };

  const categories = useMemo(() => {
    const set = new Set(['All']);
    papers.forEach((p) => {
      const cat = p.examCategory || p.examCategoryType;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [papers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return papers.filter((p) => {
      const cat = p.examCategory || p.examCategoryType || '';
      if (categoryFilter !== 'All' && cat !== categoryFilter) return false;
      if (!q) return true;
      const hay = [
        p.examinationName,
        p.examinationCode,
        p.subjectName,
        p.subjectCode,
        p.groupName,
        ...(Array.isArray(p.programNames) ? p.programNames : []),
        ...(Array.isArray(p.academicLevelNames) ? p.academicLevelNames : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [papers, search, categoryFilter]);

  const stats = useMemo(() => {
    const fileCount = papers.reduce(
      (sum, p) => sum + (Array.isArray(p.files) ? p.files.length : p.fileUrl ? 1 : 0),
      0
    );
    const subjects = new Set(papers.map((p) => p.subjectName || p.subjectId).filter(Boolean)).size;
    return {
      total: papers.length,
      fileCount,
      subjects,
      categories: Math.max(0, categories.length - 1),
    };
  }, [papers, categories]);

  const handleOpenPdf = (file) => {
    const id = file?.id ?? file?.fileId;
    const url = id ? facultyApi.getPreviousYearPaperDownloadUrl(id) : file?.downloadUrl || file?.fileUrl;
    if (!url) {
      Alert.alert('Unavailable', 'No file URL available for this paper.');
      return;
    }
    Linking.openURL(url).catch(() =>
      Alert.alert('Cannot Open', 'Unable to open PDF link on this device.')
    );
  };

  const handleSharePaper = async (paper, file) => {
    const id = file?.id ?? file?.fileId;
    const url = id ? facultyApi.getPreviousYearPaperFileUrl(id) : file?.fileUrl || '';
    try {
      await Share.share({
        title: `${paper.examinationName || 'Question Paper'} - ${paper.subjectName || ''}`,
        message: [
          `Question Paper: ${paper.examinationName || '--'}`,
          `Subject: ${paper.subjectName || '--'} (${paper.subjectCode || '--'})`,
          `Year: ${paper.examinationYear || paper.academicYearName || '--'}`,
          file?.fileName ? `File: ${file.fileName}` : '',
          url,
        ]
          .filter(Boolean)
          .join('\n'),
      });
    } catch {
      // user dismissed share sheet
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.lg },
      ]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.kpiGrid}>
        <KpiStatCard title="Question Papers" value={stats.total} subtitle="Archived sets" icon="document-text-outline" icon3d="create-exam" color={colors.primary} />
        <KpiStatCard title="PDF Files" value={stats.fileCount} subtitle="Downloadable PDFs" icon="folder-open-outline" icon3d="certificates" color={colors.secondary} />
        <KpiStatCard title="Subjects" value={stats.subjects} subtitle="Covered subjects" icon="book-outline" icon3d="subjects" color={colors.success} />
        <KpiStatCard title="Exam Types" value={stats.categories} subtitle="Categories" icon="pricetag-outline" icon3d="total-groups" color={colors.warning} />
      </View>

      {/* Unified Filter Card */}
      <Card padding={spacing.md} style={{ marginBottom: spacing.md }}>
        <View style={[styles.searchBox, categories.length <= 1 && { marginBottom: 0 }]}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search exam, subject, group, year..."
            placeholderTextColor={colors.textMuted}
          />
        </View>

        {categories.length > 1 && (
          <View style={[styles.chipWrap, { marginBottom: 0 }]}>
            {categories.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setCategoryFilter(cat)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </Card>

      {/* Unified Question Papers Repository Card */}
      <Card padding={spacing.md}>
        <Text style={styles.sectionTitle}>Question Papers ({filtered.length})</Text>
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.mutedText}>Loading question papers...</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.centerBox}>
            <Ionicons name="document-text-outline" size={34} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>No Question Papers Found</Text>
            <Text style={styles.mutedText}>
              No previous-year question papers match your current filters.
            </Text>
          </View>
        ) : (
          filtered.map((paper, idx) => {
            const files = Array.isArray(paper.files) ? paper.files : [];
            const isLast = idx === filtered.length - 1;
            return (
              <View
                key={paper.id || paper.paperRecordId || idx}
                style={[styles.paperRow, !isLast && styles.paperDivider]}
              >
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.examCode}>
                      {paper.examinationCode || paper.examCategory || 'Exam Paper'}
                      {paper.examinationYear ? ` • ${paper.examinationYear}` : ''}
                    </Text>
                    <Text style={styles.examName}>{paper.examinationName || paper.subjectName}</Text>
                  </View>
                  <Badge text={paper.status || 'Active'} variant="info" />
                </View>

                <Text style={styles.subjectLine}>
                  {paper.subjectName}
                  {paper.subjectCode ? ` (${paper.subjectCode})` : ''}
                </Text>
                <Text style={styles.metaText}>
                  {[
                    paper.groupName,
                    Array.isArray(paper.programNames) ? paper.programNames.join(', ') : '',
                    Array.isArray(paper.academicLevelNames) ? paper.academicLevelNames.join(', ') : '',
                  ]
                    .filter(Boolean)
                    .join(' • ') || 'General Question Paper'}
                </Text>

                {files.length > 0 && (
                  <View style={styles.filesList}>
                    {files.map((f, fi) => (
                      <View key={f.id || f.fileId || fi} style={styles.fileRow}>
                        <Ionicons name="document-attach-outline" size={16} color={colors.primary} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.fileName} numberOfLines={1}>
                            {f.fileName || f.originalName || `Paper_${fi + 1}.pdf`}
                          </Text>
                          {f.fileSize ? (
                            <Text style={styles.fileSize}>{formatSize(f.fileSize)}</Text>
                          ) : null}
                        </View>
                        <TouchableOpacity style={styles.fileBtn} onPress={() => handleOpenPdf(f)}>
                          <Ionicons name="download-outline" size={14} color={colors.primary} />
                          <Text style={styles.fileBtnText}>Open</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.fileBtn} onPress={() => handleSharePaper(paper, f)}>
                          <Ionicons name="share-social-outline" size={14} color={colors.secondary} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.md, paddingBottom: spacing.xxl },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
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
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: { ...typography.title, fontSize: 16, marginBottom: spacing.xs },
  paperRow: { paddingVertical: spacing.sm + 4 },
  paperDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  paperCard: { marginBottom: spacing.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  examCode: { fontSize: 11, fontWeight: '700', color: colors.secondary },
  examName: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  subjectLine: { fontSize: 14, fontWeight: '600', color: colors.primary, marginTop: spacing.xs },
  metaText: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  filesList: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: borderRadius.sm,
  },
  fileName: { fontSize: 12, fontWeight: '600', color: colors.text },
  fileSize: { fontSize: 10, color: colors.textMuted },
  fileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: borderRadius.sm,
  },
  fileBtnText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  centerBox: { alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.xs },
  emptyTitle: { ...typography.subtitle, color: colors.text },
  mutedText: { ...typography.caption, color: colors.textSecondary, textAlign: 'center' },
});
