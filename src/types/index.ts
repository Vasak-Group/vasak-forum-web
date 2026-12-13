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

export interface Forum {
  id: string
  category_id: string
  name: string
  slug: string
  description: string | null
  icon: string | null
  color: string | null
  sort_order: number
  thread_count: number
  post_count: number
  last_post_at: string | null
  last_post_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CategoryWithStats extends Category {
  thread_count: number
  post_count: number
  last_thread: ThreadSummary | null
  forums: Forum[] | null
}

export interface ThreadListParams {
  category_id?: string
  forum_id?: string
  page?: number
  per_page?: number
  sort?: string
  thread_type?: string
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
  author_role: 'user' | 'moderator' | 'admin'
  poll?: Poll
  prefix?: ThreadPrefix
}

export interface Post {
  id: string
  thread_id: string
  author_id: string
  content: string
  is_solution: boolean
  created_at: string
  updated_at: string
  reply_count: number
  up_votes: number
  down_votes: number
}

export interface PostWithAuthor extends Post {
  author_username: string
  author_display_name: string | null
  author_avatar_url: string | null
  author_role: 'user' | 'moderator' | 'admin'
  reply_count: number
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
  banned_until: string | null
  ban_reason: string | null
  banned_by: string | null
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

// Reaction types
export type ReactionType = 'like' | 'love' | 'useful' | 'funny' | 'disagree'

export interface ReactionCounts {
  [key: string]: number
}

export interface ReactionResponse {
  counts: ReactionCounts
  user_reaction: ReactionType | null
}

export interface AddReactionRequest {
  reaction_type: ReactionType
}

// Notification types
export type NotificationType =
  | 'mention'
  | 'reaction'
  | 'reply'
  | 'solution'
  | 'achievement'
  | 'watch_thread'
  | 'watch_user'

export interface Notification {
  id: string
  user_id: string
  notification_type: NotificationType
  title: string
  message: string
  data: Record<string, any> | null
  read_at: string | null
  created_at: string
}

export interface NotificationResponse {
  id: string
  notification_type: NotificationType
  title: string
  message: string
  data: Record<string, any> | null
  read_at: string | null
  created_at: string
}

export interface NotificationsSummaryResponse {
  unread_count: number
  notifications: NotificationResponse[]
}

export interface MarkNotificationsReadRequest {
  notification_ids: string[]
}

export interface NotificationListParams {
  page?: number
  per_page?: number
  unread_only?: boolean
}

// Watch types
export interface ThreadWatch {
  id: string
  thread_id: string
  user_id: string
  created_at: string
}

export interface UserWatch {
  id: string
  watcher_id: string
  watched_id: string
  created_at: string
}

export interface WatchStatusResponse {
  is_watching: boolean
}

// Poll types (from Phase 1)
export interface PollOption {
  id: string
  text: string
  vote_count: number
  voted: boolean
}

export interface Poll {
  id: string
  options: PollOption[]
  closes_at: string | null
  public_votes: boolean
}

export type ThreadType = 'discussion' | 'question' | 'poll' | 'article'

export interface ThreadPrefix {
  id: string
  category_id: string
  name: string
  slug: string
  color: string | null
  is_required: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface CreateThreadPrefixRequest {
  name: string
  slug: string
  color?: string
  is_required?: boolean
  sort_order?: number
}

export interface UpdateThreadPrefixRequest {
  name?: string
  slug?: string
  color?: string
  is_required?: boolean
  sort_order?: number
}

// Moderation types (Phase 7)
export type ModerationAction =
  | 'user_ban'
  | 'user_unban'
  | 'user_suspend'
  | 'user_unsuspend'
  | 'thread_lock'
  | 'thread_unlock'
  | 'thread_pin'
  | 'thread_unpin'
  | 'thread_delete'
  | 'post_delete'
  | 'post_mark_solution'
  | 'post_unmark_solution'
  | 'report_resolve'
  | 'report_dismiss'
  | 'category_create'
  | 'category_update'
  | 'category_delete'
  | 'user_note_add'
  | 'user_note_update'
  | 'user_note_delete'

export interface ModerationLog {
  id: string
  moderator_id: string
  target_user_id: string | null
  target_thread_id: string | null
  target_post_id: string | null
  action: ModerationAction
  reason: string | null
  details: Record<string, any> | null
  created_at: string
}

export interface ModerationLogWithContext extends ModerationLog {
  moderator_username: string
  target_username: string | null
  target_thread_title: string | null
  target_post_excerpt: string | null
}

export interface ModerationLogListParams {
  moderator_id?: string
  target_user_id?: string
  action?: ModerationAction
  date_from?: string
  date_to?: string
  page?: number
  per_page?: number
}

export interface UserNote {
  id: string
  user_id: string
  moderator_id: string
  note: string
  is_private: boolean
  created_at: string
  updated_at: string
}

export interface UserNoteWithContext extends UserNote {
  username: string
  moderator_username: string
}

export interface CreateUserNoteRequest {
  note: string
  is_private?: boolean
}

export interface UpdateUserNoteRequest {
  note?: string
  is_private?: boolean
}

export interface BanUserRequest {
  reason: string
  duration_days?: number
  permanent?: boolean
}

export interface UnbanUserRequest {
  reason?: string
}

export interface ModerationStats {
  total_bans: number
  total_suspensions: number
  total_reports_resolved: number
  total_reports_pending: number
  total_threads_locked: number
  total_posts_deleted: number
  actions_today: number
  actions_this_week: number
  actions_this_month: number
}