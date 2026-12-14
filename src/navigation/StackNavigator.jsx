import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../features/auth/screens/LoginScreen';
import DrawerNavigator from './DrawerNavigator';
import DriverNavigator from './DriverNavigator';
import TransportManagerNavigator from './TransportManagerNavigator';
import FacultyNavigator from './FacultyNavigator';
import NonTeachingNavigator from './NonTeachingNavigator';
import ParentNavigator from './ParentNavigator';
import AttendanceScreen from '../features/attendance/screens/AttendanceScreen';
import TimetableScreen from '../features/timetable/screens/TimetableScreen';
import ExamsScreen from '../features/exams/screens/ExamsScreen';
import FeesScreen from '../features/fees/screens/FeesScreen';
import NoticesScreen from '../features/notices/screens/NoticesScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';

// Driver pushable detail screens
import DriverRouteScreen from '../features/driver/screens/DriverRouteScreen';
import DriverGpsScreen from '../features/driver/screens/DriverGpsScreen';
import DriverLeaveScreen from '../features/driver/screens/DriverLeaveScreen';
import DriverNotificationsScreen from '../features/driver/screens/DriverNotificationsScreen';

// Transport Manager pushable detail screens
import DriversAttendantsScreen from '../features/transport-manager/screens/DriversAttendantsScreen';
import RoutesStopsScreen from '../features/transport-manager/screens/RoutesStopsScreen';
import AssignmentsScreen from '../features/transport-manager/screens/AssignmentsScreen';
import TransportReportsScreen from '../features/transport-manager/screens/TransportReportsScreen';
import TransportAttendanceScreen from '../features/transport-manager/screens/TransportAttendanceScreen';
import TransportHolidaysScreen from '../features/transport-manager/screens/TransportHolidaysScreen';
import TransportLeaveScreen from '../features/transport-manager/screens/TransportLeaveScreen';
import TransportPayslipsScreen from '../features/transport-manager/screens/TransportPayslipsScreen';
import TransportSettingsScreen from '../features/transport-manager/screens/TransportSettingsScreen';

// Teaching Staff (Faculty) context and pushable screens
import { FacultyProvider } from '../features/faculty/context/FacultyContext';
import FacultyClassesScreen from '../features/faculty/screens/FacultyClassesScreen';
import FacultySyllabusScreen from '../features/faculty/screens/FacultySyllabusScreen';
import FacultyQuestionPapersScreen from '../features/faculty/screens/FacultyQuestionPapersScreen';
import FacultyExamDutiesScreen from '../features/faculty/screens/FacultyExamDutiesScreen';
import FacultyMyAttendanceScreen from '../features/faculty/screens/FacultyMyAttendanceScreen';
import FacultyLeaveScreen from '../features/faculty/screens/FacultyLeaveScreen';
import FacultyPayslipsScreen from '../features/faculty/screens/FacultyPayslipsScreen';
import FacultyReimbursementScreen from '../features/faculty/screens/FacultyReimbursementScreen';
import FacultyHolidaysScreen from '../features/faculty/screens/FacultyHolidaysScreen';
import FacultySettingsScreen from '../features/faculty/screens/FacultySettingsScreen';
import FacultyNotificationsScreen from '../features/faculty/screens/FacultyNotificationsScreen';
import FacultyProfileScreen from '../features/faculty/screens/FacultyProfileScreen';

// Non-Teaching Staff context and pushable screens
import { NonTeachingProvider } from '../features/nonTeaching/context/NonTeachingContext';
import NonTeachingDepartmentScreen from '../features/nonTeaching/screens/NonTeachingDepartmentScreen';
import NonTeachingAnnouncementsScreen from '../features/nonTeaching/screens/NonTeachingAnnouncementsScreen';
import NonTeachingSupportScreen from '../features/nonTeaching/screens/NonTeachingSupportScreen';
import NonTeachingPayslipsScreen from '../features/nonTeaching/screens/NonTeachingPayslipsScreen';
import NonTeachingEnquiriesScreen from '../features/nonTeaching/screens/NonTeachingEnquiriesScreen';
import NonTeachingNotificationsScreen from '../features/nonTeaching/screens/NonTeachingNotificationsScreen';
import NonTeachingSettingsScreen from '../features/nonTeaching/screens/NonTeachingSettingsScreen';

