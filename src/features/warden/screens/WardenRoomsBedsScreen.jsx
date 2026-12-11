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
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import wardenApi, { asArray } from '../services/wardenApi';
import { formatCurrencyInr, readVal, statusBadgeVariant } from '../utils/wardenHelpers';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';

export default function WardenRoomsBedsScreen() {
  const [subTab, setSubTab] = useState('rooms'); // 'rooms' | 'blocks' | 'categories'
  const [blocks, setBlocks] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [beds, setBeds] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);

  const [selectedBlockId, setSelectedBlockId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState(null);
  const [addingBed, setAddingBed] = useState(false);
  const [newBedNo, setNewBedNo] = useState('');

  const loadData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    try {
      const [bRes, rRes, bedRes, rtRes] = await Promise.allSettled([
        wardenApi.getBlocks(),
        wardenApi.getRooms(),
        wardenApi.getBeds(),
        wardenApi.getRoomTypes(),
      ]);
      if (bRes.status === 'fulfilled') setBlocks(asArray(bRes.value.data));
      if (rRes.status === 'fulfilled') setRooms(asArray(rRes.value.data));
      if (bedRes.status === 'fulfilled') setBeds(asArray(bedRes.value.data));
      if (rtRes.status === 'fulfilled') setRoomTypes(asArray(rtRes.value.data));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const bedsByRoom = useMemo(() => {
    const map = {};
    beds.forEach((b) => {
      const rId = String(b?.roomId ?? b?.hostelRoomId ?? '');
      if (!rId) return;
      if (!map[rId]) map[rId] = [];
      map[rId].push(b);
    });
    return map;
  }, [beds]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rooms.filter((r) => {
      const bId = String(r?.blockId ?? r?.hostelBlockId ?? '');
      if (selectedBlockId !== 'ALL' && bId !== String(selectedBlockId)) return false;
      if (q) {
        const hay = `${r?.roomNumber || ''} ${r?.blockName || ''} ${r?.roomTypeName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rooms, selectedBlockId, searchQuery]);

  const handleToggleBedMaintenance = async (bed) => {
    const current = String(bed?.bedStatus || bed?.status || 'Available');
    if (current.toLowerCase() === 'occupied') {
      Alert.alert('Occupied Bed', 'Vacate the student before modifying this bed.');
      return;
    }
    const nextStatus = current.toLowerCase() === 'maintenance' ? 'Available' : 'Maintenance';
    try {
      await wardenApi.updateBed(bed.id, {
        ...bed,
        bedStatus: nextStatus,
      });
      await loadData(false);
      Alert.alert('Updated', `Bed marked as ${nextStatus}.`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to update bed status.');
    }
  };

  const handleAddBed = async () => {
    if (!selectedRoom || !newBedNo.trim()) {
      Alert.alert('Bed Number Required', 'Enter a bed number e.g. BED-03');
      return;
    }
    try {
      setAddingBed(true);
      await wardenApi.createBed({
        roomId: selectedRoom.id,
        bedNumber: newBedNo.trim(),
        bedStatus: 'Available',
        status: 'Active',
      });
      setNewBedNo('');
      await loadData(false);
      Alert.alert('Added', 'Bed added to room inventory.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Failed to add bed.');
    } finally {
      setAddingBed(false);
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
      {/* Wrapped View Switcher */}
      <View style={styles.chipWrap}>
        {[
          { key: 'rooms', label: `Rooms (${rooms.length})` },
          { key: 'blocks', label: `Blocks (${blocks.length})` },
          { key: 'categories', label: `Categories (${roomTypes.length})` },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabPill, subTab === tab.key && styles.tabPillActive]}
            onPress={() => setSubTab(tab.key)}
          >
            <Text style={[styles.tabPillText, subTab === tab.key && styles.tabPillTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {subTab === 'rooms' ? (
        <>
          <Input
            placeholder="Search room number, block, or sharing type..."
            value={searchQuery}
            onChangeText={setSearchQuery}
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
            {blocks.map((blk) => {
              const active = String(selectedBlockId) === String(blk.id);
              return (
                <TouchableOpacity
                  key={String(blk.id)}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedBlockId(String(blk.id))}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {readVal(blk, 'blockName', 'name')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {filteredRooms.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>No matching hostel rooms found.</Text>
            </Card>
          ) : (
            filteredRooms.map((room, idx) => {
              const rBeds = bedsByRoom[String(room.id)] || [];
              const cap = Number(room.capacity ?? room.totalBeds ?? rBeds.length);
              const occ = Number(
                room.occupiedBeds ??
                  rBeds.filter((b) => String(b?.bedStatus).toLowerCase() === 'occupied').length
              );
              return (
                <Card key={room.id ?? idx} style={styles.card}>
                  <TouchableOpacity onPress={() => setSelectedRoom(room)} activeOpacity={0.85}>
                    <View style={styles.rowBetween}>
                      <View style={styles.flexOne}>
                        <Text style={styles.title}>
                          Room {readVal(room, 'roomNumber', 'name')}
                        </Text>
                        <Text style={styles.subText}>
                          {readVal(room, 'blockName')} • Floor {readVal(room, 'floor', 'floorNumber')} •{' '}
                          {readVal(room, 'roomTypeName', 'sharingType')}
                        </Text>
                      </View>
                      <Badge
                        label={`${occ}/${cap} Occupied`}
                        variant={occ >= cap && cap > 0 ? 'warning' : 'success'}
                      />
                    </View>

                    <View style={styles.metaRow}>
                      <Text style={styles.tariffText}>
                        Tariff: {formatCurrencyInr(room.monthlyFee ?? room.monthlyTariff ?? 0)} / mo
                      </Text>
                      <Text style={styles.linkText}>Manage Beds →</Text>
                    </View>

                    {rBeds.length > 0 ? (
                      <View style={styles.bedChipWrap}>
                        {rBeds.map((b, bIdx) => (
                          <View
                            key={b.id ?? bIdx}
                            style={[
                              styles.bedBadge,
                              String(b.bedStatus).toLowerCase() === 'occupied'
                                ? styles.bedOccupied
                                : String(b.bedStatus).toLowerCase() === 'maintenance'
                                  ? styles.bedMaint
                                  : styles.bedAvail,
                            ]}
                          >
                            <Text style={styles.bedBadgeText}>
                              {b.bedNumber || `B${bIdx + 1}`} • {b.bedStatus || 'Available'}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                </Card>
              );
            })
          )}
        </>
      ) : subTab === 'blocks' ? (
        blocks.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No hostel blocks configured.</Text>
          </Card>
        ) : (
          blocks.map((blk, idx) => (
            <Card key={blk.id ?? idx} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.title}>{readVal(blk, 'blockName', 'name')}</Text>
                  <Text style={styles.subText}>
                    Code: {readVal(blk, 'blockCode', 'code')} •{' '}
                    {readVal(blk, 'blockType', 'category', 'gender')}
                  </Text>
                  <Text style={styles.subText}>
                    Floors: {readVal(blk, 'totalFloors', 'floors')} • Rooms:{' '}
                    {readVal(blk, 'totalRooms', 'roomsCount')} • Beds:{' '}
                    {readVal(blk, 'totalBeds', 'capacity')}
                  </Text>
                  {blk.wardenName ? (
                    <Text style={styles.subText}>Warden: {blk.wardenName}</Text>
                  ) : null}
                </View>
                <Badge
                  label={readVal(blk, 'status') === '--' ? 'Active' : blk.status}
                  variant={statusBadgeVariant(blk.status || 'Active')}
                />
              </View>
            </Card>
          ))
        )
      ) : roomTypes.length === 0 ? (
        <Card>
          <Text style={styles.emptyText}>No room categories found.</Text>
        </Card>
      ) : (
        roomTypes.map((rt, idx) => (
          <Card key={rt.id ?? idx} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.title}>{readVal(rt, 'name', 'typeName')}</Text>
                <Text style={styles.subText}>
                  Capacity: {readVal(rt, 'capacity', 'bedsPerRoom')} Beds • Tier:{' '}
                  {readVal(rt, 'tierType', 'acType')}
                </Text>
                <Text style={styles.tariffText}>
                  Monthly Fee: {formatCurrencyInr(rt.monthlyFee ?? rt.monthlyTariff ?? 0)}
                </Text>
              </View>
              <Badge label={readVal(rt, 'status') === '--' ? 'Active' : rt.status} variant="info" />
            </View>
          </Card>
        ))
      )}

      {/* Room Bed Manager Modal */}
      <Modal
        visible={Boolean(selectedRoom)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedRoom(null)}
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
              <View style={styles.rowBetween}>
                <Text style={styles.modalTitle}>
                  Room {selectedRoom?.roomNumber} Inventory
                </Text>
                <TouchableOpacity onPress={() => setSelectedRoom(null)}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.subText}>
                Tap an available/maintenance bed to toggle maintenance status.
              </Text>

              <View style={styles.bedChipWrap}>
                {(bedsByRoom[String(selectedRoom?.id)] || []).map((b, idx) => (
                  <TouchableOpacity
                    key={b.id ?? idx}
                    style={[
                      styles.bedBadge,
                      String(b.bedStatus).toLowerCase() === 'occupied'
                        ? styles.bedOccupied
                        : String(b.bedStatus).toLowerCase() === 'maintenance'
                          ? styles.bedMaint
                          : styles.bedAvail,
                    ]}
                    onPress={() => handleToggleBedMaintenance(b)}
                  >
                    <Text style={styles.bedBadgeText}>
                      {b.bedNumber || `B${idx + 1}`} • {b.bedStatus || 'Available'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Add New Bed Number"
                placeholder="e.g. BED-04"
                value={newBedNo}
                onChangeText={setNewBedNo}
              />
              <Button
                title={addingBed ? 'Adding...' : 'Add Bed'}
                onPress={handleAddBed}
                disabled={addingBed}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabPillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabPillText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabPillTextActive: { color: colors.white },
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
  card: { padding: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  flexOne: { flex: 1 },
  title: { ...typography.subtitle, color: colors.text },
  subText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  tariffText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  linkText: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  bedChipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  bedBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: borderRadius.sm, borderWidth: 1 },
  bedAvail: { backgroundColor: colors.successLight, borderColor: '#86EFAC' },
  bedOccupied: { backgroundColor: colors.secondaryLight, borderColor: '#7DD3FC' },
  bedMaint: { backgroundColor: colors.dangerLight, borderColor: '#FCA5A5' },
  bedBadgeText: { fontSize: 11, fontWeight: '700', color: colors.text },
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
