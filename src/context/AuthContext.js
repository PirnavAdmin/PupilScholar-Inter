import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { storage } from '../services/storage';
import {
  authApi,
  normalizeUserRole,
  studentApi,
  isJwtExpired,
  setUnauthorizedHandler,
} from '../services/api';

const AuthContext = createContext({
  user: null,
  token: null,
  isLoading: true,
  studentProfile: null,
  studentProfileLoading: false,
  studentProfileError: null,
  refreshStudentProfile: async () => {},
  login: async () => {},
  completeLogin: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [studentProfile, setStudentProfile] = useState(null);
  const [studentProfileLoading, setStudentProfileLoading] = useState(false);
  const [studentProfileError, setStudentProfileError] = useState(null);
  const studentProfileRequestId = useRef(0);

  const studentId = user?.studentId ?? user?.StudentId;
  const refreshStudentProfile = useCallback(async () => {
    if (user?.role !== 'STUDENT' || !studentId || !Number.isFinite(Number(studentId))) {
      setStudentProfile(null);
      setStudentProfileError(user?.role === 'STUDENT' ? 'Student ID is missing from the login response.' : null);
      return null;
    }
    const requestId = ++studentProfileRequestId.current;
    setStudentProfile(null);
    setStudentProfileLoading(true);
    setStudentProfileError(null);
    try {
      const response = await studentApi.getSelfProfile();
      const raw = response?.data ?? response?.Data ?? response?.profile ?? response?.Profile ?? response;
      if (!raw || typeof raw !== 'object') throw new Error('Student profile response was empty.');
      const read = (...keys) => keys.map((key) => raw[key]).find((value) => value !== null && value !== undefined && String(value).trim() !== '');
      const profile = {
        ...raw,
        studentId: read('studentId', 'StudentId') ?? Number(studentId),
        nationality: read('nationality', 'Nationality') || '',
        religion: read('religion', 'Religion') || '',
        campusName: read('campusName', 'CampusName') || '',
        boardName: read('boardName', 'BoardName') || '',
        academicYearName: read('academicYearName', 'AcademicYearName') || '',
        admissionDate: read('admissionDate', 'AdmissionDate') || '',
        isActive: read('isActive', 'IsActive'),
        studentName: read('studentName', 'StudentName', 'fullName', 'FullName') || '',
        admissionNo: read('admissionNo', 'AdmissionNo') || '',
        rollNo: read('rollNo', 'RollNo') || '',
        photo: read('photo', 'Photo') || '',
        gender: read('gender', 'Gender') || '',
        dateOfBirth: read('dateOfBirth', 'DateOfBirth') || '',
        bloodGroup: read('bloodGroup', 'BloodGroup') || '',
        email: read('email', 'Email') || '',
        mobileNumber: read('mobileNumber', 'MobileNumber') || '',
        address: read('address', 'Address') || '',
        city: read('city', 'City') || '',
        district: read('district', 'District') || '',
        state: read('state', 'State') || '',
        pincode: read('pincode', 'Pincode') || '',
        fatherName: read('fatherName', 'FatherName') || '',
        fatherMobile: read('fatherMobile', 'FatherMobile') || '',
        motherName: read('motherName', 'MotherName') || '',
        motherMobile: read('motherMobile', 'MotherMobile') || '',
        guardianName: read('guardianName', 'GuardianName') || '',
        guardianMobile: read('guardianMobile', 'GuardianMobile') || '',
        parentGuardianEmail: read('parentGuardianEmail', 'ParentGuardianEmail') || '',
        academicLevelName: read('academicLevelName', 'AcademicLevelName') || '',
        groupName: read('groupName', 'GroupName') || '',
        programName: read('programName', 'ProgramName') || '',
        sectionName: read('sectionName', 'SectionName') || '',
        medium: read('medium', 'Medium') || '',
        secondLanguage: read('secondLanguage', 'SecondLanguage') || '',
        status: read('status', 'Status') || '',
        busRoute: read('busRoute', 'BusRoute') || '',
        hostelBlock: read('hostelBlock', 'HostelBlock') || '',
        hostelRoom: read('hostelRoom', 'HostelRoom') || '',
        hallTicketNumber: read('hallTicketNumber', 'HallTicketNumber') || '',
      };
      if (requestId === studentProfileRequestId.current) setStudentProfile(profile);
      return profile;
    } catch (error) {
      if (requestId === studentProfileRequestId.current) setStudentProfileError(error?.response?.data?.message || error?.response?.data?.Message || error.message || 'Unable to load student profile.');
      return null;
    } finally {
      if (requestId === studentProfileRequestId.current) setStudentProfileLoading(false);
    }
  }, [user?.role, studentId]);

  useEffect(() => {
    studentProfileRequestId.current += 1;
    setStudentProfile(null);
    setStudentProfileError(null);
    if (user?.role === 'STUDENT') refreshStudentProfile();
  }, [user?.role, studentId, refreshStudentProfile]);

  const logout = useCallback(async () => {
    try {
      await storage.clearSession();
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Failed to log out cleanly:', error);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore stored session on startup (drop expired JWT cleanly so LoginScreen auto-fills)
  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const storedToken = await storage.getToken();
        const storedUser = await storage.getUser();
        if (storedToken && storedUser) {
          if (isJwtExpired(storedToken)) {
            await storage.clearSession();
          } else {
            setToken(storedToken);
            setUser({
              ...storedUser,
              role: normalizeUserRole(storedUser.role),
            });
          }
        }
      } catch (e) {
        console.error('Failed to load initial auth state:', e);
      } finally {
        setIsLoading(false);
      }
    }
    loadStoredAuth();
  }, []);

  const completeLogin = async (data, fallbackRole = 'STUDENT') => {
    if (!data || !data.token) {
      throw new Error(data?.message || 'Authentication failed');
    }
    const normalizedUser = {
      ...data.user,
      role: normalizeUserRole(data.user?.role, fallbackRole),
    };
    await storage.saveToken(data.token);
    await storage.saveUser(normalizedUser);
    setToken(data.token);
    setUser(normalizedUser);
    return { ...data, user: normalizedUser };
  };

  const login = async ({ role, identifier, password, deferCommit = false }) => {
    try {
      const data = await authApi.login({ role, identifier, password });
      if (data && data.token) {
        const normalizedUser = {
          ...data.user,
          role: normalizeUserRole(data.user?.role, role),
        };
        const result = { ...data, user: normalizedUser };
        if (deferCommit) {
          return result;
        }
        return await completeLogin(result, role);
      }
      throw new Error(data?.message || 'Authentication failed');
    } catch (error) {
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        completeLogin,
        logout,
        studentProfile,
        studentProfileLoading,
        studentProfileError,
        refreshStudentProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
