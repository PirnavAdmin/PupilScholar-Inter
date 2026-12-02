import apiClient, { unwrapApiData } from '../../../services/api';

// Stateful mock data aligned with CMS-Inter Transport Manager Portal
const mockTransportState = {
  vehicles: [
    {
      id: 'VEH-01',
      registrationNumber: 'AP053834',
      model: 'Ashok Leyland Bus',
      vehicleType: 'Bus',
      capacity: 30,
      occupiedSeats: 0,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'HABSIGUDA_1',
      driverName: 'S. Ramesh',
    },
    {
      id: 'VEH-02',
      registrationNumber: 'AP053045',
      model: 'Force Traveller Van',
      vehicleType: 'Van',
      capacity: 40,
      occupiedSeats: 0,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'MIY-10',
      driverName: 'P. Mahesh',
    },
    {
      id: 'VEH-03',
      registrationNumber: 'AP39AU2653',
      model: 'Ashok Leyland 45-Seater',
      vehicleType: 'Van',
      capacity: 35,
      occupiedSeats: 0,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'HABSIGUDA_1',
      driverName: 'PENETI RAJESH',
    },
    {
      id: 'VEH-04',
      registrationNumber: 'BUS-365',
      model: 'Tata Starbus',
      vehicleType: 'Bus',
      capacity: 40,
      occupiedSeats: 0,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'MDI-P3_1',
      driverName: 'K. Narsimha',
    },
    {
      id: 'VEH-05',
      registrationNumber: 'ts3490',
      model: 'Eicher Mini Bus',
      vehicleType: 'Mini Bus',
      capacity: 28,
      occupiedSeats: 0,
      fuelType: 'CNG',
      status: 'ACTIVE',
      routeCode: 'MDI-P3_1',
      driverName: 'M. Srinivas',
    },
    {
      id: 'VEH-06',
      registrationNumber: 'VH-1924',
      model: 'BharatBenz Bus',
      vehicleType: 'Bus',
      capacity: 42,
      occupiedSeats: 0,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'SEC-04',
      driverName: 'V. Raju',
    },
  ],
  maintenance: [
    {
      id: 'MNT-101',
      vehicleNumber: 'AP053845',
      serviceType: 'Oil Change & Brake Inspection',
      nextDueDate: '2025-10-29',
      cost: 8500,
      date: '01 Dec 2026',
      status: 'Scheduled',
    },
    {
      id: 'MNT-102',
      vehicleNumber: 'VH-1924',
      serviceType: 'Oil Change',
      nextDueDate: '2025-10-22',
      cost: 5200,
      date: '28 Nov 2026',
      status: 'Scheduled',
    },
  ],
  drivers: [
    {
      id: 'MNT0030',
      name: 'PENETI RAJESH',
      phone: '+91 98481 77889',
      licenseNumber: 'TS09-2018-0048219',
      licenseExpiry: '2029-08-14',
      assignedVehicle: 'AP39AU2653',
      status: 'ACTIVE',
    },
    {
      id: 'DRV-102',
      name: 'P. Mahesh',
      phone: '+91 99123 44551',
      licenseNumber: 'TS08-2019-0011294',
      licenseExpiry: '2028-05-20',
      assignedVehicle: 'AP053045',
      status: 'ACTIVE',
    },
    {
      id: 'DRV-103',
      name: 'sir r',
      phone: '+91 97044 66772',
      licenseNumber: 'TS07-2020-0083211',
      licenseExpiry: '2026-11-27',
      assignedVehicle: 'BUS-365',
      status: 'EXPIRING',
    },
    {
      id: 'DRV-104',
      name: 'M. Srinivas',
      phone: '+91 98490 11220',
      licenseNumber: 'TS10-2021-0022914',
      licenseExpiry: '2030-03-11',
      assignedVehicle: 'ts3490',
      status: 'ACTIVE',
    },
    {
      id: 'DRV-105',
      name: 'V. Raju',
      phone: '+91 98661 88990',
      licenseNumber: 'TS11-2022-0077412',
      licenseExpiry: '2031-01-19',
      assignedVehicle: 'VH-1924',
      status: 'ACTIVE',
    },
  ],
  attendants: [
    { id: 'ATT-01', name: 'Govardhan Rao', phone: '+91 98480 11223', routeCode: 'HABSIGUDA_1', status: 'ACTIVE' },
    { id: 'ATT-02', name: 'Ramesh K', phone: '+91 98661 33445', routeCode: 'HABSIGUDA_1', status: 'ACTIVE' },
    { id: 'ATT-03', name: 'S. Naresh', phone: '+91 97012 33441', routeCode: 'MIY-10', status: 'ACTIVE' },
    { id: 'ATT-04', name: 'B. Venkat', phone: '+91 99890 11224', routeCode: 'MDI-P3_1', status: 'ACTIVE' },
    { id: 'ATT-05', name: 'K. Prasad', phone: '+91 91234 99887', routeCode: 'SEC-04', status: 'ACTIVE' },
    { id: 'ATT-06', name: 'M. Ashok', phone: '+91 98492 55661', routeCode: 'Reserve', status: 'ACTIVE' },
  ],
  routes: [
    { id: 'R-01', code: 'HABSIGUDA_1', name: 'Habsiguda', distanceKm: 21, stopsCount: 4, assignedStudents: 2, vehicleNumber: 'AP39AU2653' },
    { id: 'R-02', code: 'MIY-10', name: 'JNTU Route', distanceKm: 10, stopsCount: 3, assignedStudents: 3, vehicleNumber: 'AP053045' },
    { id: 'R-03', code: 'MDI-P3_1', name: 'Madhapur', distanceKm: 8, stopsCount: 3, assignedStudents: 1, vehicleNumber: 'ts3490' },
    { id: 'R-04', code: 'SEC-04', name: 'Secunderabad', distanceKm: 15, stopsCount: 4, assignedStudents: 0, vehicleNumber: 'VH-1924' },
    { id: 'R-05', code: 'UPP-02', name: 'Uppal Ring Road', distanceKm: 12, stopsCount: 3, assignedStudents: 0, vehicleNumber: 'AP053834' },
  ],
  vehicleAssignments: [
    { id: 'VA-01', vehicleNumber: 'AP39AU2653', driverName: 'PENETI RAJESH', routeCode: 'HABSIGUDA_1', attendantName: 'Govardhan Rao', status: 'ACTIVE' },
    { id: 'VA-02', vehicleNumber: 'ts3490', driverName: 'M. Srinivas', routeCode: 'MDI-P3_1', attendantName: 'Govardhan Rao', status: 'ACTIVE' },
    { id: 'VA-03', vehicleNumber: 'AP053045', driverName: 'P. Mahesh', routeCode: 'MIY-10', attendantName: 'S. Naresh', status: 'ACTIVE' },
  ],
  studentAssignments: [
    { id: 'SA-01', studentName: 'Ponnapula Naveen', rollNo: '24021001', routeCode: 'HABSIGUDA_1', stopName: 'Tarnaka Metro', feeStatus: 'PAID' },
    { id: 'SA-02', studentName: 'A. Sai Kiran', rollNo: '24021014', routeCode: 'HABSIGUDA_1', stopName: 'Habsiguda Crossroads', feeStatus: 'PAID' },
    { id: 'SA-03', studentName: 'K. Meghana', rollNo: '24021027', routeCode: 'MIY-10', stopName: 'JNTU Metro', feeStatus: 'PAID' },
    { id: 'SA-04', studentName: 'B. Karthikeya', rollNo: '24021039', routeCode: 'MIY-10', stopName: 'KPHB', feeStatus: 'PENDING' },
    { id: 'SA-05', studentName: 'R. Divya Sri', rollNo: '24021045', routeCode: 'MIY-10', stopName: 'Nizampet', feeStatus: 'PAID' },
    { id: 'SA-06', studentName: 'M. Harika', rollNo: '24021088', routeCode: 'MDI-P3_1', stopName: 'Madhapur Hi-Tech', feeStatus: 'PAID' },
  ],
  trips: [
    {
      id: 'TRP-501',
      tripName: 'Madhapur - Both (M/E)',
      vehicleNumber: 'ts3490',
      driverName: 'M. Srinivas',
      attendantName: 'Govardhan Rao',
      status: 'COMPLETED',
      scheduledTime: '07:15 AM - 08:40 AM',
      boardedCount: 1,
      capacity: 28,
    },
    {
      id: 'TRP-502',
      tripName: 'Habsiguda - Both (M/E)',
      vehicleNumber: 'AP39AU2653',
      driverName: 'PENETI RAJESH',
      attendantName: 'Govardhan Rao',
      status: 'SCHEDULED',
      scheduledTime: '07:35 AM - 08:50 AM',
      boardedCount: 0,
      capacity: 35,
    },
    {
      id: 'TRP-503',
      tripName: 'JNTU Route - Morning',
      vehicleNumber: 'AP053045',
      driverName: 'P. Mahesh',
      attendantName: 'S. Naresh',
      status: 'SCHEDULED',
      scheduledTime: '07:30 AM - 08:45 AM',
      boardedCount: 0,
      capacity: 40,
    },
  ],
  gpsFeed: [
    { id: 'GPS-1', vehicleNumber: 'AP39AU2653', routeCode: 'HABSIGUDA_1', driverName: 'PENETI RAJESH', latitude: 17.4285, longitude: 78.5322, speedKmh: 36, status: 'MOVING', updatedAt: '10s ago' },
    { id: 'GPS-2', vehicleNumber: 'ts3490', routeCode: 'MDI-P3_1', driverName: 'M. Srinivas', latitude: 17.4483, longitude: 78.3915, speedKmh: 0, status: 'PARKED_AT_CAMPUS', updatedAt: '4m ago' },
  ],
  complianceWarnings: {
    expiringVehicleDocs: 3,
    expiringDriverLicenses: 1,
    summaryText: '3 vehicle document(s) and 1 driver license(s) expiring soon. Drivers: sir r (2026-11-27).',
  },
  myAttendanceToday: {
    checkedIn: false,
    checkInTime: null,
    checkOutTime: null,
    shift: '08:30 AM - 05:30 PM',
    status: 'Not Checked In',
    workingDays: 26,
    presentDays: 0,
    leaveDays: 0,
    holidayDays: 0,
    absentDays: 0,
    presentPercent: 0,
  },
  myAttendanceHistory: [
    { id: 'TM-ATT-1', date: '30 Nov 2026', checkIn: '08:28 AM', checkOut: '05:35 PM', status: 'PRESENT', hours: '9h 07m' },
    { id: 'TM-ATT-2', date: '29 Nov 2026', checkIn: '08:32 AM', checkOut: '05:30 PM', status: 'PRESENT', hours: '8h 58m' },
    { id: 'TM-ATT-3', date: '28 Nov 2026', checkIn: '08:25 AM', checkOut: '05:40 PM', status: 'PRESENT', hours: '9h 15m' },
  ],
  myLeaves: [
    { id: 'TM-LV-1', leaveType: 'Casual Leave', fromDate: '12 Dec 2026', toDate: '12 Dec 2026', reason: 'Personal family event', status: 'PENDING' },
    { id: 'TM-LV-2', leaveType: 'Earned Leave', fromDate: '14 Nov 2026', toDate: '15 Nov 2026', reason: 'Outstation travel', status: 'APPROVED' },
  ],
  myPayslips: [
    {
      payslipId: 'TM-PAY-2026-11',
      payrollMonth: 11,
      payrollYear: 2026,
      basicPay: 32000,
      hra: 9600,
      da: 4000,
      conveyanceAllowance: 2500,
      medicalAllowance: 1500,
      pf: 2400,
      professionalTax: 200,
      tds: 1200,
      grossSalary: 49600,
      totalDeductions: 3800,
      netSalary: 45800,
      payslipStatus: 'PAID',
    },
  ],
  holidays: [
    { id: 'HOL-1', title: 'Christmas', startDate: '2026-12-25', endDate: '2026-12-25', category: 'FESTIVAL HOLIDAY', daysLeft: 25, durationDays: 1 },
    { id: 'HOL-2', title: 'Sankranti Vacation', startDate: '2027-01-13', endDate: '2027-01-16', category: 'FESTIVAL HOLIDAY', daysLeft: 43, durationDays: 4 },
    { id: 'HOL-3', title: 'Republic Day', startDate: '2027-01-26', endDate: '2027-01-26', category: 'NATIONAL HOLIDAY', daysLeft: 57, durationDays: 1 },
    { id: 'HOL-4', title: 'Ugadi', startDate: '2027-04-08', endDate: '2027-04-08', category: 'FESTIVAL HOLIDAY', daysLeft: 129, durationDays: 1 },
  ],
  settings: {
    emailAlerts: true,
    complianceAlerts: true,
    gpsDelayAlerts: true,
    autoRefreshDashboard: true,
  },
  reports: {
    dashboard: {
      title: 'Transport Overview Report',
      metric: '6 Vehicles',
      subtitle: '5 active routes covering 7 stops across campus corridors',
      rows: [
        { label: 'Active Vehicles', value: '6 / 6' },
        { label: 'Active Drivers', value: '5 / 5' },
        { label: 'Safety Attendants', value: '6 Assigned' },
      ],
    },
    trips: {
      title: 'Trip Performance Report',
      metric: '98.2%',
      subtitle: 'On-time arrival rate across morning & evening operations',
      rows: [
        { label: 'Completed Today', value: '1' },
        { label: 'Scheduled Today', value: '2' },
        { label: 'Cancelled', value: '0' },
      ],
    },
    vehicles: {
      title: 'Vehicle Fleet Utilization',
      metric: '6 Active',
      subtitle: '215 total fleet seats registered',
      rows: [
        { label: 'Buses (3)', value: '112 Seats' },
        { label: 'Vans (2)', value: '75 Seats' },
        { label: 'Mini Bus (1)', value: '28 Seats' },
      ],
    },
    drivers: {
      title: 'Driver Roster & Compliance',
      metric: '5 Licensed',
      subtitle: '1 driver license expiring soon (sir r)',
      rows: [
        { label: 'Active Compliant Drivers', value: '4' },
        { label: 'License Renewal Alert', value: '1 (2026-11-27)' },
      ],
    },
    routes: {
      title: 'Route Coverage Summary',
      metric: '5 Routes',
      subtitle: '66.0 km total combined route distance',
      rows: [
        { label: 'Habsiguda (HABSIGUDA_1)', value: '21 km • 2 Students' },
        { label: 'JNTU Route (MIY-10)', value: '10 km • 3 Students' },
        { label: 'Madhapur (MDI-P3_1)', value: '8 km • 1 Student' },
      ],
    },
    students: {
      title: 'Student Transport Enrollment',
      metric: '6 Students',
      subtitle: '6% total fleet seat capacity utilized',
      rows: [
        { label: 'Paid Fee Accounts', value: '5 Students' },
        { label: 'Pending Fee Dues', value: '1 Student' },
      ],
    },
    'pickup-wise': {
      title: 'Pickup-Wise Distribution',
      metric: '7 Stops',
      subtitle: 'Active pickup stops with enrolled students',
      rows: [
        { label: 'JNTU Metro & KPHB', value: '3 Students' },
        { label: 'Tarnaka & Habsiguda', value: '2 Students' },
        { label: 'Madhapur Hi-Tech', value: '1 Student' },
      ],
    },
    'seat-occupancy': {
      title: 'Vehicle Seat Occupancy Matrix',
      metric: '6%',
      subtitle: '6 / 215 total registered seats occupied',
      rows: [
        { label: 'AP053834 (Bus)', value: '0 / 30 Seats' },
        { label: 'AP053045 (Van)', value: '0 / 40 Seats' },
        { label: 'AP39AU2653 (Van)', value: '0 / 35 Seats' },
        { label: 'VH-1924 (Bus)', value: '0 / 42 Seats' },
      ],
    },
    maintenance: {
      title: 'Fleet Maintenance Summary',
      metric: '2 Scheduled',
      subtitle: 'Upcoming oil & brake inspections',
      rows: [
        { label: 'AP053845', value: 'Oil Change & Brake Inspection' },
        { label: 'VH-1924', value: 'Oil Change' },
      ],
    },
    'monthly-cost': {
      title: 'Monthly Fleet Operating Cost',
      metric: '₹ 1,42,800',
      subtitle: 'Fuel + Maintenance + Crew Allowances',
      rows: [
        { label: 'Diesel & CNG Fuel', value: '₹ 98,500' },
        { label: 'Scheduled Maintenance', value: '₹ 13,700' },
        { label: 'Permits & Tolls', value: '₹ 30,600' },
      ],
    },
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

export const transportManagerApi = {
  // Dashboard (4 Balanced KPIs + Compliance + Occupancy + Route Distribution + Maintenance + HR preview)
  getDashboard: () =>
    withFallback(
      () => apiClient.get('v1/transport/dashboard'),
      () => {
        const totalVehicles = mockTransportState.vehicles.length;
        const activeVehicles = mockTransportState.vehicles.filter((v) => v.status === 'ACTIVE').length;
        const totalRoutes = mockTransportState.routes.length;
        const totalStops = mockTransportState.routes.reduce((s, r) => s + (r.stopsCount || 0), 0);
        const totalDrivers = mockTransportState.drivers.length;
        const activeDrivers = mockTransportState.drivers.filter((d) => d.status !== 'INACTIVE').length;
        const totalAttendants = mockTransportState.attendants.length;
        const assignedStudents = mockTransportState.routes.reduce((s, r) => s + (r.assignedStudents || 0), 0);
        const totalCapacity = mockTransportState.vehicles.reduce((s, v) => s + (v.capacity || 0), 0) || 100;

        return {
          totalVehicles,
          activeVehicles,
          totalRoutes,
          totalStops,
          totalDrivers,
          activeDrivers,
          totalAttendants,
          assignedStudents,
          capacityUtilizedPct: Math.max(1, Math.round((assignedStudents / totalCapacity) * 100)),
          complianceWarnings: mockTransportState.complianceWarnings,
          recentTrips: mockTransportState.trips,
          seatOccupancyMatrix: mockTransportState.vehicles.map((v) => ({
            id: v.id,
            registrationNumber: v.registrationNumber,
            vehicleType: v.vehicleType || 'Bus',
            occupied: v.occupiedSeats || 0,
            capacity: v.capacity || 40,
          })),
          routeDistribution: mockTransportState.routes,
          maintenanceSchedule: mockTransportState.maintenance,
          attendanceSummary: mockTransportState.myAttendanceToday,
          upcomingHolidays: mockTransportState.holidays,
        };
      }
    ),

  // Vehicles & Maintenance
  getVehicles: () =>
    withFallback(
      () => apiClient.get('v1/transport/vehicles'),
      () => [...mockTransportState.vehicles]
    ),

  createVehicle: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/vehicles', payload),
      () => {
        const newVehicle = {
          id: `VEH-${Date.now()}`,
          status: 'ACTIVE',
          vehicleType: 'Bus',
          occupiedSeats: 0,
          routeCode: 'Unassigned',
          driverName: 'Unassigned',
          ...payload,
        };
        mockTransportState.vehicles.unshift(newVehicle);
        return newVehicle;
      }
    ),

  updateVehicle: (id, payload) =>
    withFallback(
      () => apiClient.put(`v1/transport/vehicles/${id}`, payload),
      () => {
        mockTransportState.vehicles = mockTransportState.vehicles.map((v) =>
          v.id === id ? { ...v, ...payload } : v
        );
        return mockTransportState.vehicles.find((v) => v.id === id);
      }
    ),

  getMaintenance: () =>
    withFallback(
      () => apiClient.get('v1/transport/maintenance'),
      () => [...mockTransportState.maintenance]
    ),

  createMaintenance: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/maintenance', payload),
      () => {
        const log = {
          id: `MNT-${Date.now()}`,
          status: 'Scheduled',
          date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          ...payload,
        };
        mockTransportState.maintenance.unshift(log);
        return log;
      }
    ),

  // Drivers & Attendants
  getDrivers: () =>
    withFallback(
      () => apiClient.get('v1/transport/drivers'),
      () => [...mockTransportState.drivers]
    ),

  createDriver: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/drivers', payload),
      () => {
        const driver = {
          id: `DRV-${Date.now()}`,
          status: 'ACTIVE',
          assignedVehicle: 'Unassigned',
          ...payload,
        };
        mockTransportState.drivers.unshift(driver);
        return driver;
      }
    ),

  getAttendants: () =>
    withFallback(
      () => apiClient.get('v1/transport/attendants'),
      () => [...mockTransportState.attendants]
    ),

  // Routes & Assignments
  getRoutes: () =>
    withFallback(
      () => apiClient.get('v1/transport/routes'),
      () => [...mockTransportState.routes]
    ),

  createRoute: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/routes', payload),
      () => {
        const route = {
          id: payload.code || `R-${Date.now()}`,
          stopsCount: payload.stopsCount || 4,
          assignedStudents: 0,
          vehicleNumber: 'Unassigned',
          ...payload,
        };
        mockTransportState.routes.unshift(route);
        return route;
      }
    ),

  getVehicleAssignments: () =>
    withFallback(
      () => apiClient.get('v1/transport/vehicle-assignments'),
      () => [...mockTransportState.vehicleAssignments]
    ),

  createVehicleAssignment: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/vehicle-assignments', payload),
      () => {
        const item = { id: `VA-${Date.now()}`, status: 'ACTIVE', ...payload };
        mockTransportState.vehicleAssignments.unshift(item);
        return item;
      }
    ),

  getStudentAssignments: () =>
    withFallback(
      () => apiClient.get('v1/transport/student-assignments'),
      () => [...mockTransportState.studentAssignments]
    ),

  createStudentAssignment: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/student-assignments', payload),
      () => {
        const item = { id: `SA-${Date.now()}`, feeStatus: 'PENDING', ...payload };
        mockTransportState.studentAssignments.unshift(item);
        return item;
      }
    ),

  // Operations: Trips & GPS
  getTrips: () =>
    withFallback(
      () => apiClient.get('v1/transport/operations/trips'),
      () => [...mockTransportState.trips]
    ),

  createTrip: (payload) =>
    withFallback(
      () => apiClient.post('v1/transport/operations/trips', payload),
      () => {
        const trip = {
          id: `TRP-${Date.now()}`,
          status: 'SCHEDULED',
          boardedCount: 0,
          capacity: 40,
          ...payload,
        };
        mockTransportState.trips.unshift(trip);
        return trip;
      }
    ),

  getGpsFeed: () =>
    withFallback(
      () => apiClient.get('v1/transport/operations/gps'),
      () => [...mockTransportState.gpsFeed]
    ),

  // Reports
  getReport: (reportType) =>
    withFallback(
      () => apiClient.get(`v1/transport/reports/${reportType}`),
      () => mockTransportState.reports[reportType] || mockTransportState.reports.dashboard
    ),

  // HR & Finance: Staff Attendance
  getMyAttendanceToday: () =>
    withFallback(
      () => apiClient.get('v1/staff-attendance/my-today'),
      () => ({ ...mockTransportState.myAttendanceToday })
    ),

  punchIn: (payload = {}) =>
    withFallback(
      () => apiClient.post('v1/staff-attendance/punch-in', payload),
      () => {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        mockTransportState.myAttendanceToday = {
          ...mockTransportState.myAttendanceToday,
          checkedIn: true,
          checkInTime: now,
          status: 'Checked In',
        };
        return { ...mockTransportState.myAttendanceToday };
      }
    ),

  punchOut: (payload = {}) =>
    withFallback(
      () => apiClient.post('v1/staff-attendance/punch-out', payload),
      () => {
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        mockTransportState.myAttendanceToday = {
          ...mockTransportState.myAttendanceToday,
          checkedIn: false,
          checkOutTime: now,
          status: 'Shift Completed',
        };
        return { ...mockTransportState.myAttendanceToday };
      }
    ),

  getMyAttendanceHistory: () =>
    withFallback(
      () => apiClient.get('v1/staff-attendance/my-history'),
      () => [...mockTransportState.myAttendanceHistory]
    ),

  submitRegularization: (payload) =>
    withFallback(
      () => apiClient.post('v1/staff-attendance/regularize', payload),
      () => {
        mockTransportState.myAttendanceHistory.unshift({
          id: `TM-REG-${Date.now()}`,
          date: payload.attendanceDate || payload.date,
          checkIn: '08:30 AM',
          checkOut: '05:30 PM',
          status: 'REGULARIZATION_PENDING',
          hours: '--',
        });
        return { success: true };
      }
    ),

  // HR & Finance: Staff Leave
  getMyLeaves: () =>
    withFallback(
      () => apiClient.get('v1/staff-attendance/leave/my-history'),
      () => [...mockTransportState.myLeaves]
    ),

  applyLeave: (payload) =>
    withFallback(
      () => apiClient.post('v1/staff-attendance/leave', payload),
      () => {
        const item = { id: `TM-LV-${Date.now()}`, ...payload, status: 'PENDING' };
        mockTransportState.myLeaves.unshift(item);
        return item;
      }
    ),

  // HR & Finance: Salary & Payslips
  getPayslips: () =>
    withFallback(
      () => apiClient.get('v1/Payroll/my-payslips'),
      () => [...mockTransportState.myPayslips]
    ),

  getPayslipDetail: (payslipId) =>
    withFallback(
      () => apiClient.get(`v1/Payroll/payslips/${encodeURIComponent(payslipId)}`),
      () => mockTransportState.myPayslips.find((p) => String(p.payslipId) === String(payslipId)) || mockTransportState.myPayslips[0]
    ),

  // HR & Finance: Holidays
  getHolidays: (params = {}) =>
    withFallback(
      () => apiClient.get('v1/holidays', { params: { page: 1, pageSize: 50, ...params } }),
      () => [...mockTransportState.holidays]
    ),

  // Administration: Staff Settings
  getSettings: () =>
    withFallback(
      () => apiClient.get('v1/staff/settings'),
      () => ({ ...mockTransportState.settings })
    ),

  updatePreferences: (payload) =>
    withFallback(
      () => apiClient.put('v1/staff/settings/preferences', payload),
      () => {
        mockTransportState.settings = { ...mockTransportState.settings, ...payload };
        return { ...mockTransportState.settings };
      }
    ),

  changePassword: (payload) =>
    withFallback(
      () => apiClient.post('v1/staff/settings/change-password', payload),
      () => ({ success: true, message: 'Password updated successfully' })
    ),
};
