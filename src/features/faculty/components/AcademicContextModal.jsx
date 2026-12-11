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
import { useFaculty } from '../context/FacultyContext';
import { colors, spacing, typography, borderRadius } from '../../../utils/theme';

export default function AcademicContextModal({ visible, onClose }) {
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
            <Text style={styles.title}>Academic Context</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <Text style={styles.sectionLabel}>Campus</Text>
            {campuses.map((c) => {
              const id = c.id ?? c.campusId;
              const active = String(selectedCampus?.id ?? selectedCampus?.campusId) === String(id);
              return (
                <TouchableOpacity
                  key={String(id)}
                  style={[styles.optionRow, active && styles.optionActive]}
                  onPress={() => setSelectedCampus(c)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionText}>{c.name || c.campusName}</Text>
                    {c.code ? <Text style={styles.optionSub}>{c.code}</Text> : null}
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={20} color={colors.success} />}
                </TouchableOpacity>
              );
            })}

            <Text style={styles.sectionLabel}>Board</Text>
            {boards.map((b) => {
              const id = b.id ?? b.boardId;
              const active = String(selectedBoard?.id ?? selectedBoard?.boardId) === String(id);
              return (
                <TouchableOpacity
                  key={String(id)}
                  style={[styles.optionRow, active && styles.optionActive]}
                  onPress={() => setSelectedBoard(b)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionText}>{b.boardName || b.name}</Text>
                    {(b.boardCode || b.code) ? (
                      <Text style={styles.optionSub}>{b.boardCode || b.code}</Text>
                    ) : null}
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={20} color={colors.success} />}
                </TouchableOpacity>
              );
            })}

            <Text style={styles.sectionLabel}>Academic Year</Text>
            {academicYears.map((y) => {
              const id = y.id ?? y.academicYearId;
              const active = String(selectedAcademicYear?.id ?? selectedAcademicYear?.academicYearId) === String(id);
              return (
                <TouchableOpacity
                  key={String(id)}
                  style={[styles.optionRow, active && styles.optionActive]}
                  onPress={() => setSelectedAcademicYear(y)}
                >
                  <Text style={[styles.optionText, { flex: 1 }]}>
                    {y.yearName || y.name || y.code || y.label}
                  </Text>
                  {active && <Ionicons name="checkmark-circle" size={20} color={colors.success} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.title,
    fontSize: 17,
  },
  body: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  sectionLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md - 2,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
    backgroundColor: colors.surface,
  },
  optionActive: {
    borderColor: colors.success,
    backgroundColor: colors.successLight + '55',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  optionSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
