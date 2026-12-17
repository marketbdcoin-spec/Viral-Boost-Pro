import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { SupportChatMessage } from '../data/supportAssistant';
import type {
  AdminOverviewData,
  AdminSupportChatThread,
  AppSettings,
  CampaignItem,
  CountryCode,
  NotificationItem,
  PaymentItem,
  SupportTicket,
  UserProfile,
} from '../types';

interface EnvLookup {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
}

function readSupabaseConfig(): { url: string; key: string } {
  const procEnv = (globalThis as { process?: { env?: EnvLookup } }).process?.env;
  const viteEnv = (import.meta as { env?: EnvLookup }).env;

  const url =
    (viteEnv?.VITE_SUPABASE_URL || procEnv?.VITE_SUPABASE_URL || procEnv?.SUPABASE_URL || '').trim();
  const key =
    (
      viteEnv?.VITE_SUPABASE_PUBLISHABLE_KEY ||
      procEnv?.VITE_SUPABASE_PUBLISHABLE_KEY ||
      procEnv?.SUPABASE_PUBLISHABLE_KEY ||
      ''
    ).trim();

  return { url, key };
}

let cachedClient: SupabaseClient | null = null;
let cachedKeySignature = '';

export function isSupabaseConfigured(): boolean {
  const { url, key } = readSupabaseConfig();
  return Boolean(url && key);
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, key } = readSupabaseConfig();
  if (!url || !key) return null;
  const sig = `${url}|${key}`;
  if (!cachedClient || cachedKeySignature !== sig) {
    cachedKeySignature = sig;
    cachedClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return cachedClient;
}

// ---------------- ROW MAPPERS ----------------

function safeCountryCode(raw: unknown): CountryCode {
  if (raw === 'IN' || raw === 'MM' || raw === 'US' || raw === 'SA' || raw === 'MY') return raw;
  return 'BD';
}

export function mapSettingsRow(row: Record<string, unknown> | null | undefined): AppSettings {
  return {
    bkashNumber: String(row?.bkash_number ?? '01931522988'),
    nagadNumber: String(row?.nagad_number ?? '01931522988'),
    vip3MonthPriceBDT: Number(row?.vip_3month_price_bdt ?? 700),
    vip1YearPriceBDT: Number(row?.vip_1year_price_bdt ?? 1200),
    vip2YearPriceBDT: Number(row?.vip_2year_price_bdt ?? 2000),
    announcement: String(
      row?.announcement ??
        '🎉 VIP প্রো মেম্বারশিপ নিলে ১ বছর / ২ বছর সম্পূর্ণ ফ্রি আনলিমিটেড TikTok ও Facebook প্রমোশন!',
    ),
  };
}

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  const rawStatus = row.vip_status;
  const vipStatus: UserProfile['vipStatus'] =
    rawStatus === 'active' || rawStatus === 'pending' ? rawStatus : 'none';
  const rawPlan = row.vip_plan;
  const vipPlan: UserProfile['vipPlan'] =
    rawPlan === '3m' || rawPlan === '1y' || rawPlan === '2y' ? rawPlan : null;

  return {
    id: String(row.id || ''),
    name: String(row.name || ''),
    phone: String(row.phone || ''),
    email: typeof row.email === 'string' && row.email ? row.email : null,
    avatarDataUrl: typeof row.avatar_data_url === 'string' && row.avatar_data_url ? row.avatar_data_url : null,
    countryCode: safeCountryCode(row.country_code),
    vipStatus,
    vipPlan,
    vipExpiresAt: typeof row.vip_expires_at === 'string' && row.vip_expires_at ? row.vip_expires_at : null,
    isBlocked: Boolean(row.is_blocked),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

export function mapPaymentRow(row: Record<string, unknown>): PaymentItem {
  const rawPlan = row.plan_id;
  const planId: PaymentItem['planId'] =
    rawPlan === '2y' || rawPlan === '3m' ? rawPlan : '1y';
  const rawStatus = row.status;
  const status: PaymentItem['status'] =
    rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    userPhone: String(row.user_phone || ''),
    planId,
    amountBDT: Number(row.amount_bdt ?? 0),
    amountDisplay: String(row.amount_display ?? ''),
    gateway: String(row.gateway ?? 'bkash'),
    trxId: String(row.trx_id ?? ''),
    senderPhone: String(row.sender_phone ?? ''),
    screenshotDataUrl:
      typeof row.screenshot_data_url === 'string' && row.screenshot_data_url
        ? row.screenshot_data_url
        : null,
    status,
    adminNote: String(row.admin_note ?? ''),
    createdAt: String(row.created_at || new Date().toISOString()),
    reviewedAt: typeof row.reviewed_at === 'string' && row.reviewed_at ? row.reviewed_at : null,
  };
}

