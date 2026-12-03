import api from './client'
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
  Category,
  CategoryWithStats,
  Thread,
  ThreadWithDetails,
  PostWithAuthor,
  PaginatedResponse,
  CreateThreadRequest,
  CreatePostRequest,
  UpdateThreadRequest,
  UpdatePostRequest,
  UpdateProfileRequest,
  ChangePasswordRequest,
  ThreadListParams,
  SearchThreadsParams,
  SearchResult,
  AdminUser,
  AdminUserListParams,
  UpdateUserRequest,
  Report,
  ReportWithContext,
  ReportListParams,
  CreateReportRequest,
  ResolveReportRequest,
  GamificationProfile,
} from '@/types'

// Auth endpoints
export const authApi = {
  register: (data: RegisterRequest) =>
    api.post<AuthResponse>('/auth/register', data),

  login: (data: LoginRequest) =>
    api.post<AuthResponse>('/auth/login', data),

  refresh: (refreshToken: string) =>
    api.post<AuthResponse>('/auth/refresh', { refresh_token: refreshToken }),

  me: () =>
    api.get<User>('/auth/me'),

  updateProfile: (data: UpdateProfileRequest) =>
    api.put<User>('/auth/me', data),

  changePassword: (data: ChangePasswordRequest) =>
    api.put('/auth/password', data),
}

// Category endpoints
export const categoryApi = {
  list: (params?: { with_stats?: boolean; include_inactive?: boolean }) =>
    api.get<Category[] | CategoryWithStats[]>('/categories', { params }),

  get: (id: string) =>
    api.get<Category>(`/categories/${id}`),

  create: (data: { name: string; slug: string; description?: string; icon?: string; color?: string; sort_order?: number }) =>
    api.post<Category>('/categories', data),

  update: (id: string, data: { name?: string; description?: string; icon?: string; color?: string; sort_order?: number; is_active?: boolean }) =>
    api.put<Category>(`/categories/${id}`, data),

  delete: (id: string) =>
    api.delete(`/categories/${id}`),
}

// Thread endpoints
export const threadApi = {
  list: (params?: ThreadListParams) =>
    api.get<PaginatedResponse<ThreadWithDetails>>('/threads', { params }),

  create: (data: CreateThreadRequest) =>
    api.post<ThreadWithDetails>('/threads', data),

  get: (id: string) =>
    api.get<ThreadWithDetails>(`/threads/${id}`),

  getBySlug: (categorySlug: string, threadSlug: string) =>
    api.get<ThreadWithDetails>(`/threads/by-slug/${categorySlug}/${threadSlug}`),

  update: (id: string, data: UpdateThreadRequest) =>
    api.put<ThreadWithDetails>(`/threads/${id}`, data),

  delete: (id: string) =>
    api.delete(`/threads/${id}`),
}

// Post endpoints
export const postApi = {
  list: (threadId: string, params?: { page?: number; per_page?: number }) =>
    api.get<PaginatedResponse<PostWithAuthor>>(`/threads/${threadId}/posts`, { params }),

  create: (threadId: string, data: CreatePostRequest) =>
    api.post<PostWithAuthor>(`/threads/${threadId}/posts`, data),

  update: (id: string, data: UpdatePostRequest) =>
    api.put<PostWithAuthor>(`/posts/${id}`, data),

  markSolution: (id: string) =>
    api.post<PostWithAuthor>(`/posts/${id}/solution`),

  unmarkSolution: (id: string) =>
    api.delete<PostWithAuthor>(`/posts/${id}/solution`),

  delete: (id: string) =>
    api.delete(`/posts/${id}`),
}

// Search endpoints
export const searchApi = {
  search: (params: SearchThreadsParams) =>
    api.get<SearchResult>('/search', { params }),
}

// Admin endpoints
export const userApi = {
  list: (params?: AdminUserListParams) =>
    api.get<PaginatedResponse<AdminUser>>('/users', { params }),

  update: (id: string, data: UpdateUserRequest) =>
    api.put<AdminUser>(`/users/${id}`, data),

  getGamificationProfile: (id: string) =>
    api.get<GamificationProfile>(`/users/${id}/gamification`),
}

// Report endpoints
export const reportApi = {
  create: (data: CreateReportRequest) =>
    api.post<Report>('/reports', data),

  list: (params?: ReportListParams) =>
    api.get<PaginatedResponse<ReportWithContext>>('/reports', { params }),

  resolve: (id: string, data: ResolveReportRequest = {}) =>
    api.put<ReportWithContext>(`/reports/${id}/resolve`, data),
}