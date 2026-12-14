import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useParent } from '../context/ParentContext';
import ActiveChildBanner from '../components/ActiveChildBanner';
import StudentSyllabusScreen from '../../exams/screens/StudentSyllabusScreen';
import { borderRadius, colors, spacing, typography } from '../../../utils/theme';

export default function ParentSyllabusScreen() {
  const { child, loading, error, refreshActiveChild } = useParent();

  return (
    <View style={styles.root}>
      <View style={styles.bannerWrap}>
        <ActiveChildBanner showYearPill />
        {child ? (
          <View style={styles.scopePill}>
            <Ionicons name="book-outline" size={14} color={colors.primary} />
            <Text style={styles.scopeText} numberOfLines={1}>
              {[child.level, child.group, child.programme]
                .filter((v) => v && v !== '--')
                .join(' · ') || 'Published Curriculum & Teaching Progress'}
            </Text>
          </View>
        ) : null}
      </View>

      {!loading && !child ? (
        <View style={styles.emptyBox}>
          <Ionicons name="people-outline" size={38} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Linked Child Selected</Text>
          <Text style={styles.emptySub}>
            {error || 'Select a linked child to view their published syllabus and teaching progress.'}
          </Text>
        </View>
      ) : (
        <StudentSyllabusScreen
          profileOverride={child}
          loadingOverride={loading && !child}
          onRefreshOverride={refreshActiveChild}
          hideHeader
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  bannerWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    gap: 8,
  },
  scopePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: borderRadius.md,
  },
  scopeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    flex: 1,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: 8,
  },
  emptyTitle: { ...typography.title, color: colors.text },
  emptySub: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
});
