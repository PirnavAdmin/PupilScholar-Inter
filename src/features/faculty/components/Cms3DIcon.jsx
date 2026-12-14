import React from 'react';
import { Image, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { CMS_3D_SVG } from '../../../assets/cms3dSvg';
import { colors } from '../../../utils/theme';

const PNG_REGISTRY = {
  dashboard: require('../../../assets/cms3d/dashboard.png'),
  profile: require('../../../assets/cms3d/teaching-staff.png'),
  'teaching-staff': require('../../../assets/cms3d/teaching-staff.png'),
  timetable: require('../../../assets/cms3d/timetable.png'),
  classes: require('../../../assets/cms3d/teaching-staff.png'),
  syllabus: require('../../../assets/cms3d/subjects.png'),
  subjects: require('../../../assets/cms3d/subjects.png'),
  attendance: require('../../../assets/cms3d/mark-attendance.png'),
  'mark-attendance': require('../../../assets/cms3d/mark-attendance.png'),
  marks: require('../../../assets/cms3d/marks-evaluation.png'),
  'marks-evaluation': require('../../../assets/cms3d/marks-evaluation.png'),
  exam: require('../../../assets/cms3d/create-exam.png'),
  examduties: require('../../../assets/cms3d/create-exam.png'),
  'create-exam': require('../../../assets/cms3d/create-exam.png'),
  'create-section': require('../../../assets/cms3d/create-section.png'),
  'total-students': require('../../../assets/cms3d/total-students.png'),
  students: require('../../../assets/cms3d/total-students.png'),
  'total-sections': require('../../../assets/cms3d/total-sections.png'),
  'total-groups': require('../../../assets/cms3d/total-groups.png'),
  'add-staff': require('../../../assets/cms3d/add-staff.png'),
  'staff-attendance': require('../../../assets/cms3d/staff-attendance.png'),
  myattendance: require('../../../assets/cms3d/staff-attendance.png'),
  'staff-leave': require('../../../assets/cms3d/staff-leave.png'),
  leave: require('../../../assets/cms3d/staff-leave.png'),
  payroll: require('../../../assets/cms3d/payroll.png'),
  payslips: require('../../../assets/cms3d/payroll.png'),
  'fee-management': require('../../../assets/cms3d/fee-management.png'),
  canteen: require('../../../assets/cms3d/fee-management.png'),
  certificates: require('../../../assets/cms3d/certificates.png'),
  results: require('../../../assets/cms3d/results.png'),
  'reports-analytics': require('../../../assets/cms3d/reports-analytics.png'),
  notifications: require('../../../assets/cms3d/notifications.png'),
  search: require('../../../assets/cms3d/search.png'),
  menu: require('../../../assets/cms3d/menu.png'),
  board: require('../../../assets/cms3d/board.png'),
  'academic-year': require('../../../assets/cms3d/academic-year.png'),
  department: require('../../../assets/cms3d/department.png'),
  admission: require('../../../assets/cms3d/admission.png'),
  groups: require('../../../assets/cms3d/groups.png'),
};

const SVG_ALIASES = {
  holiday: 'holiday-management',
  holidays: 'holiday-management',
  reimbursements: 'reimbursement',
  settings: 'general-settings',
};

export default function Cms3DIcon({
  name,
  size = 24,
  style,
  fallbackIcon = 'cube-outline',
  fallbackColor = colors.primary,
}) {
  const key = String(name || '').toLowerCase().trim();
  const svgKey = SVG_ALIASES[key] || key;
  const svgXml = CMS_3D_SVG[svgKey];

  if (svgXml) {
    return (
      <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
        <SvgXml xml={svgXml} width={size} height={size} />
      </View>
    );
  }

  const pngSrc = PNG_REGISTRY[key];
  if (pngSrc) {
    return (
      <Image
        source={pngSrc}
        style={[{ width: size, height: size }, style]}
        resizeMode="contain"
      />
    );
  }

  return <Ionicons name={fallbackIcon} size={size * 0.85} color={fallbackColor} />;
}
