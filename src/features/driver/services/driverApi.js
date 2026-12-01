import apiClient, { unwrapApiData } from '../../../services/api';

// In-memory mock fallback state aligned with CMS-Inter Driver Portal
const mockDriverState = {
  attendanceToday: {
    checkedIn: false,
    checkInTime: null,
    checkOutTime: null,
    shift: 'Morning (07:35 AM - 05:30 PM)',
    status: 'Not Punched In',
  },
  trips: [
    {
      id: 'TRIP-MORN-01',
      tripName: 'Morning Pickup Operation',
      type: 'MORNING',
      routeCode: 'HABSIGUDA-1',
      routeName: '32 Habsiguda',
      vehicleNumber: 'AP39AU2653',
      scheduledTime: '07:35 AM - 08:50 AM',
      startTimeLabel: '07:35 AM',
      stopsCount: 4,
      status: 'SCHEDULED', // SCHEDULED | IN_PROGRESS | COMPLETED
      studentsCount: 12,
      startOdometer: 48210,
      endOdometer: null,
    },
    {
      id: 'TRIP-EVE-02',
      tripName: 'Evening Drop Operation',
      type: 'EVENING',
      routeCode: 'HABSIGUDA-1',
      routeName: '32 Habsiguda',
      vehicleNumber: 'AP39AU2653',
      scheduledTime: '04:45 PM - 05:30 PM',
      startTimeLabel: '04:45 PM',
      stopsCount: 4,
      status: 'SCHEDULED',
      studentsCount: 12,
      startOdometer: null,
      endOdometer: null,
    },
  ],
  route: {
    routeCode: 'HABSIGUDA-1',
    routeName: '32 Habsiguda',
    vehicleNumber: 'AP39AU2653',
    vehicleModel: 'Ashok Leyland 45-Seater',
    attendantName: 'Ramesh K',
    attendantPhone: '+91 98480 11223',
    shift: 'Morning',
    totalDistanceKm: 23.0,
    stops: [
      { id: 'S1', order: 1, name: 'Tarnaka Metro', landmark: 'Metro Pillar 1042 / St. Ann\'s', time: '07:35 AM', dropTime: '04:35 PM', studentsCount: 4, status: 'Scheduled' },
      { id: 'S2', order: 2, name: 'Habsiguda Crossroads', landmark: 'Opp. Indian Oil Petrol Pump', time: '07:50 AM', dropTime: '04:20 PM', studentsCount: 4, status: 'Scheduled' },
      { id: 'S3', order: 3, name: 'Nacharam IDA', landmark: 'Industrial Area Entrance', time: '08:05 AM', dropTime: '04:05 PM', studentsCount: 4, status: 'Scheduled' },
      { id: 'S4', order: 4, name: 'Campus Main Gate', landmark: 'College Arrival Bay', time: '08:25 AM', dropTime: '03:45 PM', studentsCount: 0, status: 'Scheduled' },
    ],
  },
  students: [
    { id: 'STU-101', name: 'Ponnapula Naveen', rollNo: '24021001', stopName: 'Tarnaka Metro', status: 'PENDING', parentPhone: '+91 98765 43210' },
    { id: 'STU-102', name: 'A. Sai Kiran', rollNo: '24021014', stopName: 'Tarnaka Metro', status: 'PENDING', parentPhone: '+91 98490 22334' },
    { id: 'STU-103', name: 'K. Meghana', rollNo: '24021027', stopName: 'Tarnaka Metro', status: 'PENDING', parentPhone: '+91 99890 44556' },
    { id: 'STU-104', name: 'B. Karthikeya', rollNo: '24021039', stopName: 'Tarnaka Metro', status: 'PENDING', parentPhone: '+91 97010 55667' },
    { id: 'STU-105', name: 'R. Divya Sri', rollNo: '24021045', stopName: 'Habsiguda Crossroads', status: 'PENDING', parentPhone: '+91 91234 56789' },
    { id: 'STU-106', name: 'M. Pranav', rollNo: '24021052', stopName: 'Habsiguda Crossroads', status: 'PENDING', parentPhone: '+91 98482 33441' },
    { id: 'STU-107', name: 'S. Ananya', rollNo: '24021061', stopName: 'Habsiguda Crossroads', status: 'PENDING', parentPhone: '+91 98660 77881' },
    { id: 'STU-108', name: 'V. Charan', rollNo: '24021073', stopName: 'Habsiguda Crossroads', status: 'PENDING', parentPhone: '+91 97055 11229' },
    { id: 'STU-109', name: 'N. Keerthana', rollNo: '24021084', stopName: 'Nacharam IDA', status: 'PENDING', parentPhone: '+91 99120 88991' },
    { id: 'STU-110', name: 'T. Rohit', rollNo: '24021091', stopName: 'Nacharam IDA', status: 'PENDING', parentPhone: '+91 98495 66773' },
    { id: 'STU-111', name: 'G. Sneha', rollNo: '24021096', stopName: 'Nacharam IDA', status: 'PENDING', parentPhone: '+91 91002 33448' },
    { id: 'STU-112', name: 'D. Akhil', rollNo: '24021104', stopName: 'Nacharam IDA', status: 'PENDING', parentPhone: '+91 99490 55112' },
  ],
  gps: {
    isBroadcasting: true,
    statusLabel: 'Online',
    subtitle: 'Active • Telemetry Synced',
    latitude: 17.4285,
    longitude: 78.5322,
    speedKmh: 34,
    lastUpdated: 'Just now',
    nextStop: 'Tarnaka Metro',
  },
  attendanceHistory: [
    { id: 'ATT-1', date: '30 Nov 2026', checkIn: '07:15 AM', checkOut: '05:45 PM', status: 'PRESENT', hours: '10h 30m' },
    { id: 'ATT-2', date: '29 Nov 2026', checkIn: '07:20 AM', checkOut: '05:40 PM', status: 'PRESENT', hours: '10h 20m' },
    { id: 'ATT-3', date: '28 Nov 2026', checkIn: '07:18 AM', checkOut: '05:35 PM', status: 'PRESENT', hours: '10h 17m' },
    { id: 'ATT-4', date: '27 Nov 2026', checkIn: '--', checkOut: '--', status: 'LEAVE', hours: '0h' },
  ],
  leaves: [
    { id: 'LV-201', leaveType: 'Casual Leave', fromDate: '27 Nov 2026', toDate: '27 Nov 2026', reason: 'Personal family work', status: 'APPROVED' },
    { id: 'LV-202', leaveType: 'Sick Leave', fromDate: '05 Dec 2026', toDate: '05 Dec 2026', reason: 'Routine medical checkup', status: 'PENDING' },
  ],
  notifications: [
    { id: 'N1', title: 'Route 32 Habsiguda Assigned', message: 'AP39AU2653 scheduled for Morning Pickup at 07:35 AM.', time: '15m ago', isRead: true },
  ],
  payslips: [
    {
      payslipId: 'PAY-2026-11',
      payrollMonth: 11,
      payrollYear: 2026,
      basicPay: 18500,
      hra: 4500,
      da: 2000,
      conveyanceAllowance: 1800,
      medicalAllowance: 1200,
      otherAllowance: 500,
      pf: 1800,
      professionalTax: 200,
      tds: 0,
      esi: 350,
      insuranceOtherDeduction: 150,
      grossSalary: 28500,
      totalDeductions: 2500,
      netSalary: 26000,
      payslipStatus: 'PAID',
      generatedAt: '30 Nov 2026',
    },
    {
      payslipId: 'PAY-2026-10',
      payrollMonth: 10,
      payrollYear: 2026,
      basicPay: 18500,
      hra: 4500,
      da: 2000,
      conveyanceAllowance: 1800,
      medicalAllowance: 1200,
      otherAllowance: 500,
      pf: 1800,
      professionalTax: 200,
      tds: 0,
      esi: 350,
      insuranceOtherDeduction: 150,
      grossSalary: 28500,
      totalDeductions: 2500,
      netSalary: 26000,
      payslipStatus: 'PAID',
      generatedAt: '31 Oct 2026',
    },
  ],
  tripReports: [
    { id: 'LOG-01', date: '30 Nov 2026', tripName: 'Morning Pickup Operation', routeName: '32 Habsiguda', studentsPicked: 12, distanceKm: 23.0, duration: '1h 12m', status: 'Completed' },
    { id: 'LOG-02', date: '30 Nov 2026', tripName: 'Evening Drop Operation', routeName: '32 Habsiguda', studentsPicked: 12, distanceKm: 23.0, duration: '50m', status: 'Completed' },
    { id: 'LOG-03', date: '29 Nov 2026', tripName: 'Morning Pickup Operation', routeName: '32 Habsiguda', studentsPicked: 11, distanceKm: 23.0, duration: '1h 24m', status: 'Delayed' },
  ],
  holidays: [
    { id: 'HOL-1', title: 'Christmas Day', startDate: '2026-12-25', endDate: '2026-12-25', category: 'Public Holiday', description: 'College & Transport Closed' },
    { id: 'HOL-2', title: 'New Year\'s Day', startDate: '2027-01-01', endDate: '2027-01-01', category: 'Campus Holiday', description: 'No regular classes or bus routes' },
    { id: 'HOL-3', title: 'Sankranti / Pongal Break', startDate: '2027-01-13', endDate: '2027-01-16', category: 'Festival Break', description: 'Mid-term festival vacation' },
  ],
  profile: {
    id: 'MNT0030',
    name: 'PENETI RAJESH',
    phone: '+91 98481 77889',
    email: 'peneti.rajesh@pirnav.edu',
    licenseNumber: 'TS09-2018-0048219',
    licenseExpiry: '14 Aug 2029',
    experienceYears: 9,
    assignedVehicle: 'AP39AU2653',
    vehicleModel: 'Ashok Leyland 45-Seater',
    assignedRoute: '32 Habsiguda',
    assignedAttendant: 'Ramesh K',
    shift: 'Morning',
    gpsAlertsEnabled: true,
    smsNotificationsEnabled: true,
  },
};

