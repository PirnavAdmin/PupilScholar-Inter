import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import StudentBoardingRow from '../components/StudentBoardingRow';
import { driverApi } from '../services/driverApi';
import { colors, spacing, typography } from '../../../utils/theme';

export default function DriverStudentsScreen() {
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);

  const loadStudents = useCallback(async () => {
    try {
      const res = await driverApi.getStudents();
      setStudents(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to load assigned students.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStudents();
    }, [loadStudents])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStudents();
    setRefreshing(false);
  };

  const handleMarkSingle = async (studentId, status) => {
    try {
      await driverApi.markStudentAttendance(studentId, status);
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, status } : s))
      );
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleMarkAllBoarded = async () => {
    const pendingStudents = students.filter((s) => s.status === 'PENDING');
    if (pendingStudents.length === 0) {
      Alert.alert('Up to Date', 'All students have already been marked.');
      return;
    }

    setBulkLoading(true);
    try {
      const records = pendingStudents.map((s) => ({
        studentId: s.id,
        status: 'BOARDED',
      }));
      await driverApi.markBulkStudentAttendance(records);
      await loadStudents();
      Alert.alert('Saved', `Marked ${records.length} pending students as Boarded.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setBulkLoading(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.stopName.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const boardedCount = students.filter((s) => s.status === 'BOARDED').length;

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredStudents}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <Card style={styles.summaryCard} padding={spacing.md}>
              <View style={styles.summaryRow}>
                <View>
                  <Text style={styles.summaryTitle}>Student Boarding Roster</Text>
                  <Text style={styles.summarySub}>
                    {boardedCount} / {students.length} Boarded
                  </Text>
                </View>
                <Button
                  title="Mark All Boarded"
                  variant="success"
                  size="sm"
                  loading={bulkLoading}
                  onPress={handleMarkAllBoarded}
                />
              </View>
            </Card>

            <Input
              placeholder="Search student, roll no, or stop..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              icon="search-outline"
            />
          </View>
        }
        renderItem={({ item }) => (
          <StudentBoardingRow
            student={item}
            onMarkStatus={handleMarkSingle}
          />
        )}
        ListEmptyComponent={
          <Card padding={spacing.lg}>
            <Text style={styles.emptyText}>No matching students found.</Text>
          </Card>
        }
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
  headerBlock: {
    marginBottom: spacing.sm,
  },
  summaryCard: {
    marginBottom: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    ...typography.title,
    fontSize: 15,
  },
  summarySub: {
    ...typography.caption,
    marginTop: 2,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
