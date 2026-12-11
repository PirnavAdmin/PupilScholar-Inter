import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@pupilscholar_jwt_token';
const USER_KEY = '@pupilscholar_user_data';
const SAVED_CREDENTIALS_KEY = '@pupilscholar_saved_credentials';

let memToken;
let memUser;

export const storage = {
  // Save JWT Token
  saveToken: async (token) => {
    memToken = token || null;
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (e) {
      console.error('Failed to save auth token:', e);
    }
  },

  // Retrieve JWT Token (cached in memory for fast API requests)
  getToken: async () => {
    if (memToken !== undefined) return memToken;
    try {
      const val = await AsyncStorage.getItem(TOKEN_KEY);
      memToken = val || null;
      return memToken;
    } catch (e) {
      console.error('Failed to read auth token:', e);
      return null;
    }
  },

  // Remove JWT Token
  removeToken: async () => {
    memToken = null;
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (e) {
      console.error('Failed to remove auth token:', e);
    }
  },

  // Save User Profile Object
  saveUser: async (user) => {
    memUser = user || null;
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save user data:', e);
    }
  },

  // Retrieve User Profile Object (cached in memory for fast API requests)
  getUser: async () => {
    if (memUser !== undefined) return memUser;
    try {
      const data = await AsyncStorage.getItem(USER_KEY);
      memUser = data ? JSON.parse(data) : null;
      return memUser;
    } catch (e) {
      console.error('Failed to read user data:', e);
      return null;
    }
  },

  // Clear All Stored Auth Session (preserves saved login credentials if user chose Save)
  clearSession: async () => {
    memToken = null;
    memUser = null;
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    } catch (e) {
      console.error('Failed to clear session:', e);
    }
  },

  // Save Login Credentials Locally for Auto-Fill
  saveSavedCredentials: async ({ identifier, password }) => {
    try {
      await AsyncStorage.setItem(
        SAVED_CREDENTIALS_KEY,
        JSON.stringify({ identifier: String(identifier || ''), password: String(password || '') })
      );
    } catch (e) {
      console.error('Failed to save login credentials:', e);
    }
  },

  // Retrieve Saved Login Credentials
  getSavedCredentials: async () => {
    try {
      const raw = await AsyncStorage.getItem(SAVED_CREDENTIALS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.identifier && parsed.password) return parsed;
      return null;
    } catch (e) {
      console.error('Failed to read saved credentials:', e);
      return null;
    }
  },

  // Remove Saved Login Credentials
  clearSavedCredentials: async () => {
    try {
      await AsyncStorage.removeItem(SAVED_CREDENTIALS_KEY);
    } catch (e) {
      console.error('Failed to clear saved credentials:', e);
    }
  },
};
