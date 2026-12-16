import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { adminApi } from '../services/adminApi';
import { useAuth } from '../../../context/AuthContext';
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
const FORM_FIELDS = {
  AdminGroups: [['groupName', 'Group name'], ['groupCode', 'Group code'], ['boardId', 'Board'], ['programIds', 'Default programs'], ['isActive', 'Status'], ['description', 'Description']],
  AdminSubjects: [['subjectName', 'Subject name'], ['subjectCode', 'Subject code'], ['groupId', 'Group'], ['academicLevelId', 'Academic level'], ['description', 'Description']],
  AdminSections: [['sectionName', 'Section name'], ['sectionCode', 'Section code'], ['groupId', 'Group'], ['capacity', 'Capacity'], ['roomNumber', 'Room number']],
  AdminCalendar: [['title', 'Event title'], ['type', 'Event type'], ['start', 'Start date (YYYY-MM-DD)'], ['end', 'End date (YYYY-MM-DD)'], ['status', 'Status'], ['description', 'Description']],
  AdminDepartments: [['departmentName', 'Department name'], ['departmentCode', 'Department code'], ['description', 'Description']],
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
const boardName = (options, id) => {
  const board = options.find(item => String(item.boardId ?? item.BoardId ?? item.id ?? item.Id ?? '') === String(id || ''));
  return board ? String(board.boardName ?? board.BoardName ?? board.name ?? board.Name ?? '') : '';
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

function Record({ row, open, onPress, onEdit, onDelete, onAdmissionAction }) {
  const status = val(row, ['status', 'isActive', 'applicationStatus', 'paymentStatus']);
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.record, pressed && styles.pressed]}>
    <View style={styles.recordIcon}><Ionicons name="document-text-outline" size={18} color={colors.primary}/></View>
    <View style={styles.recordMain}><Text numberOfLines={1} style={styles.recordTitle}>{nameOf(row)}</Text>
      {!!(row._section || subtitleOf(row)) && <Text numberOfLines={1} style={styles.recordSub}>{[row._section, subtitleOf(row)].filter(Boolean).join(' • ')}</Text>}
      {open && <View style={styles.details}>{detailOf(row).map(([key, value]) => <View key={`${key}-${String(value)}`} style={styles.detail}><Text style={styles.detailLabel}>{label(key)}</Text><Text numberOfLines={2} style={styles.detailValue}>{typeof value === 'boolean' ? (value ? 'Active' : 'Inactive') : String(value)}</Text></View>)}</View>}
      {open && <View style={styles.recordActions}>{onEdit && <Pressable onPress={onEdit} style={styles.actionButton}><Ionicons name="create-outline" size={17} color={colors.primary}/><Text style={styles.actionText}>Edit</Text></Pressable>}{onDelete && <Pressable onPress={onDelete} style={[styles.actionButton, styles.deleteAction]}><Ionicons name="trash-outline" size={17} color={colors.danger}/><Text style={styles.deleteText}>Delete</Text></Pressable>}{onAdmissionAction && <><Pressable onPress={() => onAdmissionAction('approve')} style={styles.actionButton}><Ionicons name="checkmark-circle-outline" size={17} color={colors.success || colors.primary}/><Text style={styles.actionText}>Approve</Text></Pressable><Pressable onPress={() => onAdmissionAction('reject')} style={[styles.actionButton, styles.deleteAction]}><Ionicons name="close-circle-outline" size={17} color={colors.danger}/><Text style={styles.deleteText}>Reject</Text></Pressable></>}</View>}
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
  const { user } = useAuth();
  const mod = MODULES[route.name] || MODULES.AdminDashboard;
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [admissionDecision, setAdmissionDecision] = useState(null);
  const [decisionRemarks, setDecisionRemarks] = useState('');
  const [decisionReason, setDecisionReason] = useState('');
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [boardOptions, setBoardOptions] = useState([]);
  const [programOptions, setProgramOptions] = useState([]);
  const [groupOptions, setGroupOptions] = useState([]);
  const [levelOptions, setLevelOptions] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState(String(user?.boardId ?? user?.BoardId ?? ''));
  const [selectingField, setSelectingField] = useState('');
  const [boardPickerOpen, setBoardPickerOpen] = useState(false);
  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [programNameDraft, setProgramNameDraft] = useState('');
  const [programStatusDraft, setProgramStatusDraft] = useState('true');
  const [programSaving, setProgramSaving] = useState(false);
  const fields = FORM_FIELDS[route.name];
  const load = useCallback(async () => {
    setState(previous => ({ ...previous, loading: true, error: '' }));
    try {
      if (route.name === 'AdminGroups' && !selectedBoardId) {
        setState({ loading: false, error: '', data: [] });
        return;
      }
      const scope = { campusId: user?.campusId ?? user?.CampusId, boardId: selectedBoardId || user?.boardId || user?.BoardId, academicYearId: user?.academicYearId ?? user?.AcademicYearId };
      const data = route.name === 'AdminGroups' ? await adminApi.groups(selectedBoardId) : await mod[3](scope);
      setState({ loading: false, error: '', data });
    }
    catch (error) { setState(previous => ({ ...previous, loading: false, error: error.message || 'Could not load this screen.' })); }
  }, [mod, route.name, selectedBoardId, user]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => {
    let active = true;
    const requests = route.name === 'AdminGroups' ? [adminApi.boards(), adminApi.programs()] : [adminApi.boards()];
    Promise.allSettled(requests).then(results => {
      if (!active) return;
      const [boardsResult, programsResult] = results;
      const safeBoards = boardsResult.status === 'fulfilled' ? arr(boardsResult.value) : [];
      setBoardOptions(safeBoards);
      if (route.name === 'AdminGroups') setProgramOptions(programsResult?.status === 'fulfilled' ? arr(programsResult.value) : []);
      if (boardsResult.status === 'rejected' && route.name === 'AdminGroups') setState(previous => ({ ...previous, error: boardsResult.reason?.message || 'Could not load boards.' }));
      const authorizedBoardId = user?.boardId ?? user?.BoardId;
      if (authorizedBoardId) setSelectedBoardId(String(authorizedBoardId));
      else if (!selectedBoardId && safeBoards.length === 1) setSelectedBoardId(String(safeBoards[0]?.boardId ?? safeBoards[0]?.BoardId ?? safeBoards[0]?.id ?? safeBoards[0]?.Id ?? ''));
    }).catch(error => { if (active) setState(previous => ({ ...previous, error: error.message || 'Could not load boards and programs.' })); });
    return () => { active = false; };
  }, [route.name, user?.boardId, user?.BoardId]);
  useEffect(() => {
    if (!editingRecord || !['AdminSubjects', 'AdminSections'].includes(route.name) || !selectedBoardId) return undefined;
    let active = true;
    Promise.allSettled([adminApi.groups(selectedBoardId), adminApi.academicLevels({ boardId: selectedBoardId })]).then(([groups, levels]) => {
      if (!active) return;
      setGroupOptions(arr(groups.value));
      setLevelOptions(arr(levels.value));
    });
    return () => { active = false; };
  }, [editingRecord, route.name, selectedBoardId]);
  const rows = useMemo(() => {
    const source = route.name === 'AdminAcademics'
      ? [...arr(state.data?.levels).map(row => ({ ...row, _section: 'Academic level' })), ...arr(state.data?.groups).map(row => ({ ...row, _section: 'Group' }))]
      : rowsOf(state.data);
    const boardId = selectedBoardId || (user?.boardId ?? user?.BoardId);
    if (!boardId) return source;
    return source.filter(row => {
      const rowBoardId = val(row, ['boardId']);
      if (route.name === 'AdminSettings') return true;
      if (route.name === 'AdminGroups' || (route.name === 'AdminAcademics' && row._section === 'Group')) return rowBoardId != null && String(rowBoardId) === String(boardId);
      return rowBoardId == null || String(rowBoardId) === String(boardId);
    });
  }, [state.data, route.name, selectedBoardId, user]);
  const filtered = useMemo(() => rows.filter(row => `${nameOf(row)} ${subtitleOf(row)} ${JSON.stringify(row)}`.toLowerCase().includes(query.trim().toLowerCase())), [rows, query]);
  const openForm = async record => {
    if (route.name === 'AdminDepartments' && !record) {
      Alert.alert('Add record', 'Choose what you want to create.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Department', onPress: () => openForm({ _section: 'new-department' }) },
        { text: 'Designation', onPress: () => openForm({ _section: 'new-designation' }) },
      ]);
      return;
    }
    let sourceRecord = record;
    if (route.name === 'AdminGroups' && record) {
      try {
        const detail = await adminApi.groupById(record.groupId ?? record.GroupId ?? record.id ?? record.Id);
        const detailRecord = detail?.group ?? detail?.Group ?? detail;
        const savedPrograms = val(detailRecord, ['programs']);
        if (!Array.isArray(savedPrograms)) throw new Error('The server did not return the group’s saved programs.');
        sourceRecord = { ...record, ...(detailRecord || {}), programs: savedPrograms };
      } catch (error) {
        Alert.alert('Could not load group', error.message || 'Could not load the saved group programs.');
        return;
      }
    }
    const isDesignation = String(sourceRecord?._section || '').toLowerCase().includes('designation');
    const config = route.name === 'AdminDepartments' && isDesignation
      ? [['designationName', 'Designation name'], ['designationCode', 'Designation code'], ['description', 'Description']]
      : fields;
    if (!config) return;
    setEditingRecord(sourceRecord || { _section: 'new' });
    setFormValues(Object.fromEntries(config.map(([key]) => {
      const value = val(sourceRecord, [key]) ?? (key === 'boardId' ? selectedBoardId : key === 'programIds' ? sourceRecord?.programs?.map(program => program.programId ?? program.ProgramId ?? program.id ?? program.Id).join(',') : undefined);
      return [key, value == null ? (key === 'isActive' && String(sourceRecord?._section || '').startsWith('new') ? 'true' : '') : String(value)];
    })));
  };
  const formFields = route.name === 'AdminDepartments' && String(editingRecord?._section || '').toLowerCase().includes('designation')
    ? [['designationName', 'Designation name'], ['designationCode', 'Designation code'], ['description', 'Description']]
    : fields;
  const selectionOptionsFor = key => key === 'boardId' ? boardOptions : key === 'groupId' ? groupOptions : key === 'academicLevelId' ? levelOptions : key === 'isActive' ? [{ value: 'true', name: 'Active' }, { value: 'false', name: 'Inactive' }] : [];
  const optionIdentity = option => String(option.value ?? option.boardId ?? option.BoardId ?? option.groupId ?? option.GroupId ?? option.academicLevelId ?? option.AcademicLevelId ?? option.id ?? option.Id ?? '');
  const optionTitle = (option, index) => String(option.boardName ?? option.BoardName ?? option.groupName ?? option.GroupName ?? option.academicLevelName ?? option.AcademicLevelName ?? option.name ?? option.Name ?? `Option ${index + 1}`);
  const selectedOptionTitle = key => {
    if (key === 'isActive') return String(formValues.isActive).toLowerCase() === 'false' ? 'Inactive' : 'Active';
    const option = selectionOptionsFor(key).find(item => optionIdentity(item) === String(formValues[key] || ''));
    return option ? optionTitle(option, 0) : '';
  };
  const isProgramActive = program => String(val(program, ['isActive', 'status']) ?? 'true').toLowerCase() !== 'false' && String(val(program, ['status']) || '').toLowerCase() !== 'inactive';
  const toggleProgram = id => setFormValues(previous => {
    const ids = String(previous.programIds || '').split(',').filter(Boolean);
    const next = ids.includes(String(id)) ? ids.filter(value => value !== String(id)) : [...ids, String(id)];
    return { ...previous, programIds: next.join(',') };
  });
  const addProgram = async () => {
    const name = programNameDraft.trim();
    if (!name) { Alert.alert('Program name required', 'Enter a program name.'); return; }
    const existing = programOptions.find(program => String(val(program, ['programName', 'name']) || '').trim().toLowerCase() === name.toLowerCase());
    if (existing) {
      if (!isProgramActive(existing)) { Alert.alert('Program unavailable', 'This program is inactive.'); return; }
      const id = val(existing, ['programId', 'id']);
      if (id != null) toggleProgram(id);
      setProgramModalOpen(false);
      setProgramNameDraft('');
      return;
    }
    setProgramSaving(true);
    try {
      const created = await adminApi.createProgram(name, programStatusDraft !== 'false');
      let program = Array.isArray(created) ? created[0] : created;
      let id = val(program, ['programId', 'id']);
      let finalName = val(program, ['programName', 'name']) || name;
      if (id == null) {
        const refreshed = arr(await adminApi.programs());
        setProgramOptions(refreshed);
        program = refreshed.find(item => String(val(item, ['programName', 'name']) || '').toLowerCase() === name.toLowerCase());
        id = val(program, ['programId', 'id']);
        finalName = val(program, ['programName', 'name']) || name;
      } else {
        program = { ...program, programId: id, programName: finalName, isActive: programStatusDraft !== 'false' };
        setProgramOptions(previous => [...previous.filter(item => String(val(item, ['programId', 'id'])) !== String(id)), program]);
      }
      if (id == null) throw new Error('The server did not return the new program ID. Refresh programs and try again.');
      toggleProgram(id);
      setProgramModalOpen(false);
      setProgramNameDraft('');
      Alert.alert('Program added', `${finalName} was added and selected for this group.`);
    } catch (error) { Alert.alert('Could not add program', error.message || 'Please try again.'); }
    finally { setProgramSaving(false); }
  };
  const saveRecord = async () => {
    if (!formFields?.length) return;
    const missing = formFields.find(([key]) => !String(formValues[key] || '').trim() && !['description', 'groupId', 'academicLevelId', 'capacity', 'roomNumber', 'endDate', 'programIds'].includes(key));
    if (missing) { Alert.alert('Required field', `${missing[1]} is required.`); return; }
    if (route.name === 'AdminGroups') {
      const groupName = String(formValues.groupName || '').trim();
      const groupCode = String(formValues.groupCode || '').trim();
      if (groupName.length > 100) { Alert.alert('Invalid group name', 'Group name must be 100 characters or fewer.'); return; }
      if (groupCode.length > 30 || !/^[a-zA-Z0-9_\-\s]+$/.test(groupCode)) { Alert.alert('Invalid group code', 'Use up to 30 letters, numbers, hyphens, or underscores.'); return; }
      if (!/^\d+$/.test(String(formValues.boardId || ''))) { Alert.alert('Board required', 'Select a valid board.'); return; }
      try {
        const levels = arr(await adminApi.academicLevels({ boardId: formValues.boardId }));
        if (!levels.length) { Alert.alert('Academic levels missing', 'Configure at least one academic level for this board before saving a group.'); return; }
      } catch (error) { Alert.alert('Could not verify board levels', error.message || 'Try again before saving.'); return; }
    }
    setSaving(true);
    try {
      const isNew = String(editingRecord?._section || '').startsWith('new');
      const section = editingRecord?._section === 'new-designation' ? 'Designation' : editingRecord?._section;
      await adminApi.saveRecord(route.name, formValues, isNew ? null : editingRecord, isNew ? section : editingRecord?._section);
      setEditingRecord(null);
      await load();
      Alert.alert('Saved', `${mod[0]} record saved successfully.`);
    } catch (error) { Alert.alert('Could not save', error.message || 'Please try again.'); }
    finally { setSaving(false); }
  };
  const deleteRecord = row => Alert.alert('Delete record?', `Delete ${nameOf(row)}? This action cannot be undone.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { try { await adminApi.deleteRecord(route.name, row, row._section); await load(); } catch (error) { Alert.alert('Could not delete', error.message || 'Please try again.'); } } },
  ]);
  const admissionAction = (row, action) => {
    setDecisionRemarks('');
    setDecisionReason('');
    setAdmissionDecision({ row, action });
  };
  const submitAdmissionDecision = async () => {
    if (admissionDecision?.action === 'reject' && !decisionReason.trim()) {
      Alert.alert('Reason required', 'Enter a reason before rejecting this admission.');
      return;
    }
    setDecisionBusy(true);
    try {
      await adminApi.admissionAction(admissionDecision.row, admissionDecision.action, { remarks: decisionRemarks.trim(), rejectionReason: decisionReason.trim() });
      setAdmissionDecision(null);
      await load();
      Alert.alert('Updated', `Admission ${admissionDecision.action === 'approve' ? 'approved' : 'rejected'}.`);
    } catch (error) { Alert.alert('Action failed', error.message || 'Please try again.'); }
    finally { setDecisionBusy(false); }
  };

  return <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={state.loading} onRefresh={load} tintColor={colors.primary}/> }>
    <View style={styles.header}><View style={styles.headerIcon}><Ionicons name={mod[2]} size={23} color={colors.primary}/></View><View style={styles.headerCopy}><Text style={styles.eyebrow}>ADMIN PORTAL</Text><Text style={styles.heading}>{mod[0]}</Text><Text style={styles.subtitle}>{mod[1]}</Text></View></View>
    {route.name !== 'AdminSettings' && <View style={styles.boardScope}><View style={styles.scopeHeading}><Text style={styles.scopeTitle}>Board scope</Text><Text style={styles.scopeHint}>{route.name === 'AdminGroups' ? 'Groups are shown only for the selected board.' : 'Choose a board to keep this list scoped to its records.'}</Text></View><Pressable accessibilityRole="button" onPress={() => setBoardPickerOpen(true)} style={styles.formInput}><Text numberOfLines={1} style={styles.selectorText}>{boardName(boardOptions, selectedBoardId) || 'Select board'}</Text><Ionicons name="chevron-down" size={18} color={colors.textMuted}/></Pressable>{!selectedBoardId && <Text style={styles.scopeHint}>Select a board to load its records.</Text>}</View>}
    {state.loading && !state.data && <View style={styles.state}><ActivityIndicator size="large" color={colors.primary}/><Text style={styles.muted}>Loading {mod[0].toLowerCase()}…</Text></View>}
    {!!state.error && <View style={styles.error}><Ionicons name="cloud-offline-outline" size={22} color={colors.danger}/><Text style={styles.errorTitle}>Could not load {mod[0].toLowerCase()}</Text><Text style={styles.errorText}>{state.error}</Text><Pressable onPress={load} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable></View>}
    {state.data && route.name === 'AdminDashboard' && <Dashboard data={state.data} navigation={navigation}/>}
    {state.data && route.name !== 'AdminDashboard' && <View style={styles.listCard}>
      {state.data.errors?.map((error, index) => <Text key={`error-${index}`} style={styles.inlineError}>{error}</Text>)}
      <View style={styles.listHeader}><View style={styles.listTitle}><Text style={styles.sectionTitle}>{mod[0]}</Text><Text style={styles.count}>{filtered.length} records</Text></View><View style={styles.search}><Ionicons name="search-outline" size={18} color={colors.textMuted}/><TextInput value={query} onChangeText={setQuery} placeholder={`Search ${mod[0].toLowerCase()}…`} placeholderTextColor={colors.textMuted} style={styles.searchInput} returnKeyType="search"/></View>{fields && <Pressable onPress={() => openForm(null)} style={styles.addButton}><Ionicons name="add" size={19} color={colors.white}/><Text style={styles.addButtonText}>Add {route.name === 'AdminDepartments' ? 'Department' : mod[0].replace(/ Management$/, '')}</Text></Pressable>}</View>
      {filtered.length ? filtered.map((row, index) => { const canEdit = !!fields && !(route.name === 'AdminDepartments' && row._section && !String(row._section).toLowerCase().includes('designation') && !String(row._section).toLowerCase().includes('department')); const deleteSupported = ['AdminGroups', 'AdminSubjects', 'AdminSections', 'AdminCalendar', 'AdminDepartments'].includes(route.name); return <Record key={`${route.name}-${String(val(row, ['id', 'studentId', 'admissionId', 'staffId', 'syllabusId', 'groupId', 'academicLevelId', 'sectionId', 'subjectId']) || 'record')}-${index}`} row={row} open={expanded === index} onPress={() => setExpanded(expanded === index ? null : index)} onEdit={canEdit ? () => openForm(row) : null} onDelete={deleteSupported ? () => deleteRecord(row) : null} onAdmissionAction={route.name === 'AdminAdmissions' ? action => admissionAction(row, action) : null}/>; }) : <Text style={styles.empty}>{query ? 'No matching records.' : `No ${mod[0].toLowerCase()} were returned.`}</Text>}
    </View>}
    <Modal visible={!!editingRecord} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => !saving && setEditingRecord(null)}>
      <View style={styles.modalPage}><View style={styles.modalHeader}><View><Text style={styles.eyebrow}>ADMIN PORTAL</Text><Text style={styles.modalTitle}>{String(editingRecord?._section || '').startsWith('new') ? `Add ${editingRecord?._section === 'new-designation' ? 'Designation' : mod[0]}` : `Edit ${mod[0]}`}</Text></View><Pressable accessibilityRole="button" onPress={() => setEditingRecord(null)} style={styles.closeButton}><Ionicons name="close" size={22} color={colors.text}/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.formBody}>{formFields?.map(([key, title]) => <View key={key} style={styles.formField}><Text style={styles.formLabel}>{title}</Text>{['boardId', 'groupId', 'academicLevelId', 'isActive'].includes(key) ? <Pressable onPress={() => key === 'boardId' ? setBoardPickerOpen(true) : setSelectingField(key)} style={styles.formInput}><Text numberOfLines={1} style={styles.selectorText}>{key === 'boardId' ? boardName(boardOptions, formValues[key]) || 'Select board' : selectedOptionTitle(key) || `Select ${title.toLowerCase()}`}</Text><Ionicons name="chevron-down" size={18} color={colors.textMuted}/></Pressable> : key === 'programIds' ? <View style={styles.programPanel}><View style={styles.programPanelHeader}><View style={styles.programPanelCopy}><Text style={styles.programPanelTitle}>Programs for {String(formValues.groupCode || formValues.groupName || 'this group').trim()}</Text><Text style={styles.scopeHint}>Selected programs: {String(formValues.programIds || '').split(',').filter(Boolean).length}</Text></View><Pressable onPress={() => { setProgramNameDraft(''); setProgramStatusDraft('true'); setProgramModalOpen(true); }} style={styles.addProgramButton}><Ionicons name="add" size={17} color={colors.primary}/><Text style={styles.addProgramText}>Add Program</Text></Pressable></View>{programOptions.length ? programOptions.map((program, index) => { const id = String(program.programId ?? program.ProgramId ?? program.id ?? program.Id ?? ''); const titleText = String(program.programName ?? program.ProgramName ?? program.name ?? program.Name ?? `Program ${index + 1}`); const code = val(program, ['programCode', 'code']); const active = isProgramActive(program); const selected = String(formValues.programIds || '').split(',').includes(id); return <Pressable key={id || index} disabled={!active || !id} onPress={() => toggleProgram(id)} style={[styles.programChoice, selected && styles.programChoiceActive, !active && styles.programChoiceDisabled]}><Ionicons name={selected ? 'checkbox' : 'square-outline'} size={18} color={selected ? colors.primary : colors.textMuted}/><View style={styles.programChoiceCopy}><Text style={styles.programChoiceTitle}>{titleText}</Text>{!!code && <Text style={styles.programChoiceMeta}>{code}</Text>}</View><Text style={styles.programStatus}>{active ? 'Active' : 'Inactive'}</Text></Pressable>; }) : <Text style={styles.scopeHint}>No programs found. Use Add Program to create one.</Text>}</View> : <TextInput value={formValues[key] || ''} onChangeText={value => setFormValues(previous => ({ ...previous, [key]: value }))} placeholder={title} placeholderTextColor={colors.textMuted} multiline={key === 'description'} keyboardType={key === 'capacity' ? 'numeric' : 'default'} style={[styles.formInput, key === 'description' && styles.multiline]}/>}</View>)}</ScrollView><View style={styles.formFooter}><Pressable onPress={() => setEditingRecord(null)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable disabled={saving} onPress={saveRecord} style={[styles.saveButton, saving && styles.disabled]}>{saving ? <ActivityIndicator color={colors.white}/> : <><Ionicons name="checkmark" size={18} color={colors.white}/><Text style={styles.saveText}>Save</Text></>}</Pressable></View></View>
    </Modal>
    <Modal visible={boardPickerOpen} transparent animationType="fade" onRequestClose={() => setBoardPickerOpen(false)}><View style={styles.decisionBackdrop}><View style={styles.decisionCard}><Text style={styles.modalTitle}>Select board</Text><ScrollView style={styles.optionList}>{boardOptions.map((board, index) => { const id = String(board.boardId ?? board.BoardId ?? board.id ?? board.Id ?? ''); return <Pressable key={id || index} onPress={() => { setSelectedBoardId(id); if (editingRecord && route.name === 'AdminGroups') setFormValues(previous => ({ ...previous, boardId: id })); setBoardPickerOpen(false); }} style={styles.optionRow}><Text style={styles.selectorText}>{boardName(boardOptions, id) || `Board ${index + 1}`}</Text>{String(selectedBoardId) === id && <Ionicons name="checkmark" size={18} color={colors.primary}/>}</Pressable>; })}</ScrollView><Pressable onPress={() => setBoardPickerOpen(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Close</Text></Pressable></View></View></Modal>
    <Modal visible={!!selectingField && selectingField !== 'programIds'} transparent animationType="fade" onRequestClose={() => setSelectingField('')}><View style={styles.decisionBackdrop}><View style={styles.decisionCard}><Text style={styles.modalTitle}>Select {selectingField === 'boardId' ? 'board' : selectingField === 'groupId' ? 'group' : selectingField === 'academicLevelId' ? 'academic level' : 'status'}</Text><ScrollView style={styles.optionList}>{selectionOptionsFor(selectingField).map((option, index) => { const id = optionIdentity(option); return <Pressable key={id || index} onPress={() => { setFormValues(previous => ({ ...previous, [selectingField]: id })); setSelectingField(''); }} style={styles.optionRow}><Text style={styles.selectorText}>{optionTitle(option, index)}</Text>{String(formValues[selectingField]) === id && <Ionicons name="checkmark" size={18} color={colors.primary}/>}</Pressable>; })}</ScrollView><Pressable onPress={() => setSelectingField('')} style={styles.cancelButton}><Text style={styles.cancelText}>Close</Text></Pressable></View></View></Modal>
    <Modal visible={programModalOpen} transparent animationType="fade" onRequestClose={() => !programSaving && setProgramModalOpen(false)}><View style={styles.decisionBackdrop}><View style={styles.decisionCard}><Text style={styles.modalTitle}>Add Program</Text><View style={styles.formField}><Text style={styles.formLabel}>Program name</Text><TextInput value={programNameDraft} onChangeText={setProgramNameDraft} placeholder="Enter program name" placeholderTextColor={colors.textMuted} style={styles.formInput}/></View><View style={styles.formField}><Text style={styles.formLabel}>Status</Text><View style={styles.statusOptions}>{[['true', 'Active'], ['false', 'Inactive']].map(([value, title]) => <Pressable key={value} onPress={() => setProgramStatusDraft(value)} style={[styles.statusOption, programStatusDraft === value && styles.statusOptionActive]}><Text style={[styles.statusOptionText, programStatusDraft === value && styles.statusOptionTextActive]}>{title}</Text></Pressable>)}</View></View><View style={styles.formFooter}><Pressable disabled={programSaving} onPress={() => setProgramModalOpen(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable disabled={programSaving} onPress={addProgram} style={[styles.saveButton, programSaving && styles.disabled]}>{programSaving ? <ActivityIndicator color={colors.white}/> : <Text style={styles.saveText}>Add Program</Text>}</Pressable></View></View></View></Modal>
    <Modal visible={!!admissionDecision} animationType="slide" transparent onRequestClose={() => !decisionBusy && setAdmissionDecision(null)}>
      <View style={styles.decisionBackdrop}><View style={styles.decisionCard}><Text style={styles.modalTitle}>{admissionDecision?.action === 'approve' ? 'Approve admission' : 'Reject admission'}</Text><Text style={styles.decisionHint}>{nameOf(admissionDecision?.row || {})}</Text>{admissionDecision?.action === 'reject' && <View style={styles.formField}><Text style={styles.formLabel}>Rejection reason (required)</Text><TextInput value={decisionReason} onChangeText={setDecisionReason} placeholder="Enter reason" placeholderTextColor={colors.textMuted} multiline style={[styles.formInput, styles.multiline]}/></View>}<View style={styles.formField}><Text style={styles.formLabel}>Remarks (optional)</Text><TextInput value={decisionRemarks} onChangeText={setDecisionRemarks} placeholder="Add remarks" placeholderTextColor={colors.textMuted} multiline style={[styles.formInput, styles.multiline]}/></View><View style={styles.formFooter}><Pressable disabled={decisionBusy} onPress={() => setAdmissionDecision(null)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable disabled={decisionBusy} onPress={submitAdmissionDecision} style={[styles.saveButton, decisionBusy && styles.disabled]}>{decisionBusy ? <ActivityIndicator color={colors.white}/> : <Text style={styles.saveText}>{admissionDecision?.action === 'approve' ? 'Approve' : 'Reject'}</Text>}</Pressable></View></View></View>
    </Modal>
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
  recordActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 9 }, actionButton: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 10, borderRadius: borderRadius.md, backgroundColor: colors.primaryLight }, actionText: { color: colors.primary, fontSize: 12, fontWeight: '700' }, deleteAction: { backgroundColor: '#FFF1F0' }, deleteText: { color: colors.danger, fontSize: 12, fontWeight: '700' },
  addButton: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 11, borderRadius: borderRadius.md, backgroundColor: colors.primary, paddingHorizontal: 12 }, addButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  modalPage: { flex: 1, backgroundColor: colors.background }, modalHeader: { minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.white }, modalTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 3 }, closeButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: borderRadius.full, backgroundColor: colors.surface }, formBody: { padding: spacing.md, paddingBottom: 30 }, formField: { marginBottom: spacing.md }, formLabel: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 6 }, formInput: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 10, color: colors.text, fontSize: 14 }, selectorText: { flex: 1, color: colors.text, fontSize: 14 }, programChoices: { gap: 7 }, programPanel: { gap: 8 }, programPanelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 3 }, programPanelCopy: { flex: 1 }, programPanelTitle: { color: colors.text, fontSize: 14, fontWeight: '800' }, addProgramButton: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, borderWidth: 1, borderColor: colors.primary, borderRadius: borderRadius.md, paddingHorizontal: 8 }, addProgramText: { color: colors.primary, fontSize: 11, fontWeight: '800' }, programChoice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, borderRadius: borderRadius.md, paddingHorizontal: 11 }, programChoiceActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight }, programChoiceDisabled: { opacity: 0.55 }, programChoiceCopy: { flex: 1 }, programChoiceTitle: { color: colors.text, fontSize: 13, fontWeight: '700' }, programChoiceMeta: { color: colors.textMuted, fontSize: 11, marginTop: 2 }, programStatus: { color: colors.textMuted, fontSize: 10, fontWeight: '700' }, statusOptions: { flexDirection: 'row', gap: 8 }, statusOption: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md }, statusOptionActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight }, statusOptionText: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' }, statusOptionTextActive: { color: colors.primary }, optionList: { maxHeight: 360, marginVertical: spacing.md }, optionRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, gap: 10 }, multiline: { minHeight: 96, textAlignVertical: 'top' }, formFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.white }, cancelButton: { minHeight: 44, minWidth: 90, alignItems: 'center', justifyContent: 'center', borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 }, cancelText: { color: colors.text, fontSize: 14, fontWeight: '700' }, saveButton: { minHeight: 44, minWidth: 112, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: borderRadius.md, backgroundColor: colors.primary, paddingHorizontal: 16 }, saveText: { color: colors.white, fontSize: 14, fontWeight: '800' }, disabled: { opacity: 0.6 },
  boardScope: { padding: spacing.md, marginBottom: spacing.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.lg, ...shadows.small }, scopeHeading: { marginBottom: 10 }, scopeTitle: { color: colors.text, fontSize: 15, fontWeight: '800' }, scopeHint: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  decisionBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.md, backgroundColor: 'rgba(15,23,42,0.45)' }, decisionCard: { backgroundColor: colors.white, padding: spacing.md, borderRadius: borderRadius.lg, ...shadows.small }, decisionHint: { color: colors.textSecondary, fontSize: 14, marginTop: 5, marginBottom: spacing.md },
  status: { maxWidth: 84, backgroundColor: colors.primaryLight, borderRadius: borderRadius.full, paddingHorizontal: 8, paddingVertical: 4, color: colors.primary, fontSize: 10, fontWeight: '700', overflow: 'hidden' }, empty: { color: colors.textMuted, fontSize: 13, padding: spacing.md }, inlineError: { color: colors.warning, fontSize: 12, padding: spacing.sm }, pressed: { opacity: 0.75 },
});
