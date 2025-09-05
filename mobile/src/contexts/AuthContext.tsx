import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { User, LoginForm, SignupForm } from '../types/index';

// Use your computer's IP address instead of localhost for mobile
const API_BASE_URL = 'http://192.168.1.157:3001';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (credentials: LoginForm) => Promise<void>;
  signup: (credentials: SignupForm) => Promise<void>;
  logout: () => void;
  updateUser: (userData: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Safe version that doesn't throw errors
export const useAuthSafe = () => {
  const context = useContext(AuthContext);
  return context || {
    user: null,
    token: null,
    login: async () => {},
    signup: async () => {},
    logout: async () => {},
    updateUser: () => {},
    loading: true
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Configure axios defaults
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Check for existing token on mount
  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const savedToken = await AsyncStorage.getItem('programhub_token');
      if (savedToken) {
        setToken(savedToken);
        // Verify token and get user data
        await verifyToken(savedToken);
      }
    } catch (error) {
      console.error('Failed to check auth state:', error);
    } finally {
      setLoading(false);
    }
  };

  const verifyToken = async (tokenToVerify: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/auth/profile`, {
        headers: { Authorization: `Bearer ${tokenToVerify}` }
      });
      setUser(response.data);
      setToken(tokenToVerify);
    } catch (error) {
      console.error('Token verification failed:', error);
      await AsyncStorage.removeItem('programhub_token');
      setToken(null);
      setUser(null);
    }
  };

  const login = async (credentials: LoginForm) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, credentials);
      
      const { user: userData, token: newToken } = response.data;
      
      setUser(userData);
      setToken(newToken);
      await AsyncStorage.setItem('programhub_token', newToken);
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    } catch (error: any) {
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('Login failed');
    }
  };

  const signup = async (credentials: SignupForm) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/signup`, credentials);
      
      const { user: userData, token: newToken } = response.data;
      
      setUser(userData);
      setToken(newToken);
      await AsyncStorage.setItem('programhub_token', newToken);
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
    } catch (error: any) {
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('Signup failed');
    }
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    await AsyncStorage.removeItem('programhub_token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const updateUser = (userData: User) => {
    setUser(userData);
  };

  const value: AuthContextType = {
    user,
    token,
    loading,
    login,
    signup,
    logout,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
