import axios from 'axios';
import { storage } from './storage';

// Base URL points to the CMS-Inter .NET 8 Web API
// - Android Emulator: 'http://10.0.2.2:5167/api/'
// - iOS Simulator: 'http://localhost:5167/api/'
// - Physical Device: 'http://<YOUR_LAN_IP>:5167/api/'
const BASE_URL = 'http://10.0.2.2:5167/api/';

const apiClient = axios.create({
  baseURL: BASE_URL,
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
  (error) => {
    return Promise.reject(error);
  }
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
 * Authentication Endpoints (POST)
 */
export const authApi = {
  // POST: Send login credentials and receive JWT + user object
  login: async ({ role, identifier, password }) => {
    try {
      const response = await apiClient.post('auth/login', {
        role,
        identifier,
        password,
      });
      return response.data;
    } catch (error) {
      // Return structured fallback response for offline / mock testing
      if (!error.response) {
        return {
          success: true,
          token: 'mock_jwt_token_sample_abc123',
          user: {
            identifier,
            name: 'Ponnapula Naveen',
            role,
            stream: 'Inter 2nd Year (MPC)',
          },
        };
      }
      throw error;
    }
  },
};

/**
 * Student Endpoints (GET & PUT)
 */
export const studentApi = {
  // GET: Fetch student profile
  getProfile: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/profile`);
    return response.data;
  },

  // GET: Fetch attendance statistics
  getAttendance: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/attendance`);
    return response.data;
  },

  // GET: Fetch timetable
  getTimetable: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/timetable`);
    return response.data;
  },

  // GET: Fetch exam results
  getExams: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/exams`);
    return response.data;
  },

  // GET: Fetch fee details
  getFees: async (studentId) => {
    const response = await apiClient.get(`student/${studentId}/fees`);
    return response.data;
  },

  // PUT: Update contact information
  updateProfile: async (studentId, updatedData) => {
    const response = await apiClient.put(`student/${studentId}/update`, updatedData);
    return response.data;
  },
};

/**
 * General Notices Endpoint (GET)
 */
export const noticesApi = {
  // GET: Fetch campus notices and announcements
  getNotices: async () => {
    const response = await apiClient.get('notices');
    return response.data;
  },
};

/**
 * Faculty Endpoints (POST & PUT)
 */
export const facultyApi = {
  // POST: Mark class attendance
  markAttendance: async ({ classId, date, attendanceList }) => {
    const response = await apiClient.post('faculty/attendance/mark', {
      classId,
      date,
      attendanceList,
    });
    return response.data;
  },

  // PUT: Update exam marks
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
