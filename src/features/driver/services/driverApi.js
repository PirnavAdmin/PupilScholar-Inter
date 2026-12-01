import apiClient, { unwrapApiData } from '../../../services/api';

// In-memory mock fallback state when local CMS-Inter backend is offline
const mockDriverState = {
  attendanceToday: {
    checkedIn: false,
    checkInTime: null,
    checkOutTime: null,
    shift: 'Morning & Evening (06:30 AM - 05:30 PM)',
    status: 'Not Punched In',
  },
  trips: [
    {
      id: 'TRIP-MORN-01',
      tripName: 'Morning College Pickup',
      routeCode: 'R-04',
      routeName: 'Miyapur - Kukatpally - Campus',
      vehicleNumber: 'AP-29-TB-4412',
      scheduledTime: '06:45 AM - 08:15 AM',
      status: 'SCHEDULED', // SCHEDULED | IN_PROGRESS | COMPLETED
      studentsCount: 38,
      startOdometer: 48210,
      endOdometer: null,
    },
    {
      id: 'TRIP-EVE-02',
      tripName: 'Evening Return Drop',
      routeCode: 'R-04',
      routeName: 'Campus - Kukatpally - Miyapur',
      vehicleNumber: 'AP-29-TB-4412',
      scheduledTime: '04:15 PM - 05:45 PM',
      status: 'SCHEDULED',
      studentsCount: 38,
      startOdometer: null,
      endOdometer: null,
    },
  ],
  route: {
    routeCode: 'R-04',
    routeName: 'Miyapur X Roads → Pirnav Campus',
    vehicleNumber: 'AP-29-TB-4412',
    vehicleModel: 'Ashok Leyland Lynx (42 Seater)',
    attendantName: 'M. Srinivas',
    attendantPhone: '+91 98480 11223',
    totalDistanceKm: 24.5,
    stops: [
      { id: 'S1', order: 1, name: 'Miyapur X Roads', time: '06:45 AM', studentsCount: 10 },
      { id: 'S2', order: 2, name: 'Hydernagar Bus Stop', time: '07:00 AM', studentsCount: 8 },
      { id: 'S3', order: 3, name: 'JNTU Kukatpally', time: '07:20 AM', studentsCount: 12 },
      { id: 'S4', order: 4, name: 'KPHB Phase 3', time: '07:35 AM', studentsCount: 8 },
      { id: 'S5', order: 5, name: 'Pirnav Junior College Gate', time: '08:10 AM', studentsCount: 0 },
    ],
  },
  students: [
    { id: 'STU-101', name: 'Ponnapula Naveen', rollNo: '24021001', stopName: 'Miyapur X Roads', status: 'PENDING', parentPhone: '+91 98765 43210' },
    { id: 'STU-102', name: 'A. Sai Kiran', rollNo: '24021014', stopName: 'Miyapur X Roads', status: 'BOARDED', parentPhone: '+91 98490 22334' },
    { id: 'STU-103', name: 'K. Meghana', rollNo: '24021027', stopName: 'Hydernagar Bus Stop', status: 'PENDING', parentPhone: '+91 99890 44556' },
    { id: 'STU-104', name: 'B. Karthikeya', rollNo: '24021039', stopName: 'JNTU Kukatpally', status: 'BOARDED', parentPhone: '+91 97010 55667' },
    { id: 'STU-105', name: 'R. Divya Sri', rollNo: '24021045', stopName: 'KPHB Phase 3', status: 'ABSENT', parentPhone: '+91 91234 56789' },
  ],
  gps: {
    isBroadcasting: false,
    latitude: 17.4948,
    longitude: 78.3996,
    speedKmh: 34,
    lastUpdated: 'Just now',
    nextStop: 'JNTU Kukatpally',
  },
  attendanceHistory: [
    { id: 'ATT-1', date: '30 Nov 2026', checkIn: '06:32 AM', checkOut: '05:50 PM', status: 'PRESENT', hours: '11h 18m' },
    { id: 'ATT-2', date: '29 Nov 2026', checkIn: '06:35 AM', checkOut: '05:45 PM', status: 'PRESENT', hours: '11h 10m' },
    { id: 'ATT-3', date: '28 Nov 2026', checkIn: '06:40 AM', checkOut: '05:40 PM', status: 'PRESENT', hours: '11h 00m' },
    { id: 'ATT-4', date: '27 Nov 2026', checkIn: '--', checkOut: '--', status: 'LEAVE', hours: '0h' },
  ],
  leaves: [
    { id: 'LV-201', leaveType: 'Casual Leave', fromDate: '27 Nov 2026', toDate: '27 Nov 2026', reason: 'Personal family work', status: 'APPROVED' },
    { id: 'LV-202', leaveType: 'Sick Leave', fromDate: '05 Dec 2026', toDate: '05 Dec 2026', reason: 'Routine medical checkup', status: 'PENDING' },
  ],
  notifications: [
    { id: 'N1', title: 'Route R-04 Morning Pickup Assigned', message: 'Bus AP-29-TB-4412 scheduled at 06:45 AM.', time: '15m ago', isRead: false },
    { id: 'N2', title: 'New Student Added at KPHB Phase 3', message: 'R. Divya Sri (24021045) added to your stop roster.', time: '2h ago', isRead: false },
    { id: 'N3', title: 'Pollution Check Due Next Week', message: 'Coordinate with Transport Manager before 08 Dec.', time: '1d ago', isRead: true },
  ],
  profile: {
    id: 'DRV-101',
    name: 'S. Ramesh Kumar',
    phone: '+91 98481 77889',
    email: 'driver.ramesh@pupilscholar.edu',
    licenseNumber: 'TS09-2018-0048219',
    licenseExpiry: '14 Aug 2029',
    experienceYears: 9,
    assignedVehicle: 'AP-29-TB-4412',
    assignedRoute: 'R-04 (Miyapur - Campus)',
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
      () => ({
        driverName: mockDriverState.profile.name,
        assignedVehicle: mockDriverState.route.vehicleNumber,
        routeName: mockDriverState.route.routeName,
        routeCode: mockDriverState.route.routeCode,
        totalStudents: mockDriverState.students.length,
        boardedCount: mockDriverState.students.filter((s) => s.status === 'BOARDED').length,
        unreadNotifications: mockDriverState.notifications.filter((n) => !n.isRead).length,
        trips: mockDriverState.trips,
      })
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
            ? { ...t, status: 'COMPLETED', endOdometer: payload.odometer || 48235 }
            : t
        );
        return mockDriverState.trips.find((t) => t.id === tripId);
      }
    ),

  // Student Boarding Attendance (GET, Single POST, Bulk POST)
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

  // GPS Location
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
          lastUpdated: new Date().toLocaleTimeString(),
        };
        return { ...mockDriverState.gps };
      }
    ),

  // Driver Self Attendance (Check-In / Check-Out / History / Regularization)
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
          checkIn: payload.checkInTime || '06:45 AM',
          checkOut: payload.checkOutTime || '05:30 PM',
          status: 'REGULARIZATION_PENDING',
          hours: '--',
        });
        return { success: true };
      }
    ),

  // Driver Leaves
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
