import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { adminApi } from '../services/adminApi';
import { colors, spacing, borderRadius, shadows } from '../../../utils/theme';

const MODULES = {
  AdminDashboard: ['Dashboard', 'Campus operations at a glance', 'grid-outline', adminApi.dashboard],
  AdminGroups: ['Group Management', 'Manage academic groups and programs', 'people-circle-outline', adminApi.groups],
  AdminSubjects: ['Subject Management', 'Subjects assigned across academic groups', 'book-outline', adminApi.subjects],
  AdminSections: ['Section & Room', 'Sections and classroom records', 'business-outline', adminApi.sections],
  AdminTimetable: ['Timetable', 'Published class schedules', 'calendar-outline', adminApi.timetable],
  AdminCalendar: ['Academic Calendar', 'Academic events and calendar entries', 'today-outline', adminApi.calendar],
  AdminHolidays: ['Holiday Management', 'Campus holidays and closures', 'sunny-outline', adminApi.holidays],
  AdminInventory: ['Inventory Management', 'Stock items, categories, and suppliers', 'cube-outline', adminApi.inventory],
  AdminAdmissions: ['Student Admission', 'Admission applications and requests', 'person-add-outline', adminApi.admissions],
  AdminStudents: ['Student Management', 'Student records and academic details', 'people-outline', adminApi.students],
  AdminSectionAllocation: ['Section Allocation', 'Student section and class assignments', 'git-branch-outline', adminApi.sectionAllocation],
  AdminAttendance: ['Attendance', 'Student attendance records', 'checkmark-done-outline', adminApi.attendance],
  AdminPromotion: ['Promotion', 'Promotion eligibility and history', 'trending-up-outline', adminApi.promotion],
  AdminTransport: ['Transport', 'Transport operations overview', 'bus-outline', adminApi.transport],
  AdminStaff: ['Staff Management', 'Faculty and staff directory', 'briefcase-outline', adminApi.staff],
  AdminDepartments: ['Department & Designation', 'Departments and staff designations', 'layers-outline', adminApi.departments],
  AdminStaffAttendance: ['Staff Attendance', 'Staff attendance records', 'time-outline', adminApi.staffAttendance],
  AdminStaffLeave: ['Staff Leave Management', 'Leave categories and staff requests', 'calendar-clear-outline', adminApi.staffLeave],
  AdminReimbursements: ['Staff Reimbursements', 'Staff reimbursement claims', 'receipt-outline', adminApi.reimbursements],
  AdminExaminations: ['Examination', 'Examination schedules and records', 'school-outline', adminApi.examinations],
  AdminMarks: ['Marks Evaluation', 'Marks and evaluation records', 'create-outline', adminApi.marks],
  AdminResults: ['Results', 'Published student results', 'stats-chart-outline', adminApi.results],
  AdminFees: ['Fee Management', 'Fee structures, collections, and dues', 'cash-outline', adminApi.fees],
  AdminPayroll: ['Payroll', 'Payroll summary and payslips', 'wallet-outline', adminApi.payroll],
  AdminReimbursement: ['Reimbursement', 'Reimbursement records and summary', 'card-outline', adminApi.reimbursements],
  AdminCertificates: ['Certificates', 'Certificate records', 'document-text-outline', adminApi.certificates],
  AdminReports: ['Reports & Analytics', 'Campus reports and analytics', 'bar-chart-outline', adminApi.reports],
  AdminHostel: ['Hostel Management', 'Hostel operations overview', 'bed-outline', adminApi.hostel],
  AdminCanteen: ['Canteen Management', 'Canteen operations overview', 'restaurant-outline', adminApi.canteen],
  AdminAcademics: ['Academics', 'Academic levels and groups', 'school-outline', adminApi.academics],
  AdminSyllabus: ['Syllabus', 'Published syllabus records', 'book-outline', adminApi.syllabus],
  AdminSettings: ['Settings', 'Campus boards, academic years, and roles', 'settings-outline', adminApi.settings],
};

const arrayKeys = ['items', 'Items', 'records', 'Records', 'results', 'Results', '$values', 'data', 'Data'];
const arr = value => {
  let current = value;
  for (let i = 0; i < 5 && current && !Array.isArray(current); i += 1) {
    const next = arrayKeys.map(key => current[key]).find(Array.isArray);
    if (!next) break;
    current = next;
  }
  return Array.isArray(current) ? current : [];
};
const val = (record, keys) => {
  for (const key of keys) {
    const actual = Object.keys(record || {}).find(candidate => candidate.toLowerCase() === key.toLowerCase());
    if (actual && record[actual] != null && record[actual] !== '') return record[actual];
  }
};
const label = value => String(value).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, char => char.toUpperCase());
const nameOf = record => String(val(record, ['studentName', 'fullName', 'name', 'applicantName', 'admissionName', 'staffName', 'employeeName', 'subjectName', 'syllabusTitle', 'groupName', 'academicLevelName', 'feeTypeName', 'title', 'itemName', 'departmentName', 'designationName', 'sectionName', 'holidayName', 'examinationName', 'certificateName', 'routeName', 'eventName']) || 'Record');
const subtitleOf = record => [val(record, ['admissionNo', 'applicationNumber', 'employeeId', 'staffCode', 'subjectCode', 'rollNo', 'itemCode']), val(record, ['academicLevelName', 'groupName', 'programName', 'subjectName', 'feeTypeName', 'version', 'status'])].filter(Boolean).join(' • ');
const detailOf = record => Object.entries(record || {}).filter(([key, value]) => !/(^id$|createdAt|updatedAt|campusId|boardId|academicYearId|^data$)/i.test(key) && value != null && typeof value !== 'object' && String(value).trim()).slice(0, 8);

