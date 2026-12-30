import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi } from '@/api/endpoints'
import type { User, AuthResponse } from '@/types'
import type { AxiosResponse } from 'axios'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const accessToken = ref<string | null>(localStorage.getItem('access_token'))
  const refreshToken = ref<string | null>(localStorage.getItem('refresh_token'))
  const loading = ref(false)
  const error = ref<string | null>(null)
  const ignoredUsers = ref<string[]>(JSON.parse(localStorage.getItem('ignored_users') || '[]'))

  function setIgnoredUsers(ids: string[]) {
    ignoredUsers.value = ids
    localStorage.setItem('ignored_users', JSON.stringify(ids))
  }

  const isAuthenticated = computed(() => !!accessToken.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isModerator = computed(() => user.value?.role === 'moderator' || user.value?.role === 'admin')

  function setTokens(auth: AuthResponse) {
    accessToken.value = auth.access_token
    refreshToken.value = auth.refresh_token
    user.value = auth.user
    localStorage.setItem('access_token', auth.access_token)
    localStorage.setItem('refresh_token', auth.refresh_token)
  }

  function clearTokens() {
    accessToken.value = null
    refreshToken.value = null
    user.value = null
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }

  async function register(data: { email: string; username: string; password: string; display_name?: string }) {
    loading.value = true
    error.value = null
    try {
      const response = await authApi.register(data)
      setTokens(response.data)
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Registration failed'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function login(data: { email: string; password: string; remember_me?: boolean }) {
    loading.value = true
    error.value = null
    try {
      const response = await authApi.login(data)
      setTokens(response.data)
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Login failed'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function logout() {
    clearTokens()
  }

  async function refreshAccessToken() {
    if (!refreshToken.value) throw new Error('No refresh token')
    try {
      const response = await authApi.refresh(refreshToken.value)
      setTokens(response.data)
      return response.data.access_token
    } catch (err) {
      clearTokens()
      throw err
    }
  }

  async function fetchProfile() {
    if (!accessToken.value) return
    try {
      const response = await authApi.me()
      user.value = response.data
    } catch (err) {
      clearTokens()
      throw err
    }
  }

  async function updateProfile(data: { display_name?: string; bio?: string; avatar_url?: string }) {
    loading.value = true
    error.value = null
    try {
      const response = await authApi.updateProfile(data)
      user.value = response.data
      return response.data
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Update failed'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function changePassword(data: { current_password: string; new_password: string }) {
    loading.value = true
    error.value = null
    try {
      await authApi.changePassword(data)
    } catch (err: any) {
      error.value = err.response?.data?.error || 'Password change failed'
      throw err
    } finally {
      loading.value = false
    }
  }

  // Initialize auth state on app load
  async function initAuth() {
    if (accessToken.value && !user.value) {
      await fetchProfile()
    }
  }

  return {
    user,
    accessToken,
    refreshToken,
    loading,
    error,
    isAuthenticated,
    isAdmin,
    isModerator,
    register,
    login,
    logout,
    refreshAccessToken,
    fetchProfile,
    updateProfile,
    changePassword,
    initAuth,
    setTokens,
    clearTokens,
    ignoredUsers,
    setIgnoredUsers,
  }
})