export const REJECTED_PAYMENT_TTL_MS = 60 * 60 * 1000;

export function isExpiredRejectedPayment(
  payment: Pick<PaymentItem, 'status' | 'reviewedAt' | 'createdAt'>,
  nowMs = Date.now(),
): boolean {
  if (payment.status !== 'rejected') return false;
  const ts = Date.parse(payment.reviewedAt || payment.createdAt);
  if (!Number.isFinite(ts)) return false;
  return nowMs - ts >= REJECTED_PAYMENT_TTL_MS;
}

function easeOutDelivery(progress: number): number {
  const clamped = Math.max(0, Math.min(1, progress));
  return 1 - Math.pow(1 - clamped, 1.35);
}

export function mapCampaignRow(row: Record<string, unknown>): CampaignItem {
  const platform: CampaignItem['platform'] =
    row.platform === 'facebook' ? 'facebook' : 'tiktok';
  const contentType: CampaignItem['contentType'] =
    row.content_type === 'photo' || row.content_type === 'post' ? row.content_type : 'video';
  const targetViews = Number(row.target_views ?? 0);
  const targetLikes = Number(row.target_likes ?? 0);
  const targetComments = Number(row.target_comments ?? 0);
  const targetFollowers = Number(row.target_followers ?? 0);

  let status: CampaignItem['status'] =
    row.status === 'running' || row.status === 'completed' ? row.status : 'pending';
  let deliveredViews = Number(row.delivered_views ?? 0);
  let deliveredLikes = Number(row.delivered_likes ?? 0);
  let deliveredComments = Number(row.delivered_comments ?? 0);
  let deliveredFollowers = Number(row.delivered_followers ?? 0);

  const createdAt = String(row.created_at || new Date().toISOString());
  const startAt =
    typeof row.start_at === 'string' && row.start_at
      ? row.start_at
      : new Date(Date.parse(createdAt) + 60_000).toISOString();
  const durationMs = Number(row.duration_ms ?? 12 * 3600 * 1000);

  const nowMs = Date.now();
  const startMs = Date.parse(startAt);
  if (status === 'pending' && Number.isFinite(startMs) && nowMs >= startMs) {
    status = 'running';
  }
  if (status === 'running' && Number.isFinite(startMs) && durationMs > 0) {
    const elapsed = Math.max(0, nowMs - startMs);
    const linear = elapsed / durationMs;
    if (linear >= 1) {
      status = 'completed';
      deliveredViews = targetViews;
      deliveredLikes = targetLikes;
      deliveredComments = targetComments;
      deliveredFollowers = targetFollowers;
    } else {
      const eased = easeOutDelivery(linear);
      deliveredViews = Math.max(deliveredViews, Math.floor(targetViews * eased));
      deliveredLikes = Math.max(deliveredLikes, Math.floor(targetLikes * eased));
      deliveredComments = Math.max(deliveredComments, Math.floor(targetComments * eased));
      deliveredFollowers = Math.max(deliveredFollowers, Math.floor(targetFollowers * eased));
    }
  } else if (status === 'completed') {
    deliveredViews = targetViews;
    deliveredLikes = targetLikes;
    deliveredComments = targetComments;
    deliveredFollowers = targetFollowers;
  }

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    platform,
    contentType,
    link: String(row.link || ''),
    packageId: String(row.package_id || ''),
    packageName: String(row.package_name || ''),
    targetViews,
    targetLikes,
    targetComments,
    targetFollowers,
    deliveredViews,
    deliveredLikes,
    deliveredComments,
    deliveredFollowers,
    status,
    speedLabel: typeof row.speed_label === 'string' ? row.speed_label : undefined,
    durationMs,
    startAt,
    videoTitle: typeof row.video_title === 'string' && row.video_title ? row.video_title : undefined,
    thumbnailUrl:
      typeof row.thumbnail_url === 'string' && row.thumbnail_url ? row.thumbnail_url : undefined,
    authorHandle:
      typeof row.author_handle === 'string' && row.author_handle ? row.author_handle : undefined,
    createdAt,
  };
}