function rowsOf(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const nestedArrays = Object.entries(data).filter(([key, value]) => key !== 'errors' && Array.isArray(value));
  if (nestedArrays.length > 1 || (nestedArrays.length === 1 && !arrayKeys.some(key => key.toLowerCase() === nestedArrays[0][0].toLowerCase()))) {
    return nestedArrays.flatMap(([section, records]) => records.map(record => ({ ...record, _section: label(section) })));
  }
  return arr(data);
}

function Record({ row, open, onPress }) {
  const status = val(row, ['status', 'isActive', 'applicationStatus', 'paymentStatus']);
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.record, pressed && styles.pressed]}>
    <View style={styles.recordIcon}><Ionicons name="document-text-outline" size={18} color={colors.primary}/></View>
    <View style={styles.recordMain}><Text numberOfLines={1} style={styles.recordTitle}>{nameOf(row)}</Text>
      {!!(row._section || subtitleOf(row)) && <Text numberOfLines={1} style={styles.recordSub}>{[row._section, subtitleOf(row)].filter(Boolean).join(' • ')}</Text>}
      {open && <View style={styles.details}>{detailOf(row).map(([key, value]) => <View key={`${key}-${String(value)}`} style={styles.detail}><Text style={styles.detailLabel}>{label(key)}</Text><Text numberOfLines={2} style={styles.detailValue}>{typeof value === 'boolean' ? (value ? 'Active' : 'Inactive') : String(value)}</Text></View>)}</View>}
    </View>
    {status !== undefined && status !== null && status !== '' && <Text style={styles.status}>{typeof status === 'boolean' ? (status ? 'Active' : 'Inactive') : String(status)}</Text>}
    <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted}/>
  </Pressable>;
}

function Dashboard({ data, navigation }) {
  const source = data?.summary || data?.Summary || data?.dashboard || data?.Dashboard || data || {};
  const metrics = Object.entries(source).filter(([, value]) => typeof value === 'number' && Number.isFinite(value)).slice(0, 4);
  const links = [
    ['Students', 'people-outline', 'AdminStudents'], ['Admissions', 'person-add-outline', 'AdminAdmissions'], ['Staff', 'briefcase-outline', 'AdminStaff'],
    ['Fees', 'cash-outline', 'AdminFees'], ['Academics', 'school-outline', 'AdminAcademics'], ['Syllabus', 'book-outline', 'AdminSyllabus'],
  ];
  const updates = arr(data?.recentActivity || data?.RecentActivity || data?.activities || data?.Activities || data?.notices || data?.Notices);
  return <>
    <View style={styles.metrics}>{metrics.map(([key, value], index) => <View key={`${key}-${index}`} style={styles.metric}><Text style={styles.metricLabel}>{label(key)}</Text><Text style={styles.metricValue}>{value.toLocaleString('en-IN')}</Text></View>)}</View>
    <View style={styles.card}><Text style={styles.sectionTitle}>Quick access</Text>{links.map(([title, icon, target]) => <Pressable key={target} onPress={() => navigation.navigate(target)} style={styles.shortcut}><View style={styles.shortIcon}><Ionicons name={icon} size={20} color={colors.primary}/></View><Text style={styles.shortText}>{title}</Text><Ionicons name="chevron-forward" size={16} color={colors.textMuted}/></Pressable>)}</View>
    {updates.length > 0 && <View style={styles.card}><Text style={styles.sectionTitle}>Recent updates</Text>{updates.slice(0, 5).map((record, index) => <Text key={`${String(val(record, ['id', 'activityId', 'noticeId']) || 'update')}-${index}`} style={styles.update}>{String(val(record, ['title', 'message', 'description', 'activity']) || 'Campus update')}</Text>)}</View>}
  </>;
}

