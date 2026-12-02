import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useParent } from '../context/ParentContext';
import Card from '../../../components/Card';
import Badge from '../../../components/Badge';
import ParentSheetModal from './ParentSheetModal';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function ActiveChildBanner({ showYearPill = false }) {
  const {
    availableChildren,
    child,
    setActiveChildId,
    academicYears,
    selectedYear,
    setSelectedYear,
  } = useParent();
  const [childSheetOpen, setChildSheetOpen] = useState(false);
  const [yearSheetOpen, setYearSheetOpen] = useState(false);

  if (!child) return null;

  const initials =
    String(child.name || 'S')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'ST';

  return (
    <>
      <Card style={styles.card} padding={spacing.md}>
        <View style={styles.topRow}>
          {child.avatar ? (
            <Image source={{ uri: child.avatar }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {child.name}
              </Text>
              <Badge text={child.status || 'Active'} variant="success" />
            </View>
            <Text style={styles.subText} numberOfLines={1}>
              {child.programme} • {child.section}
            </Text>
            <Text style={styles.metaText} numberOfLines={1}>
              Roll: {child.roll} • Adm: {child.admissionNo}
            </Text>
          </View>
        </View>

        <View style={styles.pillsRow}>
          <TouchableOpacity
            style={styles.switchPill}
            onPress={() => setChildSheetOpen(true)}
            disabled={availableChildren.length <= 1}
          >
            <Ionicons name="people-outline" size={14} color={colors.white} />
            <Text style={styles.switchText} numberOfLines={1}>
              Child ({availableChildren.length})
            </Text>
            {availableChildren.length > 1 ? (
              <Ionicons name="chevron-down" size={14} color={colors.white} />
            ) : null}
          </TouchableOpacity>

          {showYearPill && academicYears.length > 0 ? (
            <TouchableOpacity style={styles.yearPill} onPress={() => setYearSheetOpen(true)}>
              <Ionicons name="calendar-outline" size={14} color={colors.white} />
              <Text style={styles.switchText} numberOfLines={1}>
                {selectedYear?.name || selectedYear?.code || child.academicYear}
              </Text>
              <Ionicons name="chevron-down" size={14} color={colors.white} />
            </TouchableOpacity>
          ) : null}
        </View>
      </Card>

      <ParentSheetModal
        visible={childSheetOpen}
        title="Switch Active Child"
        options={availableChildren.map((c) => ({
          label: c.name,
          subtitle: `${c.programme} • Roll ${c.roll} • Adm ${c.admissionNo}`,
          value: c.id,
        }))}
        selectedValue={child.id}
        onSelect={(item) => setActiveChildId(item.value)}
        onClose={() => setChildSheetOpen(false)}
        searchable={false}
      />

      <ParentSheetModal
        visible={yearSheetOpen}
        title="Select Academic Year"
        options={academicYears.map((y) => ({
          label: y.name || y.code,
          value: y.academicYearId || y.id,
          raw: y,
        }))}
        selectedValue={selectedYear?.academicYearId || selectedYear?.id}
        onSelect={(item) => setSelectedYear(item.raw)}
        onClose={() => setYearSheetOpen(false)}
        searchable={false}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    marginBottom: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarImg: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  avatarFallback: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  avatarText: { color: colors.white, fontSize: 18, fontWeight: '800' },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs },
  name: { fontSize: 17, fontWeight: '800', color: colors.white, flex: 1 },
  subText: { ...typography.caption, color: colors.primaryLight, marginTop: 2 },
  metaText: { ...typography.caption, color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },
  pillsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  switchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
  },
  yearPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 7,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
  },
  switchText: { color: colors.white, fontSize: 12, fontWeight: '600' },
});
