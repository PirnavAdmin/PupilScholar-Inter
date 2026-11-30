import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ExamsScreen() {
  const marks = [
    { id: '1', subject: 'Mathematics 2A', scored: 72, max: 75, grade: 'A1' },
    { id: '2', subject: 'Mathematics 2B', scored: 70, max: 75, grade: 'A1' },
    { id: '3', subject: 'Physics II', scored: 56, max: 60, grade: 'A1' },
    { id: '4', subject: 'Chemistry II', scored: 55, max: 60, grade: 'A1' },
    { id: '5', subject: 'English II', scored: 88, max: 100, grade: 'A2' },
    { id: '6', subject: 'Sanskrit II', scored: 96, max: 100, grade: 'A1' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.heroCard} padding={spacing.lg}>
        <Text style={styles.heroSubtitle}>Intermediate Pre-Final Exam Assessment</Text>
        <View style={styles.totalRow}>
          <Text style={styles.scoreText}>437 / 470</Text>
          <Badge text="Grade A1 (92.9%)" variant="success" />
        </View>
        <Text style={styles.rankText}>College Stream Rank: #3</Text>
      </Card>

      <Text style={styles.sectionTitle}>Subject Scores</Text>
      {marks.map((item) => (
        <Card key={item.id} style={styles.markCard} padding={spacing.md}>
          <View style={styles.markRow}>
            <View style={styles.markInfo}>
              <Text style={styles.subjectText}>{item.subject}</Text>
              <Text style={styles.scoreDetails}>
                Marks: {item.scored} / {item.max}
              </Text>
            </View>
            <Badge text={item.grade} variant="success" />
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    backgroundColor: colors.card,
    marginBottom: spacing.md,
  },
  heroSubtitle: {
    ...typography.subtitle,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  scoreText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
  },
  rankText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.success, // #28a745
    marginTop: 4,
  },
  sectionTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  markCard: {
    marginBottom: spacing.xs + 2,
  },
  markRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  markInfo: {
    flex: 1,
  },
  subjectText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  scoreDetails: {
    ...typography.caption,
    marginTop: 2,
  },
});