export function mapTicketRow(row: Record<string, unknown>): SupportTicket {
  const status: SupportTicket['status'] =
    row.status === 'replied' || row.status === 'resolved' ? row.status : 'open';
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    userPhone: String(row.user_phone || ''),
    subject: String(row.subject || ''),
    category: String(row.category || 'General'),
    message: String(row.message || ''),
    status,
    adminReply: typeof row.admin_reply === 'string' && row.admin_reply ? row.admin_reply : null,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

const NOTIF_TTL_MS = 12 * 60 * 60 * 1000;

export function mapNotificationRow(
  row: Record<string, unknown>,
  userId?: string | null,
): NotificationItem {
  const createdAt = String(row.created_at || new Date().toISOString());
  const readBy = Array.isArray(row.read_by)
    ? row.read_by.filter((x): x is string => typeof x === 'string')
    : [];
  const viewedMap =
    row.viewed_by && typeof row.viewed_by === 'object'
      ? (row.viewed_by as Record<string, string>)
      : {};
  const viewedAt = userId && typeof viewedMap[userId] === 'string' ? viewedMap[userId] : null;
  const createdMs = Date.parse(createdAt);
  const expiresAt = Number.isFinite(createdMs)
    ? new Date(createdMs + NOTIF_TTL_MS).toISOString()
    : null;

  return {
    id: String(row.id || ''),
    userId: String(row.user_id || 'all'),
    ruleKey: typeof row.rule_key === 'string' && row.rule_key ? row.rule_key : undefined,
    category:
      typeof row.category === 'string' && row.category
        ? (row.category as NotificationItem['category'])
        : undefined,
    isPromo: Boolean(row.is_promo),
    title: String(row.title || ''),
    message: String(row.message || ''),
    readBy,
    viewedAt,
    expiresAt,
    createdAt,
  };
}

export function isRemovedNotification(
  n: Pick<NotificationItem, 'id' | 'title' | 'message'>,
): boolean {
  if (n.id === 'notif_672dbbcfc5') return true;
  const title = (n.title || '').trim();
  const message = (n.message || '').trim();
  return title === 'Viral Boost Pro ডাউনলোড' || message === 'Viral Boost Pro ডাউনলোড';
}

// ---------------- RPC ERROR HELPER ----------------

export class SupabaseRpcError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

function unwrapRpcError(err: { message?: string; code?: string } | null): never {
  const msg = err?.message || 'Database request failed';
  throw new SupabaseRpcError(msg, err?.code);
}

// ---------------- RPC CALLS ----------------

export async function sbGetPublicBundle(): Promise<{
  settings: AppSettings;
  notifications: NotificationItem[];
}> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_get_public_bundle');
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  const settings = mapSettingsRow(payload.settings as Record<string, unknown> | undefined);
  const rawNotifs = Array.isArray(payload.notifications) ? payload.notifications : [];
  return {
    settings,
    notifications: rawNotifs
      .map((n) => mapNotificationRow(n as Record<string, unknown>, null))
      .filter((n) => !isRemovedNotification(n)),
  };
}