// Parent Portal context and pushable screens
import { ParentProvider } from '../features/parent/context/ParentContext';
import ParentChildrenScreen from '../features/parent/screens/ParentChildrenScreen';
import ParentChildDetailScreen from '../features/parent/screens/ParentChildDetailScreen';
import ParentExaminationsScreen from '../features/parent/screens/ParentExaminationsScreen';
import ParentPayFeeScreen from '../features/parent/screens/ParentPayFeeScreen';
import ParentTimetableScreen from '../features/parent/screens/ParentTimetableScreen';
import ParentCommunicationScreen from '../features/parent/screens/ParentCommunicationScreen';
import ParentAnnouncementsScreen from '../features/parent/screens/ParentAnnouncementsScreen';
import ParentDocumentsScreen from '../features/parent/screens/ParentDocumentsScreen';
import ParentNotificationsScreen from '../features/parent/screens/ParentNotificationsScreen';
import ParentSettingsScreen from '../features/parent/screens/ParentSettingsScreen';
import ParentSyllabusScreen from '../features/parent/screens/ParentSyllabusScreen';

// Exam Cell Portal
import ExamCellNavigator from './ExamCellNavigator';
import ExamCellAttendanceScreen from '../features/exam-cell/screens/ExamCellAttendanceScreen';
import ExamCellCertificatesScreen from '../features/exam-cell/screens/ExamCellCertificatesScreen';
import ExamCellPromotionsScreen from '../features/exam-cell/screens/ExamCellPromotionsScreen';
import ExamCellHolidaysReportsScreen from '../features/exam-cell/screens/ExamCellHolidaysReportsScreen';
import ExamCellProfileSettingsScreen from '../features/exam-cell/screens/ExamCellProfileSettingsScreen';

// Principal Portal
import PrincipalNavigator from './PrincipalNavigator';
import PrincipalStudentsStaffScreen from '../features/principal/screens/PrincipalStudentsStaffScreen';
import PrincipalExamsResultsScreen from '../features/principal/screens/PrincipalExamsResultsScreen';
import PrincipalFeesReportsScreen from '../features/principal/screens/PrincipalFeesReportsScreen';
import PrincipalProfileSettingsScreen from '../features/principal/screens/PrincipalProfileSettingsScreen';
import { PRINCIPAL_TEAL } from '../features/principal/services/principalApi';
import CampusCanteenScreen from '../features/canteen/screens/CampusCanteenScreen';

// Warden / Hostel Portal
import WardenNavigator from './WardenNavigator';
import AccountantNavigator from './AccountantNavigator';
import AdminNavigator from './AdminNavigator';
import { WardenProvider } from '../features/warden/context/WardenContext';
import WardenAllocationsScreen from '../features/warden/screens/WardenAllocationsScreen';
import WardenTransfersScreen from '../features/warden/screens/WardenTransfersScreen';
import WardenReportsScreen from '../features/warden/screens/WardenReportsScreen';
import WardenMyAttendanceScreen from '../features/warden/screens/WardenMyAttendanceScreen';
import WardenMyLeavesScreen from '../features/warden/screens/WardenMyLeavesScreen';
import WardenHolidaysScreen from '../features/warden/screens/WardenHolidaysScreen';
import WardenReimbursementsScreen from '../features/warden/screens/WardenReimbursementsScreen';

// Inventory Manager Portal
import InventoryNavigator from './InventoryNavigator';
import { InventoryProvider } from '../features/inventory/context/InventoryContext';
import InventorySuppliersScreen from '../features/inventory/screens/InventorySuppliersScreen';
import InventoryCategoriesScreen from '../features/inventory/screens/InventoryCategoriesScreen';
import InventoryOrdersScreen from '../features/inventory/screens/InventoryOrdersScreen';
import InventoryReturnsScreen from '../features/inventory/screens/InventoryReturnsScreen';
import InventoryReportsScreen from '../features/inventory/screens/InventoryReportsScreen';
import InventoryNotificationsScreen from '../features/inventory/screens/InventoryNotificationsScreen';
import InventoryLeaveScreen from '../features/inventory/screens/InventoryLeaveScreen';
import InventoryPayslipsScreen from '../features/inventory/screens/InventoryPayslipsScreen';
import InventorySettingsScreen from '../features/inventory/screens/InventorySettingsScreen';

// Canteen Manager Portal
import CanteenManagerNavigator from './CanteenManagerNavigator';
import { CanteenManagerProvider } from '../features/canteenManager/context/CanteenManagerContext';
import CanteenMgrOutletsScreen from '../features/canteenManager/screens/CanteenMgrOutletsScreen';
import CanteenMgrStaffScreen from '../features/canteenManager/screens/CanteenMgrStaffScreen';
import CanteenMgrCategoriesScreen from '../features/canteenManager/screens/CanteenMgrCategoriesScreen';
import CanteenMgrReportsScreen from '../features/canteenManager/screens/CanteenMgrReportsScreen';
import CanteenMgrFeedbackScreen from '../features/canteenManager/screens/CanteenMgrFeedbackScreen';
import CanteenMgrWalletsScreen from '../features/canteenManager/screens/CanteenMgrWalletsScreen';
import CanteenMgrSettingsScreen from '../features/canteenManager/screens/CanteenMgrSettingsScreen';
import {
  CanteenMgrMyAttendanceScreen,
  CanteenMgrLeaveScreen,
  CanteenMgrReimbursementsScreen,
  CanteenMgrHolidaysScreen,
} from '../features/canteenManager/screens/CanteenMgrHrScreens';

