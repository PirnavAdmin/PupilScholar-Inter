import apiClient, { unwrapApiData } from '../../../services/api';

// Stateful mock data for offline / local development when CMS-Inter API is not running
const mockTransportState = {
  vehicles: [
    {
      id: 'VEH-01',
      registrationNumber: 'AP-29-TB-4412',
      model: 'Ashok Leyland Lynx',
      capacity: 42,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'R-04',
      driverName: 'S. Ramesh Kumar',
    },
    {
      id: 'VEH-02',
      registrationNumber: 'TS-08-UA-7781',
      model: 'Tata Starbus Ultra',
      capacity: 48,
      fuelType: 'Diesel',
      status: 'ACTIVE',
      routeCode: 'R-01',
      driverName: 'P. Mahesh',
    },
    {
      id: 'VEH-03',
      registrationNumber: 'TS-07-UB-1920',
      model: 'Eicher Skyline Pro',
      capacity: 36,
      fuelType: 'CNG',
      status: 'MAINTENANCE',
      routeCode: 'Unassigned',
      driverName: 'Unassigned',
    },
  ],
  maintenance: [
    {
      id: 'MNT-101',
      vehicleNumber: 'TS-07-UB-1920',
      serviceType: 'Brake Pad & Clutch Overhaul',
      cost: 14500,
      date: '30 Nov 2026',
      status: 'IN_PROGRESS',
    },
    {
      id: 'MNT-102',
      vehicleNumber: 'AP-29-TB-4412',
      serviceType: 'Periodic Engine Oil & Filter',
      cost: 6200,
      date: '18 Nov 2026',
      status: 'COMPLETED',
    },
  ],
  drivers: [
    {
      id: 'DRV-101',
      name: 'S. Ramesh Kumar',
      phone: '+91 98481 77889',
      licenseNumber: 'TS09-2018-0048219',
      assignedVehicle: 'AP-29-TB-4412',
      status: 'ON_DUTY',
    },
    {
      id: 'DRV-102',
      name: 'P. Mahesh',
      phone: '+91 99123 44551',
      licenseNumber: 'TS08-2019-0011294',
      assignedVehicle: 'TS-08-UA-7781',
      status: 'ON_DUTY',
    },
    {
      id: 'DRV-103',
      name: 'K. Narsimha',
      phone: '+91 97044 66772',
      licenseNumber: 'TS07-2020-0083211',
      assignedVehicle: 'Reserve Pool',
      status: 'AVAILABLE',
    },
  ],
  attendants: [
    { id: 'ATT-01', name: 'M. Srinivas', phone: '+91 98480 11223', routeCode: 'R-04', status: 'ACTIVE' },
    { id: 'ATT-02', name: 'G. Raju', phone: '+91 98661 33445', routeCode: 'R-01', status: 'ACTIVE' },
  ],
  routes: [
    {
      id: 'R-04',
      code: 'R-04',
      name: 'Miyapur X Roads → Pirnav Campus',
      distanceKm: 24.5,
      stopsCount: 5,
      assignedStudents: 38,
      vehicleNumber: 'AP-29-TB-4412',
    },
    {
      id: 'R-01',
      code: 'R-01',
      name: 'LB Nagar → Dilsukhnagar → Campus',
      distanceKm: 31.0,
      stopsCount: 7,
      assignedStudents: 44,
      vehicleNumber: 'TS-08-UA-7781',
    },
    {
      id: 'R-07',
      code: 'R-07',
      name: 'Secunderabad → Begumpet → Campus',
      distanceKm: 19.2,
      stopsCount: 4,
      assignedStudents: 29,
      vehicleNumber: 'Reserve',
    },
  ],
  vehicleAssignments: [
    {
      id: 'VA-01',
      vehicleNumber: 'AP-29-TB-4412',
      driverName: 'S. Ramesh Kumar',
      routeCode: 'R-04',
      attendantName: 'M. Srinivas',
      status: 'ACTIVE',
    },
    {
      id: 'VA-02',
      vehicleNumber: 'TS-08-UA-7781',
      driverName: 'P. Mahesh',
      routeCode: 'R-01',
      attendantName: 'G. Raju',
      status: 'ACTIVE',
    },
  ],
  studentAssignments: [
    { id: 'SA-01', studentName: 'Ponnapula Naveen', rollNo: '24021001', routeCode: 'R-04', stopName: 'Miyapur X Roads', feeStatus: 'PAID' },
    { id: 'SA-02', studentName: 'A. Sai Kiran', rollNo: '24021014', routeCode: 'R-04', stopName: 'JNTU Kukatpally', feeStatus: 'PAID' },
    { id: 'SA-03', studentName: 'M. Harika', rollNo: '24021088', routeCode: 'R-01', stopName: 'Dilsukhnagar', feeStatus: 'PENDING' },
  ],
  trips: [
    {
      id: 'TRP-501',
      tripName: 'Route R-04 Morning Pickup',
      vehicleNumber: 'AP-29-TB-4412',
      driverName: 'S. Ramesh Kumar',
      status: 'IN_PROGRESS',
      scheduledTime: '06:45 AM - 08:15 AM',
      boardedCount: 34,
      capacity: 42,
    },
    {
      id: 'TRP-502',
      tripName: 'Route R-01 Morning Pickup',
      vehicleNumber: 'TS-08-UA-7781',
      driverName: 'P. Mahesh',
      status: 'COMPLETED',
      scheduledTime: '06:30 AM - 08:10 AM',
      boardedCount: 44,
      capacity: 48,
    },
  ],
  gpsFeed: [
    {
      id: 'GPS-1',
      vehicleNumber: 'AP-29-TB-4412',
      routeCode: 'R-04',
      driverName: 'S. Ramesh Kumar',
      latitude: 17.4948,
      longitude: 78.3996,
      speedKmh: 36,
      status: 'MOVING',
      updatedAt: '10s ago',
    },
    {
      id: 'GPS-2',
      vehicleNumber: 'TS-08-UA-7781',
      routeCode: 'R-01',
      driverName: 'P. Mahesh',
      latitude: 17.3688,
      longitude: 78.5247,
      speedKmh: 0,
      status: 'PARKED_AT_CAMPUS',
      updatedAt: '5m ago',
    },
  ],
  reports: {
    'seat-occupancy': {
      title: 'Seat Occupancy Summary',
      metric: '86.4%',
      subtitle: '111 / 126 active seats utilized across morning routes',
      rows: [
        { label: 'Route R-04 (AP-29-TB-4412)', value: '38 / 42 seats (90.5%)' },
        { label: 'Route R-01 (TS-08-UA-7781)', value: '44 / 48 seats (91.7%)' },
        { label: 'Route R-07 (Reserve)', value: '29 / 36 seats (80.5%)' },
      ],
    },
    'monthly-cost': {
      title: 'Monthly Fleet Operating Cost',
      metric: '₹ 1,42,800',
      subtitle: 'Fuel + Maintenance + Driver Allowances (Nov 2026)',
      rows: [
        { label: 'Diesel & CNG Fuel', value: '₹ 98,500' },
        { label: 'Scheduled Maintenance', value: '₹ 20,700' },
        { label: 'Tolls & Permits', value: '₹ 23,600' },
      ],
    },
    trips: {
      title: 'Daily & Monthly Trip Performance',
      metric: '98.2%',
      subtitle: 'On-time arrival rate across 112 completed trips',
      rows: [
        { label: 'Completed Trips', value: '112' },
        { label: 'Delayed (>10m)', value: '2' },
        { label: 'Cancelled', value: '0' },
      ],
    },
    maintenance: {
      title: 'Vehicle Maintenance Summary',
      metric: '₹ 20,700',
      subtitle: '2 service logs in current billing cycle',
      rows: [
        { label: 'Active in Workshop', value: '1 Vehicle (TS-07-UB-1920)' },
        { label: 'Completed Services', value: '1 Service' },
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
  // Dashboard
  getDashboard: () =>
    withFallback(
      () => apiClient.get('v1/transport/dashboard'),
      () => ({
        totalVehicles: mockTransportState.vehicles.length,
        activeVehicles: mockTransportState.vehicles.filter((v) => v.status === 'ACTIVE').length,
        maintenanceVehicles: mockTransportState.vehicles.filter((v) => v.status === 'MAINTENANCE').length,
        totalDrivers: mockTransportState.drivers.length,
        totalRoutes: mockTransportState.routes.length,
        assignedStudents: mockTransportState.routes.reduce((sum, r) => sum + r.assignedStudents, 0),
        activeTrips: mockTransportState.trips.filter((t) => t.status === 'IN_PROGRESS').length,
        recentTrips: mockTransportState.trips,
      })
    ),

  // Vehicles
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

  // Maintenance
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
          status: 'IN_PROGRESS',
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
          status: 'AVAILABLE',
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

  // Routes & Pickup Points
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

  // Vehicle & Student Assignments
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

  reassignVehicle: (id, payload) =>
    withFallback(
      () => apiClient.put(`v1/transport/vehicle-assignments/${id}/reassign`, payload),
      () => {
        mockTransportState.vehicleAssignments = mockTransportState.vehicleAssignments.map((a) =>
          a.id === id ? { ...a, ...payload } : a
        );
        return mockTransportState.vehicleAssignments.find((a) => a.id === id);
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
          capacity: 42,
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
      () => mockTransportState.reports[reportType] || mockTransportState.reports['seat-occupancy']
    ),
};