export async function sbRegisterUser(params: {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  passwordHash: string;
  countryCode: CountryCode;
}): Promise<{ user: UserProfile; sessionSecret: string }> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_register_user', {
    p_id: params.id,
    p_name: params.name,
    p_phone: params.phone,
    p_email: params.email,
    p_password_hash: params.passwordHash,
    p_country_code: params.countryCode,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  return {
    user: mapUserRow((payload.user || {}) as Record<string, unknown>),
    sessionSecret: String(payload.sessionSecret || ''),
  };
}

export async function sbAuthLookup(identifier: string): Promise<
  Array<{
    user: UserProfile;
    passwordHash: string;
    sessionSecret: string;
  }>
> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_auth_lookup', {
    p_identifier: identifier,
  });
  if (error) unwrapRpcError(error);
  const rows = Array.isArray(data) ? data : [];
  return rows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      user: mapUserRow((row.user_row || {}) as Record<string, unknown>),
      passwordHash: String(row.password_hash || ''),
      sessionSecret: String(row.session_secret || ''),
    };
  });
}

export interface UserBundleResult {
  user: UserProfile;
  settings: AppSettings;
  campaigns: CampaignItem[];
  payments: PaymentItem[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  supportMessages: SupportChatMessage[];
  supportUnreadCount: number;
}

export async function sbGetUserBundle(
  userId: string,
  sessionSecret: string,
): Promise<UserBundleResult> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_get_user_bundle', {
    p_user_id: userId,
    p_session_secret: sessionSecret,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  const rawCampaigns = Array.isArray(payload.campaigns) ? payload.campaigns : [];
  const rawPayments = Array.isArray(payload.payments) ? payload.payments : [];
  const rawTickets = Array.isArray(payload.tickets) ? payload.tickets : [];
  const rawNotifs = Array.isArray(payload.notifications) ? payload.notifications : [];
  const rawChat = Array.isArray(payload.supportMessages) ? payload.supportMessages : [];

  return {
    user: mapUserRow((payload.user || {}) as Record<string, unknown>),
    settings: mapSettingsRow(payload.settings as Record<string, unknown> | undefined),
    campaigns: rawCampaigns.map((c) => mapCampaignRow(c as Record<string, unknown>)),
    payments: rawPayments
      .map((p) => mapPaymentRow(p as Record<string, unknown>))
      .filter((p) => !isExpiredRejectedPayment(p)),
    tickets: rawTickets.map((t) => mapTicketRow(t as Record<string, unknown>)),
    notifications: rawNotifs
      .map((n) => mapNotificationRow(n as Record<string, unknown>, userId))
      .filter((n) => !isRemovedNotification(n)),
    supportMessages: rawChat as SupportChatMessage[],
    supportUnreadCount: Number(payload.supportUnreadCount ?? 0),
  };
}

export async function sbUpdateUserProfile(params: {
  userId: string;
  sessionSecret: string;
  name?: string;
  email?: string | null;
  avatarDataUrl?: string;
  countryCode?: CountryCode;
  newPasswordHash?: string;
}): Promise<UserProfile> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_update_user_profile', {
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_name: params.name ?? null,
    p_email: params.email === undefined ? null : params.email ?? '',
    p_avatar_data_url: params.avatarDataUrl ?? null,
    p_country_code: params.countryCode ?? null,
    p_new_password_hash: params.newPasswordHash ?? null,
  });
  if (error) unwrapRpcError(error);
  return mapUserRow((data || {}) as Record<string, unknown>);
}