// Canteen Cashier POS Portal
import CashierNavigator from './CashierNavigator';
import { CashierProvider } from '../features/canteenCashier/context/CashierContext';
import {
  CashierAttendanceScreen,
  CashierLeaveScreen,
  CashierReimbursementsScreen,
  CashierHolidaysScreen,
} from '../features/canteenCashier/screens/CashierHrScreens';

// Canteen Kitchen & Counter Staff (KDS) Portal
import CanteenStaffNavigator from './CanteenStaffNavigator';
import { KdsProvider } from '../features/canteenStaff/context/KdsContext';
import KdsVerifyPickupScreen from '../features/canteenStaff/screens/KdsVerifyPickupScreen';
import {
  KdsExpiryTrackingScreen,
  KdsStockAlertsScreen,
  KdsStockRequestsScreen,
} from '../features/canteenStaff/screens/KdsStockSubScreens';
import {
  KdsAttendanceScreen,
  KdsLeaveScreen,
  KdsReimbursementsScreen,
  KdsHolidaysScreen,
} from '../features/canteenStaff/screens/KdsHrScreens';

// Super Admin Portal
import SuperAdminNavigator from './SuperAdminNavigator';
import { SuperAdminProvider } from '../features/superAdmin/context/SuperAdminContext';
import { SaRegisterCollegeScreen } from '../features/superAdmin/screens/SaCollegesScreen';
import { SaAddCollegeAdminScreen } from '../features/superAdmin/screens/SaAdminsScreen';
import SaEnquiriesScreen from '../features/superAdmin/screens/SaEnquiriesScreen';
import SaLandingConfigScreen from '../features/superAdmin/screens/SaLandingConfigScreen';
import {
  SaPaymentsScreen,
  SaModulesScreen,
  SaAuditLogsScreen,
  SaSettingsScreen,
} from '../features/superAdmin/screens/SaPlatformScreens';

import { colors } from '../utils/theme';

const Stack = createNativeStackNavigator();
const FacultyStack = createNativeStackNavigator();
const NonTeachingStack = createNativeStackNavigator();
const ParentStack = createNativeStackNavigator();
const ExamCellStack = createNativeStackNavigator();
const PrincipalStack = createNativeStackNavigator();
const WardenStack = createNativeStackNavigator();
const InventoryStack = createNativeStackNavigator();
const CanteenManagerStack = createNativeStackNavigator();
const CashierStack = createNativeStackNavigator();
const CanteenStaffStack = createNativeStackNavigator();
const SuperAdminStack = createNativeStackNavigator();

function FacultyPortalStack({ onLogout }) {
  return (
    <FacultyProvider>
      <FacultyStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <FacultyStack.Screen name="FacultyDrawer" options={{ headerShown: false }}>
          {(props) => <FacultyNavigator {...props} onLogout={onLogout} />}
        </FacultyStack.Screen>
        <FacultyStack.Screen
          name="FacultyClasses"
          component={FacultyClassesScreen}
          options={{ title: 'My Classes' }}
        />
        <FacultyStack.Screen
          name="FacultySyllabus"
          component={FacultySyllabusScreen}
          options={{ title: 'Syllabus Management' }}
        />
        <FacultyStack.Screen
          name="FacultyQuestionPapers"
          component={FacultyQuestionPapersScreen}
          options={{ title: 'Question Papers' }}
        />
        <FacultyStack.Screen
          name="FacultyExamDuties"
          component={FacultyExamDutiesScreen}
          options={{ title: 'Exam & Invigilation Duties' }}
        />
        <FacultyStack.Screen
          name="FacultyMyAttendance"
          component={FacultyMyAttendanceScreen}
          options={{ title: 'My Attendance & Punch' }}
        />
        <FacultyStack.Screen
          name="FacultyLeave"
          component={FacultyLeaveScreen}
          options={{ title: 'Staff Leave Requests' }}
        />
        <FacultyStack.Screen
          name="FacultyPayslips"
          component={FacultyPayslipsScreen}
          options={{ title: 'Salary & Payslips' }}
        />
        <FacultyStack.Screen
          name="FacultyReimbursements"
          component={FacultyReimbursementScreen}
          options={{ title: 'Reimbursements & Claims' }}
        />
        <FacultyStack.Screen
          name="FacultyHolidays"
          component={FacultyHolidaysScreen}
          options={{ title: 'Holiday Calendar' }}
        />
        <FacultyStack.Screen
          name="FacultyCanteen"
          component={CampusCanteenScreen}
          options={{ title: 'Campus Canteen' }}
        />
        <FacultyStack.Screen name="FacultySettings" options={{ title: 'Settings & Security' }}>
          {(props) => <FacultySettingsScreen {...props} onLogout={onLogout} />}
        </FacultyStack.Screen>
        <FacultyStack.Screen
          name="FacultyNotifications"
          component={FacultyNotificationsScreen}
          options={{ title: 'Faculty Alerts' }}
        />
        <FacultyStack.Screen name="FacultyProfile" options={{ title: 'Faculty Profile' }}>
          {(props) => <FacultyProfileScreen {...props} onLogout={onLogout} />}
        </FacultyStack.Screen>
      </FacultyStack.Navigator>
    </FacultyProvider>
  );
}

