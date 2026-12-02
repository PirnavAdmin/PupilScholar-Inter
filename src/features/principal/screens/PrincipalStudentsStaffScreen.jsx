import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Input from '../../../components/Input';
import { principalApi, PRINCIPAL_TEAL } from '../services/principalApi';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function PrincipalStudentsStaffScreen() {
  const [segment, setSegment] = useState('STUDENTS'); // 'STUDENTS' | 'STAFF'
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [sRes, stRes] = await Promise.all([
        principalApi.getStudents(),
        principalApi.getStaff(),
      ]);
      setStudents(Array.isArray(sRes.data) ? sRes.data : []);
      setStaff(Array.isArray(stRes.data) ? stRes.data : []);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not load directory.');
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const source = segment === 'STUDENTS' ? students : staff;
    if (!q) return source;
    return source.filter((item) =>
      JSON.stringify(item).toLowerCase().includes(q)
    );
  }, [segment, students, staff, search]);

  return (
    <View style={styles.container}>
      <View style={styles.headerPanel}>
        <View style={styles.segmentRow}>
          {[
            { key: 'STUDENTS', label: `Students (${students.length})` },
            { key: 'STAFF', label: `Staff (${staff.length})` },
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
        <Input
          placeholder={`Search ${segment.toLowerCase()}...`}
          value={search}
          onChangeText={setSearch}
          icon="search-outline"
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <Card style={styles.card} padding={spacing.md}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name || item.fullName}</Text>
                <Text style={styles.meta}>
                  {segment === 'STUDENTS'
                    ? `Roll: ${item.rollNo || '--'} • ${item.stream || 'MPC'}`
                    : `${item.designation || 'Faculty'} • ${item.department || 'General'}`}
                </Text>
              </View>
              <Badge text={item.status || 'Active'} variant="success" />
            </View>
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
  headerPanel: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: spacing.xs,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: PRINCIPAL_TEAL,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.xs + 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  meta: {
    ...typography.caption,
    marginTop: 2,
  },
});