export async function sbSubmitPayment(params: {
  id: string;
  userId: string;
  sessionSecret: string;
  planId: '3m' | '1y' | '2y';
  amountBDT: number;
  amountDisplay: string;
  gateway: string;
  trxId: string;
  senderPhone: string;
  screenshotDataUrl: string | null;
  adminNote?: string;
}): Promise<{ payment: PaymentItem; user: UserProfile }> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_submit_payment', {
    p_id: params.id,
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_plan_id: params.planId,
    p_amount_bdt: params.amountBDT,
    p_amount_display: params.amountDisplay,
    p_gateway: params.gateway,
    p_trx_id: params.trxId,
    p_sender_phone: params.senderPhone,
    p_screenshot_data_url: params.screenshotDataUrl,
    p_admin_note: params.adminNote ?? '',
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  return {
    payment: mapPaymentRow((payload.payment || {}) as Record<string, unknown>),
    user: mapUserRow((payload.user || {}) as Record<string, unknown>),
  };
}

export async function sbActivateProCode(
  userId: string,
  sessionSecret: string,
): Promise<{ user: UserProfile; payments: PaymentItem[]; planId: '3m' | '1y' | '2y' }> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_activate_pro_code', {
    p_user_id: userId,
    p_session_secret: sessionSecret,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  const rawPayments = Array.isArray(payload.payments) ? payload.payments : [];
  const rawPlan = payload.planId;
  return {
    user: mapUserRow((payload.user || {}) as Record<string, unknown>),
    payments: rawPayments.map((p) => mapPaymentRow(p as Record<string, unknown>)),
    planId: rawPlan === '2y' || rawPlan === '3m' ? rawPlan : '1y',
  };
}

export async function sbConfirmStripePayment(params: {
  id: string;
  userId: string;
  sessionSecret: string;
  planId: '3m' | '1y' | '2y';
  amountBDT: number;
  amountDisplay: string;
  gateway: string;
  trxId: string;
  senderPhone: string;
}): Promise<{ payment: PaymentItem; user: UserProfile }> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_confirm_stripe_payment', {
    p_id: params.id,
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_plan_id: params.planId,
    p_amount_bdt: params.amountBDT,
    p_amount_display: params.amountDisplay,
    p_gateway: params.gateway,
    p_trx_id: params.trxId,
    p_sender_phone: params.senderPhone,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  return {
    payment: mapPaymentRow((payload.payment || {}) as Record<string, unknown>),
    user: mapUserRow((payload.user || {}) as Record<string, unknown>),
  };
}

export async function sbCreateCampaign(params: {
  id: string;
  userId: string;
  sessionSecret: string;
  platform: 'tiktok' | 'facebook';
  contentType: 'video' | 'photo' | 'post';
  link: string;
  packageId: string;
  packageName: string;
  targetViews: number;
  targetLikes: number;
  targetComments: number;
  targetFollowers: number;
  speedLabel: string;
  durationMs: number;
  startAt: string;
  videoTitle?: string;
  thumbnailUrl?: string;
  authorHandle?: string;
}): Promise<CampaignItem> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_create_campaign', {
    p_id: params.id,
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_platform: params.platform,
    p_content_type: params.contentType,
    p_link: params.link,
    p_package_id: params.packageId,
    p_package_name: params.packageName,
    p_target_views: params.targetViews,
    p_target_likes: params.targetLikes,
    p_target_comments: params.targetComments,
    p_target_followers: params.targetFollowers,
    p_speed_label: params.speedLabel,
    p_duration_ms: params.durationMs,
    p_start_at: params.startAt,
    p_video_title: params.videoTitle ?? null,
    p_thumbnail_url: params.thumbnailUrl ?? null,
    p_author_handle: params.authorHandle ?? null,
  });
  if (error) unwrapRpcError(error);
  return mapCampaignRow((data || {}) as Record<string, unknown>);
}

export async function sbEnrichCampaign(params: {
  userId: string;
  sessionSecret: string;
  campaignId: string;
  videoTitle?: string;
  thumbnailUrl?: string;
  authorHandle?: string;
}): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  await sb.rpc('vb_enrich_campaign', {
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_campaign_id: params.campaignId,
    p_video_title: params.videoTitle ?? null,
    p_thumbnail_url: params.thumbnailUrl ?? null,
    p_author_handle: params.authorHandle ?? null,
  });
}