export default function AdminModuleScreen({ route, navigation }) {
  const mod = MODULES[route.name] || MODULES.AdminDashboard;
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);
  const load = useCallback(async () => {
    setState(previous => ({ ...previous, loading: true, error: '' }));
    try { setState({ loading: false, error: '', data: await mod[3]() }); }
    catch (error) { setState(previous => ({ ...previous, loading: false, error: error.message || 'Could not load this screen.' })); }
  }, [mod]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const rows = useMemo(() => {
    if (route.name === 'AdminAcademics') return [...arr(state.data?.levels).map(row => ({ ...row, _section: 'Academic level' })), ...arr(state.data?.groups).map(row => ({ ...row, _section: 'Group' }))];
    return rowsOf(state.data);
  }, [state.data, route.name]);
  const filtered = useMemo(() => rows.filter(row => `${nameOf(row)} ${subtitleOf(row)} ${JSON.stringify(row)}`.toLowerCase().includes(query.trim().toLowerCase())), [rows, query]);

  return <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={state.loading} onRefresh={load} tintColor={colors.primary}/> }>
    <View style={styles.header}><View style={styles.headerIcon}><Ionicons name={mod[2]} size={23} color={colors.primary}/></View><View style={styles.headerCopy}><Text style={styles.eyebrow}>ADMIN PORTAL</Text><Text style={styles.heading}>{mod[0]}</Text><Text style={styles.subtitle}>{mod[1]}</Text></View></View>
    {state.loading && !state.data && <View style={styles.state}><ActivityIndicator size="large" color={colors.primary}/><Text style={styles.muted}>Loading {mod[0].toLowerCase()}…</Text></View>}
    {!!state.error && <View style={styles.error}><Ionicons name="cloud-offline-outline" size={22} color={colors.danger}/><Text style={styles.errorTitle}>Could not load {mod[0].toLowerCase()}</Text><Text style={styles.errorText}>{state.error}</Text><Pressable onPress={load} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable></View>}
    {state.data && route.name === 'AdminDashboard' && <Dashboard data={state.data} navigation={navigation}/>}
    {state.data && route.name !== 'AdminDashboard' && <View style={styles.listCard}>
      {state.data.errors?.map((error, index) => <Text key={`error-${index}`} style={styles.inlineError}>{error}</Text>)}
      <View style={styles.listHeader}><View style={styles.listTitle}><Text style={styles.sectionTitle}>{mod[0]}</Text><Text style={styles.count}>{filtered.length} records</Text></View><View style={styles.search}><Ionicons name="search-outline" size={18} color={colors.textMuted}/><TextInput value={query} onChangeText={setQuery} placeholder={`Search ${mod[0].toLowerCase()}…`} placeholderTextColor={colors.textMuted} style={styles.searchInput} returnKeyType="search"/></View></View>
      {filtered.length ? filtered.map((row, index) => <Record key={`${route.name}-${String(val(row, ['id', 'studentId', 'admissionId', 'staffId', 'syllabusId', 'groupId', 'academicLevelId', 'sectionId', 'subjectId']) || 'record')}-${index}`} row={row} open={expanded === index} onPress={() => setExpanded(expanded === index ? null : index)}/>) : <Text style={styles.empty}>{query ? 'No matching records.' : `No ${mod[0].toLowerCase()} were returned.`}</Text>}
    </View>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.md, paddingBottom: 36 }, header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  headerIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md }, headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 }, heading: { color: colors.text, fontSize: 23, fontWeight: '800', marginTop: 2 }, subtitle: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, marginTop: 3 },
  state: { minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 10 }, muted: { color: colors.textMuted, fontSize: 13 }, error: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.danger, borderRadius: borderRadius.lg, padding: spacing.md, gap: 8, ...shadows.small },
  errorTitle: { color: colors.danger, fontSize: 16, fontWeight: '800' }, errorText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 }, retry: { alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingHorizontal: 16, paddingVertical: 10 }, retryText: { color: colors.white, fontWeight: '700' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md }, metric: { flex: 1, minWidth: '46%', minHeight: 88, backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadows.small },
  metricLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '600' }, metricValue: { color: colors.primary, fontSize: 22, fontWeight: '800', marginTop: 7 }, card: { backgroundColor: colors.white, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border, ...shadows.small },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800' }, shortcut: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 11, borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 8 }, shortIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' }, shortText: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '700' },
  update: { color: colors.textSecondary, fontSize: 13, borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 10 }, listCard: { backgroundColor: colors.white, borderRadius: borderRadius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadows.small }, listHeader: { padding: spacing.md, backgroundColor: colors.surface },
  listTitle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }, count: { color: colors.primary, backgroundColor: colors.primaryLight, borderRadius: borderRadius.full, paddingHorizontal: 9, paddingVertical: 4, overflow: 'hidden', fontSize: 11, fontWeight: '800' },
  search: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: 12 }, searchInput: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 },
  record: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: spacing.md, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.border }, recordIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight }, recordMain: { flex: 1, minWidth: 0 },
  recordTitle: { color: colors.text, fontSize: 14, fontWeight: '700' }, recordSub: { color: colors.textMuted, fontSize: 11, marginTop: 3 }, details: { marginTop: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 5 }, detail: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 4 }, detailLabel: { flex: 1, color: colors.textMuted, fontSize: 11 }, detailValue: { flex: 1, textAlign: 'right', color: colors.textSecondary, fontSize: 11 },
  status: { maxWidth: 84, backgroundColor: colors.primaryLight, borderRadius: borderRadius.full, paddingHorizontal: 8, paddingVertical: 4, color: colors.primary, fontSize: 10, fontWeight: '700', overflow: 'hidden' }, empty: { color: colors.textMuted, fontSize: 13, padding: spacing.md }, inlineError: { color: colors.warning, fontSize: 12, padding: spacing.sm }, pressed: { opacity: 0.75 },
});
