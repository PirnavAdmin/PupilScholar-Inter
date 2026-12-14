import axios from 'axios';
import { storage } from './storage';

const API_BASE_URL = (() => {
  const raw = String(process.env.EXPO_PUBLIC_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (!raw) {
    console.warn('EXPO_PUBLIC_API_BASE_URL is not configured in .env');
    return '';
  }
  return /\/api$/i.test(raw) ? `${raw}/` : `${raw}/api/`;
})();

export function resolveBackendUrl(path = '') {
  const clean = String(path || '').replace(/^\/+/, '');
  return `${API_BASE_URL}${clean}`;
}

export function resolveMediaUrl(filePath = '') {
  const clean = String(filePath || '').trim().replace(/\\/g, '/');
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:') || clean.startsWith('blob:')) {
    return clean;
  }
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return `${origin}${normalized}`;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

// Request Interceptor: Attach JWT Token & Tenant/Campus Context Headers from AsyncStorage
apiClient.interceptors.request.use(
  async (config) => {
    const [token, user] = await Promise.all([
      storage.getToken(),
      storage.getUser(),
    ]);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (user) {
      const campusId = user.campusId ?? user.CampusId;
      const collegeId = user.collegeId ?? user.CollegeId;
      const boardId = user.boardId ?? user.BoardId;
      const academicYearId = user.academicYearId ?? user.AcademicYearId;
      if (campusId && Number(campusId) > 0) config.headers['X-Campus-Id'] = String(campusId);
      if (collegeId && Number(collegeId) > 0) config.headers['X-College-Id'] = String(collegeId);
      if (boardId && Number(boardId) > 0) config.headers['X-Board-Id'] = String(boardId);
      if (academicYearId && Number(academicYearId) > 0) {
        config.headers['X-AcademicYear-Id'] = String(academicYearId);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle expired / rejected JWT cleanly
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';

function decodeBase64Url(input) {
  let str = String(input || '').replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4 !== 0) str += '=';
  if (typeof atob === 'function') return atob(str);
  let output = '';
  let i = 0;
  while (i < str.length) {
    const enc1 = BASE64_CHARS.indexOf(str.charAt(i++));
    const enc2 = BASE64_CHARS.indexOf(str.charAt(i++));
    const enc3 = BASE64_CHARS.indexOf(str.charAt(i++));
    const enc4 = BASE64_CHARS.indexOf(str.charAt(i++));
    const chr1 = (enc1 << 2) | (enc2 >> 4);
    const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
    const chr3 = ((enc3 & 3) << 6) | enc4;
    output += String.fromCharCode(chr1);
    if (enc3 !== 64 && enc3 !== -1) output += String.fromCharCode(chr2);
    if (enc4 !== 64 && enc4 !== -1) output += String.fromCharCode(chr3);
  }
  return output;
}

export function isJwtExpired(token) {
  if (!token || typeof token !== 'string') return true;
  const parts = token.split('.');
  if (parts.length < 2) return false;
  try {
    const json = decodeBase64Url(parts[1]);
    const payload = JSON.parse(json);
    if (typeof payload?.exp === 'number') {
      return payload.exp * 1000 <= Date.now() + 5000;
    }
    return false;
  } catch {
    return false;
  }
}

let unauthorizedHandler = null;
let handlingUnauthorized = false;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      const reqUrl = String(error.config?.url || '');
      const isAuthReq = /auth\/login/i.test(reqUrl);
      const isOptionalPerm = /roles\/my-permissions/i.test(reqUrl);
      if (!isAuthReq && !isOptionalPerm && unauthorizedHandler && !handlingUnauthorized) {
        handlingUnauthorized = true;
        try {
          await unauthorizedHandler();
        } finally {
          setTimeout(() => {
            handlingUnauthorized = false;
          }, 1500);
        }
      }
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
  if (value.includes('WARDEN')) return 'WARDEN';

  if (value.includes('ACCOUNTANT') || value.includes('ACCOUNTING') || value.includes('ACCOUNTS')) return 'ACCOUNTANT';

  if (
    value === 'CANTEEN_MANAGER' ||
    value === 'CANTEENMANAGER' ||
    value.includes('CANTEEN_MANAGER') ||
    value === 'CANTEEN_ADMIN' ||
    value === 'CANTEENADMIN' ||
    value.includes('CANTEEN_ADMIN')
  ) {
    return 'CANTEEN_MANAGER';
  }
  if (value.includes('CASHIER')) {
    return 'CASHIER';
  }
  const compact = value.replace(/_/g, '');
  if (
    value.includes('CANTEEN_STAFF') ||
    compact.includes('CANTEENSTAFF') ||
    value.includes('KITCHEN') ||
    value.includes('CHEF') ||
    value === 'COOK' ||
    value.includes('CANTEEN_COOK')
  ) {
    return 'CANTEEN_STAFF';
  }
  if (value.includes('INVENTORY') || value === 'STORE_MANAGER' || value === 'STOREKEEPER') {
    return 'INVENTORY';
  }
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
  if (value === 'SUPER_ADMIN' || compact === 'SUPERADMIN' || value.includes('SUPER_ADMIN')) {
    return 'SUPER_ADMIN';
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

    if (!API_BASE_URL) {
      throw new Error('API base URL is missing. Please configure EXPO_PUBLIC_API_BASE_URL in .env.');
    }

    try {
      const response = await apiClient.post('Auth/login', {
        emailOrMobile: cleanIdentifier,
        password,
      });
      const payload = response.data || {};
      if (typeof payload === 'string' && /^\s*(<!doctype html|<html)/i.test(payload)) {
        throw new Error('Backend tunnel returned HTML instead of JSON. Please check ngrok / backend server.');
      }
      const token =
        payload.accessToken ||
        payload.AccessToken ||
        payload.token ||
        payload.Token ||
        payload.data?.accessToken;

      const rawUser = payload.user || payload.User || payload.data?.user || {};
      const roleTokens = [
        rawUser.roleType,
        rawUser.RoleType,
        rawUser.roleName,
        rawUser.RoleName,
        rawUser.designation,
        rawUser.Designation,
        rawUser.designationName,
        rawUser.portalRole,
        rawUser.staffType,
        rawUser.userRole,
        rawUser.role,
        rawUser.Role,
        payload.roleType,
        payload.role,
        payload.Role,
        ...(Array.isArray(rawUser.roles) ? rawUser.roles.map((r) => (typeof r === 'string' ? r : r?.code || r?.name || r?.role || r?.roleName)) : []),
        ...(Array.isArray(rawUser.roleCodes) ? rawUser.roleCodes : []),
        ...(Array.isArray(payload.roles) ? payload.roles.map((r) => (typeof r === 'string' ? r : r?.code || r?.name || r?.role || r?.roleName)) : []),
      ].filter((v) => typeof v === 'string' && v.trim());

      const backendRoleCandidate =
        rawUser.role ||
        rawUser.Role ||
        rawUser.roleName ||
        rawUser.RoleName ||
        rawUser.roleType ||
        rawUser.RoleType ||
        rawUser.designation ||
        rawUser.Designation ||
        rawUser.designationName ||
        rawUser.DesignationName ||
        rawUser.userRole ||
        rawUser.staffType ||
        rawUser.portalRole ||
        (Array.isArray(rawUser.roles) ? rawUser.roles[0] : '') ||
        payload.role ||
        payload.Role ||
        (Array.isArray(payload.roles) ? payload.roles[0] : '') ||
        selectedRole;

      const specificRoleMatch =
        roleTokens.find((tok) => normalizeUserRole(tok, selectedRole) === 'SUPER_ADMIN') ||
        roleTokens.find((tok) => normalizeUserRole(tok, selectedRole) === 'CANTEEN_MANAGER') ||
        roleTokens.find((tok) => normalizeUserRole(tok, selectedRole) === 'CASHIER') ||
        roleTokens.find((tok) => normalizeUserRole(tok, selectedRole) === 'CANTEEN_STAFF') ||
        roleTokens.find((tok) => normalizeUserRole(tok, selectedRole) === 'ADMIN') ||
        roleTokens.find((tok) => normalizeUserRole(tok, selectedRole) !== 'STUDENT');

      let resolvedRole = specificRoleMatch
        ? normalizeUserRole(specificRoleMatch, selectedRole)
        : normalizeUserRole(backendRoleCandidate, selectedRole);

      const deptLower = String(
        rawUser.department || rawUser.Department || rawUser.departmentName || ''
      )
        .trim()
        .toLowerCase();
      if (
        (resolvedRole === 'FACULTY' || resolvedRole === 'STUDENT') &&
        (deptLower === 'canteen' || deptLower === 'kitchen' || deptLower.includes('canteen'))
      ) {
        resolvedRole = 'CANTEEN_STAFF';
      }

      if (!token) {
        throw new Error(payload.message || payload.Message || 'No access token returned');
      }

      return {
        success: true,
        token,
        user: {
          ...rawUser,
          id: rawUser.id || payload.userId || payload.UserId || cleanIdentifier,
          studentId:
            rawUser.studentId ?? rawUser.StudentId ??
            payload.studentId ?? payload.StudentId ??
            payload.data?.studentId ?? payload.data?.StudentId ?? null,
          identifier:
            rawUser.employeeId || payload.employeeId || payload.EmployeeId || cleanIdentifier,
          name:
            rawUser.name || rawUser.fullName || rawUser.FullName ||
            payload.name || payload.Name || cleanIdentifier,
          email: rawUser.email || payload.email || payload.Email || cleanIdentifier,
          campusId: rawUser.campusId ?? payload.campusId ?? rawUser.CampusId ?? payload.CampusId,
          campusName: rawUser.campusName ?? payload.campusName ?? rawUser.CampusName,
          collegeId: rawUser.collegeId ?? payload.collegeId ?? rawUser.CollegeId ?? payload.CollegeId,
          boardId: rawUser.boardId ?? payload.boardId ?? rawUser.BoardId,
          academicYearId: rawUser.academicYearId ?? payload.academicYearId ?? rawUser.AcademicYearId,
          academicYear: rawUser.academicYear ?? payload.academicYear,
          staffId: rawUser.staffId ?? payload.staffId ?? rawUser.StaffId,
          driverId: rawUser.driverId ?? payload.driverId ?? rawUser.DriverId,
          role: resolvedRole,
          rawRole: rawUser.role || payload.role || payload.Role || selectedRole,
        },
      };
    } catch (error) {
      if (!error.response) {
        throw new Error(
          error.message && error.message.includes('EXPO_PUBLIC_API_BASE_URL')
            ? error.message
            : `Unable to reach CMS backend (${API_BASE_URL}). Please verify backend server & .env URL.`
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
  getSelfProfile: async () => {
    const response = await apiClient.get('v1/students/me');
    return response.data;
  },
  updateSelfProfile: async (updatedData) => {
    const response = await apiClient.put('v1/students/me/profile', updatedData);
    return response.data;
  },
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

const syllabusRead = (row, ...keys) => keys.map((key) => row?.[key]).find((value) => value !== undefined && value !== null && value !== '');
const syllabusPayload = (value) => {
  let payload = value;
  for (let index = 0; index < 5 && payload && !Array.isArray(payload); index += 1) {
    if (payload.success === false || payload.Success === false) {
      throw new Error(payload.message || payload.Message || 'Unable to load syllabus data.');
    }
    const nested = syllabusRead(payload, 'data', 'Data', 'result', 'Result', 'payload', 'Payload');
    if (nested === undefined) break;
    payload = nested;
  }
  return payload;
};
const syllabusRows = (value) => {
  const payload = syllabusPayload(value);
  if (Array.isArray(payload)) return payload;
  for (const key of ['items', 'Items', 'records', 'Records', 'results', 'Results', '$values']) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  return null;
};
const syllabusPageCount = (value) => {
  const payload = syllabusPayload(value);
  const count = Number(syllabusRead(payload, 'totalPages', 'TotalPages'));
  return Number.isInteger(count) && count > 0 ? count : 1;
};
const syllabusMatchesScope = (row, scope) => Object.entries(scope).every(([key, expected]) => {
  const actual = syllabusRead(row, key, key[0].toUpperCase() + key.slice(1));
  return actual != null && Number.isFinite(Number(actual)) && Number(actual) === Number(expected);
});

// Read-only student syllabus APIs. These use the authenticated mobile API client
// and the same academic scope that is assigned to the signed-in student.
export const syllabusApi = {
  async listPublished(scope) {
    const records = new Map();
    let candidateCount = 0;
    let pageNumber = 1;
    let totalPages = 1;
    do {
      const response = await apiClient.get('v1/syllabus', {
        params: { ...scope, status: 'Published', pageNumber, pageSize: 100 },
      });
      const rows = syllabusRows(response.data);
      if (!rows) throw new Error('The server returned an invalid syllabus list.');
      candidateCount += rows.length;
      rows.filter((row) => syllabusMatchesScope(row, scope)
        && String(syllabusRead(row, 'status', 'Status') || '').trim().toLowerCase() === 'published')
        .forEach((row) => {
          const id = syllabusRead(row, 'syllabusId', 'SyllabusId');
          if (id != null) records.set(String(id), row);
        });
      totalPages = syllabusPageCount(response.data);
      pageNumber += 1;
      if (pageNumber > 101) throw new Error('Could not load all published syllabi. Please refresh and try again.');
    } while (pageNumber <= totalPages);
    if (candidateCount > 0 && records.size === 0) {
      throw new Error(`The syllabus API returned ${candidateCount} record(s), but none matched this student's academic placement and Published status. Refresh the student profile or ask the college office to verify the syllabus context and status.`);
    }
    return [...records.values()];
  },
  async listProgress(scope, sectionId) {
    const records = new Map();
    const progressScope = {
      campusId: scope.campusId,
      academicLevelId: scope.academicLevelId,
      groupId: scope.groupId,
      programId: scope.programId,
    };
    let pageNumber = 1;
    let totalPages = 1;
    do {
      const response = await apiClient.get('v1/syllabus/progress', {
        params: { ...scope, sectionId, pageNumber, pageSize: 100 },
      });
      const rows = syllabusRows(response.data);
      if (!rows) throw new Error('The server returned an invalid syllabus progress list.');
      rows.filter((row) => syllabusMatchesScope(row, progressScope)
        && String(syllabusRead(row, 'sectionId', 'SectionId')) === String(sectionId))
        .forEach((row) => {
          const id = syllabusRead(row, 'teachingPlanId', 'TeachingPlanId');
          if (id != null) records.set(String(id), row);
        });
      totalPages = syllabusPageCount(response.data);
      pageNumber += 1;
      if (pageNumber > 101) throw new Error('Could not load all syllabus progress. Please refresh and try again.');
    } while (pageNumber <= totalPages);
    return [...records.values()];
  },
  async details(id) {
    const response = await apiClient.get(`v1/syllabus/${encodeURIComponent(id)}`);
    return syllabusPayload(response.data);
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