export async function sbCreateTicket(params: {
  id: string;
  userId: string;
  sessionSecret: string;
  subject: string;
  category: string;
  message: string;
}): Promise<SupportTicket> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_create_ticket', {
    p_id: params.id,
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_subject: params.subject,
    p_category: params.category,
    p_message: params.message,
  });
  if (error) unwrapRpcError(error);
  return mapTicketRow((data || {}) as Record<string, unknown>);
}

export async function sbSaveSupportChat(
  userId: string,
  sessionSecret: string,
  messages: SupportChatMessage[],
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  const { error } = await sb.rpc('vb_save_support_chat', {
    p_user_id: userId,
    p_session_secret: sessionSecret,
    p_messages: messages.slice(-80),
  });
  if (error) unwrapRpcError(error);
}

export async function sbUserSendSupportMessage(params: {
  userId: string;
  sessionSecret: string;
  message: SupportChatMessage;
  autoReply?: SupportChatMessage | null;
  incrementAdminUnread?: boolean;
}): Promise<{ messages: SupportChatMessage[]; adminUnreadCount: number }> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_user_send_support_message', {
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_message: params.message,
    p_auto_reply: params.autoReply ?? null,
    p_increment_admin_unread: params.incrementAdminUnread ?? true,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  return {
    messages: Array.isArray(payload.messages) ? (payload.messages as SupportChatMessage[]) : [],
    adminUnreadCount: Number(payload.adminUnreadCount ?? 0),
  };
}

export async function sbUserMarkSupportRead(
  userId: string,
  sessionSecret: string,
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  const { error } = await sb.rpc('vb_user_mark_support_read', {
    p_user_id: userId,
    p_session_secret: sessionSecret,
  });
  if (error && error.code !== 'PGRST202') unwrapRpcError(error);
}

export async function sbCreateNotification(params: {
  id: string;
  userId: string;
  sessionSecret: string;
  title: string;
  message: string;
  ruleKey?: string;
  category?: string;
  isPromo?: boolean;
}): Promise<NotificationItem> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_create_notification', {
    p_id: params.id,
    p_user_id: params.userId,
    p_session_secret: params.sessionSecret,
    p_title: params.title,
    p_message: params.message,
    p_rule_key: params.ruleKey ?? null,
    p_category: params.category ?? null,
    p_is_promo: Boolean(params.isPromo),
  });
  if (error) unwrapRpcError(error);
  return mapNotificationRow((data || {}) as Record<string, unknown>, params.userId);
}

export async function sbMarkNotificationsRead(
  userId: string,
  sessionSecret: string,
  ids?: string[],
): Promise<NotificationItem[]> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_mark_notifications_read', {
    p_user_id: userId,
    p_session_secret: sessionSecret,
    p_ids: ids && ids.length > 0 ? ids : null,
  });
  if (error) unwrapRpcError(error);
  const rows = Array.isArray(data) ? data : [];
  return rows
    .map((n) => mapNotificationRow(n as Record<string, unknown>, userId))
    .filter((n) => !isRemovedNotification(n));
}

// ---------------- ADMIN RPC CALLS ----------------

