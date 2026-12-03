export interface User {
  id: string
  email: string
  username: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  role: 'user' | 'moderator' | 'admin'
  is_email_verified: boolean
  created_at: string
}

export interface AuthResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
  user: User
}

export interface LoginRequest {
  email: string
  password: string
  remember_me?: boolean
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
  display_name?: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  icon: string | null
  color: string | null
  sort_order: number
  is_active: boolean
  thread_count: number
  post_count: number
  last_thread: ThreadSummary | null
}

export interface CategoryWithStats extends Category {
  thread_count: number
  post_count: number
  last_thread: ThreadSummary | null
}

export interface ThreadListParams {
  category_id?: string
  page?: number
  per_page?: number
  sort?: string
}

export interface SearchThreadsParams {
  q: string
  category_id?: string
  author_id?: string
  page?: number
  per_page?: number
}

export interface SearchResult {
  threads: PaginatedResponse<ThreadWithDetails>
  users: User[]
  categories: Category[]
}

export interface ThreadSummary {
  id: string
  title: string
  slug: string
  author_username: string
  reply_count: number
  last_activity_at: string
}

export interface Thread {
  id: string
  category_id: string
  author_id: string
  title: string
  slug: string
  content: string
  is_pinned: boolean
  is_locked: boolean
  view_count: number
  reply_count: number
  last_activity_at: string
  created_at: string
  updated_at: string
}

export interface ThreadWithDetails extends Thread {
  category_name: string
  category_slug: string
  author_username: string
  author_display_name: string | null
  author_avatar_url: string | null
}

export interface Post {
  id: string
  thread_id: string
  author_id: string
  content: string
  is_solution: boolean
  created_at: string
  updated_at: string
}

export interface PostWithAuthor extends Post {
  author_username: string
  author_display_name: string | null
  author_avatar_url: string | null
  author_role: 'user' | 'moderator' | 'admin'
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  per_page: number
  total_pages: number
}

export interface CreateThreadRequest {
  title: string
  content: string
  category_id: string
}

export interface CreatePostRequest {
  content: string
}

export interface UpdateThreadRequest {
  title?: string
  content?: string
  is_pinned?: boolean
  is_locked?: boolean
}

export interface UpdatePostRequest {
  content?: string
}

export interface UpdateProfileRequest {
  display_name?: string
  bio?: string
  avatar_url?: string
}

export interface ChangePasswordRequest {
  current_password: string
  new_password: string
}

export interface AdminUser extends User {
  is_active: boolean
  total_xp: number
  current_level: number
  streak_days: number
}

export interface GamificationProfile {
  user_id: string
  total_xp: number
  current_level: number
  xp_to_next_level: number
  streak_days: number
  last_activity_at: string | null
  last_login_at: string | null
  gamification_rank: GamificationRankInfo | null
  special_ranks: SpecialRankInfo[]
  recent_achievements: AchievementInfo[]
}

export interface GamificationRankInfo {
  name: string
  min_level: number
  max_level: number | null
  icon: string | null
  color: string | null
}

export interface SpecialRankInfo {
  name: string
  description: string | null
  icon: string | null
  color: string | null
  granted_at: string
}

export interface AchievementInfo {
  id: string
  name: string
  description: string
  icon_url: string | null
  tier: number
  xp_reward: number
  unlocked_at: string
}

export interface UpdateUserRequest {
  role?: 'user' | 'moderator' | 'admin'
  is_active?: boolean
}

export interface Report {
  id: string
  reporter_id: string
  target_type: 'thread' | 'post'
  thread_id: string
  post_id: string | null
  reason: string
  status: 'pending' | 'resolved'
  resolved_by: string | null
  resolution_note: string | null
  resolved_at: string | null
  created_at: string
  updated_at: string
}

export interface ReportWithContext extends Report {
  reporter_username: string
  thread_title: string
  thread_slug: string
  category_slug: string
  post_excerpt: string | null
}

export interface CreateReportRequest {
  target_type: 'thread' | 'post'
  target_id: string
  reason: string
}

export interface ResolveReportRequest {
  resolution_note?: string
}

export interface ReportListParams {
  status?: 'pending' | 'resolved'
  page?: number
  per_page?: number
}

export interface AdminUserListParams {
  role?: 'user' | 'moderator' | 'admin'
  is_active?: boolean
  page?: number
  per_page?: number
}

export interface ApiError {
  error: string
  code: string
  details?: any
}