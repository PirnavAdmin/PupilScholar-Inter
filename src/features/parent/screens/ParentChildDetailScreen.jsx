import React, { useMemo } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../../../utils/theme';
import { useParent, formatParentDate } from '../context/ParentContext';
import { resolveStudentPhotoUrl } from '../services/parentApi';

export default function ParentChildDetailScreen({ route, navigation }) {
  const { availableChildren, child } = useParent();
  const studentId = route?.params?.studentId;

  const target = useMemo(() => {
    if (!studentId) return child;
    return availableChildren.find((c) => c.id === studentId || c.studentId === studentId) || child;
  }, [availableChildren, child, studentId]);

  if (!target) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Student details are not available yet.</Text>
      </View>
    );
  }

  const photoUri = resolveStudentPhotoUrl(target.avatar);
  const initials = String(target.name || 'S')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const callPhone = (phone) => {
    if (!phone) return;
    Linking.openURL(`tel:${String(phone).replace(/\s+/g, '')}`).catch(() => {});
  };

  const openEmail = (email) => {
    if (!email) return;
    Linking.openURL(`mailto:${email}`).catch(() => {});
  };

  const renderSection = (title, items) => (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {items.map((row) => (
        <View key={row.label} style={styles.row}>
          <Text style={styles.rowLabel}>{row.label}</Text>
          <Text style={styles.rowVal}>{row.value || '—'}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.avatarImg} />
        ) : (
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        )}
        <Text style={styles.name}>{target.name}</Text>
        <Text style={styles.sub}>
          Roll: {target.roll || '—'} · Adm: {target.admissionNo || '—'}
        </Text>
        <View style={styles.quickNavRow}>
          <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'AttendanceTab' } })}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.primary} />
            <Text style={styles.quickBtnText}>Attendance</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'AcademicsTab' } })}>
            <Ionicons name="school-outline" size={16} color={colors.primary} />
            <Text style={styles.quickBtnText}>Academics</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickBtn} onPress={() => navigation.navigate('ParentDrawer', { screen: 'ParentTabs', params: { screen: 'FeesTab' } })}>
            <Ionicons name="wallet-outline" size={16} color={colors.primary} />
            <Text style={styles.quickBtnText}>Fees</Text>
          </TouchableOpacity>
        </View>
      </View>

      {renderSection('Academic & Enrollment Details', [
        { label: 'Programme', value: target.programme },
        { label: 'Group / Stream', value: target.group },
        { label: 'Department', value: target.department },
        { label: 'Section & Semester', value: [target.section ? `Sec ${target.section}` : null, target.semester].filter(Boolean).join(' · ') },
        { label: 'Level / Board', value: [target.level, target.board].filter(Boolean).join(' · ') },
        { label: 'Academic Year', value: target.academicYear },
        { label: 'Enrollment Status', value: target.status || 'Active' },
      ])}

      {renderSection('Academic & Attendance Status', [
        { label: 'Overall Attendance', value: `${target.attendance?.overall ?? 0}%` },
        { label: 'Present / Working Days', value: `${target.attendance?.presentDays ?? 0} / ${target.attendance?.totalWorkingDays ?? 0}` },
        { label: 'Current SGPA', value: target.academics?.sgpa != null ? String(target.academics.sgpa) : '—' },
        { label: 'Cumulative CGPA', value: target.academics?.cgpa != null ? String(target.academics.cgpa) : '—' },
        { label: 'Grade / Rank', value: target.academics?.rank || target.academics?.grade || '—' },
      ])}

      {renderSection('Personal Information', [
        { label: 'Date of Birth', value: target.dob ? formatParentDate(target.dob) : '—' },
        { label: 'Gender', value: target.gender },
        { label: 'Blood Group', value: target.bloodGroup },
        { label: 'Student Mobile', value: target.mobile },
        { label: 'Student Email', value: target.email },
        { label: 'Parent / Guardian', value: target.parentName },
      ])}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Assigned Mentor & Class In-Charge</Text>
        <Text style={styles.mentorName}>{target.mentor || 'Faculty Mentor Not Assigned'}</Text>
        <Text style={styles.mentorRole}>{target.mentorDesignation || 'Class In-Charge'}</Text>
        <View style={styles.contactButtons}>
          {!!target.mentorMobile && (
            <TouchableOpacity style={styles.contactBtn} onPress={() => callPhone(target.mentorMobile)}>
              <Ionicons name="call-outline" size={16} color={colors.white} />
              <Text style={styles.contactBtnText}>{target.mentorMobile}</Text>
            </TouchableOpacity>
          )}
          {!!target.mentorEmail && (
            <TouchableOpacity style={[styles.contactBtn, styles.contactBtnOutline]} onPress={() => openEmail(target.mentorEmail)}>
              <Ionicons name="mail-outline" size={16} color={colors.primary} />
              <Text style={[styles.contactBtnText, { color: colors.primary }]} numberOfLines={1}>
                {target.mentorEmail}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, backgroundColor: colors.background },
  emptyText: { ...typography.body, color: colors.textMuted },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  avatarImg: { width: 72, height: 72, borderRadius: borderRadius.full, backgroundColor: colors.surface, marginBottom: spacing.sm },
  avatarCircle: { width: 72, height: 72, borderRadius: borderRadius.full, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  avatarText: { fontSize: 26, fontWeight: '700', color: colors.white },
  name: { ...typography.title, color: colors.text, textAlign: 'center' },
  sub: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  quickNavRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.md, flexWrap: 'wrap', justifyContent: 'center' },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primaryLight, paddingHorizontal: spacing.sm + 4, paddingVertical: 7, borderRadius: borderRadius.full },
  quickBtnText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTitle: { ...typography.subtitle, color: colors.text, marginBottom: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs + 3, borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.sm },
  rowLabel: { fontSize: 13, color: colors.textSecondary },
  rowVal: { fontSize: 13, fontWeight: '600', color: colors.text, flexShrink: 1, textAlign: 'right' },
  mentorName: { fontSize: 15, fontWeight: '700', color: colors.text },
  mentorRole: { fontSize: 13, color: colors.textSecondary, marginTop: 2, marginBottom: spacing.sm },
  contactButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  contactBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.md },
  contactBtnOutline: { backgroundColor: colors.primaryLight },
  contactBtnText: { fontSize: 12, fontWeight: '700', color: colors.white },
});