export async function sbAdminOverview(adminProof: string): Promise<AdminOverviewData> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_overview', {
    p_admin_proof: adminProof,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  const settings = mapSettingsRow(payload.settings as Record<string, unknown> | undefined);
  const users = (Array.isArray(payload.users) ? payload.users : []).map((u) =>
    mapUserRow(u as Record<string, unknown>),
  );
  const payments = (Array.isArray(payload.payments) ? payload.payments : []).map((p) =>
    mapPaymentRow(p as Record<string, unknown>),
  );
  const campaigns = (Array.isArray(payload.campaigns) ? payload.campaigns : []).map((c) =>
    mapCampaignRow(c as Record<string, unknown>),
  );
  const tickets = (Array.isArray(payload.tickets) ? payload.tickets : []).map((t) =>
    mapTicketRow(t as Record<string, unknown>),
  );
  const notifications = (Array.isArray(payload.notifications) ? payload.notifications : [])
    .map((n) => mapNotificationRow(n as Record<string, unknown>, null))
    .filter((n) => !isRemovedNotification(n));
  const rawChats = Array.isArray(payload.supportChats) ? payload.supportChats : [];
  const supportChats: AdminSupportChatThread[] = rawChats.map((raw) => {
    const r = raw as Record<string, unknown>;
    return {
      userId: String(r.userId || r.user_id || ''),
      messages: Array.isArray(r.messages) ? (r.messages as SupportChatMessage[]) : [],
      adminUnreadCount: Number(r.adminUnreadCount ?? r.admin_unread ?? 0),
      userUnreadCount: Number(r.userUnreadCount ?? r.user_unread ?? 0),
      updatedAt: String(r.updatedAt || r.updated_at || new Date().toISOString()),
    };
  });

  const totalRevenueBDT = payments
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + p.amountBDT, 0);
  const unreadSupportChats = supportChats.reduce(
    (sum, c) => sum + (c.adminUnreadCount > 0 ? 1 : 0),
    0,
  );

  return {
    stats: {
      totalUsers: users.length,
      activeVips: users.filter((u) => u.vipStatus === 'active').length,
      pendingPayments: payments.filter((p) => p.status === 'pending').length,
      totalRevenueBDT,
      runningCampaigns: campaigns.filter((c) => c.status === 'running').length,
      openTickets: tickets.filter((t) => t.status !== 'resolved').length,
      unreadSupportChats,
    },
    users,
    payments,
    campaigns,
    tickets,
    notifications,
    supportChats,
    schemaNeedsChatUpdate: !Array.isArray(payload.supportChats),
    settings,
  };
}

export async function sbAdminReviewPayment(params: {
  adminProof: string;
  paymentId: string;
  status: 'approved' | 'rejected';
  adminNote?: string;
}): Promise<PaymentItem> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_review_payment', {
    p_admin_proof: params.adminProof,
    p_payment_id: params.paymentId,
    p_status: params.status,
    p_admin_note: params.adminNote ?? '',
  });
  if (error) unwrapRpcError(error);
  return mapPaymentRow((data || {}) as Record<string, unknown>);
}

export async function sbAdminSetVip(params: {
  adminProof: string;
  userId: string;
  vipStatus: 'active' | 'none';
  vipPlan?: '3m' | '1y' | '2y';
}): Promise<UserProfile> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_set_vip', {
    p_admin_proof: params.adminProof,
    p_user_id: params.userId,
    p_vip_status: params.vipStatus,
    p_vip_plan: params.vipPlan ?? '1y',
  });
  if (error) unwrapRpcError(error);
  return mapUserRow((data || {}) as Record<string, unknown>);
}

export async function sbAdminUpdateCampaign(params: {
  adminProof: string;
  campaignId: string;
  status: 'pending' | 'running' | 'completed';
}): Promise<CampaignItem> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_update_campaign', {
    p_admin_proof: params.adminProof,
    p_campaign_id: params.campaignId,
    p_status: params.status,
  });
  if (error) unwrapRpcError(error);
  return mapCampaignRow((data || {}) as Record<string, unknown>);
}

export async function sbAdminReplyTicket(params: {
  adminProof: string;
  ticketId: string;
  adminReply: string;
  status: 'replied' | 'resolved';
}): Promise<SupportTicket> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_reply_ticket', {
    p_admin_proof: params.adminProof,
    p_ticket_id: params.ticketId,
    p_admin_reply: params.adminReply,
    p_status: params.status,
  });
  if (error) unwrapRpcError(error);
  return mapTicketRow((data || {}) as Record<string, unknown>);
}

