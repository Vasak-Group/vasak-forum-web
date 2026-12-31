import api from './client'
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  User,
  OnlineUser,
  Category,
  CategoryWithStats,
  Forum,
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
  PostResponse, ReportListParams,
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
  ResourceCategory,
  ResourceWithDetails,
  ResourceVersion,
  ResourceReview,
  ResourceTag,
  ResourceListParams,
  CreateResourceCategoryRequest,
  UpdateResourceCategoryRequest,
  CreateResourceRequest,
  UpdateResourceRequest,
  ResourceVersionRequest,
  ResourceReviewRequest,
  ResourceTagRequest,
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

// Forum endpoints
export const forumApi = {
  listByCategory: (categoryId: string, params?: { include_inactive?: boolean }) =>
    api.get<Forum[]>(`/categories/${categoryId}/forums`, { params }),

  create: (categoryId: string, data: { name: string; slug: string; description?: string; icon?: string; color?: string; sort_order?: number }) =>
    api.post<Forum>(`/categories/${categoryId}/forums`, data),

  get: (id: string) =>
    api.get<Forum>(`/forums/${id}`),

  update: (id: string, data: { name?: string; description?: string; icon?: string; color?: string; sort_order?: number; is_active?: boolean }) =>
    api.put<Forum>(`/forums/${id}`, data),

  delete: (id: string) =>
    api.delete(`/forums/${id}`),
}

// Thread endpoints
export const threadApi = {
  list: (params?: ThreadListParams): Promise<PaginatedResponse<ThreadWithDetails>> =>
    api.get<PaginatedResponse<ThreadWithDetails>>('/threads', { params }).then(r => r.data),

  create: (data: CreateThreadRequest): Promise<ThreadWithDetails> =>
    api.post<ThreadWithDetails>('/threads', data).then(r => r.data),

  get: (id: string): Promise<ThreadWithDetails> =>
    api.get<ThreadWithDetails>(`/threads/${id}`).then(r => r.data),

  getBySlug: (categorySlug: string, threadSlug: string): Promise<ThreadWithDetails> =>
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

  create: (threadId: string, data: CreatePostRequest): Promise<PostWithAuthor> =>
    api.post<PostWithAuthor>(`/threads/${threadId}/posts`, data).then(r => r.data),

  update: (id: string, data: UpdatePostRequest): Promise<PostWithAuthor> =>
    api.put<PostWithAuthor>(`/posts/${id}`, data).then(r => r.data),

  markSolution: (id: string): Promise<PostWithAuthor> =>
    api.post<PostWithAuthor>(`/posts/${id}/solution`).then(r => r.data),

  unmarkSolution: (id: string): Promise<PostWithAuthor> =>
    api.delete<PostWithAuthor>(`/posts/${id}/solution`).then(r => r.data),

  delete: (id: string): Promise<void> =>
    api.delete(`/posts/${id}`).then(r => r.data),
  markRead: (postId: string) =>
    api.post<PostResponse>(`/posts/${postId}/mark-read`).then(r => r.data),
}

// Search endpoints
export const searchApi = {
  search: (params: SearchThreadsParams) =>
    api.get<SearchResult>('/search', { params }),
}

// Admin endpoints
export const userApi = {
  list: (params?: AdminUserListParams): Promise<PaginatedResponse<AdminUser>> =>
    api.get<PaginatedResponse<AdminUser>>('/users', { params }).then(r => r.data),

  update: (id: string, data: UpdateUserRequest): Promise<AdminUser> =>
    api.put<AdminUser>(`/users/${id}`, data).then(r => r.data),

  getGamificationProfile: (id: string): Promise<GamificationProfile> =>
    api.get<GamificationProfile>(`/users/${id}/gamification`).then(r => r.data),
}

// Presence endpoints (usuarios en línea)
export const presenceApi = {
  // Marca al usuario actual como en línea (heartbeat).
  heartbeat: (): Promise<void> =>
    api.post('/users/me/online').then(() => undefined),

  // Lista de usuarios vistos en los últimos `minutes` minutos.
  listOnline: (minutes = 5): Promise<OnlineUser[]> =>
    api.get<OnlineUser[]>('/users/online', { params: { minutes } }).then(r => r.data),
}

// Report endpoints
export const reportApi = {
  create: (data: CreateReportRequest) =>
    api.post<Report>('/reports', data),

  list: (params?: ReportListParams): Promise<PaginatedResponse<ReportWithContext>> =>
    api.get<PaginatedResponse<ReportWithContext>>('/reports', { params }).then(r => r.data),

  resolve: (id: string, data: ResolveReportRequest = {}): Promise<ReportWithContext> =>
    api.put<ReportWithContext>(`/reports/${id}/resolve`, data).then(r => r.data),
}

