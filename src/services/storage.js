import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@pupilscholar_jwt_token';
const USER_KEY = '@pupilscholar_user_data';

export const storage = {
  // Save JWT Token
  saveToken: async (token) => {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (e) {
      console.error('Failed to save auth token:', e);
    }
  },

  // Retrieve JWT Token
  getToken: async () => {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (e) {
      console.error('Failed to read auth token:', e);
      return null;
    }
  },

  // Remove JWT Token
  removeToken: async () => {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (e) {
      console.error('Failed to remove auth token:', e);
    }
  },

  // Save User Profile Object
  saveUser: async (user) => {
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save user data:', e);
    }
  },

  // Retrieve User Profile Object
  getUser: async () => {
    try {
      const data = await AsyncStorage.getItem(USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('Failed to read user data:', e);
      return null;
    }
  },

  // Clear All Stored Auth Session
  clearSession: async () => {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    } catch (e) {
      console.error('Failed to clear session:', e);
    }
  },
};