function NonTeachingPortalStack({ onLogout }) {
  return (
    <NonTeachingProvider>
      <NonTeachingStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <NonTeachingStack.Screen name="NonTeachingDrawer" options={{ headerShown: false }}>
          {(props) => <NonTeachingNavigator {...props} onLogout={onLogout} />}
        </NonTeachingStack.Screen>
        <NonTeachingStack.Screen
          name="NonTeachingDepartment"
          component={NonTeachingDepartmentScreen}
          options={{ title: 'Department Portal' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingAnnouncements"
          component={NonTeachingAnnouncementsScreen}
          options={{ title: 'Circulars & Notices' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingSupport"
          component={NonTeachingSupportScreen}
          options={{ title: 'Help & Support Desk' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingPayslips"
          component={NonTeachingPayslipsScreen}
          options={{ title: 'Salary & Payslips' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingCanteen"
          component={CampusCanteenScreen}
          options={{ title: 'Campus Canteen & Wallet' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingEnquiries"
          component={NonTeachingEnquiriesScreen}
          options={{ title: 'Front Desk & Enquiries' }}
        />
        <NonTeachingStack.Screen
          name="NonTeachingNotifications"
          component={NonTeachingNotificationsScreen}
          options={{ title: 'Staff Alerts' }}
        />
        <NonTeachingStack.Screen name="NonTeachingSettings" options={{ title: 'Settings & Security' }}>
          {(props) => <NonTeachingSettingsScreen {...props} onLogout={onLogout} />}
        </NonTeachingStack.Screen>
      </NonTeachingStack.Navigator>
    </NonTeachingProvider>
  );
}

function ParentPortalStack({ onLogout }) {
  return (
    <ParentProvider>
      <ParentStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <ParentStack.Screen name="ParentDrawer" options={{ headerShown: false }}>
          {(props) => <ParentNavigator {...props} onLogout={onLogout} />}
        </ParentStack.Screen>
        <ParentStack.Screen
          name="ParentChildren"
          component={ParentChildrenScreen}
          options={{ title: 'My Children' }}
        />
        <ParentStack.Screen
          name="ParentChildDetail"
          component={ParentChildDetailScreen}
          options={{ title: 'Student Profile' }}
        />
        <ParentStack.Screen
          name="ParentSyllabus"
          component={ParentSyllabusScreen}
          options={{ title: 'Child Syllabus' }}
        />
        <ParentStack.Screen
          name="ParentExaminations"
          component={ParentExaminationsScreen}
          options={{ title: 'Examinations & Hall Ticket' }}
        />
        <ParentStack.Screen
          name="ParentPayFee"
          component={ParentPayFeeScreen}
          options={{ title: 'Pay Fee Online' }}
        />
        <ParentStack.Screen
          name="ParentTimetable"
          component={ParentTimetableScreen}
          options={{ title: 'Class Timetable' }}
        />
        <ParentStack.Screen
          name="ParentCommunication"
          component={ParentCommunicationScreen}
          options={{ title: 'Teacher Communication' }}
        />
        <ParentStack.Screen
          name="ParentAnnouncements"
          component={ParentAnnouncementsScreen}
          options={{ title: 'Announcements & Events' }}
        />
        <ParentStack.Screen
          name="ParentDocuments"
          component={ParentDocumentsScreen}
          options={{ title: 'Documents & Certificates' }}
        />
        <ParentStack.Screen
          name="ParentNotifications"
          component={ParentNotificationsScreen}
          options={{ title: 'Notifications' }}
        />
        <ParentStack.Screen name="ParentSettings" options={{ title: 'Settings & Security' }}>
          {(props) => <ParentSettingsScreen {...props} onLogout={onLogout} />}
        </ParentStack.Screen>
      </ParentStack.Navigator>
    </ParentProvider>
  );
}

function ExamCellPortalStack({ onLogout }) {
  return (
    <ExamCellStack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: colors.white,
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      <ExamCellStack.Screen
        name="ExamCellDrawer"
        component={ExamCellNavigator}
        options={{ headerShown: false }}
      />
      <ExamCellStack.Screen
        name="ExamCellAttendance"
        component={ExamCellAttendanceScreen}
        options={{ title: 'Attendance & Duty' }}
      />
      <ExamCellStack.Screen
        name="ExamCellCertificates"
        component={ExamCellCertificatesScreen}
        options={{ title: 'Certificates' }}
      />
      <ExamCellStack.Screen
        name="ExamCellPromotions"
        component={ExamCellPromotionsScreen}
        options={{ title: 'Student Promotions' }}
      />
      <ExamCellStack.Screen
        name="ExamCellHolidaysReports"
        component={ExamCellHolidaysReportsScreen}
        options={{ title: 'Holidays & Exam Reports' }}
      />
      <ExamCellStack.Screen name="ExamCellProfile" options={{ title: 'My Profile & Settings' }}>
        {(props) => <ExamCellProfileSettingsScreen {...props} onLogout={onLogout} />}
      </ExamCellStack.Screen>
    </ExamCellStack.Navigator>
  );
}

function PrincipalPortalStack({ onLogout }) {
  return (
    <PrincipalStack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: PRINCIPAL_TEAL,
        },
        headerTintColor: colors.white,
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      <PrincipalStack.Screen
        name="PrincipalDrawer"
        component={PrincipalNavigator}
        options={{ headerShown: false }}
      />
      <PrincipalStack.Screen
        name="PrincipalStudentsStaff"
        component={PrincipalStudentsStaffScreen}
        options={{ title: 'Students & Staff Directory' }}
      />
      <PrincipalStack.Screen
        name="PrincipalExamsResults"
        component={PrincipalExamsResultsScreen}
        options={{ title: 'Examinations & Results' }}
      />
      <PrincipalStack.Screen
        name="PrincipalFeesReports"
        component={PrincipalFeesReportsScreen}
        options={{ title: 'Fees & Executive Reports' }}
      />
      <PrincipalStack.Screen name="PrincipalProfile" options={{ title: 'Profile & Settings' }}>
        {(props) => <PrincipalProfileSettingsScreen {...props} onLogout={onLogout} />}
      </PrincipalStack.Screen>
    </PrincipalStack.Navigator>
  );
}

function WardenPortalStack({ onLogout }) {
  return (
    <WardenProvider>
      <WardenStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <WardenStack.Screen name="WardenDrawer" options={{ headerShown: false }}>
          {(props) => <WardenNavigator {...props} onLogout={onLogout} />}
        </WardenStack.Screen>
        <WardenStack.Screen
          name="WardenAllocations"
          component={WardenAllocationsScreen}
          options={{ title: 'Student Allocations' }}
        />
        <WardenStack.Screen
          name="WardenTransfers"
          component={WardenTransfersScreen}
          options={{ title: 'Transfers & Vacate' }}
        />
        <WardenStack.Screen
          name="WardenReports"
          component={WardenReportsScreen}
          options={{ title: 'Hostel Reports & Fees' }}
        />
        <WardenStack.Screen
          name="WardenMyAttendance"
          component={WardenMyAttendanceScreen}
          options={{ title: 'My Duty Attendance' }}
        />
        <WardenStack.Screen
          name="WardenMyLeaves"
          component={WardenMyLeavesScreen}
          options={{ title: 'Staff Leave Management' }}
        />
        <WardenStack.Screen
          name="WardenHolidays"
          component={WardenHolidaysScreen}
          options={{ title: 'Holidays & Duties' }}
        />
        <WardenStack.Screen
          name="WardenReimbursements"
          component={WardenReimbursementsScreen}
          options={{ title: 'Hostel Reimbursements' }}
        />
      </WardenStack.Navigator>
    </WardenProvider>
  );
}

function InventoryPortalStack({ onLogout }) {
  return (
    <InventoryProvider>
      <InventoryStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <InventoryStack.Screen name="InventoryDrawer" options={{ headerShown: false }}>
          {(props) => <InventoryNavigator {...props} onLogout={onLogout} />}
        </InventoryStack.Screen>
        <InventoryStack.Screen
          name="InventorySuppliers"
          component={InventorySuppliersScreen}
          options={{ title: 'Suppliers' }}
        />
        <InventoryStack.Screen
          name="InventoryCategories"
          component={InventoryCategoriesScreen}
          options={{ title: 'Categories' }}
        />
        <InventoryStack.Screen
          name="InventoryOrders"
          component={InventoryOrdersScreen}
          options={{ title: 'Purchase Orders' }}
        />
        <InventoryStack.Screen
          name="InventoryReturns"
          component={InventoryReturnsScreen}
          options={{ title: 'Returnable Items' }}
        />
        <InventoryStack.Screen
          name="InventoryReports"
          component={InventoryReportsScreen}
          options={{ title: 'Inventory Reports' }}
        />
        <InventoryStack.Screen
          name="InventoryNotifications"
          component={InventoryNotificationsScreen}
          options={{ title: 'Alerts & Low Stock' }}
        />
        <InventoryStack.Screen
          name="InventoryLeave"
          component={InventoryLeaveScreen}
          options={{ title: 'Leave Management' }}
        />
        <InventoryStack.Screen
          name="InventoryPayslips"
          component={InventoryPayslipsScreen}
          options={{ title: 'My Payslips' }}
        />
        <InventoryStack.Screen
          name="InventorySettings"
          component={InventorySettingsScreen}
          options={{ title: 'Settings & Sync' }}
        />
      </InventoryStack.Navigator>
    </InventoryProvider>
  );
}

function CanteenManagerPortalStack({ onLogout }) {
  return (
    <CanteenManagerProvider>
      <CanteenManagerStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <CanteenManagerStack.Screen name="CanteenManagerDrawer" options={{ headerShown: false }}>
          {(props) => <CanteenManagerNavigator {...props} onLogout={onLogout} />}
        </CanteenManagerStack.Screen>
        <CanteenManagerStack.Screen
          name="CanteenMgrOutlets"
          component={CanteenMgrOutletsScreen}
          options={{ title: 'Canteen Outlets' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrStaff"
          component={CanteenMgrStaffScreen}
          options={{ title: 'Assign Staff' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrCategories"
          component={CanteenMgrCategoriesScreen}
          options={{ title: 'Food Categories' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrReports"
          component={CanteenMgrReportsScreen}
          options={{ title: 'Reports & Analytics' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrFeedback"
          component={CanteenMgrFeedbackScreen}
          options={{ title: 'Feedback & Grievances' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrWallets"
          component={CanteenMgrWalletsScreen}
          options={{ title: 'Campus Wallets' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrSettings"
          component={CanteenMgrSettingsScreen}
          options={{ title: 'Canteen Settings' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrMyAttendance"
          component={CanteenMgrMyAttendanceScreen}
          options={{ title: 'My Attendance' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrLeave"
          component={CanteenMgrLeaveScreen}
          options={{ title: 'Staff Leave' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrReimbursements"
          component={CanteenMgrReimbursementsScreen}
          options={{ title: 'Reimbursements' }}
        />
        <CanteenManagerStack.Screen
          name="CanteenMgrHolidays"
          component={CanteenMgrHolidaysScreen}
          options={{ title: 'Holidays' }}
        />
      </CanteenManagerStack.Navigator>
    </CanteenManagerProvider>
  );
}

function CashierPortalStack({ onLogout }) {
  return (
    <CashierProvider>
      <CashierStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <CashierStack.Screen name="CashierDrawer" options={{ headerShown: false }}>
          {(props) => <CashierNavigator {...props} onLogout={onLogout} />}
        </CashierStack.Screen>
        <CashierStack.Screen
          name="CashierAttendance"
          component={CashierAttendanceScreen}
          options={{ title: 'My Attendance' }}
        />
        <CashierStack.Screen
          name="CashierLeave"
          component={CashierLeaveScreen}
          options={{ title: 'Staff Leave' }}
        />
        <CashierStack.Screen
          name="CashierReimbursements"
          component={CashierReimbursementsScreen}
          options={{ title: 'Reimbursements' }}
        />
        <CashierStack.Screen
          name="CashierHolidays"
          component={CashierHolidaysScreen}
          options={{ title: 'Holidays' }}
        />
      </CashierStack.Navigator>
    </CashierProvider>
  );
}

function CanteenStaffPortalStack({ onLogout }) {
  return (
    <KdsProvider>
      <CanteenStaffStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <CanteenStaffStack.Screen name="CanteenStaffDrawer" options={{ headerShown: false }}>
          {(props) => <CanteenStaffNavigator {...props} onLogout={onLogout} />}
        </CanteenStaffStack.Screen>
        <CanteenStaffStack.Screen
          name="KdsVerifyPickup"
          component={KdsVerifyPickupScreen}
          options={{ title: 'Verify Pickup' }}
        />
        <CanteenStaffStack.Screen
          name="KdsExpiryTracking"
          component={KdsExpiryTrackingScreen}
          options={{ title: 'Expiry Tracking' }}
        />
        <CanteenStaffStack.Screen
          name="KdsStockAlerts"
          component={KdsStockAlertsScreen}
          options={{ title: 'Low Stock Alerts' }}
        />
        <CanteenStaffStack.Screen
          name="KdsStockRequests"
          component={KdsStockRequestsScreen}
          options={{ title: 'Request Restock' }}
        />
        <CanteenStaffStack.Screen
          name="KdsAttendance"
          component={KdsAttendanceScreen}
          options={{ title: 'Attendance' }}
        />
        <CanteenStaffStack.Screen
          name="KdsLeave"
          component={KdsLeaveScreen}
          options={{ title: 'Leave Management' }}
        />
        <CanteenStaffStack.Screen
          name="KdsReimbursements"
          component={KdsReimbursementsScreen}
          options={{ title: 'Reimbursements' }}
        />
        <CanteenStaffStack.Screen
          name="KdsHolidays"
          component={KdsHolidaysScreen}
          options={{ title: 'Holidays' }}
        />
      </CanteenStaffStack.Navigator>
    </KdsProvider>
  );
}

function SuperAdminPortalStack({ onLogout }) {
  return (
    <SuperAdminProvider>
      <SuperAdminStack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: colors.white,
          headerTitleStyle: {
            fontWeight: '700',
          },
        }}
      >
        <SuperAdminStack.Screen name="SuperAdminDrawer" options={{ headerShown: false }}>
          {(props) => <SuperAdminNavigator {...props} onLogout={onLogout} />}
        </SuperAdminStack.Screen>
        <SuperAdminStack.Screen
          name="SaRegisterCollege"
          component={SaRegisterCollegeScreen}
          options={{ title: 'Register College' }}
        />
        <SuperAdminStack.Screen
          name="SaAddCollegeAdmin"
          component={SaAddCollegeAdminScreen}
          options={{ title: 'Add College Admin' }}
        />
        <SuperAdminStack.Screen
          name="SaEnquiries"
          component={SaEnquiriesScreen}
          options={{ title: 'Enquiry Management' }}
        />
        <SuperAdminStack.Screen
          name="SaModules"
          component={SaModulesScreen}
          options={{ title: 'Module Management' }}
        />
        <SuperAdminStack.Screen
          name="SaLandingConfig"
          component={SaLandingConfigScreen}
          options={{ title: 'Landing Page Config' }}
        />
        <SuperAdminStack.Screen
          name="SaPayments"
          component={SaPaymentsScreen}
          options={{ title: 'Payments & Invoices' }}
        />
        <SuperAdminStack.Screen
          name="SaAuditLogs"
          component={SaAuditLogsScreen}
          options={{ title: 'Audit Logs' }}
        />
        <SuperAdminStack.Screen
          name="SaSettings"
          component={SaSettingsScreen}
          options={{ title: 'Global Settings' }}
        />
      </SuperAdminStack.Navigator>
    </SuperAdminProvider>
  );
}

/**
 * Root Stack Navigator
 * - Automatically mounts the portal drawer matching userRole when authenticated.
 * - headerShown: false on Drawer screens prevents duplicate nested headers.
 */
export default function StackNavigator({
  isAuthenticated,
  userRole,
  onLogin,
  onLogout,
}) {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: colors.white,
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      {!isAuthenticated ? (
        <Stack.Screen name="Login" options={{ headerShown: false }}>
          {(props) => <LoginScreen {...props} onLogin={onLogin} />}
        </Stack.Screen>
      ) : userRole === 'DRIVER' ? (
        <>
          <Stack.Screen
            name="DriverDrawer"
            component={DriverNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="DriverRoute"
            component={DriverRouteScreen}
            options={{ title: 'Assigned Route' }}
          />
          <Stack.Screen
            name="DriverGps"
            component={DriverGpsScreen}
            options={{ title: 'Live GPS Tracking' }}
          />
          <Stack.Screen
            name="DriverLeave"
            component={DriverLeaveScreen}
            options={{ title: 'Leave Management' }}
          />
          <Stack.Screen
            name="DriverNotifications"
            component={DriverNotificationsScreen}
            options={{ title: 'Driver Alerts' }}
          />
        </>
      ) : userRole === 'TRANSPORT_MANAGER' ? (
        <>
          <Stack.Screen
            name="TransportManagerDrawer"
            component={TransportManagerNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TMDrivers"
            component={DriversAttendantsScreen}
            options={{ title: 'Drivers & Attendants' }}
          />
          <Stack.Screen
            name="TMRoutes"
            component={RoutesStopsScreen}
            options={{ title: 'Routes & Stops' }}
          />
          <Stack.Screen
            name="TMAssignments"
            component={AssignmentsScreen}
            options={{ title: 'Transport Assignments' }}
          />
          <Stack.Screen
            name="TMReports"
            component={TransportReportsScreen}
            options={{ title: 'Transport Reports' }}
          />
          <Stack.Screen
            name="TMAttendance"
            component={TransportAttendanceScreen}
            options={{ title: 'My Attendance' }}
          />
          <Stack.Screen
            name="TMHolidays"
            component={TransportHolidaysScreen}
            options={{ title: 'Upcoming Holidays' }}
          />
          <Stack.Screen
            name="TMLeave"
            component={TransportLeaveScreen}
            options={{ title: 'Staff Leave' }}
          />
          <Stack.Screen
            name="TMPayslips"
            component={TransportPayslipsScreen}
            options={{ title: 'Salary & Payslips' }}
          />
          <Stack.Screen
            name="TMSettings"
            component={TransportSettingsScreen}
            options={{ title: 'Settings' }}
          />
        </>
      ) : userRole === 'FACULTY' ? (
        <Stack.Screen name="FacultyPortal" options={{ headerShown: false }}>
          {() => <FacultyPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'NON_TEACHING' ? (
        <Stack.Screen name="NonTeachingPortal" options={{ headerShown: false }}>
          {() => <NonTeachingPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'PARENT' ? (
        <Stack.Screen name="ParentPortal" options={{ headerShown: false }}>
          {() => <ParentPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'EXAM_CELL' ? (
        <Stack.Screen name="ExamCellPortal" options={{ headerShown: false }}>
          {() => <ExamCellPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'PRINCIPAL' ? (
        <Stack.Screen name="PrincipalPortal" options={{ headerShown: false }}>
          {() => <PrincipalPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'ADMIN' ? (
        <Stack.Screen name="AdminPortal" component={AdminNavigator} options={{ headerShown: false }} />
      ) : userRole === 'WARDEN' ? (
        <Stack.Screen name="WardenPortal" options={{ headerShown: false }}>
          {() => <WardenPortalStack onLogout={onLogout} />}
        </Stack.Screen>

      ) : userRole === 'ACCOUNTANT' ? (
        <Stack.Screen name="AccountantPortal" component={AccountantNavigator} options={{ headerShown: false }} />

      ) : userRole === 'INVENTORY' ? (
        <Stack.Screen name="InventoryPortal" options={{ headerShown: false }}>
          {() => <InventoryPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'CANTEEN_MANAGER' ? (
        <Stack.Screen name="CanteenManagerPortal" options={{ headerShown: false }}>
          {() => <CanteenManagerPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'CASHIER' ? (
        <Stack.Screen name="CashierPortal" options={{ headerShown: false }}>
          {() => <CashierPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'CANTEEN_STAFF' ? (
        <Stack.Screen name="CanteenStaffPortal" options={{ headerShown: false }}>
          {() => <CanteenStaffPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : userRole === 'SUPER_ADMIN' ? (
        <Stack.Screen name="SuperAdminPortal" options={{ headerShown: false }}>
          {() => <SuperAdminPortalStack onLogout={onLogout} />}
        </Stack.Screen>
      ) : (
        <>
          {/* Student Portal */}
          <Stack.Screen
            name="MainDrawer"
            component={DrawerNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Attendance"
            component={AttendanceScreen}
            options={{ title: 'Attendance' }}
          />
          <Stack.Screen
            name="Timetable"
            component={TimetableScreen}
            options={{ title: 'Timetable' }}
          />
          <Stack.Screen
            name="Exams"
            component={ExamsScreen}
            options={{ title: 'Examinations' }}
          />
          <Stack.Screen
            name="Fees"
            component={FeesScreen}
            options={{ title: 'Fee Status' }}
          />
          <Stack.Screen
            name="Notices"
            component={NoticesScreen}
            options={{ title: 'Notice Board' }}
          />
          <Stack.Screen
            name="StudentCanteen"
            component={CampusCanteenScreen}
            options={{ title: 'Campus Canteen' }}
          />
          <Stack.Screen name="Profile" options={{ title: 'My Profile' }}>
            {(props) => <ProfileScreen {...props} onLogout={onLogout} />}
          </Stack.Screen>
        </>
      )}
    </Stack.Navigator>
  );
}
