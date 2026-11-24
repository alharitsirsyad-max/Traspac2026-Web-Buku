/**
 * types/api.ts — TypeScript interfaces selaras dengan backend Drizzle schema
 */

// ─── Primitives ──────────────────────────────────────────────────────────────

export type UserRole = 'user' | 'admin'
export type StoryStatus = 'active' | 'hidden' | 'removed'
export type MessageStatus = 'active' | 'removed'
export type ReportStatus = 'waiting' | 'processing' | 'done'
export type SanctionType = 'temporary' | 'permanent'

// ─── Shared / Embedded ───────────────────────────────────────────────────────

export interface Genre {
  id: number
  name: string
}

export interface AgeRating {
  id: number
  label: string
}

export interface AuthorPublic {
  display_name: string
  avatar_url?: string | null
}

export interface AuthorAdmin extends AuthorPublic {
  email: string
  id: string
}

// ─── Story ────────────────────────────────────────────────────────────────────

export interface StoryStats {
  view_count: number
  rating_sum: number
  rating_count: number
  message_count: number
  avg_rating: number | null
}

export interface Story {
  id: string
  public_id: string
  title: string
  is_anonymous: boolean
  /** null when anonymous */
  author_id: string | null
  author: AuthorPublic
  age_rating: AgeRating
  genres: Genre[]
  stats: StoryStats
  status: StoryStatus
  created_at: string
}

/** Dashboard variant with extra author-only fields */
export interface StoryDashboard extends Story {
  unread_message_count: number
}

// ─── Review ───────────────────────────────────────────────────────────────────

export interface Review {
  id: string
  story_id: string
  /** null when anonymous */
  user_id: string | null
  rating: number
  is_anonymous: boolean
  /** N in "Anonim #N", null when not anonymous */
  anon_number: number | null
  user: AuthorPublic
  created_at: string
}

/** Result of GET /stories/:publicId/my-identity */
export interface MyIdentity {
  has_review: boolean
  is_anonymous: boolean | null
  anon_number: number | null
}

// ─── Message ─────────────────────────────────────────────────────────────────

export interface Message {
  id: string
  story_id: string
  /** null when anonymous */
  user_id: string | null
  parent_id: string | null
  body: string
  is_anonymous: boolean
  is_author_reply: boolean
  user: AuthorPublic
  status: MessageStatus
  created_at: string
  replies?: Message[]
}

// ─── Notification ─────────────────────────────────────────────────────────────

export type NotificationType =
  | 'story_rated'
  | 'message_received'
  | 'message_reply'
  | 'report_status_changed'
  | 'sanction_warning'
  | 'sanction_revoked'
  | 'report_received'

export interface NotificationPayload {
  // story_rated
  reviewer_label?: string
  rating?: number
  story_public_id?: string
  story_title?: string
  // message_received / message_reply
  sender_label?: string
  message_id?: string
  // report_status_changed
  status?: string
  report_id?: string
  // sanction_warning / sanction_revoked
  reason?: string
  time?: string
  // legacy / fallback fields
  label?: string
  n?: number
  title?: string
  story_id?: string
  [key: string]: unknown
}

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  payload: NotificationPayload
  read_at: string | null
  created_at: string
}

export interface UnreadCount {
  count: number
}

// ─── Me / Auth ────────────────────────────────────────────────────────────────

export interface PendingSanction {
  reason: string
  effective_at: string
  expires_at: string | null
  type: SanctionType
}

export interface Me {
  id: string
  email: string
  display_name: string
  bio: string
  avatar_url: string | null
  role: UserRole
  pending_sanction?: PendingSanction | null
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardStoryRow {
  id: string
  publicId: string
  title: string
  isAnonymous: boolean
  status: StoryStatus
  createdAt: string
  viewCount: number
  ratingSum: number
  ratingCount: number
  messageCount: number
  avgRating: number | null
  unreadMessageCount: number
}

export interface Dashboard {
  stories: DashboardStoryRow[]
}

// ─── Report ───────────────────────────────────────────────────────────────────

export type ReportTargetType = 'story' | 'message'

export type ReportReason =
  | 'spam'
  | 'adult_content'
  | 'hate_speech'
  | 'violence'
  | 'harassment'
  | 'plagiarism'
  | 'personal_data'
  | 'other'

export interface ReportReasonsItem {
  code: ReportReason
  label: string
}

export interface Report {
  id: string
  reporter_id: string
  target_type: ReportTargetType
  target_id: string
  reasons: ReportReason[]
  note: string | null
  status: ReportStatus
  created_at: string
  updated_at: string
}

// ─── Sanction ─────────────────────────────────────────────────────────────────

export interface Sanction {
  id: string
  user_id: string
  admin_id: string
  type: SanctionType
  reason: string
  notified_at: string | null
  effective_at: string
  expires_at: string | null
  revoked_at: string | null
  created_at: string
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string
  email: string
  display_name: string
  avatar_url: string | null
  role: UserRole
  created_at: string
  story_count: number
  active_sanction: Sanction | null
}

export interface AdminUserDetail extends AdminUser {
  bio: string
  sanctions: Sanction[]
  story_count: number
  report_count: number
}

export interface AdminReport extends Report {
  reporter: AuthorPublic
  target_story?: Story | null
  target_message?: Message | null
  target_author: AuthorAdmin
  status_history: Array<{
    from_status: ReportStatus | null
    to_status: ReportStatus
    created_at: string
  }>
}

export interface AdminSummary {
  pending_reports: number
  processing_reports: number
  blocked_users: number
}

// ─── Upload ───────────────────────────────────────────────────────────────────

export interface UploadUrlResponse {
  presigned_url: string
  upload_token: string
  key: string
}

export interface AvatarUploadUrlResponse {
  presigned_url: string
  key: string
}

export interface ReadUrlResponse {
  presigned_url: string
  expires_at: string
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    next_cursor: string | null
    total?: number
  }
}
