import axios from 'axios';
import { storage } from './storage';

// Base URL points to the CMS-Inter .NET 8 Web API
// - Android Emulator: 'http://10.0.2.2:5167/api/'
// - iOS Simulator: 'http://localhost:5167/api/'
// - Physical Device: 'http://<YOUR_LAN_IP>:5167/api/'
export const API_BASE_URL = 'http://10.0.2.2:5167/api/';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request Interceptor: Attach JWT Token from AsyncStorage
apiClient.interceptors.request.use(
  async (config) => {
    const token = await storage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Global 401 Unauthorized
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('Session expired or unauthorized. Clearing stored token...');
      await storage.clearSession();
    }
    return Promise.reject(error);
  }
);

/**
 * Normalizes backend role strings (e.g. "Transport Manager", "Driver", "TRANSPORT_MANAGER")
 * into consistent portal keys used by navigation.
 */
export function normalizeUserRole(rawRole, fallbackRole = 'STUDENT') {
  const value = String(rawRole || fallbackRole || 'STUDENT')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');

  if (value.includes('DRIVER')) return 'DRIVER';
  if (value.includes('TRANSPORT')) return 'TRANSPORT_MANAGER';
  if (value.includes('PARENT') || value.includes('GUARDIAN')) return 'PARENT';
  if (value.includes('PRINCIPAL')) return 'PRINCIPAL';
  if (
    value.includes('EXAM_CELL') ||
    value.includes('EXAMCELL') ||
    value.includes('EXAMINATION_CELL') ||
    value.includes('EXAMINATION_INCHARGE') ||
    value.includes('EXAM_INCHARGE') ||
    value.includes('EXAM_OFFICER')
  ) {
    return 'EXAM_CELL';
  }
  if (
    value.includes('NON_TEACHING') ||
    value.includes('NONTEACHING') ||
    value.includes('RECEPTION') ||
    value.includes('OFFICE_STAFF') ||
    value.includes('ADMISSION_STAFF') ||
    value.includes('LAB_ASSISTANT') ||
    value.includes('LIBRAR') ||
    value.includes('SPORT')
  ) {
    return 'NON_TEACHING';
  }
  if (value.includes('FACULTY') || value.includes('TEACHER') || value.includes('STAFF')) {
    return 'FACULTY';
  }
  if (value.includes('ADMIN')) return 'ADMIN';
  return 'STUDENT';
}

/**
 * Unwraps common .NET API response wrappers ({ data: ... }, { result: ... }, or direct payload)
 */
export function unwrapApiData(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  if (payload.data !== undefined && payload.data !== null) return payload.data;
  if (payload.Data !== undefined && payload.Data !== null) return payload.Data;
  if (payload.result !== undefined && payload.result !== null) return payload.result;
  return payload;
}

/**
 * Authentication Endpoints (POST)
 * Connects to CMS-Inter AuthController: POST /api/Auth/login
 */
export const authApi = {
  login: async ({ role, identifier, password }) => {
    const cleanIdentifier = String(identifier || '').trim();
    const selectedRole = normalizeUserRole(role);

    try {
      const response = await apiClient.post('Auth/login', {
        emailOrMobile: cleanIdentifier,
        password,
      });
      const payload = response.data || {};
      const token =
        payload.accessToken ||
        payload.AccessToken ||
        payload.token ||
        payload.Token ||
        payload.data?.accessToken;

      const rawUser = payload.user || payload.User || payload.data?.user || {};
      const resolvedRole = normalizeUserRole(
        rawUser.role || payload.role || payload.Role || selectedRole,
        selectedRole
      );

      if (!token) {
        throw new Error(payload.message || payload.Message || 'No access token returned');
      }

      return {
        success: true,
        token,
        user: {
          ...rawUser,
          id: rawUser.id || payload.userId || payload.UserId || cleanIdentifier,
          identifier: rawUser.employeeId || payload.employeeId || cleanIdentifier,
          name: rawUser.name || payload.name || payload.Name || cleanIdentifier,
          email: rawUser.email || payload.email || payload.Email || cleanIdentifier,
          role: resolvedRole,
          rawRole: rawUser.role || payload.role || payload.Role || selectedRole,
        },
      };
    } catch (error) {
      if (!error.response) {
        throw new Error(
          `Unable to reach CMS server (${API_BASE_URL}). Please verify network connection and API URL.`
        );
      }
      const message =
        error.response?.data?.message ||
        error.response?.data?.Message ||
        error.message ||
        'Invalid credentials';
      throw new Error(message);
    }
  },
};

/**
 * Student Endpoints (GET & PUT) - Preserved for Student Portal teammates
 */
export const studentApi = {
  getProfile: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/profile`);
    return response.data;
  },
  getAttendance: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/attendance`);
    return response.data;
  },
  getTimetable: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/timetable`);
    return response.data;
  },
  getExams: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/exams`);
    return response.data;
  },
  getFees: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/fees`);
    return response.data;
  },
  updateProfile: async (studentId, updatedData) => {
    const response = await apiClient.put(`student/${studentId}/update`, updatedData);
    return response.data;
  },
};

/**
 * General Notices Endpoint (GET)
 */
export const noticesApi = {
  getNotices: async () => {
    const response = await apiClient.get('notices');
    return response.data;
  },
};

/**
 * Faculty Endpoints (POST & PUT) - Preserved for Teaching Staff Portal teammates
 */
export const facultyApi = {
  markAttendance: async ({ classId, date, attendanceList }) => {
    const response = await apiClient.post('faculty/attendance/mark', {
      classId,
      date,
      attendanceList,
    });
    return response.data;
  },
  updateExamMarks: async ({ examId, studentId, marks }) => {
    const response = await apiClient.put('faculty/exams/marks', {
      examId,
      studentId,
      marks,
    });
    return response.data;
  },
};

export default apiClient;