// Reaction endpoints
export const reactionApi = {
  addPostReaction: (postId: string, data: AddReactionRequest): Promise<ReactionResponse> =>
    api.post<ReactionResponse>(`/reactions/posts/${postId}/reactions`, data).then(r => r.data),

  addThreadReaction: (threadId: string, data: AddReactionRequest): Promise<ReactionResponse> =>
    api.post<ReactionResponse>(`/reactions/threads/${threadId}/reactions`, data).then(r => r.data),
}

// Notification endpoints
export const notificationApi = {
  list: (params?: NotificationListParams): Promise<PaginatedResponse<NotificationResponse>> =>
    api.get<PaginatedResponse<NotificationResponse>>('/notifications', { params }).then(r => r.data),

  getSummary: (): Promise<NotificationsSummaryResponse> =>
    api.get<NotificationsSummaryResponse>('/notifications/summary').then(r => r.data),

  markAsRead: (id: string): Promise<void> =>
    api.put(`/notifications/${id}/read`).then(r => r.data),

  markMultipleAsRead: (data: MarkNotificationsReadRequest): Promise<void> =>
    api.put('/notifications/read', data).then(r => r.data),
}

// Watch endpoints
export const watchApi = {
  watchThread: (threadId: string): Promise<ThreadWatch> =>
    api.post<ThreadWatch>(`/watches/threads/${threadId}/watch`).then(r => r.data),

  unwatchThread: (threadId: string): Promise<void> =>
    api.delete(`/watches/threads/${threadId}/watch`).then(r => r.data),

  getThreadWatchStatus: (threadId: string): Promise<WatchStatusResponse> =>
    api.get<WatchStatusResponse>(`/watches/threads/${threadId}/watch`).then(r => r.data),

  watchUser: (userId: string): Promise<UserWatch> =>
    api.post<UserWatch>(`/watches/users/${userId}/watch`).then(r => r.data),

  unwatchUser: (userId: string): Promise<void> =>
    api.delete(`/watches/users/${userId}/watch`).then(r => r.data),
}

// Thread prefix endpoints
export const threadPrefixApi = {
  listByCategory: (categoryId: string): Promise<ThreadPrefix[]> =>
    api.get<ThreadPrefix[]>(`/categories/${categoryId}/prefixes`).then(r => r.data),

  create: (data: { name: string; slug: string; color?: string; is_required?: boolean; sort_order?: number }): Promise<ThreadPrefix> =>
    api.post<ThreadPrefix>('/thread-prefixes', data).then(r => r.data),

  update: (id: string, data: { name?: string; slug?: string; color?: string; is_required?: boolean; sort_order?: number }): Promise<ThreadPrefix> =>
    api.put<ThreadPrefix>(`/thread-prefixes/${id}`, data).then(r => r.data),

  delete: (id: string): Promise<void> =>
    api.delete(`/thread-prefixes/${id}`).then(r => r.data),
}

// Moderation endpoints (Phase 7)
export const moderationApi = {
  banUser: (userId: string, data: BanUserRequest): Promise<AdminUser> =>
    api.post<AdminUser>(`/api/users/${userId}/ban`, data).then(r => r.data),

  unbanUser: (userId: string, data?: UnbanUserRequest): Promise<AdminUser> =>
    api.post<AdminUser>(`/api/users/${userId}/unban`, data || {}).then(r => r.data),

  getModerationLogs: (params?: ModerationLogListParams): Promise<PaginatedResponse<ModerationLogWithContext>> =>
    api.get<PaginatedResponse<ModerationLogWithContext>>('/api/admin/moderation-logs', { params }).then(r => r.data),

  
  getModerationQueue: (moderationLogFilters: ModerationLogListParams): Promise<PaginatedResponse<ModerationLogWithContext>> =>
    api.get<PaginatedResponse<ModerationLogWithContext>>('/api/admin/moderation-queue', { params: moderationLogFilters }).then(r => r.data),

  approveModerationPost: (postId: string): Promise<AdminUser> =>
    api.post<AdminUser>(`/api/admin/posts/${postId}/approve`).then(r => r.data),

  denyModerationPost: (postId: string, reason: { reason: string }): Promise<AdminUser> =>
    api.post<AdminUser>(`/api/admin/posts/${postId}/deny`, { reason }).then(r => r.data),

  getModerationStats: (): Promise<ModerationStats> =>
    api.get<ModerationStats>('/api/admin/moderation-stats').then(r => r.data),

  createUserNote: (userId: string, data: CreateUserNoteRequest): Promise<UserNoteWithContext> =>
    api.post<UserNoteWithContext>(`/api/admin/users/${userId}/notes`, data).then(r => r.data),

  getUserNotes: (userId: string): Promise<UserNoteWithContext[]> =>
    api.get<UserNoteWithContext[]>(`/api/admin/users/${userId}/notes`).then(r => r.data),

  updateUserNote: (noteId: string, data: UpdateUserNoteRequest): Promise<UserNoteWithContext> =>
    api.put<UserNoteWithContext>(`/api/admin/user-notes/${noteId}`, data).then(r => r.data),

  deleteUserNote: (noteId: string): Promise<void> =>
    api.delete(`/api/admin/user-notes/${noteId}`).then(r => r.data),
}

