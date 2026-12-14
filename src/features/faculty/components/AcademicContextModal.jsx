import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFaculty } from '../context/FacultyContext';
import Button from '../../../components/Button';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function AcademicContextModal({ visible, onClose }) {
  const insets = useSafeAreaInsets();
  const {
    campuses,
    boards,
    academicYears,
    selectedCampus,
    setSelectedCampus,
    selectedBoard,
    setSelectedBoard,
    selectedAcademicYear,
    setSelectedAcademicYear,
  } = useFaculty();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Academic Context</Text>
              <Text style={styles.subtitle}>Assigned campus, board & active year</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            {/* Campus Group Container */}
            <Text style={styles.sectionLabel}>Campus ({campuses.length})</Text>
            <View style={styles.groupCard}>
              {campuses.length === 0 ? (
                <Text style={styles.emptyText}>No assigned campus available</Text>
              ) : (
                campuses.map((c, idx) => {
                  const id = c.id ?? c.campusId;
                  const active =
                    String(selectedCampus?.id ?? selectedCampus?.campusId) === String(id);
                  const isLast = idx === campuses.length - 1;
                  return (
                    <TouchableOpacity
                      key={String(id)}
                      style={[
                        styles.optionRow,
                        !isLast && styles.optionDivider,
                        active && styles.optionActive,
                      ]}
                      onPress={() => setSelectedCampus(c)}
                    >
                      <View style={[styles.radioCircle, active && styles.radioCircleActive]}>
                        {active ? <View style={styles.radioDot} /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionText, active && styles.optionTextActive]}>
                          {c.name || c.campusName}
                        </Text>
                        {(c.code || c.campusCode) ? (
                          <Text style={styles.optionSub}>{c.code || c.campusCode}</Text>
                        ) : null}
                      </View>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={19} color={colors.primary} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* Board Group Container */}
            <Text style={styles.sectionLabel}>Board ({boards.length})</Text>
            <View style={styles.groupCard}>
              {boards.length === 0 ? (
                <Text style={styles.emptyText}>No assigned board available</Text>
              ) : (
                boards.map((b, idx) => {
                  const id = b.id ?? b.boardId;
                  const active =
                    String(selectedBoard?.id ?? selectedBoard?.boardId) === String(id);
                  const isLast = idx === boards.length - 1;
                  return (
                    <TouchableOpacity
                      key={String(id)}
                      style={[
                        styles.optionRow,
                        !isLast && styles.optionDivider,
                        active && styles.optionActive,
                      ]}
                      onPress={() => setSelectedBoard(b)}
                    >
                      <View style={[styles.radioCircle, active && styles.radioCircleActive]}>
                        {active ? <View style={styles.radioDot} /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionText, active && styles.optionTextActive]}>
                          {b.boardName || b.name}
                        </Text>
                        {(b.boardCode || b.code) ? (
                          <Text style={styles.optionSub}>{b.boardCode || b.code}</Text>
                        ) : null}
                      </View>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={19} color={colors.primary} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* Academic Year Group Container */}
            <Text style={styles.sectionLabel}>Academic Year ({academicYears.length})</Text>
            <View style={styles.groupCard}>
              {academicYears.length === 0 ? (
                <Text style={styles.emptyText}>No active academic year found</Text>
              ) : (
                academicYears.map((y, idx) => {
                  const id = y.id ?? y.academicYearId;
                  const active =
                    String(selectedAcademicYear?.id ?? selectedAcademicYear?.academicYearId) ===
                    String(id);
                  const isLast = idx === academicYears.length - 1;
                  return (
                    <TouchableOpacity
                      key={String(id)}
                      style={[
                        styles.optionRow,
                        !isLast && styles.optionDivider,
                        active && styles.optionActive,
                      ]}
                      onPress={() => setSelectedAcademicYear(y)}
                    >
                      <View style={[styles.radioCircle, active && styles.radioCircleActive]}>
                        {active ? <View style={styles.radioDot} /> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionText, active && styles.optionTextActive]}>
                          {y.academicYearName || y.yearName || y.name || y.code || y.label}
                        </Text>
                        {y.startDate && y.endDate ? (
                          <Text style={styles.optionSub}>
                            {String(y.startDate).slice(0, 10)} → {String(y.endDate).slice(0, 10)}
                          </Text>
                        ) : null}
                      </View>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={19} color={colors.primary} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <Button title="Apply Context" variant="primary" onPress={onClose} />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '82%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.title,
    fontSize: 17,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.md,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: spacing.sm,
    marginBottom: 6,
  },
  groupCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  emptyText: {
    padding: spacing.md,
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: colors.card,
  },
  optionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionActive: {
    backgroundColor: '#EFF6FF',
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: colors.primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  optionTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  optionSub: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
});
