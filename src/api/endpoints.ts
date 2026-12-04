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
  ReactionType,
  ReactionResponse,
  AddReactionRequest,
  Notification,
  NotificationResponse,
  NotificationsSummaryResponse,
  MarkNotificationsReadRequest,
  NotificationListParams,
  NotificationType,
  ThreadWatch,
  UserWatch,
  WatchStatusResponse,
  ThreadPrefix,
  Poll,
  PollOption,
  ModerationLog,
  ModerationLogWithContext,
  ModerationLogListParams,
  UserNote,
  UserNoteWithContext,
  CreateUserNoteRequest,
  UpdateUserNoteRequest,
  BanUserRequest,
  UnbanUserRequest,
  ModerationStats,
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
    api.get<PaginatedResponse<ThreadWithDetails>>('/threads', { params }).then(r => r.data),

  create: (data: CreateThreadRequest) =>
    api.post<ThreadWithDetails>('/threads', data).then(r => r.data),

  get: (id: string) =>
    api.get<ThreadWithDetails>(`/threads/${id}`).then(r => r.data),

  getBySlug: (categorySlug: string, threadSlug: string) =>
    api.get<ThreadWithDetails>(`/threads/by-slug/${categorySlug}/${threadSlug}`).then(r => r.data),

  update: (id: string, data: UpdateThreadRequest) =>
    api.put<ThreadWithDetails>(`/threads/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/threads/${id}`).then(r => r.data),

  votePoll: (threadId: string, optionId: string) =>
    api.post(`/threads/${threadId}/poll/vote`, { option_id: optionId }).then(r => r.data),
}

// Post endpoints
export const postApi = {
  list: (threadId: string, params?: { page?: number; per_page?: number }) =>
    api.get<PaginatedResponse<PostWithAuthor>>(`/threads/${threadId}/posts`, { params }).then(r => r.data),

  create: (threadId: string, data: CreatePostRequest) =>
    api.post<PostWithAuthor>(`/threads/${threadId}/posts`, data).then(r => r.data),

  update: (id: string, data: UpdatePostRequest) =>
    api.put<PostWithAuthor>(`/posts/${id}`, data).then(r => r.data),

  markSolution: (id: string) =>
    api.post<PostWithAuthor>(`/posts/${id}/solution`).then(r => r.data),

  unmarkSolution: (id: string) =>
    api.delete<PostWithAuthor>(`/posts/${id}/solution`).then(r => r.data),

  delete: (id: string) =>
    api.delete(`/posts/${id}`).then(r => r.data),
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

// Reaction endpoints
export const reactionApi = {
  addPostReaction: (postId: string, data: AddReactionRequest) =>
    api.post<ReactionResponse>(`/reactions/posts/${postId}/reactions`, data),

  addThreadReaction: (threadId: string, data: AddReactionRequest) =>
    api.post<ReactionResponse>(`/reactions/threads/${threadId}/reactions`, data),
}

// Notification endpoints
export const notificationApi = {
  list: (params?: NotificationListParams) =>
    api.get<PaginatedResponse<NotificationResponse>>('/notifications', { params }),

  getSummary: () =>
    api.get<NotificationsSummaryResponse>('/notifications/summary'),

  markAsRead: (id: string) =>
    api.put(`/notifications/${id}/read`),

  markMultipleAsRead: (data: MarkNotificationsReadRequest) =>
    api.put('/notifications/read', data),
}

// Watch endpoints
export const watchApi = {
  watchThread: (threadId: string) =>
    api.post<ThreadWatch>(`/watches/threads/${threadId}/watch`),

  unwatchThread: (threadId: string) =>
    api.delete(`/watches/threads/${threadId}/watch`),

  getThreadWatchStatus: (threadId: string) =>
    api.get<WatchStatusResponse>(`/watches/threads/${threadId}/watch`),

  watchUser: (userId: string) =>
    api.post<UserWatch>(`/watches/users/${userId}/watch`),

  unwatchUser: (userId: string) =>
    api.delete(`/watches/users/${userId}/watch`),
}

// Thread prefix endpoints
export const threadPrefixApi = {
  listByCategory: (categoryId: string) =>
    api.get<ThreadPrefix[]>(`/categories/${categoryId}/prefixes`),

  create: (data: { name: string; slug: string; color?: string; is_required?: boolean; sort_order?: number }) =>
    api.post<ThreadPrefix>('/thread-prefixes', data),

  update: (id: string, data: { name?: string; slug?: string; color?: string; is_required?: boolean; sort_order?: number }) =>
    api.put<ThreadPrefix>(`/thread-prefixes/${id}`, data),

  delete: (id: string) =>
    api.delete(`/thread-prefixes/${id}`),
}

// Moderation endpoints (Phase 7)
export const moderationApi = {
  banUser: (userId: string, data: BanUserRequest) =>
    api.post<AdminUser>(`/api/users/${userId}/ban`, data),

  unbanUser: (userId: string, data?: UnbanUserRequest) =>
    api.post<AdminUser>(`/api/users/${userId}/unban`, data || {}),

  getModerationLogs: (params?: ModerationLogListParams) =>
    api.get<PaginatedResponse<ModerationLogWithContext>>('/api/admin/moderation-logs', { params }),

  getModerationStats: () =>
    api.get<ModerationStats>('/api/admin/moderation-stats'),

  createUserNote: (userId: string, data: CreateUserNoteRequest) =>
    api.post<UserNoteWithContext>(`/api/admin/users/${userId}/notes`, data),

  getUserNotes: (userId: string) =>
    api.get<UserNoteWithContext[]>(`/api/admin/users/${userId}/notes`),

  updateUserNote: (noteId: string, data: UpdateUserNoteRequest) =>
    api.put<UserNoteWithContext>(`/api/admin/user-notes/${noteId}`, data),

  deleteUserNote: (noteId: string) =>
    api.delete(`/api/admin/user-notes/${noteId}`),
}