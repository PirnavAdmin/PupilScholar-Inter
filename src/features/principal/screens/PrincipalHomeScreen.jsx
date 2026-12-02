import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import {
  principalApi,
  PRINCIPAL_TEAL,
  PRINCIPAL_TEAL_DARK,
  PRINCIPAL_TEAL_LIGHT,
} from '../services/principalApi';
import { useAuth } from '../../../context/AuthContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function formatInr(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export default function PrincipalHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Post Notice Modal
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticeAudience, setNoticeAudience] = useState('All Staff & Students');
  const [posting, setPosting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await principalApi.getDashboard();
      setDashboard(res.data);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load Principal dashboard.');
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

  const handlePostNotice = async () => {
    if (!noticeTitle.trim() || !noticeBody.trim()) {
      Alert.alert('Validation', 'Please enter notice title and description.');
      return;
    }
    setPosting(true);
    try {
      await principalApi.createNotice({
        title: noticeTitle.trim(),
        description: noticeBody.trim(),
        targetAudience: noticeAudience.trim(),
        priority: 'Normal',
      });
      setNoticeModalOpen(false);
      setNoticeTitle('');
      setNoticeBody('');
      await loadData();
      Alert.alert('Published', `Notice published for ${noticeAudience}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setPosting(false);
    }
  };

  const stuAtt = dashboard?.studentAttendance || {};
  const staffAtt = dashboard?.staffAttendance || {};
  const fees = dashboard?.fees || {};
  const streams = dashboard?.performanceStreams || [];
  const classOverview = dashboard?.classOverview || [];
  const exams = dashboard?.exams || [];
  const notices = dashboard?.notices || [];
  const activities = dashboard?.activities || [];

  // 4 Executive Mobile KPIs (Condensing 8 web KPIs cleanly into 2x2)
  const kpis = [
    {
      id: 'strength',
      label: 'Campus Strength',
      value: String(dashboard?.studentCount ?? 0),
      subtitle: `${dashboard?.staffCount ?? 0} Staff • ${dashboard?.activeClasses ?? 0} Classes`,
      icon: 'people-outline',
      color: PRINCIPAL_TEAL,
      onPress: () => navigation.navigate('PrincipalStudentsStaff'),
    },
    {
      id: 'attendance',
      label: 'Attendance Today',
      value: `${stuAtt.percentage ?? 0}%`,
      subtitle: `Staff: ${staffAtt.percentage ?? 0}% Present`,
      icon: 'checkmark-circle-outline',
      color: colors.success,
      onPress: () => navigation.navigate('PrincipalAttendanceTab'),
    },
    {
      id: 'fees',
      label: 'Pending Fees',
      value: formatInr(fees.pending),
      subtitle: `${fees.collectionRate ?? 0}% Collected`,
      icon: 'wallet-outline',
      color: colors.warning,
      onPress: () => navigation.navigate('PrincipalFeesReports'),
    },
    {
      id: 'exams',
      label: 'Upcoming Exams',
      value: String(dashboard?.upcomingExamCount ?? exams.length),
      subtitle: `${dashboard?.admissionsToday ?? 0} New Admissions`,
      icon: 'calendar-outline',
      color: colors.primary,
      onPress: () => navigation.navigate('PrincipalExamsResults'),
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Principal Teal Executive Welcome Banner */}
      <Card style={styles.bannerCard} padding={spacing.lg}>
        <View style={styles.bannerTop}>
          <View style={styles.avatarCircle}>
            <Ionicons name="ribbon" size={24} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.campusLabel}>
              {dashboard?.campusName || user?.campusName || 'Campus Overview'}
              {dashboard?.academicYear || user?.academicYear
                ? ` • ${dashboard?.academicYear || user?.academicYear}`
                : ''}
            </Text>
            <Text style={styles.greetingText}>
              {getGreeting()}, {user?.name || 'Principal'}
            </Text>
          </View>
          <View style={styles.attPill}>
            <Text style={styles.attPillVal}>{stuAtt.percentage ?? 0}%</Text>
            <Text style={styles.attPillLabel}>Today</Text>
          </View>
        </View>
      </Card>

      {/* 2x2 Executive KPI Grid */}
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

      {/* Executive Quick Actions */}
      <View style={styles.quickRow}>
        <Button
          title="+ Post Notice"
          variant="primary"
          size="sm"
          onPress={() => setNoticeModalOpen(true)}
          style={{ flex: 1, backgroundColor: PRINCIPAL_TEAL }}
        />
        <Button
          title="Leave Approvals"
          variant="outline"
          size="sm"
          onPress={() => navigation.navigate('PrincipalLeavesTab')}
          style={{ flex: 1, borderColor: PRINCIPAL_TEAL }}
          textStyle={{ color: PRINCIPAL_TEAL }}
        />
      </View>

      {/* Student & Staff Attendance Summary */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Campus Attendance Snapshot</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PrincipalAttendanceTab')}>
          <Text style={styles.linkText}>Details ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.attSplitRow}>
          <View style={styles.attCol}>
            <Text style={styles.attColLabel}>Students</Text>
            <Text style={styles.attColVal}>{stuAtt.percentage ?? 0}%</Text>
            <Text style={styles.attColSub}>
              {stuAtt.present ?? 0} Present • {stuAtt.absent ?? 0} Absent
            </Text>
          </View>
          <View style={styles.attDivider} />
          <View style={styles.attCol}>
            <Text style={styles.attColLabel}>Staff</Text>
            <Text style={styles.attColVal}>{staffAtt.percentage ?? 0}%</Text>
            <Text style={styles.attColSub}>
              {staffAtt.present ?? 0}/{staffAtt.total ?? 0} Present
            </Text>
          </View>
        </View>
      </Card>

      {/* Academic Performance */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Academic Performance</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PrincipalExamsResults')}>
          <Text style={styles.linkText}>Results ›</Text>
        </TouchableOpacity>
      </View>

      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.perfHeader}>
          <Text style={styles.perfLabel}>Published Pass Rate</Text>
          <Text style={styles.perfPct}>{dashboard?.passPercentage ?? 0}%</Text>
        </View>
        {streams.map((st) => (
          <View key={st.label} style={styles.streamRow}>
            <Text style={styles.streamName}>{st.label}</Text>
            <View style={styles.streamTrack}>
              <View style={[styles.streamFill, { width: `${st.current}%` }]} />
            </View>
            <Text style={styles.streamVal}>{st.current}%</Text>
          </View>
        ))}
      </Card>

      {/* Class-wise Overview */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Class-wise Attendance</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PrincipalStudentsStaff')}>
          <Text style={styles.linkText}>Classes ›</Text>
        </TouchableOpacity>
      </View>

      {classOverview.slice(0, 3).map((cls) => (
        <Card key={cls.className} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.itemTitle}>{cls.className}</Text>
              <Text style={styles.itemMeta}>
                {cls.present} Present • {cls.absent} Absent ({cls.students} Total)
              </Text>
            </View>
            <Badge text={`${cls.rate}%`} variant="success" />
          </View>
        </Card>
      ))}

      {/* Notices & Recent Activity */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Notices & Recent Activities</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PrincipalNoticesTab')}>
          <Text style={styles.linkText}>All Notices ›</Text>
        </TouchableOpacity>
      </View>

      {notices.slice(0, 2).map((n) => (
        <Card key={n.id} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Text style={styles.itemTitle}>{n.title}</Text>
              <Text style={styles.itemMeta}>
                {n.targetAudience} • {n.date}
              </Text>
            </View>
            <Badge
              text={n.priority || 'Normal'}
              variant={n.priority === 'High' ? 'danger' : 'info'}
            />
          </View>
        </Card>
      ))}

      {activities.slice(0, 2).map((act) => (
        <Card key={act.id} style={styles.listCard} padding={spacing.md}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{act.title}</Text>
              <Text style={styles.itemMeta}>{act.description}</Text>
            </View>
            <Text style={styles.timeText}>{act.time}</Text>
          </View>
        </Card>
      ))}

      {/* Post Notice Modal */}
      <Modal visible={noticeModalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} padding={spacing.lg}>
            <Text style={styles.modalTitle}>Publish Campus Notice</Text>
            <Input
              label="Notice Title"
              placeholder="e.g. Term I PTM Schedule"
              value={noticeTitle}
              onChangeText={setNoticeTitle}
            />
            <Input
              label="Target Audience"
              placeholder="All Staff & Students"
              value={noticeAudience}
              onChangeText={setNoticeAudience}
            />
            <Input
              label="Message"
              placeholder="Write announcement details..."
              value={noticeBody}
              onChangeText={setNoticeBody}
            />
            <View style={styles.modalBtns}>
              <Button
                title="Cancel"
                variant="outline"
                size="sm"
                onPress={() => setNoticeModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Publish"
                variant="success"
                size="sm"
                loading={posting}
                onPress={handlePostNotice}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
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
    backgroundColor: PRINCIPAL_TEAL,
    marginBottom: spacing.md,
  },
  bannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.full,
    backgroundColor: PRINCIPAL_TEAL_DARK,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  campusLabel: {
    fontSize: 11,
    color: PRINCIPAL_TEAL_LIGHT,
    fontWeight: '600',
  },
  greetingText: {
    ...typography.title,
    color: colors.white,
    fontWeight: '700',
    fontSize: 16,
    marginTop: 2,
  },
  attPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  attPillVal: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
  attPillLabel: {
    fontSize: 10,
    color: PRINCIPAL_TEAL_LIGHT,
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
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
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
    color: PRINCIPAL_TEAL,
    fontWeight: '700',
  },
  card: {
    marginBottom: spacing.sm,
  },
  attSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attCol: {
    flex: 1,
    alignItems: 'center',
  },
  attDivider: {
    width: 1,
    height: 44,
    backgroundColor: colors.border,
  },
  attColLabel: {
    ...typography.caption,
  },
  attColVal: {
    fontSize: 22,
    fontWeight: '800',
    color: PRINCIPAL_TEAL,
  },
  attColSub: {
    ...typography.caption,
    marginTop: 2,
  },
  perfHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  perfLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  perfPct: {
    fontSize: 20,
    fontWeight: '800',
    color: PRINCIPAL_TEAL,
  },
  streamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 6,
  },
  streamName: {
    width: 48,
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  streamTrack: {
    flex: 1,
    height: 7,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  streamFill: {
    height: '100%',
    backgroundColor: PRINCIPAL_TEAL,
  },
  streamVal: {
    width: 44,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    color: PRINCIPAL_TEAL,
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
  timeText: {
    ...typography.caption,
    color: PRINCIPAL_TEAL,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    borderRadius: borderRadius.lg,
  },
  modalTitle: {
    ...typography.title,
    marginBottom: spacing.sm,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
