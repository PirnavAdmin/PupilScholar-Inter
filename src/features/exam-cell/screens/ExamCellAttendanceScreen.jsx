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
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Badge from '../../../components/Badge';
import { examCellApi } from '../services/examCellApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ExamCellAttendanceScreen() {
  const [segment, setSegment] = useState('STUDENTS'); // 'STUDENTS' | 'MY'
  const [studentAtt, setStudentAtt] = useState(null);
  const [myToday, setMyToday] = useState(null);
  const [history, setHistory] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, mRes, hRes] = await Promise.all([
        examCellApi.getStudentAttendanceOverview(),
        examCellApi.getMyAttendanceToday(),
        examCellApi.getMyAttendanceHistory(),
      ]);
      setStudentAtt(sRes.data);
      setMyToday(mRes.data);
      setHistory(Array.isArray(hRes.data) ? hRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load attendance.');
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

  const handlePunchIn = async () => {
    setLoading(true);
    try {
      const res = await examCellApi.punchIn();
      setMyToday(res.data);
      Alert.alert('Checked In', 'Exam Cell shift punch-in recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePunchOut = async () => {
    setLoading(true);
    try {
      const res = await examCellApi.punchOut();
      setMyToday(res.data);
      Alert.alert('Checked Out', 'Exam Cell shift punch-out recorded.');
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {[
            { key: 'STUDENTS', label: 'Student Attendance' },
            { key: 'MY', label: 'My Attendance' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSegment(tab.key)}
              style={[styles.segmentBtn, segment === tab.key && styles.segmentActive]}
            >
              <Text
                style={[
                  styles.segmentText,
                  segment === tab.key && styles.segmentTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {segment === 'STUDENTS' ? (
          <Card style={styles.card} padding={spacing.lg}>
            <Text style={styles.cardTitle}>Today's Student Attendance</Text>
            <Text style={styles.bigVal}>{studentAtt?.percentage ?? 0}% Marked</Text>
            <View style={styles.statsRow}>
              <StatBox label="Total" value={studentAtt?.totalStudents ?? 0} />
              <StatBox label="Present" value={studentAtt?.present ?? 0} color={colors.success} />
              <StatBox label="Absent" value={studentAtt?.absent ?? 0} color={colors.danger} />
              <StatBox label="Half Day" value={studentAtt?.halfDay ?? 0} color={colors.warning} />
            </View>
          </Card>
        ) : (
          <>
            <Card style={styles.card} padding={spacing.md}>
              <View style={styles.topRow}>
                <Text style={styles.cardTitle}>My Duty Punch</Text>
                <Badge
                  text={myToday?.status || 'Not Checked In'}
                  variant={myToday?.checkedIn ? 'success' : 'warning'}
                />
              </View>
              <Text style={styles.meta}>
                Shift: {myToday?.shift || '09:00 AM - 05:00 PM'}
              </Text>
              <Text style={styles.meta}>
                In: {myToday?.checkInTime || '--'} • Out: {myToday?.checkOutTime || '--'}
              </Text>
              <Button
                title={myToday?.checkedIn ? 'Punch Check-Out' : 'Punch Check-In'}
                variant={myToday?.checkedIn ? 'danger' : 'success'}
                loading={loading}
                onPress={myToday?.checkedIn ? handlePunchOut : handlePunchIn}
                style={{ marginTop: spacing.md }}
              />
            </Card>

            <Text style={styles.sectionTitle}>Attendance History</Text>
            {history.map((h, idx) => (
              <Card key={h.id || idx} style={styles.histCard} padding={spacing.md}>
                <View style={styles.topRow}>
                  <View>
                    <Text style={styles.histDate}>{h.date}</Text>
                    <Text style={styles.meta}>
                      In: {h.checkIn} • Out: {h.checkOut}
                    </Text>
                  </View>
                  <Badge
                    text={h.status}
                    variant={h.status === 'PRESENT' ? 'success' : 'neutral'}
                  />
                </View>
              </Card>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function StatBox({ label, value, color = colors.text }) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statVal, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerPanel: {
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.md,
  },
  cardTitle: {
    ...typography.title,
    fontSize: 16,
  },
  bigVal: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
    marginVertical: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    ...typography.caption,
    marginTop: 4,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  histCard: {
    marginBottom: spacing.xs + 2,
  },
  histDate: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
});
