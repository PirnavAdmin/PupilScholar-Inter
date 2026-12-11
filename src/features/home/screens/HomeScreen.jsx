import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function HomeScreen({ navigation, route }) {
  const { user: authUser, studentProfile } = useAuth();
  const studentName = studentProfile?.studentName || (authUser?.role === 'STUDENT' ? 'Student' : '');
  const academicDetails = [studentProfile?.academicLevelName, studentProfile?.groupName, studentProfile?.programName]
    .filter(Boolean).join(' / ');
  const studentNumber = studentProfile?.rollNo || studentProfile?.admissionNo || '--';
  const user = { ...authUser, ...studentProfile, name: studentName, identifier: studentNumber, stream: academicDetails || 'Student portal' };

  const quickServices = [
    {
      id: 'attendance',
      title: 'Attendance',
      subtitle: '88.5% Present',
      icon: 'calendar-outline',
      color: colors.success, // #28a745
      screen: 'Attendance',
    },
    {
      id: 'timetable',
      title: 'Timetable',
      subtitle: 'Today: 5 Periods',
      icon: 'time-outline',
      color: colors.secondary,
      screen: 'Timetable',
    },
    {
      id: 'exams',
      title: 'Exams & Marks',
      subtitle: 'Term II Results',
      icon: 'ribbon-outline',
      color: colors.warning,
      screen: 'Exams',
    },
    {
      id: 'fees',
      title: 'Fee Status',
      subtitle: 'Zero Dues',
      icon: 'card-outline',
      color: colors.primary,
      screen: 'Fees',
    },
  ];

  const recentNotices = [
    {
      id: '1',
      title: 'Inter Board Practical Examination Schedule',
      date: '30 Nov 2026',
      tag: 'Academic',
      tagVariant: 'info',
    },
    {
      id: '2',
      title: 'Annual College Sports & Cultural Day 2026',
      date: '28 Nov 2026',
      tag: 'Event',
      tagVariant: 'success',
    },
    {
      id: '3',
      title: 'Holiday Notice: Cyclone Alert / Severe Weather',
      date: '25 Nov 2026',
      tag: 'Urgent',
      tagVariant: 'danger',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Student Welcome Banner */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerRow}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={28} color={colors.white} />
          </View>
          <View style={styles.bannerText}>
            <Text style={styles.welcomeLabel}>Welcome Back,</Text>
            <Text style={styles.studentName}>{user.name}</Text>
            <Text style={styles.studentDetails}>
              {user.stream} • Roll: {user.identifier}
            </Text>
          </View>
        </View>
      </Card>

      {/* Attendance Quick Highlight */}
      <Card style={styles.attendanceHighlightCard} padding={spacing.md}>
        <View style={styles.highlightHeader}>
          <View>
            <Text style={styles.cardHeaderTitle}>Overall Attendance</Text>
            <Text style={styles.cardHeaderSubtitle}>
              142 out of 160 working days attended
            </Text>
          </View>
          <Badge text="88.5%" variant="success" />
        </View>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: '88.5%' }]} />
        </View>
      </Card>

      {/* Quick Services Grid */}
      <Text style={styles.sectionTitle}>Academic Modules</Text>
      <View style={styles.servicesGrid}>
        {quickServices.map((service) => (
          <Card
            key={service.id}
            style={styles.serviceCard}
            onPress={() => navigation.navigate(service.screen, { user })}
            padding={spacing.md}
          >
            <View
              style={[
                styles.serviceIconCircle,
                { backgroundColor: service.color + '20' },
              ]}
            >
              <Ionicons name={service.icon} size={24} color={service.color} />
            </View>
            <Text style={styles.serviceTitle}>{service.title}</Text>
            <Text style={styles.serviceSubtitle}>{service.subtitle}</Text>
          </Card>
        ))}
      </View>

      {/* Today's Schedule Overview */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Today's Lectures</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Timetable')}>
          <Text style={styles.seeAllText}>View Timetable</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.lectureCard} padding={spacing.md}>
        <View style={styles.lectureRow}>
          <View style={styles.periodTimeContainer}>
            <Text style={styles.periodText}>Period 1</Text>
            <Text style={styles.timeText}>09:00 AM</Text>
          </View>
          <View style={styles.lectureDetails}>
            <Text style={styles.subjectText}>Mathematics 2A</Text>
            <Text style={styles.facultyText}>Prof. Sharma • Room 204</Text>
          </View>
          <Badge text="Ongoing" variant="success" />
        </View>
      </Card>

      <Card style={styles.lectureCard} padding={spacing.md}>
        <View style={styles.lectureRow}>
          <View style={styles.periodTimeContainer}>
            <Text style={styles.periodText}>Period 2</Text>
            <Text style={styles.timeText}>10:00 AM</Text>
          </View>
          <View style={styles.lectureDetails}>
            <Text style={styles.subjectText}>Physics II</Text>
            <Text style={styles.facultyText}>Dr. Rao • Lab Block B</Text>
          </View>
          <Badge text="Next" variant="info" />
        </View>
      </Card>

      {/* Recent Circulars & Notices (FlatList style) */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Recent Notices</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Notices')}>
          <Text style={styles.seeAllText}>All Notices</Text>
        </TouchableOpacity>
      </View>

      {recentNotices.map((notice) => (
        <Card
          key={notice.id}
          style={styles.noticeCard}
          padding={spacing.md}
          onPress={() => navigation.navigate('Notices')}
        >
          <View style={styles.noticeRow}>
            <View style={styles.noticeContent}>
              <Text style={styles.noticeTitle}>{notice.title}</Text>
              <Text style={styles.noticeDate}>{notice.date}</Text>
            </View>
            <Badge text={notice.tag} variant={notice.tagVariant} />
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
  bannerCard: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  bannerText: {
    flex: 1,
  },
  welcomeLabel: {
    fontSize: 12,
    color: colors.primaryLight,
  },
  studentName: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  studentDetails: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  attendanceHighlightCard: {
    marginBottom: spacing.md,
  },
  highlightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardHeaderTitle: {
    ...typography.title,
    fontSize: 16,
  },
  cardHeaderSubtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.success, // #28a745
    borderRadius: borderRadius.full,
  },
  sectionTitle: {
    ...typography.title,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    color: colors.text,
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  serviceCard: {
    width: '48%',
    marginBottom: spacing.sm,
  },
  serviceIconCircle: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  serviceSubtitle: {
    ...typography.caption,
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  seeAllText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '600',
  },
  lectureCard: {
    marginBottom: spacing.xs + 2,
  },
  lectureRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  periodTimeContainer: {
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: spacing.sm + 4,
    marginRight: spacing.sm + 4,
    minWidth: 75,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  timeText: {
    ...typography.caption,
  },
  lectureDetails: {
    flex: 1,
  },
  subjectText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  facultyText: {
    ...typography.caption,
  },
  noticeCard: {
    marginBottom: spacing.xs + 2,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noticeContent: {
    flex: 1,
    marginRight: spacing.sm,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  noticeDate: {
    ...typography.caption,
    marginTop: 2,
  },
});
