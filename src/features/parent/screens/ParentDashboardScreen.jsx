import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import { useParent } from '../context/ParentContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export default function ParentDashboardScreen({ navigation }) {
  const { childrenList, activeChild, activeChildId, selectChild, refreshChildren } =
    useParent();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshChildren();
    setRefreshing(false);
  };

  const child = activeChild || {
    name: 'niharika',
    rollNumber: '2',
    admissionNumber: 'ADM-57',
    department: 'MPC',
    courseFull: 'MPC (Maths, Physics, Chemistry)',
    section: 'REG-1',
    semester: 'Intermediate 1st Year',
    board: 'Board of Intermediate Education, Andhra Pradesh',
    academicYear: '2026-2027',
    classTeacher: 'Dr. Anitha Rao',
    classTeacherPhone: '+91 98480 12345',
    attendanceRate: 95.83,
    attendanceStatus: 'Excellent',
    attendedClasses: 115,
    totalClasses: 120,
    sgpa: 8.3,
    cgpa: 8.2,
    grade: 'Grade A',
    meritRank: '4th in Class',
    totalFee: 70000,
    paidAmount: 70000,
    pendingDue: 0,
    nextExamDate: '30 Dec 2026',
    nextExamName: 'Mathematics - IA',
  };

  // 4 Balanced Mobile KPIs (MY CHILDREN consolidated into the Child Switcher Bar)
  const kpis = [
    {
      id: 'attendance',
      label: 'Attendance',
      value: `${child.attendanceRate ?? 0}%`,
      subtitle: `Status: ${child.attendanceStatus || 'Good'}`,
      icon: 'calendar-outline',
      color: colors.success,
      onPress: () => navigation.navigate('ParentAttendanceTab'),
    },
    {
      id: 'sgpa',
      label: 'Academic SGPA',
      value: String(child.sgpa ?? '--'),
      subtitle: `${child.grade || 'Grade A'} • ${child.meritRank || '--'}`,
      icon: 'ribbon-outline',
      color: colors.primary,
      onPress: () => navigation.navigate('ParentResults'),
    },
    {
      id: 'fees',
      label: 'Pending Fees',
      value: formatInr(child.pendingDue),
      subtitle: child.pendingDue > 0 ? 'Payment Due' : 'All Dues Cleared',
      icon: 'wallet-outline',
      color: child.pendingDue > 0 ? colors.danger : colors.success,
      onPress: () => navigation.navigate('ParentFeesTab'),
    },
    {
      id: 'exams',
      label: 'Upcoming Exam',
      value: child.nextExamDate || '30 Dec 2026',
      subtitle: child.nextExamName || 'Mathematics - IA',
      icon: 'document-text-outline',
      color: colors.warning,
      onPress: () => navigation.navigate('ParentExaminations'),
    },
  ];

  const attendancePct = Math.min(100, Math.max(0, Number(child.attendanceRate) || 0));

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Active Child Switcher Banner */}
      <Card style={styles.childBanner} padding={spacing.md}>
        <View style={styles.childTopRow}>
          <View style={styles.childAvatar}>
            <Text style={styles.childInitial}>
              {(child.name || 'S').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.childNameRow}>
              <Text style={styles.childName}>{child.name}</Text>
              <Badge text="Active" variant="success" />
            </View>
            <Text style={styles.childSub}>
              {child.department} • Roll: {child.rollNumber} • Adm: {child.admissionNumber}
            </Text>
            <Text style={styles.childTeacher}>
              Class Teacher: {child.classTeacher}
            </Text>
          </View>
        </View>

        {childrenList.length > 0 && (
          <View style={styles.switcherSection}>
            <Text style={styles.switcherLabel}>
              Switch Child ({childrenList.length} Enrolled):
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.pillsRow}>
                {childrenList.map((item) => {
                  const id = item.studentId || item.id;
                  const isActive = String(id) === String(activeChildId);
                  return (
                    <TouchableOpacity
                      key={id}
                      onPress={() => selectChild(id)}
                      style={[styles.childPill, isActive && styles.childPillActive]}
                    >
                      <Ionicons
                        name="person"
                        size={13}
                        color={isActive ? colors.white : colors.primary}
                      />
                      <Text
                        style={[
                          styles.childPillText,
                          isActive && styles.childPillTextActive,
                        ]}
                      >
                        {item.name} ({item.department})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        )}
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
            <Text style={styles.kpiVal} numberOfLines={1}>
              {kpi.value}
            </Text>
            <Text style={styles.kpiSub} numberOfLines={1}>
              {kpi.subtitle}
            </Text>
          </Card>
        ))}
      </View>

      {/* Student Overview Card */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Student Overview</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ParentChildren')}>
          <Text style={styles.linkText}>Full Profile ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.card} padding={spacing.md}>
        <InfoRow label="Admission Number" value={child.admissionNumber} />
        <InfoRow label="Roll Number" value={String(child.rollNumber)} />
        <InfoRow label="Stream / Dept" value={child.department} />
        <InfoRow label="Semester / Term" value={child.semester} />
        <InfoRow label="Academic Year" value={child.academicYear} />
        <InfoRow label="Class Teacher" value={`${child.classTeacher} (${child.classTeacherPhone})`} />
      </Card>

      {/* Attendance Breakdown */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Attendance Breakdown</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ParentAttendanceTab')}>
          <Text style={styles.linkText}>Detailed Register ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.attHeader}>
          <View>
            <Text style={styles.attLabel}>Overall Attendance Rate</Text>
            <Text style={styles.attPct}>{attendancePct}%</Text>
          </View>
          <Badge
            text={child.attendanceStatus || 'Excellent'}
            variant={attendancePct >= 85 ? 'success' : 'warning'}
          />
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${attendancePct}%` }]} />
        </View>
        <Text style={styles.attMeta}>
          General Attendance ({child.attendedClasses || 0}/{child.totalClasses || 0} classes)
        </Text>
      </Card>

      {/* Academic Performance */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Academic Performance</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ParentResults')}>
          <Text style={styles.linkText}>Marks & Memo ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.perfGrid}>
          <PerfItem label="Term SGPA" value={`${child.sgpa} / 10`} />
          <PerfItem label="CGPA" value={String(child.cgpa)} />
          <PerfItem label="Evaluation" value={child.grade} />
          <PerfItem label="Class Rank" value={child.meritRank} />
        </View>
      </Card>

      {/* Fee Account Status */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Fee Account Status</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ParentFeesTab')}>
          <Text style={styles.linkText}>All Transactions ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.feeRow}>
          <View style={styles.feeBox}>
            <Text style={styles.feeLabel}>Total Fee</Text>
            <Text style={styles.feeVal}>{formatInr(child.totalFee)}</Text>
          </View>
          <View style={styles.feeBox}>
            <Text style={styles.feeLabel}>Paid Amount</Text>
            <Text style={[styles.feeVal, { color: colors.success }]}>
              {formatInr(child.paidAmount)}
            </Text>
          </View>
          <View style={styles.feeBox}>
            <Text style={styles.feeLabel}>Pending Due</Text>
            <Text
              style={[
                styles.feeVal,
                { color: child.pendingDue > 0 ? colors.danger : colors.textSecondary },
              ]}
            >
              {formatInr(child.pendingDue)}
            </Text>
          </View>
        </View>
      </Card>
    </ScrollView>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function PerfItem({ label, value }) {
  return (
    <View style={styles.perfBox}>
      <Text style={styles.perfLabel}>{label}</Text>
      <Text style={styles.perfValue}>{value}</Text>
    </View>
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
  childBanner: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  childTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  childAvatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  childInitial: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
  },
  childNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  childName: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
  },
  childSub: {
    fontSize: 12,
    color: colors.primaryLight,
    marginTop: 2,
  },
  childTeacher: {
    fontSize: 11,
    color: colors.primaryLight,
    marginTop: 2,
  },
  switcherSection: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  switcherLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryLight,
    marginBottom: spacing.xs + 2,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  childPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
  },
  childPillActive: {
    backgroundColor: colors.success,
  },
  childPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  childPillTextActive: {
    color: colors.white,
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
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  kpiSub: {
    ...typography.caption,
    marginTop: 2,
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
  card: {
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    ...typography.caption,
    fontSize: 12,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  attHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  attLabel: {
    ...typography.caption,
  },
  attPct: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.success,
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
  },
  attMeta: {
    ...typography.caption,
    marginTop: spacing.xs + 2,
  },
  perfGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  perfBox: {
    width: '47.5%',
    backgroundColor: colors.surface,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  perfLabel: {
    ...typography.caption,
  },
  perfValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 2,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  feeBox: {
    flex: 1,
    alignItems: 'center',
  },
  feeLabel: {
    ...typography.caption,
  },
  feeVal: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
});