export async function sbAdminBroadcast(params: {
  adminProof: string;
  title: string;
  message: string;
}): Promise<NotificationItem> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_broadcast', {
    p_admin_proof: params.adminProof,
    p_title: params.title,
    p_message: params.message,
  });
  if (error) unwrapRpcError(error);
  return mapNotificationRow((data || {}) as Record<string, unknown>, null);
}

export async function sbAdminUpdateSettings(params: {
  adminProof: string;
  bkashNumber: string;
  nagadNumber: string;
  vip3MonthPriceBDT: number;
  vip1YearPriceBDT: number;
  vip2YearPriceBDT: number;
  announcement: string;
}): Promise<AppSettings> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_update_settings', {
    p_admin_proof: params.adminProof,
    p_bkash: params.bkashNumber,
    p_nagad: params.nagadNumber,
    p_vip3: params.vip3MonthPriceBDT,
    p_vip1: params.vip1YearPriceBDT,
    p_vip2: params.vip2YearPriceBDT,
    p_announcement: params.announcement,
  });
  if (error) unwrapRpcError(error);
  return mapSettingsRow((data || {}) as Record<string, unknown>);
}

export async function sbAdminSendSupportMessage(params: {
  adminProof: string;
  userId: string;
  text: string;
  messageId?: string;
}): Promise<AdminSupportChatThread> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_send_support_message', {
    p_admin_proof: params.adminProof,
    p_user_id: params.userId,
    p_text: params.text,
    p_message_id: params.messageId ?? null,
  });
  if (error) unwrapRpcError(error);
  const payload = (data || {}) as Record<string, unknown>;
  return {
    userId: String(payload.userId || params.userId),
    messages: Array.isArray(payload.messages) ? (payload.messages as SupportChatMessage[]) : [],
    adminUnreadCount: Number(payload.adminUnreadCount ?? 0),
    userUnreadCount: Number(payload.userUnreadCount ?? 0),
    updatedAt: String(payload.updatedAt || new Date().toISOString()),
  };
}

export async function sbAdminMarkSupportRead(params: {
  adminProof: string;
  userId: string;
}): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;
  const { error } = await sb.rpc('vb_admin_mark_support_read', {
    p_admin_proof: params.adminProof,
    p_user_id: params.userId,
  });
  if (error && error.code !== 'PGRST202') unwrapRpcError(error);
}

export async function sbAdminSetUserBlock(params: {
  adminProof: string;
  userId: string;
  isBlocked: boolean;
}): Promise<UserProfile> {
  const sb = getSupabaseClient();
  if (!sb) throw new SupabaseRpcError('Supabase not configured');
  const { data, error } = await sb.rpc('vb_admin_set_user_block', {
    p_admin_proof: params.adminProof,
    p_user_id: params.userId,
    p_is_blocked: params.isBlocked,
  });
  if (error) unwrapRpcError(error);
  return mapUserRow((data || {}) as Record<string, unknown>);
}

// ---------------- REALTIME SUBSCRIPTION ----------------

export function subscribeToSyncEvents(
  scope: { mode: 'user'; userId?: string | null } | { mode: 'admin' },
  onSync: (eventType: string, targetUserId: string) => void,
): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => {};

  const channelName =
    scope.mode === 'admin'
      ? `vb-admin-sync-${Date.now()}`
      : `vb-user-sync-${scope.userId || 'guest'}-${Date.now()}`;

  const channel: RealtimeChannel = sb
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'vb_sync_events',
      },
      (payload) => {
        const row = (payload.new || {}) as Record<string, unknown>;
        const target = String(row.target_user_id || '');
        const evt = String(row.event_type || 'update');
        if (scope.mode === 'admin') {
          onSync(evt, target);
        } else if (
          target === 'all' ||
          (scope.userId && target === scope.userId)
        ) {
          onSync(evt, target);
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'vb_settings',
      },
      () => {
        onSync('settings_updated', 'all');
      },
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel).catch(() => {
      // Ignore unsubscribe error
    });
  };
}
