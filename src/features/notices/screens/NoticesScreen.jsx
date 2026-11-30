import React from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function NoticesScreen() {
  const notices = [
    {
      id: '1',
      title: 'Inter Board Practical Examination Schedule 2026',
      date: '30 Nov 2026',
      category: 'Academic',
      variant: 'info',
      description:
        'Board of Intermediate Education practical examinations for Physics and Chemistry will commence from February 5th. Hall tickets will be issued in January.',
    },
    {
      id: '2',
      title: 'Annual College Sports & Cultural Day 2026',
      date: '28 Nov 2026',
      category: 'Events',
      variant: 'success',
      description:
        'Inter-college sports meet and cultural fest will take place on December 22nd. Interested students register with physical director.',
    },
    {
      id: '3',
      title: 'Holiday Notice: Severe Cyclone Alert',
      date: '25 Nov 2026',
      category: 'Urgent',
      variant: 'danger',
      description:
        'In view of the IMD heavy rain warning, the college will remain closed tomorrow. Online revision classes will be conducted.',
    },
    {
      id: '4',
      title: 'JEE / NEET Intensive Weekend Coaching',
      date: '20 Nov 2026',
      category: 'Coaching',
      variant: 'warning',
      description:
        'Special problem-solving sessions for Mathematics and Physics are scheduled every Saturday 2 PM to 5 PM for MPC/BiPC aspirants.',
    },
  ];

  return (
    <View style={styles.container}>
      <FlatList
        data={notices}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card style={styles.noticeCard} padding={spacing.md}>
            <View style={styles.noticeHeader}>
              <Badge text={item.category} variant={item.variant} />
              <Text style={styles.noticeDate}>{item.date}</Text>
            </View>
            <Text style={styles.noticeTitle}>{item.title}</Text>
            <Text style={styles.noticeDesc}>{item.description}</Text>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  noticeCard: {
    marginBottom: spacing.sm,
  },
  noticeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  noticeDate: {
    ...typography.caption,
  },
  noticeTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  noticeDesc: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
