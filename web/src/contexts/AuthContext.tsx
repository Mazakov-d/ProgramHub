'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'
import { API_BASE_URL } from '../config'

interface User {
  id: string
  email: string
  name: string
  bio?: string
  avatarUrl?: string
  createdAt: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  signup: (email: string, password: string, name: string, bio?: string) => Promise<void>
  logout: () => void
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Configure axios defaults
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

  // Check for existing token on mount
  useEffect(() => {
    const savedToken = localStorage.getItem('programhub_token')
    if (savedToken) {
      setToken(savedToken)
      // Verify token and get user data
      verifyToken(savedToken)
    } else {
      setLoading(false)
    }
  }, [])

  const verifyToken = async (tokenToVerify: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/auth/profile`, {
        headers: { Authorization: `Bearer ${tokenToVerify}` }
      })
      setUser(response.data)
      setToken(tokenToVerify)
    } catch (error: any) {
      console.error('Token verification failed:', error)
      // Clear invalid token
      localStorage.removeItem('programhub_token')
      setToken(null)
      setUser(null)
      
      // Don't show error for expired tokens, just clear them silently
      if (error.response?.status !== 401 && error.response?.status !== 403) {
        console.error('Unexpected token verification error:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        email,
        password
      })
      
      const { user: userData, token: newToken } = response.data
      
      setUser(userData)
      setToken(newToken)
      localStorage.setItem('programhub_token', newToken)
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    } catch (error: any) {
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error)
      }
      throw new Error('Login failed')
    }
  }

  const signup = async (email: string, password: string, name: string, bio?: string) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/signup`, {
        email,
        password,
        name,
        bio
      })
      
      const { user: userData, token: newToken } = response.data
      
      setUser(userData)
      setToken(newToken)
      localStorage.setItem('programhub_token', newToken)
      
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
    } catch (error: any) {
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error)
      }
      throw new Error('Signup failed')
    }
  }

  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('programhub_token')
    delete axios.defaults.headers.common['Authorization']
  }

  const value: AuthContextType = {
    user,
    token,
    login,
    signup,
    logout,
    loading
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
