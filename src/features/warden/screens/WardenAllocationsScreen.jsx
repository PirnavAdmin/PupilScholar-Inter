import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import wardenApi, { asArray } from '../services/wardenApi';
import {
  formatDateShort,
  readVal,
  statusBadgeVariant,
  todayIsoDate,
} from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function WardenAllocationsScreen() {
  const [allocations, setAllocations] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [beds, setBeds] = useState([]);
  const [students, setStudents] = useState([]);

  const [statusFilter, setStatusFilter] = useState('Active');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Allocate modal
  const [allocateOpen, setAllocateOpen] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [selectedBedId, setSelectedBedId] = useState('');
  const [saving, setSaving] = useState(false);

  // Complaint modal
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [complaintTitle, setComplaintTitle] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [sendingComplaint, setSendingComplaint] = useState(false);

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [aRes, bRes, rRes, bedRes, sRes] = await Promise.allSettled([
        wardenApi.getStudentAllocations(),
        wardenApi.getBlocks(),
        wardenApi.getRooms(),
        wardenApi.getBeds(),
        wardenApi.getStudentsDropdown(),
      ]);
      if (aRes.status === 'fulfilled') setAllocations(asArray(aRes.value.data));
      if (bRes.status === 'fulfilled') setBlocks(asArray(bRes.value.data));
      if (rRes.status === 'fulfilled') setRooms(asArray(rRes.value.data));
      if (bedRes.status === 'fulfilled') setBeds(asArray(bedRes.value.data));
      if (sRes.status === 'fulfilled') setStudents(asArray(sRes.value.data));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allocations.filter((al) => {
      const st = String(al?.status || 'Active');
      if (statusFilter !== 'ALL' && st.toLowerCase() !== statusFilter.toLowerCase()) {
        if (!(statusFilter === 'Active' && /allocated|active/i.test(st))) return false;
      }
      if (q) {
        const hay = `${al?.studentName || ''} ${al?.admissionNo || ''} ${al?.blockName || ''} ${al?.roomNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allocations, statusFilter, search]);

  const matchingStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return students.slice(0, 6);
    return students
      .filter((s) =>
        `${s?.studentName || s?.fullName || ''} ${s?.admissionNo || ''}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [students, studentQuery]);

  const availableBedsForRoom = useMemo(() => {
    if (!selectedRoomId) return [];
    return beds.filter(
      (b) =>
        String(b?.roomId ?? b?.hostelRoomId) === String(selectedRoomId) &&
        String(b?.bedStatus || 'Available').toLowerCase() === 'available'
    );
  }, [beds, selectedRoomId]);

  const handleVacate = (alloc) => {
    Alert.alert(
      'Vacate Student Bed',
      `Mark ${readVal(alloc, 'studentName', 'name')} as vacated from Room ${readVal(alloc, 'roomNumber')}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Vacate',
          style: 'destructive',
          onPress: async () => {
            try {
              await wardenApi.vacateStudentAllocation(alloc.id, {
                vacateDate: todayIsoDate(),
              });
              await loadData(false);
              Alert.alert('Vacated', 'Bed released successfully.');
            } catch (err) {
              Alert.alert('Error', err?.message || 'Unable to vacate student.');
            }
          },
        },
      ]
    );
  };

  const handleAllocate = async () => {
    if (!selectedStudentId || !selectedRoomId) {
      Alert.alert('Missing Fields', 'Please select a student and room.');
      return;
    }
    const roomObj = rooms.find((r) => String(r.id) === String(selectedRoomId));
    try {
      setSaving(true);
      await wardenApi.createStudentAllocation({
        studentId: Number(selectedStudentId),
        blockId: Number(roomObj?.blockId ?? roomObj?.hostelBlockId ?? blocks[0]?.id ?? 1),
        roomId: Number(selectedRoomId),
        bedId: selectedBedId ? Number(selectedBedId) : undefined,
        joinDate: todayIsoDate(),
        status: 'Active',
      });
      setAllocateOpen(false);
      setSelectedStudentId('');
      setSelectedRoomId('');
      setSelectedBedId('');
      await loadData(false);
      Alert.alert('Allocated', 'Student bed allocation saved.');
    } catch (err) {
      Alert.alert('Allocation Failed', err?.message || 'Could not allocate bed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendComplaint = async () => {
    if (!complaintTitle.trim() || !complaintDesc.trim()) {
      Alert.alert('Missing Info', 'Enter complaint title and description.');
      return;
    }
    try {
      setSendingComplaint(true);
      await wardenApi.createComplaint({
        studentId: complaintTarget?.studentId,
        blockId: complaintTarget?.blockId,
        roomId: complaintTarget?.roomId,
        title: complaintTitle.trim(),
        description: complaintDesc.trim(),
        status: 'Open',
      });
      setComplaintTarget(null);
      setComplaintTitle('');
      setComplaintDesc('');
      Alert.alert('Logged', 'Hostel complaint recorded.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to submit complaint.');
    } finally {
      setSendingComplaint(false);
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
      <View style={styles.topBar}>
        <Button
          title="+ Allocate Student Bed"
          size="sm"
          onPress={() => setAllocateOpen(true)}
        />
      </View>

      <Input
        placeholder="Search resident name, admission no, room..."
        value={search}
        onChangeText={setSearch}
        icon="search-outline"
      />

      <View style={styles.chipWrap}>
        {['Active', 'Vacated', 'ALL'].map((st) => (
          <TouchableOpacity
            key={st}
            style={[styles.chip, statusFilter === st && styles.chipActive]}
            onPress={() => setStatusFilter(st)}
          >
            <Text style={[styles.chipText, statusFilter === st && styles.chipTextActive]}>
              {st === 'ALL' ? 'All Records' : st}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No matching resident allocations found.</Text>
        </Card>
      ) : (
        filtered.map((al, idx) => {
          const isActive = /active|allocated/i.test(String(al?.status || ''));
          return (
            <Card key={al.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(al, 'studentName', 'name')}</Text>
                  <Text style={styles.subText}>
                    Adm: {readVal(al, 'admissionNo', 'rollNo')} • Block:{' '}
                    {readVal(al, 'blockName')}
                  </Text>
                  <Text style={styles.subText}>
                    Room {readVal(al, 'roomNumber')} • Bed {readVal(al, 'bedNumber')} • Joined{' '}
                    {formatDateShort(al.joinDate || al.allocationDate)}
                  </Text>
                </View>
                <Badge
                  label={readVal(al, 'status')}
                  variant={statusBadgeVariant(al.status)}
                />
              </View>

              <View style={styles.actionRow}>
                <Button
                  title="Log Complaint"
                  size="sm"
                  variant="outline"
                  onPress={() => setComplaintTarget(al)}
                  style={styles.flexOne}
                />
                {isActive ? (
                  <Button
                    title="Vacate"
                    size="sm"
                    variant="danger"
                    onPress={() => handleVacate(al)}
                    style={styles.flexOne}
                  />
                ) : null}
              </View>
            </Card>
          );
        })
      )}

      {/* Allocate Bed Modal */}
      <Modal
        visible={allocateOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAllocateOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.modalScrollContent}
            >
              <Text style={styles.modalTitle}>Allocate Student to Hostel Bed</Text>
            <Input
              label="Search Student"
              placeholder="Name or Admission No..."
              value={studentQuery}
              onChangeText={setStudentQuery}
            />
            <View style={styles.chipWrap}>
              {matchingStudents.map((st, idx) => {
                const sId = String(st.id ?? st.studentId ?? idx);
                const act = String(selectedStudentId) === sId;
                return (
                  <TouchableOpacity
                    key={sId}
                    style={[styles.chip, act && styles.chipActive]}
                    onPress={() => setSelectedStudentId(sId)}
                  >
                    <Text style={[styles.chipText, act && styles.chipTextActive]}>
                      {st.studentName || st.fullName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Select Room</Text>
            <View style={styles.chipWrap}>
              {rooms.slice(0, 12).map((r) => {
                const act = String(selectedRoomId) === String(r.id);
                return (
                  <TouchableOpacity
                    key={String(r.id)}
                    style={[styles.chip, act && styles.chipActive]}
                    onPress={() => {
                      setSelectedRoomId(String(r.id));
                      setSelectedBedId('');
                    }}
                  >
                    <Text style={[styles.chipText, act && styles.chipTextActive]}>
                      {r.blockName ? `${r.blockName}-` : ''}Rm {r.roomNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {availableBedsForRoom.length > 0 ? (
              <>
                <Text style={styles.label}>Select Available Bed</Text>
                <View style={styles.chipWrap}>
                  {availableBedsForRoom.map((b) => {
                    const act = String(selectedBedId) === String(b.id);
                    return (
                      <TouchableOpacity
                        key={String(b.id)}
                        style={[styles.chip, act && styles.chipActive]}
                        onPress={() => setSelectedBedId(String(b.id))}
                      >
                        <Text style={[styles.chipText, act && styles.chipTextActive]}>
                          {b.bedNumber}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : null}

            <View style={styles.actionRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setAllocateOpen(false)}
                style={styles.flexOne}
              />
              <Button
                title={saving ? 'Saving...' : 'Confirm Allocation'}
                onPress={handleAllocate}
                disabled={saving}
                style={styles.flexOne}
              />
            </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Complaint Modal */}
      <Modal
        visible={Boolean(complaintTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setComplaintTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Log Hostel Complaint ({complaintTarget?.studentName || 'Room'})
            </Text>
            <Input
              label="Issue Title"
              placeholder="e.g. Fan repair / Electrical / Discipline"
              value={complaintTitle}
              onChangeText={setComplaintTitle}
            />
            <Input
              label="Details"
              placeholder="Describe issue and urgency"
              value={complaintDesc}
              onChangeText={setComplaintDesc}
            />
            <View style={styles.actionRow}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setComplaintTarget(null)}
                style={styles.flexOne}
              />
              <Button
                title={sendingComplaint ? 'Submitting...' : 'Submit'}
                onPress={handleSendComplaint}
                disabled={sendingComplaint}
                style={styles.flexOne}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end' },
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
  card: { padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  label: { ...typography.caption, fontWeight: '700', color: colors.text, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  emptyText: { ...typography.caption, color: colors.textMuted },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    maxHeight: '85%',
    ...shadows.large,
  },
  modalScrollContent: {
    gap: spacing.sm,
  },
  modalTitle: { ...typography.title, color: colors.text },
});