async function withFallback(requestFn, fallbackFn) {
  try {
    const response = await requestFn();
    return { data: unwrapApiData(response.data), isMock: false };
  } catch (error) {
    if (!error.response) {
      return { data: fallbackFn(), isMock: true };
    }
    const message =
      error.response?.data?.message ||
      error.response?.data?.Message ||
      error.message ||
      'Request failed';
    throw new Error(message);
  }
}

export const driverApi = {
  // Dashboard & Route
  getDashboard: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/dashboard'),
      () => {
        const pickedUpCount = mockDriverState.students.filter((s) => s.status === 'PICKED_UP').length;
        const pendingCount = Math.max(0, mockDriverState.students.length - pickedUpCount);
        return {
          driverId: mockDriverState.profile.id,
          driverName: mockDriverState.profile.name,
          assignedVehicle: mockDriverState.route.vehicleNumber,
          vehicleModel: mockDriverState.route.vehicleModel,
          routeName: mockDriverState.route.routeName,
          routeCode: mockDriverState.route.routeCode,
          distanceKm: mockDriverState.route.totalDistanceKm,
          attendantName: mockDriverState.route.attendantName,
          shift: mockDriverState.route.shift,
          totalStudents: mockDriverState.students.length,
          pickedUpCount,
          pendingCount,
          gpsStatus: mockDriverState.gps.statusLabel,
          gpsSubtitle: mockDriverState.gps.subtitle,
          activeAlerts: mockDriverState.notifications.filter((n) => !n.isRead).length,
          trips: mockDriverState.trips,
          upcomingStops: mockDriverState.route.stops,
        };
      }
    ),

  getRoute: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/route'),
      () => mockDriverState.route
    ),

  // Trips (GET, Start, End)
  getTrips: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/trips'),
      () => [...mockDriverState.trips]
    ),

  startTrip: (tripId, payload = {}) =>
    withFallback(
      () => apiClient.post(`v1/transport/driver/trips/${tripId}/start`, payload),
      () => {
        mockDriverState.trips = mockDriverState.trips.map((t) =>
          t.id === tripId
            ? { ...t, status: 'IN_PROGRESS', startOdometer: payload.odometer || t.startOdometer || 48210 }
            : t
        );
        return mockDriverState.trips.find((t) => t.id === tripId);
      }
    ),

  endTrip: (tripId, payload = {}) =>
    withFallback(
      () => apiClient.post(`v1/transport/driver/trips/${tripId}/end`, payload),
      () => {
        mockDriverState.trips = mockDriverState.trips.map((t) =>
          t.id === tripId
            ? { ...t, status: 'COMPLETED', endOdometer: payload.odometer || 48233 }
            : t
        );
        return mockDriverState.trips.find((t) => t.id === tripId);
      }
    ),

  // Student Manifest (GET, Single POST, Bulk POST)
  getStudents: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/students'),
      () => [...mockDriverState.students]
    ),

  markStudentAttendance: (studentId, status) =>
    withFallback(
      () => apiClient.post(`v1/transport/driver/students/${studentId}/attendance`, { status }),
      () => {
        mockDriverState.students = mockDriverState.students.map((s) =>
          s.id === studentId ? { ...s, status } : s
        );
        return { studentId, status };
      }
    ),

  markBulkStudentAttendance: (records) =>
    withFallback(
      () => apiClient.post('v1/transport/driver/students/attendance/bulk', { records }),
      () => {
        const statusMap = new Map(records.map((r) => [r.studentId, r.status]));
        mockDriverState.students = mockDriverState.students.map((s) =>
          statusMap.has(s.id) ? { ...s, status: statusMap.get(s.id) } : s
        );
        return { updatedCount: records.length };
      }
    ),

  // Live Navigation / GPS Location
  getCurrentGps: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/gps/current'),
      () => ({ ...mockDriverState.gps })
    ),

  sendGpsLocation: (coords) =>
    withFallback(
      () => apiClient.post('v1/transport/driver/gps/location', coords),
      () => {
        mockDriverState.gps = {
          ...mockDriverState.gps,
          ...coords,
          isBroadcasting: true,
          statusLabel: 'Online',
          subtitle: 'Active • Telemetry Synced',
          lastUpdated: new Date().toLocaleTimeString(),
        };
        return { ...mockDriverState.gps };
      }
    ),

  // Driver Attendance (Check-In / Check-Out / History / Regularization)
  getTodayAttendance: () =>
    withFallback(
      () => apiClient.get('v1/transport/drivers/attendance/today'),
      () => ({ ...mockDriverState.attendanceToday })
    ),

  checkIn: (payload = {}) =>
    withFallback(
      () => apiClient.post('v1/transport/drivers/attendance/check-in', payload),
      () => {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        mockDriverState.attendanceToday = {
          ...mockDriverState.attendanceToday,
          checkedIn: true,
          checkInTime: now,
          status: 'ON_DUTY',
        };
        return { ...mockDriverState.attendanceToday };
      }
    ),

  checkOut: (payload = {}) =>
    withFallback(
      () => apiClient.post('v1/transport/drivers/attendance/check-out', payload),
      () => {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        mockDriverState.attendanceToday = {
          ...mockDriverState.attendanceToday,
          checkedIn: false,
          checkOutTime: now,
          status: 'COMPLETED',
        };
        return { ...mockDriverState.attendanceToday };
      }
    ),

  getAttendanceHistory: () =>
    withFallback(
      () => apiClient.get('v1/transport/drivers/attendance/history'),
      () => [...mockDriverState.attendanceHistory]
    ),

  requestRegularization: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/drivers/attendance/regularization', payload),
      () => {
        mockDriverState.attendanceHistory.unshift({
          id: `REG-${Date.now()}`,
          date: payload.date,
          checkIn: payload.checkInTime || '07:35 AM',
          checkOut: payload.checkOutTime || '05:30 PM',
          status: 'REGULARIZATION_PENDING',
          hours: '--',
        });
        return { success: true };
      }
    ),

  // Leave Management
  getLeaves: () =>
    withFallback(
      () => apiClient.get('v1/transport/drivers/leaves'),
      () => [...mockDriverState.leaves]
    ),

  applyLeave: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/drivers/leaves/apply', payload),
      () => {
        const newLeave = {
          id: `LV-${Date.now()}`,
          ...payload,
          status: 'PENDING',
        };
        mockDriverState.leaves.unshift(newLeave);
        return newLeave;
      }
    ),

  // My Payslips (Payroll API)
  getPayslips: () =>
    withFallback(
      () => apiClient.get('v1/Payroll/my-payslips'),
      () => [...mockDriverState.payslips]
    ),

  getPayslipDetail: (payslipId) =>
    withFallback(
      () => apiClient.get(`v1/Payroll/payslips/${encodeURIComponent(payslipId)}`),
      () => mockDriverState.payslips.find((p) => String(p.payslipId) === String(payslipId)) || mockDriverState.payslips[0]
    ),

  // Trip Reports
  getTripReports: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/reports'),
      () => [...mockDriverState.tripReports]
    ),

  // Holidays
  getHolidays: (params = {}) =>
    withFallback(
      () => apiClient.get('v1/holidays', { params: { page: 1, pageSize: 50, ...params } }),
      () => [...mockDriverState.holidays]
    ),

  // Notifications
  getNotifications: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/notifications'),
      () => [...mockDriverState.notifications]
    ),

  markAllNotificationsRead: () =>
    withFallback(
      () => apiClient.post('v1/transport/driver/notifications/read-all'),
      () => {
        mockDriverState.notifications = mockDriverState.notifications.map((n) => ({
          ...n,
          isRead: true,
        }));
        return { success: true };
      }
    ),

  // Profile & Settings
  getProfile: () =>
    withFallback(
      () => apiClient.get('v1/transport/driver/profile'),
      () => ({ ...mockDriverState.profile })
    ),

  updateContact: (payload) =>
    withFallback(
      () => apiClient.put('v1/transport/driver/profile/contact', payload),
      () => {
        mockDriverState.profile = { ...mockDriverState.profile, ...payload };
        return { ...mockDriverState.profile };
      }
    ),

  updatePreferences: (payload) =>
    withFallback(
      () => apiClient.put('v1/transport/driver/settings/preferences', payload),
      () => {
        mockDriverState.profile = { ...mockDriverState.profile, ...payload };
        return { ...mockDriverState.profile };
      }
    ),

  changePassword: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/driver/settings/change-password', payload),
      () => ({ success: true, message: 'Password updated successfully' })
    ),
};
