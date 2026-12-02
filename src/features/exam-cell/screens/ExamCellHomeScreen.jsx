import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { examCellApi } from '../services/examCellApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function ExamCellHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await examCellApi.getDashboard();
      setDashboard(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load Exam Cell dashboard.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Strictly 4 Core Mobile KPIs (Attendance & Promotions surfaced cleanly below)
  const kpis = [
    {
      id: 'exams',
      label: 'Upcoming Exams',
      value: String(dashboard?.upcomingExamsCount ?? 0),
      subtitle: 'Active • Scheduled exams',
      icon: 'calendar-outline',
      color: colors.warning,
      onPress: () => navigation.navigate('ExamCellExamsTab'),
    },
    {
      id: 'marks',
      label: 'Marks Pending',
      value: String(dashboard?.marksPendingCount ?? 0),
      subtitle: 'Pending evaluations',
      icon: 'create-outline',
      color: colors.primary,
      onPress: () => navigation.navigate('ExamCellMarksTab'),
    },
    {
      id: 'results',
      label: 'Results Ready',
      value: String(dashboard?.resultsReadyCount ?? 0),
      subtitle: 'Ready for publication',
      icon: 'ribbon-outline',
      color: colors.success,
      onPress: () => navigation.navigate('ExamCellResultsTab'),
    },
    {
      id: 'certs',
      label: 'Pending Certificates',
      value: String(dashboard?.pendingCertificatesCount ?? 0),
      subtitle: `${dashboard?.promotionEligibleCount ?? 0} Promotion Eligible`,
      icon: 'award-outline',
      color: colors.secondary,
      onPress: () => navigation.navigate('ExamCellCertificates'),
    },
  ];

  const quickActions = [
    { label: 'Examinations', icon: 'calendar-outline', screen: 'ExamCellExamsTab', color: colors.primary },
    { label: 'Marks Verify', icon: 'checkmark-done-outline', screen: 'ExamCellMarksTab', color: colors.success },
    { label: 'Promotions', icon: 'trending-up-outline', screen: 'ExamCellPromotions', color: colors.secondary },
    { label: 'Certificates', icon: 'document-text-outline', screen: 'ExamCellCertificates', color: colors.warning },
  ];

  const upcomingExams = dashboard?.upcomingExams || [];
  const marksProgress = dashboard?.marksProgress || [];
  const pendingCerts = dashboard?.pendingCertificates || [];
  const att = dashboard?.studentAttendance || {};

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Greeting & Academic Context Banner */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerRow}>
          <View style={styles.avatarCircle}>
            <Ionicons name="school" size={24} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingText}>
              {getGreeting()}, {user?.name || 'Exam Cell'}!
            </Text>
            <Text style={styles.bannerSub}>
              Examination Incharge
              {dashboard?.contextLabel || user?.campusName
                ? ` • ${dashboard?.contextLabel || user?.campusName}`
                : ''}
            </Text>
          </View>
        </View>
      </Card>

      {/* 2x2 Required Mobile KPI Grid */}
      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <Card
            key={kpi.id}
            style={styles.kpiCard}
            padding={spacing.md}
            onPress={kpi.onPress}
          >
            <View style={[styles.kpiIcon, { backgroundColor: kpi.color + '20' }]}>
              <Ionicons name={kpi.icon} size={20} color={kpi.color} />
            </View>
            <Text style={styles.kpiLabel}>{kpi.label}</Text>
            <Text style={styles.kpiVal}>{kpi.value}</Text>
            <Text style={styles.kpiSub} numberOfLines={1}>
              {kpi.subtitle}
            </Text>
          </Card>
        ))}
      </View>

      {/* Quick Actions Strip */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickScroll}>
        {quickActions.map((qa) => (
          <TouchableOpacity
            key={qa.label}
            onPress={() => navigation.navigate(qa.screen)}
            style={styles.quickPill}
          >
            <Ionicons name={qa.icon} size={16} color={qa.color} />
            <Text style={styles.quickText}>{qa.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Upcoming Examinations */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Upcoming Examinations</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ExamCellExamsTab')}>
          <Text style={styles.linkText}>View All ›</Text>
        </TouchableOpacity>
      </View>

      {upcomingExams.slice(0, 3).map((exam) => (
        <Card key={exam.id} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.itemTitle}>{exam.name}</Text>
              <Text style={styles.itemMeta}>
                {exam.academicLevel} • {exam.group}
              </Text>
              <Text style={styles.itemSub}>
                {exam.startDate} → {exam.endDate}
              </Text>
            </View>
            <Badge text={exam.status || 'Scheduled'} variant="info" />
          </View>
        </Card>
      ))}

      {/* Marks Entry Progress */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Marks Entry Progress</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ExamCellMarksTab')}>
          <Text style={styles.linkText}>Verify Queue ›</Text>
        </TouchableOpacity>
      </View>

      {marksProgress.slice(0, 3).map((m) => (
        <Card key={m.id} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.itemTitle}>{m.subject}</Text>
              <Text style={styles.itemMeta}>
                {m.examName} • Section {m.section}
              </Text>
            </View>
            <Badge
              text={m.status}
              variant={
                m.status === 'VERIFIED' || m.status === 'APPROVED'
                  ? 'success'
                  : m.status === 'SUBMITTED'
                  ? 'info'
                  : 'warning'
              }
            />
          </View>
        </Card>
      ))}

      {/* Students Attendance Overview (Today) */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Students Attendance Overview</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ExamCellAttendance')}>
          <Text style={styles.linkText}>Attendance ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.listCard} padding={spacing.md}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.attPct}>{att.percentage ?? 0}% Marked</Text>
            <Text style={styles.itemMeta}>
              Present: {att.present ?? 0} • Absent: {att.absent ?? 0} • Half day: {att.halfDay ?? 0}
            </Text>
          </View>
          <Badge
            text={att.markedCount > 0 ? 'Active' : 'Not Marked'}
            variant={att.markedCount > 0 ? 'success' : 'neutral'}
          />
        </View>
      </Card>

      {/* Pending Certificate Requests */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pending Certificate Requests</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ExamCellCertificates')}>
          <Text style={styles.linkText}>Manage ›</Text>
        </TouchableOpacity>
      </View>

      {pendingCerts.slice(0, 3).map((cert) => (
        <Card key={cert.id} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.itemTitle}>{cert.studentName}</Text>
              <Text style={styles.itemMeta}>
                {cert.certificateType} • {cert.requestedDate}
              </Text>
            </View>
            <Badge text={cert.status} variant="warning" />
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
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  greetingText: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  bannerSub: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  kpiCard: {
    width: '48.5%',
    marginBottom: spacing.sm,
  },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs + 2,
  },
  kpiLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  kpiVal: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  kpiSub: {
    ...typography.caption,
    marginTop: 2,
  },
  quickScroll: {
    marginBottom: spacing.sm,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
  },
  quickText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginVertical: spacing.sm,
  },
  linkText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '700',
  },
  listCard: {
    marginBottom: spacing.xs + 2,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  itemMeta: {
    ...typography.caption,
    marginTop: 2,
  },
  itemSub: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '600',
    marginTop: 2,
  },
  attPct: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
});
