import React, { useCallback, useMemo, useState } from 'react';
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
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import wardenApi, { asArray } from '../services/wardenApi';
import { readVal, statusBadgeVariant, todayIsoDate } from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

const STATUS_CHOICES = ['Present', 'Absent', 'Late', 'Outpass'];

export default function WardenAttendanceScreen() {
  const [date, setDate] = useState(todayIsoDate);
  const [shift, setShift] = useState('Morning'); // 'Morning' | 'Night'
  const [selectedBlockId, setSelectedBlockId] = useState('ALL');
  const [search, setSearch] = useState('');

  const [blocks, setBlocks] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  const [statusMap, setStatusMap] = useState({});

  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(
    async (isPull = false) => {
      if (isPull) setRefreshing(true);
      try {
        const [bRes, aRes, attRes] = await Promise.allSettled([
          wardenApi.getBlocks(),
          wardenApi.getStudentAllocations(),
          wardenApi.getHostelAttendance({ date }),
        ]);
        if (bRes.status === 'fulfilled') setBlocks(asArray(bRes.value.data));
        const activeAllocs =
          aRes.status === 'fulfilled'
            ? asArray(aRes.value.data).filter((x) =>
                /active|allocated/i.test(String(x?.status || ''))
              )
            : [];
        setAllocations(activeAllocs);

        const logs = attRes.status === 'fulfilled' ? asArray(attRes.value.data) : [];
        setAttendanceLogs(logs);

        const nextMap = {};
        activeAllocs.forEach((al) => {
          const sId = String(al.studentId ?? al.id);
          const match = logs.find(
            (l) => String(l.studentId ?? '') === sId && (!l.attendanceDate || String(l.attendanceDate).startsWith(date))
          );
          if (match) {
            nextMap[sId] =
              shift === 'Night'
                ? match.nightStatus || match.nightInspection || match.status || 'Present'
                : match.morningStatus || match.morningShift || match.status || 'Present';
          }
        });
        setStatusMap(nextMap);
      } finally {
        setRefreshing(false);
      }
    },
    [date, shift]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const visibleResidents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allocations.filter((al) => {
      const bId = String(al?.blockId ?? al?.hostelBlockId ?? '');
      if (selectedBlockId !== 'ALL' && bId !== String(selectedBlockId)) return false;
      if (q) {
        const hay = `${al?.studentName || ''} ${al?.admissionNo || ''} ${al?.roomNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allocations, selectedBlockId, search]);

  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let o = 0;
    visibleResidents.forEach((al) => {
      const st = statusMap[String(al.studentId ?? al.id)];
      if (st === 'Present' || st === 'Late') p += 1;
      else if (st === 'Absent') a += 1;
      else if (st === 'Outpass') o += 1;
    });
    return { p, a, o, total: visibleResidents.length };
  }, [visibleResidents, statusMap]);

  const handleMarkAllPresent = () => {
    const updated = { ...statusMap };
    visibleResidents.forEach((al) => {
      updated[String(al.studentId ?? al.id)] = 'Present';
    });
    setStatusMap(updated);
  };

  const handleSaveRollCall = async () => {
    const records = visibleResidents
      .filter((al) => Boolean(statusMap[String(al.studentId ?? al.id)]))
      .map((al) => {
        const sId = al.studentId ?? al.id;
        const st = statusMap[String(sId)];
        return {
          studentId: Number(sId),
          allocationId: al.id,
          blockId: al.blockId,
          roomId: al.roomId,
          attendanceDate: date,
          shift,
          morningStatus: shift === 'Morning' ? st : undefined,
          nightStatus: shift === 'Night' ? st : undefined,
          status: st,
        };
      });

    if (records.length === 0) {
      Alert.alert('Nothing Marked', 'Mark at least one student before saving.');
      return;
    }

    try {
      setSaving(true);
      await wardenApi.bulkSaveHostelAttendance({
        attendanceDate: date,
        date,
        shift,
        records,
      });
      await loadData(false);
      Alert.alert('Saved', `${shift} hostel roll call saved (${records.length} students).`);
    } catch (err) {
      Alert.alert('Save Failed', err?.message || 'Unable to save hostel attendance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadData(true)}
          colors={[colors.primary]}
        />
      }
    >
      <Card style={styles.controlsCard}>
        <Input
          label="Roll-Call Date (YYYY-MM-DD)"
          value={date}
          onChangeText={setDate}
        />
        <View style={styles.chipWrap}>
          {['Morning', 'Night'].map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.chip, shift === s && styles.chipActive]}
              onPress={() => setShift(s)}
            >
              <Text style={[styles.chipText, shift === s && styles.chipTextActive]}>
                {s === 'Morning' ? 'Morning Shift' : 'Night Inspection'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.summaryRow}>
          <Badge label={`Present: ${counts.p}`} variant="success" />
          <Badge label={`Absent: ${counts.a}`} variant="danger" />
          <Badge label={`Outpass: ${counts.o}`} variant="info" />
          <Badge label={`Logged: ${attendanceLogs.length}`} variant="warning" />
        </View>
      </Card>

      <Input
        placeholder="Search student or room..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      <View style={styles.chipWrap}>
        <TouchableOpacity
          style={[styles.chip, selectedBlockId === 'ALL' && styles.chipActive]}
          onPress={() => setSelectedBlockId('ALL')}
        >
          <Text style={[styles.chipText, selectedBlockId === 'ALL' && styles.chipTextActive]}>
            All Blocks
          </Text>
        </TouchableOpacity>
        {blocks.map((b) => {
          const active = String(selectedBlockId) === String(b.id);
          return (
            <TouchableOpacity
              key={String(b.id)}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => setSelectedBlockId(String(b.id))}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {readVal(b, 'blockName', 'name')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.bulkBar}>
        <Button
          title="Mark All Present"
          size="sm"
          variant="outline"
          onPress={handleMarkAllPresent}
          style={styles.flexOne}
        />
        <Button
          title={saving ? 'Saving...' : 'Save Roll Call'}
          size="sm"
          onPress={handleSaveRollCall}
          disabled={saving}
          style={styles.flexOne}
        />
      </View>

      {visibleResidents.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No active hostel residents match the filter.</Text>
        </Card>
      ) : (
        visibleResidents.map((al, idx) => {
          const sId = String(al.studentId ?? al.id);
          const current = statusMap[sId] || '';
          return (
            <Card key={al.id ?? idx} style={styles.studentCard}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(al, 'studentName', 'name')}</Text>
                  <Text style={styles.subText}>
                    {readVal(al, 'admissionNo')} • {readVal(al, 'blockName')} • Rm{' '}
                    {readVal(al, 'roomNumber')} ({readVal(al, 'bedNumber')})
                  </Text>
                </View>
                {current ? (
                  <Badge label={current} variant={statusBadgeVariant(current)} />
                ) : (
                  <Badge label="Unmarked" variant="warning" />
                )}
              </View>

              <View style={styles.chipWrap}>
                {STATUS_CHOICES.map((choice) => {
                  const active = current === choice;
                  return (
                    <TouchableOpacity
                      key={choice}
                      style={[styles.statusChip, active && styles.statusChipActive]}
                      onPress={() =>
                        setStatusMap((prev) => ({ ...prev, [sId]: choice }))
                      }
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.statusChipTextActive,
                        ]}
                      >
                        {choice}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  controlsCard: { gap: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  statusChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  statusChipTextActive: { color: colors.white, fontWeight: '700' },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bulkBar: { flexDirection: 'row', gap: 8 },
  flexOne: { flex: 1 },
  studentCard: { padding: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  emptyText: { ...typography.caption, color: colors.textMuted },
});