// Resource Manager endpoints (XenForo-style)
export const resourceApi = {
  // Categories
  listCategories: (params?: { include_inactive?: boolean }): Promise<ResourceCategory[]> =>
    api.get<ResourceCategory[]>('/resources/categories', { params }).then(r => r.data),

  getCategory: (id: string): Promise<ResourceCategory> =>
    api.get<ResourceCategory>(`/resources/categories/${id}`).then(r => r.data),

  createCategory: (data: CreateResourceCategoryRequest): Promise<ResourceCategory> =>
    api.post<ResourceCategory>('/resources/categories', data).then(r => r.data),

  updateCategory: (id: string, data: UpdateResourceCategoryRequest): Promise<ResourceCategory> =>
    api.put<ResourceCategory>(`/resources/categories/${id}`, data).then(r => r.data),

  deleteCategory: (id: string): Promise<void> =>
    api.delete(`/resources/categories/${id}`).then(r => r.data),

  // Resources
  list: (params?: ResourceListParams): Promise<PaginatedResponse<ResourceWithDetails>> =>
    api.get<PaginatedResponse<ResourceWithDetails>>('/resources', { params }).then(r => r.data),

  get: (id: string): Promise<ResourceWithDetails> =>
    api.get<ResourceWithDetails>(`/resources/${id}`).then(r => r.data),

  getBySlug: (categorySlug: string, resourceSlug: string): Promise<ResourceWithDetails> =>
    api.get<ResourceWithDetails>(`/resources/by-slug/${categorySlug}/${resourceSlug}`).then(r => r.data),

  create: (data: CreateResourceRequest): Promise<ResourceWithDetails> =>
    api.post<ResourceWithDetails>('/resources', data).then(r => r.data),

  update: (id: string, data: UpdateResourceRequest): Promise<ResourceWithDetails> =>
    api.put<ResourceWithDetails>(`/resources/${id}`, data).then(r => r.data),

  delete: (id: string): Promise<void> =>
    api.delete(`/resources/${id}`).then(r => r.data),

  trackDownload: (id: string): Promise<ResourceWithDetails> =>
    api.post<ResourceWithDetails>(`/resources/${id}/download`).then(r => r.data),

  // Versions
  listVersions: (resourceId: string): Promise<ResourceVersion[]> =>
    api.get<ResourceVersion[]>(`/resources/${resourceId}/versions`).then(r => r.data),

  createVersion: (resourceId: string, data: ResourceVersionRequest): Promise<ResourceVersion> =>
    api.post<ResourceVersion>(`/resources/${resourceId}/versions`, data).then(r => r.data),

  updateVersion: (resourceId: string, versionId: string, data: ResourceVersionRequest): Promise<ResourceVersion> =>
    api.put<ResourceVersion>(`/resources/${resourceId}/versions/${versionId}`, data).then(r => r.data),

  deleteVersion: (resourceId: string, versionId: string): Promise<void> =>
    api.delete(`/resources/${resourceId}/versions/${versionId}`).then(r => r.data),

  // Tags
  listTags: (resourceId: string): Promise<ResourceTag[]> =>
    api.get<ResourceTag[]>(`/resources/${resourceId}/tags`).then(r => r.data),

  addTag: (resourceId: string, data: ResourceTagRequest): Promise<ResourceTag> =>
    api.post<ResourceTag>(`/resources/${resourceId}/tags`, data).then(r => r.data),

  removeTag: (resourceId: string, tagId: string): Promise<void> =>
    api.delete(`/resources/${resourceId}/tags/${tagId}`).then(r => r.data),

  // Reviews
  listReviews: (resourceId: string): Promise<ResourceReview[]> =>
    api.get<ResourceReview[]>(`/resources/${resourceId}/reviews`).then(r => r.data),

  addReview: (resourceId: string, data: ResourceReviewRequest): Promise<ResourceReview> =>
    api.post<ResourceReview>(`/resources/${resourceId}/reviews`, data).then(r => r.data),

  updateReview: (resourceId: string, reviewId: string, data: ResourceReviewRequest): Promise<ResourceReview> =>
    api.put<ResourceReview>(`/resources/${resourceId}/reviews/${reviewId}`, data).then(r => r.data),

  deleteReview: (resourceId: string, reviewId: string): Promise<void> =>
    api.delete(`/resources/${resourceId}/reviews/${reviewId}`).then(r => r.data),
}