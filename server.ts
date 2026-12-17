import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';
import {
  DAILY_SLOT_OFFSETS,
  DAY0_PUSH_SLOTS,
  formatPushTemplate,
  NOTIF_TTL_MS,
  NotificationCategory,
  ONGOING_NON_VIP_CATEGORIES,
  ONGOING_VIP_CATEGORIES,
  PROMO_CATEGORIES,
  PUSH_MESSAGE_TEMPLATES,
  PushMessageTemplate,
} from './src/data/pushNotifications.ts';
import { formatEventNotification } from './src/data/pushNotificationsI18n.ts';
import {
  generateSupportAutoReply,
  matchSupportFaqQuestion,
  SupportChatMessage,
} from './src/data/supportAssistant.ts';
import {
  isRemovedNotification,
  isSupabaseConfigured,
  sbActivateProCode,
  sbAdminBroadcast,
  sbAdminMarkSupportRead,
  sbAdminOverview,
  sbAdminReplyTicket,
  sbAdminReviewPayment,
  sbAdminSendSupportMessage,
  sbAdminSetUserBlock,
  sbAdminSetVip,
  sbAdminUpdateCampaign,
  sbAdminUpdateSettings,
  sbAuthLookup,
  sbConfirmStripePayment,
  sbCreateCampaign,
  sbCreateNotification,
  sbCreateTicket,
  sbEnrichCampaign,
  sbGetPublicBundle,
  sbGetUserBundle,
  sbMarkNotificationsRead,
  sbRegisterUser,
  sbSaveSupportChat,
  sbSubmitPayment,
  sbUpdateUserProfile,
  sbUserMarkSupportRead,
  sbUserSendSupportMessage,
  SupabaseRpcError,
  UserBundleResult,
} from './src/lib/supabaseDb.ts';

dotenv.config();

function getStripeClient(): Stripe | null {
  const secret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secret || !/^(sk|rk)_(test|live)_/.test(secret)) return null;
  return new Stripe(secret);
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const SESSION_SECRET_PATH = path.resolve(DATA_DIR, '.session_secret');

function loadOrCreateSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv) return fromEnv;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SESSION_SECRET_PATH)) {
      const existing = fs.readFileSync(SESSION_SECRET_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SESSION_SECRET_PATH, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = loadOrCreateSessionSecret();

const ADMIN_SALT = 'vbpro_admin_salt_2026';
const ADMIN_HASH_HEX =
  '00e0176b44a830c844e3f409baa548df6eb50272a70cb78f9bec7eb8d1ac0761ca2417b86db0b086c98c1c275b5f93add9ccbebfd43c2628c4ed560c843d09ac';
const ADMIN_RPC_PROOF = `vbpro_rpc_gate:${ADMIN_HASH_HEX}`;

interface StoredUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  avatarDataUrl?: string | null;
  passwordHash: string;
  countryCode: 'BD' | 'IN' | 'MM' | 'US' | 'SA' | 'MY';
  vipStatus: 'none' | 'pending' | 'active';
  vipPlan: '3m' | '1y' | '2y' | null;
  vipExpiresAt: string | null;
  isBlocked?: boolean;
  triggeredAutoNotifs?: string[];
  sentNotifVariantIds?: string[];
  notifDailyCounts?: Record<string, number>;
  createdAt: string;
}

interface StoredCampaign {
  id: string;
  userId: string;
  userName: string;
  platform: 'tiktok' | 'facebook';
  contentType: 'video' | 'photo' | 'post';
  link: string;
  packageId: string;
  packageName: string;
  targetViews: number;
  targetLikes: number;
  targetComments: number;
  targetFollowers?: number;
  deliveredViews: number;
  deliveredLikes: number;
  deliveredComments: number;
  deliveredFollowers?: number;
  status: 'pending' | 'running' | 'completed';
  speedLabel?: string;
  durationMs?: number;
  startAt?: string;
  videoTitle?: string;
  thumbnailUrl?: string;
  authorHandle?: string;
  metadataChecked?: boolean;
  createdAt: string;
}

interface StoredPayment {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  planId: '3m' | '1y' | '2y';
  amountBDT: number;
  amountDisplay: string;
  gateway: string;
  trxId: string;
  senderPhone: string;
  screenshotDataUrl: string | null;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: string;
  reviewedAt: string | null;
}

interface StoredTicket {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  subject: string;
  category: string;
  message: string;
  status: 'open' | 'replied' | 'resolved';
  adminReply: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StoredNotification {
  id: string;
  userId: string;
  ruleKey?: string;
  category?: NotificationCategory;
  isPromo?: boolean;
  title: string;
  message: string;
  readBy: string[];
  viewedBy?: Record<string, string>;
  deletedBy?: string[];
  createdAt: string;
}

interface StoreData {
  settings: {
    bkashNumber: string;
    nagadNumber: string;
    vip3MonthPriceBDT: number;
    vip1YearPriceBDT: number;
    vip2YearPriceBDT: number;
    announcement: string;
  };
  users: StoredUser[];
  payments: StoredPayment[];
  campaigns: StoredCampaign[];
  tickets: StoredTicket[];
  notifications: StoredNotification[];
  supportChats?: Record<string, SupportChatMessage[]>;
  supportChatMeta?: Record<
    string,
    { adminUnreadCount: number; userUnreadCount: number; updatedAt: string }
  >;
}

const PACKAGE_SPEC: Record<
  string,
  {
    name: string;
    views: number;
    likes: number;
    comments: number;
    followers: number;
    platform: 'tiktok' | 'facebook';
    minHours: number;
    maxHours: number;
    speedLabel: string;
  }
> = {
  tt_starter: {
    name: 'TikTok FYP Kickstart',
    views: 6500,
    likes: 1850,
    comments: 65,
    followers: 85,
    platform: 'tiktok',
    minHours: 6,
    maxHours: 12,
    speedLabel: '6 - 12 Hours',
  },
  tt_pro: {
    name: 'TikTok Trend Surge',
    views: 24000,
    likes: 7200,
    comments: 190,
    followers: 280,
    platform: 'tiktok',
    minHours: 18,
    maxHours: 36,
    speedLabel: '18 - 36 Hours',
  },
  tt_master: {
    name: 'TikTok Viral Storm',
    views: 65000,
    likes: 18500,
    comments: 480,
    followers: 650,
    platform: 'tiktok',
    minHours: 36,
    maxHours: 72,
    speedLabel: '36 - 72 Hours',
  },
  fb_starter: {
    name: 'Facebook Page Spark',
    views: 4200,
    likes: 1350,
    comments: 42,
    followers: 60,
    platform: 'facebook',
    minHours: 12,
    maxHours: 24,
    speedLabel: '12 - 24 Hours',
  },
  fb_pro: {
    name: 'Facebook Reel Amplifier',
    views: 16500,
    likes: 5400,
    comments: 135,
    followers: 210,
    platform: 'facebook',
    minHours: 24,
    maxHours: 48,
    speedLabel: '24 - 48 Hours',
  },
  fb_master: {
    name: 'Facebook Authority Max',
    views: 42000,
    likes: 12800,
    comments: 360,
    followers: 520,
    platform: 'facebook',
    minHours: 48,
    maxHours: 72,
    speedLabel: '48 - 72 Hours',
  },
};

function applyOrganicVariance(base: number): number {
  const goHigher = Math.random() >= 0.45;
  const factor = goHigher ? 1.03 + Math.random() * 0.055 : 0.915 + Math.random() * 0.055;
  const jitter = base >= 500 ? Math.floor(Math.random() * 19) - 9 : 0;
  let varied = Math.max(1, Math.round(base * factor) + jitter);
  if (varied === base) {
    varied = Math.max(1, base + (goHigher ? 3 : -3));
  }
  return varied;
}

function campaignSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
}

function buildInitialStore(): StoreData {
  const now = Date.now();
  return {
    settings: {
      bkashNumber: '01931522988',
      nagadNumber: '01931522988',
      vip3MonthPriceBDT: 700,
      vip1YearPriceBDT: 1200,
      vip2YearPriceBDT: 2000,
      announcement: 'ViralBoost Pro v3.5 • Real Algorithmic TikTok & Facebook Growth Engine',
    },
    users: [],
    payments: [],
    campaigns: [],
    tickets: [],
    notifications: [],
    supportChats: {},
    supportChatMeta: {},
  };
}

const LEGACY_SEEDED_NOTIF_IDS = new Set([
  'notif_1',
  'notif_2',
  'notif_3',
  'notif_4',
  'notif_5',
  'notif_6',
  'notif_7',
  'notif_8',
  'notif_9',
]);

function loadStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid store path');
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = buildInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    const rawNotifs = Array.isArray(parsed.notifications) ? parsed.notifications : [];
    const cleanedNotifs = rawNotifs.filter((n) => !LEGACY_SEEDED_NOTIF_IDS.has(n.id));
    const loaded: StoreData = {
      ...buildInitialStore(),
      ...parsed,
      settings: {
        ...buildInitialStore().settings,
        ...(parsed.settings || {}),
      },
      users: Array.isArray(parsed.users)
        ? parsed.users.map((u) => ({
            ...u,
            triggeredAutoNotifs: Array.isArray(u.triggeredAutoNotifs) ? u.triggeredAutoNotifs : [],
            sentNotifVariantIds: Array.isArray(u.sentNotifVariantIds) ? u.sentNotifVariantIds : [],
            notifDailyCounts:
              u.notifDailyCounts && typeof u.notifDailyCounts === 'object'
                ? u.notifDailyCounts
                : {},
          }))
        : [],
      notifications: cleanedNotifs.map((n) => ({
        ...n,
        readBy: Array.isArray(n.readBy) ? n.readBy : [],
        viewedBy: n.viewedBy && typeof n.viewedBy === 'object' ? n.viewedBy : {},
        deletedBy: Array.isArray(n.deletedBy) ? n.deletedBy : [],
      })),
      supportChats:
        parsed.supportChats && typeof parsed.supportChats === 'object' ? parsed.supportChats : {},
      supportChatMeta:
        parsed.supportChatMeta && typeof parsed.supportChatMeta === 'object'
          ? parsed.supportChatMeta
          : {},
    };
    let settingsChanged = false;
    if (loaded.settings.bkashNumber === '01310608569') {
      loaded.settings.bkashNumber = '01931522988';
      settingsChanged = true;
    }
    if (cleanedNotifs.length !== rawNotifs.length || settingsChanged) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(loaded, null, 2), 'utf8');
    }
    return loaded;
  } catch {
    return buildInitialStore();
  }
}

function computePlanExpiryIso(baseIso: string, planId: '3m' | '1y' | '2y'): string {
  const months = planId === '2y' ? 24 : planId === '3m' ? 3 : 12;
  const expiry = new Date(baseIso);
  if (Number.isNaN(expiry.getTime())) {
    const now = new Date();
    now.setMonth(now.getMonth() + months);
    return now.toISOString();
  }
  expiry.setMonth(expiry.getMonth() + months);
  return expiry.toISOString();
}

function reconcileUserVipStatus(user: StoredUser, paymentsList: StoredPayment[]): boolean {
  let changed = false;
  const nowMs = Date.now();

  if (user.vipStatus === 'active') {
    if (user.vipExpiresAt) {
      const expMs = Date.parse(user.vipExpiresAt);
      if (Number.isFinite(expMs) && expMs <= nowMs) {
        user.vipStatus = 'none';
        changed = true;
      }
    }
    if (user.vipStatus === 'active') {
      if (!user.vipPlan) {
        const latestApproved = paymentsList.find((p) => p.userId === user.id && p.status === 'approved');
        user.vipPlan = latestApproved?.planId || '1y';
        changed = true;
      }
      if (!user.vipExpiresAt && user.vipPlan) {
        user.vipExpiresAt = computePlanExpiryIso(user.createdAt, user.vipPlan);
        changed = true;
      }
      return changed;
    }
  }

  const approvedPayments = paymentsList
    .filter((p) => p.userId === user.id && p.status === 'approved')
    .sort(
      (a, b) =>
        new Date(b.reviewedAt || b.createdAt).getTime() -
        new Date(a.reviewedAt || a.createdAt).getTime(),
    );

  for (const payment of approvedPayments) {
    const expIso = computePlanExpiryIso(payment.reviewedAt || payment.createdAt, payment.planId);
    if (Date.parse(expIso) > nowMs) {
      user.vipStatus = 'active';
      user.vipPlan = payment.planId;
      user.vipExpiresAt = expIso;
      changed = true;
      break;
    }
  }

  return changed;
}

let store: StoreData = loadStore();
for (const u of store.users) {
  reconcileUserVipStatus(u, store.payments);
}

function saveStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, 'store.json.tmp');
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid tmp path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
  return `sha256:${salt}:${digest}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length === 3 && parts[0] === 'sha256') {
    const computed = crypto.createHash('sha256').update(`${parts[1]}:${password}`).digest('hex');
    const a = Buffer.from(computed, 'hex');
    const b = Buffer.from(parts[2], 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  const computed = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hashHex, 'hex');
  if (computed.length !== target.length) return false;
  return crypto.timingSafeEqual(computed, target);
}

function verifyAdminPasscode(input: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const inputBuf = Buffer.from(input, 'utf8');
    const envBuf = Buffer.from(envPass, 'utf8');
    if (inputBuf.length !== envBuf.length) return false;
    return crypto.timingSafeEqual(inputBuf, envBuf);
  }
  const computed = crypto.scryptSync(input, ADMIN_SALT, 64);
  const expected = Buffer.from(ADMIN_HASH_HEX, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

interface TokenPayload {
  sub: string;
  role: 'user' | 'admin';
  exp: number;
  ss?: string;
}

function signToken(payload: TokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed as TokenPayload;
  } catch {
    return null;
  }
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    avatarDataUrl: u.avatarDataUrl || null,
    countryCode: u.countryCode,
    vipStatus: u.vipStatus,
    vipPlan: u.vipPlan,
    vipExpiresAt: u.vipExpiresAt,
    isBlocked: Boolean(u.isBlocked),
    createdAt: u.createdAt,
  };
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidImageDataUrl(value: string): boolean {
  if (value.length > 4_500_000) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function getBdDayKey(ms: number): string {
  return new Date(ms + 6 * 3600_000).toISOString().slice(0, 10);
}

function pickPushVariant(
  user: StoredUser,
  category: NotificationCategory,
  allowPromo: boolean,
): PushMessageTemplate | null {
  if (!Array.isArray(user.sentNotifVariantIds)) {
    user.sentNotifVariantIds = [];
  }
  const pool = PUSH_MESSAGE_TEMPLATES.filter(
    (t) => t.category === category && (allowPromo || !t.promoToBuyVip),
  );
  if (pool.length === 0) return null;

  let candidate = pool.find((t) => !user.sentNotifVariantIds!.includes(t.id));
  if (!candidate) {
    const poolIds = new Set(pool.map((p) => p.id));
    user.sentNotifVariantIds = user.sentNotifVariantIds.filter((id) => !poolIds.has(id));
    candidate = pool[0];
  }
  user.sentNotifVariantIds.push(candidate.id);
  return candidate;
}

function purgePromoNotificationsForUser(userId: string): boolean {
  const beforeLen = store.notifications.length;
  store.notifications = store.notifications.filter((n) => {
    if (n.userId !== userId) return true;
    const isPromoNotif =
      n.isPromo === true ||
      (n.category !== undefined && PROMO_CATEGORIES.has(n.category)) ||
      Boolean(
        n.ruleKey &&
          (n.ruleKey.startsWith('auto_') ||
            n.ruleKey.startsWith('daily_') ||
            n.ruleKey.startsWith('push_d')),
      );
    return !isPromoNotif;
  });
  return store.notifications.length !== beforeLen;
}

function pushCategoryNotificationToUser(
  user: StoredUser,
  opts: {
    triggerKey?: string;
    category: NotificationCategory;
    allowPromo: boolean;
    createdAtMs?: number;
    dailyCap?: number;
    bypassDailyCap?: boolean;
  },
): boolean {
  if (!Array.isArray(user.triggeredAutoNotifs)) user.triggeredAutoNotifs = [];
  if (!user.notifDailyCounts || typeof user.notifDailyCounts !== 'object') {
    user.notifDailyCounts = {};
  }

  // Strict VIP rule: once VIP is active, never send VIP subscription buying promos
  if (user.vipStatus === 'active' && (opts.allowPromo || PROMO_CATEGORIES.has(opts.category))) {
    return false;
  }

  if (opts.triggerKey && user.triggeredAutoNotifs.includes(opts.triggerKey)) {
    return false;
  }

  const now = Date.now();
  const createdMs = opts.createdAtMs ? Math.min(now, opts.createdAtMs) : now;

  // Enforce 12h TTL strictly: do not create already-expired historical slot notifications
  if (now - createdMs >= NOTIF_TTL_MS) {
    if (opts.triggerKey) {
      user.triggeredAutoNotifs.push(opts.triggerKey);
    }
    return false;
  }

  const dayKey = getBdDayKey(now);
  const sentToday = user.notifDailyCounts[dayKey] || 0;
  const dailyCap = opts.dailyCap ?? 6;

  if (!opts.bypassDailyCap && sentToday >= dailyCap) {
    return false;
  }

  const tpl = pickPushVariant(user, opts.category, opts.allowPromo);
  if (!tpl) return false;

  const formatted = formatPushTemplate(tpl, user.name);
  if (opts.triggerKey) {
    user.triggeredAutoNotifs.push(opts.triggerKey);
  }
  user.notifDailyCounts[dayKey] = sentToday + 1;

  store.notifications.unshift({
    id: `notif_${crypto.randomBytes(5).toString('hex')}`,
    userId: user.id,
    ruleKey: `push_${tpl.id}`,
    category: tpl.category,
    isPromo: tpl.promoToBuyVip,
    title: formatted.title,
    message: formatted.message,
    readBy: [],
    viewedBy: {},
    deletedBy: [],
    createdAt: new Date(createdMs).toISOString(),
  });
  return true;
}

function onVipActivatedNotifications(user: StoredUser): boolean {
  let changed = purgePromoNotificationsForUser(user.id);
  const congratsSent = pushCategoryNotificationToUser(user, {
    category: 'congratulations',
    allowPromo: false,
    bypassDailyCap: true,
  });
  if (congratsSent) changed = true;
  return changed;
}

function syncUserAutoNotifications(user: StoredUser): boolean {
  let changed = false;
  if (!Array.isArray(user.triggeredAutoNotifs)) {
    user.triggeredAutoNotifs = [];
    changed = true;
  }
  if (!Array.isArray(user.sentNotifVariantIds)) {
    user.sentNotifVariantIds = [];
    changed = true;
  }
  if (!user.notifDailyCounts || typeof user.notifDailyCounts !== 'object') {
    user.notifDailyCounts = {};
    changed = true;
  }

  if (reconcileUserVipStatus(user, store.payments)) {
    changed = true;
  }

  const createdMs = new Date(user.createdAt).getTime();
  if (!Number.isFinite(createdMs)) return changed;

  const now = Date.now();
  const elapsedMs = Math.max(0, now - createdMs);
  const dayNumber = Math.floor(elapsedMs / 86_400_000);

  // If VIP expired naturally, emit one renewal reminder and resume renewal notifications
  if (user.vipStatus === 'none' && user.vipExpiresAt) {
    const expMs = Date.parse(user.vipExpiresAt);
    if (Number.isFinite(expMs) && expMs <= now) {
      if (
        pushCategoryNotificationToUser(user, {
          triggerKey: `vip_expired_${user.vipExpiresAt}`,
          category: 'special_reminder',
          allowPromo: true,
          createdAtMs: expMs,
          bypassDailyCap: true,
        })
      ) {
        changed = true;
      }
    }
  }

  // Active VIP users NEVER receive VIP purchase promotional notifications; receive 5 feature/usage tips daily
  if (user.vipStatus === 'active') {
    if (purgePromoNotificationsForUser(user.id)) {
      changed = true;
    }
    if (dayNumber >= 1) {
      const vipSlotOffsets = DAILY_SLOT_OFFSETS.slice(0, 5);
      for (let slot = 0; slot < vipSlotOffsets.length; slot += 1) {
        const dueMs = createdMs + dayNumber * 86_400_000 + vipSlotOffsets[slot];
        if (now < dueMs) continue;
        const cat =
          ONGOING_VIP_CATEGORIES[
            (dayNumber * 5 + slot) % ONGOING_VIP_CATEGORIES.length
          ];
        if (
          pushCategoryNotificationToUser(user, {
            triggerKey: `vip_d${dayNumber}_s${slot}`,
            category: cat,
            allowPromo: false,
            createdAtMs: dueMs,
            dailyCap: 5,
          })
        ) {
          changed = true;
        }
      }
    }
    return changed;
  }

  // Day 0 Exact Schedule for New Users (6 notifications: Immediate, 2m, 10m, 30m, 2h, 6h)
  if (dayNumber === 0) {
    for (const s of DAY0_PUSH_SLOTS) {
      if (elapsedMs < s.offsetMs) continue;
      if (
        pushCategoryNotificationToUser(user, {
          triggerKey: `push_d0_s${s.slot}`,
          category: s.category,
          allowPromo: true,
          createdAtMs: createdMs + s.offsetMs,
          dailyCap: DAY0_PUSH_SLOTS.length,
        })
      ) {
        changed = true;
      }
    }
    return changed;
  }

  // Day >= 1: 5 to 6 non-repeating feature-guided notifications per day
  const dailyCap = dayNumber % 2 === 1 ? 5 : 6;
  for (let slot = 0; slot < dailyCap; slot += 1) {
    const dueMs = createdMs + dayNumber * 86_400_000 + DAILY_SLOT_OFFSETS[slot];
    if (now < dueMs) continue;
    const cat =
      ONGOING_NON_VIP_CATEGORIES[
        (dayNumber * 6 + slot) % ONGOING_NON_VIP_CATEGORIES.length
      ];
    if (
      pushCategoryNotificationToUser(user, {
        triggerKey: `push_d${dayNumber}_s${slot}`,
        category: cat,
        allowPromo: true,
        createdAtMs: dueMs,
        dailyCap,
      })
    ) {
      changed = true;
    }
  }

  return changed;
}

function purgeExpiredNotifications(): boolean {
  const now = Date.now();
  const beforeLen = store.notifications.length;
  store.notifications = store.notifications.filter((n) => {
    const createdMs = Date.parse(n.createdAt);
    if (!Number.isFinite(createdMs)) return true;
    return now - createdMs < NOTIF_TTL_MS;
  });
  return store.notifications.length !== beforeLen;
}

function purgeAndSerializeNotifications(userId: string | null) {
  let changed = false;

  if (userId) {
    advanceCampaignDelivery();
    const user = store.users.find((u) => u.id === userId);
    if (user && syncUserAutoNotifications(user)) {
      changed = true;
    }
  }

  // Strictly remove all notifications (read AND unread) older than 12 hours from creation
  if (purgeExpiredNotifications()) {
    changed = true;
  }

  if (changed) saveStore();

  const activeUser = userId ? store.users.find((u) => u.id === userId) : undefined;

  const visible = store.notifications
    .filter((n) => {
      if (isRemovedNotification(n)) return false;
      if (n.userId === 'all') {
        return !(userId && Array.isArray(n.deletedBy) && n.deletedBy.includes(userId));
      }
      return Boolean(userId && n.userId === userId);
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((n) => {
      const viewedAt = userId ? n.viewedBy?.[userId] || null : null;
      const createdMs = Date.parse(n.createdAt);
      const expiresAt = Number.isFinite(createdMs)
        ? new Date(createdMs + NOTIF_TTL_MS).toISOString()
        : null;
      let title = n.title;
      let message = n.message;
      let category = n.category;
      let isPromo = n.isPromo;
      if (activeUser && n.ruleKey?.startsWith('push_')) {
        const tplId = n.ruleKey.slice('push_'.length);
        const tpl = PUSH_MESSAGE_TEMPLATES.find((t) => t.id === tplId);
        if (tpl) {
          const formatted = formatPushTemplate(tpl, activeUser.name);
          title = formatted.title;
          message = formatted.message;
          category = tpl.category;
          isPromo = tpl.promoToBuyVip;
        }
      }
      return {
        id: n.id,
        userId: n.userId,
        ruleKey: n.ruleKey,
        category,
        isPromo,
        title,
        message,
        readBy: n.readBy,
        viewedAt,
        expiresAt,
        createdAt: n.createdAt,
      };
    });

  return visible;
}

const CAMPAIGN_START_DELAY_MS = 60_000;

function advanceCampaignDelivery() {
  let changed = false;
  const now = Date.now();
  for (const camp of store.campaigns) {
    if (camp.status === 'pending') {
      const createdMs = Date.parse(camp.createdAt);
      const parsedStartMs = camp.startAt ? Date.parse(camp.startAt) : NaN;
      const startMs = Number.isFinite(parsedStartMs)
        ? parsedStartMs
        : (Number.isFinite(createdMs) ? createdMs : now) + CAMPAIGN_START_DELAY_MS;
      if (now < startMs) {
        continue;
      }
      camp.status = 'running';
      if (!camp.startAt) {
        camp.startAt = new Date(startMs).toISOString();
      }
      const approvedNotifId = `notif_camp_app_${camp.id}`;
      if (
        now - startMs < NOTIF_TTL_MS &&
        !store.notifications.some((n) => n.id === approvedNotifId)
      ) {
        const formatted = formatEventNotification('campaign_approved', 'BN', {
          name: camp.userName,
          platform: camp.platform,
          packageName: camp.packageName,
        });
        store.notifications.unshift({
          id: approvedNotifId,
          userId: camp.userId,
          ruleKey: `event_campaign_approved|${camp.platform}|${camp.packageName}`,
          category: 'campaign_management',
          isPromo: false,
          title: formatted.title,
          message: formatted.message,
          readBy: [],
          viewedBy: {},
          deletedBy: [],
          createdAt: new Date(startMs).toISOString(),
        });
      }
      changed = true;
    }

    if (camp.status === 'running') {
      const spec = PACKAGE_SPEC[camp.packageId];
      const createdMs = Date.parse(camp.createdAt);
      const parsedStartMs = camp.startAt ? Date.parse(camp.startAt) : NaN;
      const startMs = Number.isFinite(parsedStartMs)
        ? parsedStartMs
        : Number.isFinite(createdMs)
        ? createdMs
        : now;
      const fallbackDurationMs = spec
        ? ((spec.minHours + spec.maxHours) / 2) * 3600 * 1000
        : 18 * 3600 * 1000;
      const campDurationMs =
        typeof camp.durationMs === 'number' && camp.durationMs > 0
          ? camp.durationMs
          : fallbackDurationMs;
      const elapsedMs = Math.max(0, now - startMs);
      const rawT = Math.min(1, elapsedMs / campDurationMs);

      const targetFollowers =
        typeof camp.targetFollowers === 'number' && camp.targetFollowers > 0
          ? camp.targetFollowers
          : spec
          ? applyOrganicVariance(spec.followers)
          : 0;
      if (targetFollowers > 0 && camp.targetFollowers !== targetFollowers) {
        camp.targetFollowers = targetFollowers;
        changed = true;
      }

      if (rawT >= 1) {
        camp.deliveredViews = camp.targetViews;
        camp.deliveredLikes = camp.targetLikes;
        camp.deliveredComments = camp.targetComments;
        camp.deliveredFollowers = targetFollowers;
        camp.status = 'completed';
        changed = true;
        continue;
      }

      const ease = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const baseProgress = 0.45 * rawT + 0.55 * ease;
      const seed = campaignSeed(camp.id);
      const waveAmp = 0.025 * Math.sin(rawT * Math.PI);
      const viewsRatio = Math.min(
        0.995,
        Math.max(0.004, baseProgress + Math.sin(rawT * Math.PI * 3 + (seed % 7)) * waveAmp),
      );
      const likesRatio = Math.min(
        0.995,
        Math.max(0.004, baseProgress + Math.sin(rawT * Math.PI * 3.4 + ((seed >> 3) % 11)) * waveAmp),
      );
      const commentsRatio = Math.min(
        0.995,
        Math.max(0, baseProgress + Math.sin(rawT * Math.PI * 2.7 + ((seed >> 5) % 13)) * waveAmp),
      );
      const followersRatio = Math.min(
        0.995,
        Math.max(0, baseProgress + Math.sin(rawT * Math.PI * 3.1 + ((seed >> 7) % 17)) * waveAmp),
      );

      const nextViews = Math.max(
        camp.deliveredViews,
        Math.min(camp.targetViews, Math.floor(camp.targetViews * viewsRatio)),
      );
      const nextLikes = Math.max(
        camp.deliveredLikes,
        Math.min(camp.targetLikes, Math.floor(camp.targetLikes * likesRatio)),
      );
      const nextComments = Math.max(
        camp.deliveredComments,
        Math.min(camp.targetComments, Math.floor(camp.targetComments * commentsRatio)),
      );
      const prevFollowers = typeof camp.deliveredFollowers === 'number' ? camp.deliveredFollowers : 0;
      const nextFollowers = Math.max(
        prevFollowers,
        Math.min(targetFollowers, Math.floor(targetFollowers * followersRatio)),
      );

      if (
        nextViews !== camp.deliveredViews ||
        nextLikes !== camp.deliveredLikes ||
        nextComments !== camp.deliveredComments ||
        nextFollowers !== camp.deliveredFollowers
      ) {
        camp.deliveredViews = nextViews;
        camp.deliveredLikes = nextLikes;
        camp.deliveredComments = nextComments;
        camp.deliveredFollowers = nextFollowers;
        changed = true;
      }
    }
  }
  if (changed) saveStore();
}

interface AuthedRequest extends Request {
  user?: StoredUser;
  userSessionSecret?: string;
  sbBundle?: UserBundleResult;
}

function handleSupabaseError(res: Response, err: unknown) {
  const msg = err instanceof Error ? err.message : 'Database request failed';
  const code = err instanceof SupabaseRpcError ? err.code : undefined;
  if (msg.includes('PHONE_EXISTS')) {
    res.status(409).json({ error: 'এই মোবাইল নম্বর বা ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে' });
    return;
  }
  if (msg.includes('USER_BLOCKED')) {
    res.status(403).json({
      error: 'Support Team আপনার অ্যাকাউন্টের মেসেজ সুবিধা সাময়িকভাবে ব্লক করেছে।',
      isBlocked: true,
    });
    return;
  }
  if (msg.includes('USER_UNAUTHORIZED') || msg.includes('USER_NOT_FOUND')) {
    res.status(401).json({ error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
    return;
  }
  if (msg.includes('EMPTY_MESSAGE')) {
    res.status(400).json({ error: 'অনুগ্রহ করে আপনার বার্তাটি লিখুন' });
    return;
  }
  if (msg.includes('ADMIN_UNAUTHORIZED')) {
    res.status(403).json({ error: 'অ্যাডমিন অনুমোদন প্রয়োজন' });
    return;
  }
  if (msg.includes('PLAN_3M_LOCKED_24H')) {
    res.status(403).json({
      error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
    });
    return;
  }
  if (msg.includes('VIP_REQUIRED')) {
    res.status(403).json({ error: 'ক্যাম্পেইন শুরু করতে সক্রিয় VIP সাবস্ক্রিপশন প্রয়োজন' });
    return;
  }
  if (msg.includes('NO_PENDING_SUBSCRIPTION')) {
    res.status(400).json({ error: 'প্রথমে সাবস্ক্রিপশনের জন্য আবেদন করুন' });
    return;
  }
  if (msg.includes('PAYMENT_NOT_FOUND')) {
    res.status(404).json({ error: 'পেমেন্ট পাওয়া যায়নি' });
    return;
  }
  if (
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    msg.includes('schema cache') ||
    msg.includes('Could not find the')
  ) {
    res.status(503).json({
      error: 'Supabase ডাটাবেস টেবিল এখনো তৈরি হয়নি — Supabase SQL Editor-এ schema.sql রান করুন।',
    });
    return;
  }
  res.status(500).json({ error: msg });
}

async function requireUser(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'user') {
    res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    return;
  }

  if (isSupabaseConfigured()) {
    if (!payload.ss) {
      res.status(401).json({ error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
      return;
    }
    try {
      const bundle = await sbGetUserBundle(payload.sub, payload.ss);
      req.sbBundle = bundle;
      req.userSessionSecret = payload.ss;
      req.user = { ...bundle.user, passwordHash: '' };
      next();
    } catch (err) {
      handleSupabaseError(res, err);
    }
    return;
  }

  const user = store.users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'অ্যাডমিন অনুমোদন প্রয়োজন' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Connectivity check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ts: Date.now() });
  });

  // Direct APK download endpoint (bypasses File Explorer size/binary restrictions)
  const serveApkDownload = (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(process.cwd(), 'APK_DOWNLOAD', 'app-debug.apk'),
      path.resolve(process.cwd(), '.build-outputs', 'app-debug.apk'),
    ];
    const apkFile = candidates.find((p) => {
      try {
        return fs.existsSync(p) && fs.statSync(p).size > 1000;
      } catch {
        return false;
      }
    });
    if (!apkFile) {
      res.status(404).json({ error: 'APK file not available yet' });
      return;
    }
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Cache-Control', 'no-store');
    res.download(apkFile, 'ViralBoostPro-debug.apk');
  };
  app.get('/api/download-apk', serveApkDownload);
  app.get('/download/app-debug.apk', serveApkDownload);

  app.get('/apk', (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(process.cwd(), 'APK_DOWNLOAD', 'app-debug.apk'),
      path.resolve(process.cwd(), '.build-outputs', 'app-debug.apk'),
    ];
    const apkFile = candidates.find((p) => {
      try {
        return fs.existsSync(p) && fs.statSync(p).size > 1000;
      } catch {
        return false;
      }
    });
    const sizeMb = apkFile ? (fs.statSync(apkFile).size / (1024 * 1024)).toFixed(2) : null;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ViralBoost Pro — APK Download</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#090d16;color:#f8fafc;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px}
    .card{max-width:420px;width:100%;background:#111827;border:1px solid #1f2937;border-radius:16px;padding:24px;box-sizing:border-box;text-align:center}
    h1{margin:0 0 8px;font-size:20px;color:#fbbf24}
    p{margin:0 0 18px;font-size:14px;color:#cbd5e1;line-height:1.6}
    button,.btn{display:block;width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:14px 16px;font-size:15px;font-weight:700;cursor:pointer;text-decoration:none;background:linear-gradient(135deg,#f59e0b,#eab308);color:#111827}
    button:disabled{opacity:.65;cursor:wait}
    .sub{display:inline-block;margin-top:14px;font-size:13px;color:#93c5fd;text-decoration:underline}
    .status{margin-top:12px;font-size:13px;color:#86efac;min-height:20px}
  </style>
</head>
<body>
  <div class="card">
    <h1>ViralBoost Pro APK</h1>
    <p>${sizeMb ? `ফাইল সাইজ: ${sizeMb} MB — নিচের বাটনে চাপ দিলে ব্রাউজার থেকে সরাসরি ডাউনলোড শুরু হবে।` : 'APK ফাইলটি বর্তমানে পাওয়া যাচ্ছে না।'}</p>
    ${sizeMb ? `<button id="dlBtn" onclick="startDownload()">APK ডাউনলোড করুন (${sizeMb} MB)</button>
    <div id="status" class="status"></div>
    <a class="sub" href="/download/app-debug.apk" download="ViralBoostPro-debug.apk">অথবা সরাসরি ডাউনলোড লিংক</a>` : ''}
  </div>
  <script>
    async function startDownload() {
      var btn = document.getElementById('dlBtn');
      var st = document.getElementById('status');
      btn.disabled = true;
      st.style.color = '#fde68a';
      st.textContent = 'ডাউনলোড প্রস্তুত হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...';
      try {
        var r = await fetch('/download/app-debug.apk', { credentials: 'include' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var blob = await r.blob();
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'ViralBoostPro-debug.apk';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function(){ URL.revokeObjectURL(url); }, 15000);
        st.style.color = '#86efac';
        st.textContent = 'ডাউনলোড শুরু হয়েছে! ফোনের Downloads ফোল্ডার দেখুন।';
      } catch (e) {
        st.style.color = '#fca5a5';
        st.textContent = 'সরাসরি ডাউনলোড ব্যর্থ হলে নিচের লিংকে চেপে ধরে Download link চাপুন।';
      } finally {
        btn.disabled = false;
      }
    }
  </script>
</body>
</html>`);
  });

  app.get('/download/schema.sql', (_req: Request, res: Response) => {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      res.status(404).json({ error: 'Schema file not found' });
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.download(schemaPath, 'viralboost-supabase-schema.sql');
  });

  app.get('/schema-copy', (_req: Request, res: Response) => {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      res.status(404).send('Schema file not found');
      return;
    }
    const sqlText = fs.readFileSync(schemaPath, 'utf8');
    const compactSql = (raw: string): string =>
      raw
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('--'))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

    const sliceBetween = (startMarker: string, endMarker?: string): string => {
      const s = sqlText.indexOf(startMarker);
      if (s < 0) return '';
      if (!endMarker) return sqlText.slice(s);
      const e = sqlText.indexOf(endMarker, s);
      return e < 0 ? '' : sqlText.slice(s, e);
    };

    const assertAdminSql = sliceBetween(
      '-- Internal Helper: Assert Admin Proof',
      '-- Internal Helper: Advance Campaign States Automatically',
    );
    const registerUserSql = sliceBetween('-- RPC: Register User', '-- RPC: Login Lookup');
    const adminAuthInsertSql = sliceBetween(
      '-- ==================== ADMIN AUTHORIZED RPCs ====================',
      '-- RPC: Admin Overview',
    );
    const adminPartASql = sliceBetween(
      '-- RPC: Admin Overview',
      '-- RPC: Admin Update Campaign Status',
    );
    const adminPartBSql = sliceBetween('-- RPC: Admin Update Campaign Status');

    const alterBlockColSql =
      'ALTER TABLE public.vb_users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false; ' +
      'ALTER TABLE public.vb_support_chats ADD COLUMN IF NOT EXISTS admin_unread INTEGER NOT NULL DEFAULT 0; ' +
      'ALTER TABLE public.vb_support_chats ADD COLUMN IF NOT EXISTS user_unread INTEGER NOT NULL DEFAULT 0;';
    const bundleSql = sliceBetween(
      '-- RPC: Full Authenticated User Bundle',
      '-- RPC: Update User Profile / Country / Avatar / Password',
    );
    const userChatRpcSql = sliceBetween(
      '-- RPC: Send Real-Time User Support Chat Message',
      '-- RPC: Create User Notification',
    );
    const adminOverviewSql = sliceBetween(
      '-- RPC: Admin Overview',
      '-- RPC: Admin Approve or Reject Subscription Payment',
    );
    const adminChatBlockRpcSql = sliceBetween(
      '-- RPC: Admin Send Direct Support Team Message',
      '-- Enable Supabase Realtime',
    );

    const chatStep1Sql = compactSql(`${alterBlockColSql}\n${bundleSql}`);
    const chatStep2Sql = compactSql(userChatRpcSql);
    const chatStep3Sql = compactSql(`${adminOverviewSql}\n${adminChatBlockRpcSql}`);

    const fix1Sql = compactSql(`${adminAuthInsertSql}\n${assertAdminSql}\n${registerUserSql}`);
    const fix2Sql = compactSql(adminPartASql);
    const fix3Sql = compactSql(adminPartBSql);

    const markers = [
      '-- Internal Helper: Emit Realtime Signal & Prune Stale Events',
      '-- RPC: Update User Profile / Country / Avatar / Password',
      '-- RPC: Create Boost Campaign',
      '-- ==================== ADMIN AUTHORIZED RPCs ====================',
      '-- RPC: Admin Update Campaign Status',
    ];
    const indices = markers.map((m) => sqlText.indexOf(m));
    const validSplit =
      Boolean(fix1Sql && fix2Sql && fix3Sql && chatStep1Sql && chatStep2Sql && chatStep3Sql) &&
      indices.every((idx, i) => idx > 0 && (i === 0 || idx > indices[i - 1]));

    const parts = validSplit
      ? [
          {
            id: 'Chat-1',
            priority: true,
            title: 'নতুন আপডেট ধাপ ১: কলাম ও ইউজার ব্যান্ডেল',
            sql: chatStep1Sql,
          },
          {
            id: 'Chat-2',
            priority: true,
            title: 'নতুন আপডেট ধাপ ২: ইউজার Support Chat ও Block',
            sql: chatStep2Sql,
          },
          {
            id: 'Chat-3',
            priority: true,
            title: 'নতুন আপডেট ধাপ ৩: অ্যাডমিন চ্যাট ইনবক্স ও Block',
            sql: chatStep3Sql,
          },
          { id: 'Step 1', priority: false, title: 'আগের ধাপ ১: রেজিস্ট্রেশন ও অ্যাডমিন সিকিউরিটি', sql: fix1Sql },
          { id: 'Step 2', priority: false, title: 'আগের ধাপ ২: অ্যাডমিন ইউজার ও VIP অনুমোদন', sql: fix2Sql },
          { id: 'Step 3', priority: false, title: 'আগের ধাপ ৩: অ্যাডমিন সেটিংস ও সিঙ্ক', sql: fix3Sql },
          { id: 'Full-1', priority: false, title: 'নতুন শুরু করলে: Part 1 (টেবিল ও RLS)', sql: compactSql(sqlText.slice(0, indices[0])) },
          { id: 'Full-2', priority: false, title: 'নতুন শুরু করলে: Part 2 (লগইন ও প্রোফাইল)', sql: compactSql(sqlText.slice(indices[0], indices[1])) },
          { id: 'Full-3', priority: false, title: 'নতুন শুরু করলে: Part 3 (পেমেন্ট ও প্রো কোড)', sql: compactSql(sqlText.slice(indices[1], indices[2])) },
          { id: 'Full-4', priority: false, title: 'নতুন শুরু করলে: Part 4 (ক্যাম্পেইন ও সাপোর্ট)', sql: compactSql(sqlText.slice(indices[2], indices[3])) },
        ]
      : [{ id: 'ALL', priority: true, title: 'Complete SQL Schema', sql: compactSql(sqlText) }];

    const safePartsJson = JSON.stringify(parts).replace(/</g, '\\u003c');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>ViralBoost Pro - ফাইনাল ৩টি ছোট ধাপ</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#f8fafc;margin:0;padding:16px;line-height:1.5}
    .card{max-width:720px;margin:0 auto;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:16px}
    h1{font-size:18px;margin:0 0 8px;color:#fbbf24}
    .alert{background:#052e16;border:1px solid #22c55e;border-radius:12px;padding:12px;margin-bottom:14px;font-size:13px;color:#dcfce7}
    .warn{background:#451a03;border:1px solid #f59e0b;border-radius:12px;padding:10px 12px;margin-bottom:14px;font-size:12.5px;color:#fef3c7}
    ol{margin:0 0 14px;padding-left:20px;font-size:13px;color:#e2e8f0}
    li{margin-bottom:5px}
    .section-lbl{font-size:12px;font-weight:800;color:#94a3b8;text-transform:uppercase;margin:12px 0 8px}
    .part-list{display:flex;flex-direction:column;gap:10px;margin-bottom:14px}
    .part-btn{width:100%;text-align:left;border:1px solid #475569;border-radius:12px;padding:12px 14px;background:#0f172a;color:#f8fafc;font-size:13.5px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px}
    .part-btn.priority{border-color:#fbbf24;background:#1c1917}
    .part-btn.done-before{opacity:0.65}
    .part-btn.copied{border-color:#22c55e;background:#052e16;color:#bbf7d0;opacity:1}
    .badge{background:#fbbf24;color:#0f172a;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:800;white-space:nowrap}
    .part-btn.done-before .badge{background:#334155;color:#cbd5e1}
    .part-btn.copied .badge{background:#22c55e;color:#052e16}
    #msg{font-size:13px;font-weight:700;color:#4ade80;min-height:20px;margin-bottom:10px}
    textarea{width:100%;height:140px;box-sizing:border-box;background:#020617;color:#cbd5e1;border:1px solid #334155;border-radius:12px;padding:10px;font-family:monospace;font-size:11px}
    .dl-row{margin-top:12px;text-align:center}
    a.dl{color:#94a3b8;font-size:12px;text-decoration:underline}
  </style>
</head>
<body>
  <div class="card">
    <h1>ViralBoost Pro — ফাইনাল ৩টি ছোট ১-লাইনের ধাপ</h1>
    <div class="alert">
      <b>কেন আগে লেখা ডাবল (VALUESVALUES) হচ্ছিল:</b> মোবাইলে অনেকগুলো লাইন একসাথে পেস্ট করলে Supabase এডিটরে লেখা ভেঙে যায়। তাই এখন প্রতিটি ধাপকে <b>মাত্র ১ লাইনের ছোট কোড (১–৩ KB)</b> বানিয়ে দিয়েছি—যাতে মোবাইলে ১ বারেই পেস্ট হয়।
    </div>
    <div class="warn">
      <b>সঠিক নিয়ম:</b><br/>
      ১) Supabase SQL Editor-এ উপরের <b>+</b> চেপে <b>নতুন খালি পেজ</b> খুলুন।<br/>
      ২) <b>কীবোর্ড দিয়ে কিছু টাইপ করবেন না</b>—খালি জায়গায় আঙুল দিয়ে ধরে রেখে <b>Paste</b> দিন → সবুজ <b>Run</b> চাপুন।
    </div>
    <ol>
      <li>প্রথমে <b>Step 1</b> কপি করে খালি পেজে <b>Paste → Run</b> করুন।</li>
      <li>আবার <b>+</b> চেপে নতুন খালি পেজে <b>Step 2</b> <b>Paste → Run</b> করুন।</li>
      <li>আবার <b>+</b> চেপে নতুন খালি পেজে <b>Step 3</b> <b>Paste → Run</b> করুন।</li>
    </ol>
    <div id="msg">নিচের Step 1 বাটনে ট্যাপ করে শুরু করুন</div>
    <div class="section-lbl">এখনই চালানোর জন্য (মাত্র ৩টি ধাপ):</div>
    <div id="priorityParts" class="part-list"></div>
    <div class="section-lbl">আগেই সম্পন্ন হয়েছে (নতুন করে লাগবে না):</div>
    <div id="oldParts" class="part-list"></div>
    <textarea id="sqlBox" readonly></textarea>
    <div class="dl-row"><a class="dl" href="/download/schema.sql">সম্পূর্ণ .sql ফাইল ডাউনলোড করুন</a></div>
  </div>
  <script>
    var parts = ${safePartsJson};
    var pCont = document.getElementById('priorityParts');
    var oCont = document.getElementById('oldParts');
    var box = document.getElementById('sqlBox');
    var msg = document.getElementById('msg');
    var firstPriority = parts.find(function (p) { return p.priority; }) || parts[0];
    box.value = firstPriority ? firstPriority.sql : '';
    parts.forEach(function (part) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'part-btn ' + (part.priority ? 'priority' : 'done-before');
      btn.innerHTML = '<span>' + part.title + ' (' + (part.sql.length / 1024).toFixed(1) + ' KB)</span><span class="badge">কপি করুন</span>';
      btn.addEventListener('click', function () {
        box.value = part.sql;
        var done = function () {
          btn.classList.add('copied');
          btn.querySelector('.badge').textContent = 'কপি হয়েছে ✓';
          msg.textContent = part.id + ' কপি হয়েছে! Supabase-এ "+" চেপে খালি পেজে Paste করে Run দিন।';
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(part.sql).then(done).catch(function () { fallbackCopy(done); });
        } else {
          fallbackCopy(done);
        }
      });
      (part.priority ? pCont : oCont).appendChild(btn);
    });
    function fallbackCopy(cb) {
      box.focus();
      box.select();
      box.setSelectionRange(0, box.value.length);
      try { document.execCommand('copy'); cb(); } catch (e) { msg.textContent = 'বক্সের লেখা সিলেক্ট করা আছে — Copy চাপুন।'; }
    }
  </script>
</body>
</html>`);
  });

  // Public config
  app.get('/api/config', async (_req, res) => {
    if (isSupabaseConfigured()) {
      try {
        const pub = await sbGetPublicBundle();
        res.json({ settings: pub.settings });
        return;
      } catch {
        // Return default settings while schema is pending initialization
      }
    }
    res.json({ settings: store.settings });
  });

  // SSRF-safe TikTok CDN image proxy (allowlisted CDN hosts + /api/img/ only, no redirects)
  app.get('/api/social/image', async (req, res) => {
    const rawUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).end();
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).end();
      return;
    }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      res.status(400).end();
      return;
    }
    const host = parsed.hostname.toLowerCase();
    const allowedSuffixes = [
      '.tiktokcdn.com',
      '.tiktokcdn-us.com',
      '.tiktokcdn-eu.com',
      '.tiktokv.com',
      '.ibytedtos.com',
      '.byteoversea.com',
      '.fbcdn.net',
      '.fbsbx.com',
    ];
    const isTikTokApiImg =
      host === 'www.tiktok.com' &&
      parsed.pathname === '/api/img/' &&
      /^\d+$/.test(parsed.searchParams.get('itemId') || '');
    const isAllowedCdn = allowedSuffixes.some((suffix) => host.endsWith(suffix));
    if (!isAllowedCdn && !isTikTokApiImg) {
      res.status(403).end();
      return;
    }
    try {
      const upstream = await fetch(parsed.toString(), {
        redirect: 'error',
        headers: isTikTokApiImg
          ? {
              'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)',
            }
          : {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
              Referer: 'https://www.tiktok.com/',
            },
      });
      const contentType = upstream.headers.get('content-type') || '';
      if (!upstream.ok || !contentType.startsWith('image/')) {
        res.status(404).end();
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
    } catch {
      res.status(502).end();
    }
  });

  // Real TikTok public profile & full video list lookup by username
  app.get('/api/social/tiktok-lookup', async (req, res) => {
    const raw = typeof req.query?.username === 'string' ? req.query.username.trim() : '';
    const cleaned = raw
      .replace(/^https?:\/\/(www\.|m\.)?tiktok\.com\/@/i, '')
      .replace(/^@+/, '')
      .split(/[/?#]/)[0]
      .trim();

    if (!/^[a-zA-Z0-9._]{1,32}$/.test(cleaned)) {
      res.status(400).json({ error: 'সঠিক TikTok ইউজারনেম লিখুন (যেমন: @username)' });
      return;
    }

    const wrapProxy = (cdnUrl: string) =>
      cdnUrl ? `/api/social/image?url=${encodeURIComponent(cdnUrl)}` : '';

    const decodeEntities = (str: string) =>
      str
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim();

    const parseCompactViews = (label: string): number => {
      const s = label.trim().toUpperCase().replace(/,/g, '');
      const num = parseFloat(s);
      if (!Number.isFinite(num)) return 0;
      if (s.endsWith('B')) return Math.round(num * 1_000_000_000);
      if (s.endsWith('M')) return Math.round(num * 1_000_000);
      if (s.endsWith('K')) return Math.round(num * 1_000);
      return Math.round(num);
    };

    const cleanCaption = (rawAlt: string, nickname: string): string => {
      let text = decodeEntities(rawAlt);
      const markerIdx = text.indexOf(' created by ');
      if (markerIdx > 0) {
        text = text.slice(0, markerIdx).trim();
      }
      if (!text && nickname) return nickname;
      return text;
    };

    try {
      const encodedUser = encodeURIComponent(cleaned);
      const [mobileRes, botRes, embedRes] = await Promise.allSettled([
        fetch(`https://www.tiktok.com/@${encodedUser}`, {
          redirect: 'error',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
            Accept: 'text/html,application/xhtml+xml',
          },
          signal: AbortSignal.timeout(9000),
        }),
        fetch(`https://www.tiktok.com/@${encodedUser}`, {
          redirect: 'error',
          headers: {
            'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)',
            Accept: 'text/html,application/xhtml+xml',
          },
          signal: AbortSignal.timeout(9000),
        }),
        fetch(`https://www.tiktok.com/embed/@${encodedUser}`, {
          redirect: 'error',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml',
          },
          signal: AbortSignal.timeout(9000),
        }),
      ]);

      let uniqueId = cleaned;
      let nickname = '';
      let avatarUrl = '';
      let verified = false;
      let followerCount = 0;
      let followingCount = 0;
      let heartCount = 0;
      let videoCount: number | undefined = undefined;
      let signature = '';
      let privateAccount = false;
      let profileFound = false;

      // Map of videoId -> video item (preserving order from DOM/Embed)
      const videoMap = new Map<
        string,
        { id: string; desc: string; coverUrl: string; playCount: number; videoUrl: string }
      >();

      // 1) Parse Mobile Web SSR (__UNIVERSAL_DATA_FOR_REHYDRATION__) for exact stats & videoCount
      if (mobileRes.status === 'fulfilled' && mobileRes.value.ok) {
        const mobHtml = await mobileRes.value.text();
        const uniMatch = mobHtml.match(
          /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/,
        );
        if (uniMatch) {
          try {
            const uniJson = JSON.parse(uniMatch[1]);
            const detail = uniJson?.['__DEFAULT_SCOPE__']?.['webapp.user-detail'];
            const u = detail?.userInfo?.user;
            const st = detail?.userInfo?.stats;
            if (u && u.uniqueId) {
              profileFound = true;
              uniqueId = String(u.uniqueId);
              nickname = String(u.nickname || uniqueId);
              avatarUrl = wrapProxy(String(u.avatarLarger || u.avatarMedium || u.avatarThumb || ''));
              verified = Boolean(u.verified);
              signature = String(u.signature || '');
              privateAccount = Boolean(u.privateAccount || u.secret);
              if (st) {
                followerCount = Math.max(0, Number(st.followerCount || 0));
                followingCount = Math.max(0, Number(st.followingCount || 0));
                heartCount = Math.max(0, Number(st.heartCount ?? st.heart ?? 0));
                if (typeof st.videoCount === 'number') {
                  videoCount = Math.max(0, st.videoCount);
                }
              }
            }
          } catch {
            // ignore JSON parse issues
          }
        }
      }

      // 2) Parse Embed SSR (__FRONTITY_CONNECT_STATE__) for userInfo fallback + HD video covers
      const embedVideos = new Map<
        string,
        { id: string; desc: string; coverUrl: string; playCount: number }
      >();
      if (embedRes.status === 'fulfilled' && embedRes.value.ok) {
        const embedHtml = await embedRes.value.text();
        const stateMatch = embedHtml.match(
          /<script id="__FRONTITY_CONNECT_STATE__"[^>]*>([\s\S]*?)<\/script>/,
        );
        if (stateMatch) {
          try {
            const state = JSON.parse(stateMatch[1]);
            const dataMap = state?.source?.data || {};
            const creatorData =
              dataMap[`/embed/@${cleaned}`] ||
              (Object.values(dataMap).find(
                (entry: unknown) =>
                  typeof entry === 'object' && entry !== null && 'userInfo' in entry,
              ) as Record<string, unknown> | undefined);
            const userInfo = (creatorData as { userInfo?: Record<string, unknown> })?.userInfo;
            const videoList = (creatorData as { videoList?: Array<Record<string, unknown>> })
              ?.videoList;

            if (userInfo && userInfo.uniqueId) {
              profileFound = true;
              uniqueId = String(userInfo.uniqueId);
              if (!nickname) nickname = String(userInfo.nickname || uniqueId);
              if (!avatarUrl) avatarUrl = wrapProxy(String(userInfo.avatarThumbUrl || ''));
              verified = verified || Boolean(userInfo.verified);
              if (!followerCount) followerCount = Math.max(0, Number(userInfo.followerCount || 0));
              if (!followingCount) followingCount = Math.max(0, Number(userInfo.followingCount || 0));
              if (!heartCount) heartCount = Math.max(0, Number(userInfo.heartCount || 0));
              if (!signature) signature = String(userInfo.signature || '');
              privateAccount = privateAccount || Boolean(userInfo.privateAccount);
            }

            if (Array.isArray(videoList)) {
              for (const v of videoList) {
                if (!v || !v.id || v.privateItem) continue;
                const vid = String(v.id);
                const rawCover = String(v.originCoverUrl || v.coverUrl || v.dynamicCoverUrl || '');
                embedVideos.set(vid, {
                  id: vid,
                  desc: String(v.desc || `@${uniqueId} Video`),
                  coverUrl: wrapProxy(rawCover),
                  playCount: Number(v.playCount || 0),
                });
              }
            }
          } catch {
            // ignore
          }
        }
      }

      // 3) Parse Googlebot SEO Gateway HTML (returns up to ~32 public videos on the profile grid)
      if (botRes.status === 'fulfilled' && botRes.value.ok) {
        const botHtml = await botRes.value.text();
        if (botHtml.length > 2000) {
          profileFound = true;
          // Extract JSON-LD ItemList playCounts/descriptions if present
          const jsonLdStats = new Map<string, { desc: string; playCount: number }>();
          const itemListMatch = botHtml.match(
            /<script type="application\/ld\+json" id="ItemList">([\s\S]*?)<\/script>/,
          );
          if (itemListMatch) {
            try {
              const itemList = JSON.parse(itemListMatch[1]);
              for (const entry of itemList?.itemListElement || []) {
                const urlStr = String(entry?.url || '');
                const idMatch = urlStr.match(/\/video\/(\d+)/);
                if (!idMatch) continue;
                const vid = idMatch[1];
                const watchStat = Array.isArray(entry?.interactionStatistic)
                  ? entry.interactionStatistic.find((s: Record<string, unknown>) =>
                      String((s?.interactionType as Record<string, unknown>)?.['@type'] || '').includes(
                        'WatchAction',
                      ),
                    )
                  : null;
                jsonLdStats.set(vid, {
                  desc: decodeEntities(String(entry?.name || '')),
                  playCount: Number(watchStat?.userInteractionCount || 0),
                });
              }
            } catch {
              // ignore
            }
          }

          // Extract ALL rendered DOM video cards (up to 32 videos)
          const cardRegex =
            /<a[^>]+href="https:\/\/www\.tiktok\.com\/@[^/"]+\/video\/(\d+)"[^>]*>([\s\S]*?)<\/a>/g;
          let cardMatch: RegExpExecArray | null;
          while ((cardMatch = cardRegex.exec(botHtml)) !== null) {
            const vid = cardMatch[1];
            const inner = cardMatch[2];
            if (videoMap.has(vid)) continue;

            const imgSrcMatch = inner.match(/<img[^>]+src="([^"]+)"/i);
            const imgAltMatch = inner.match(/<img[^>]+alt="([^"]*)"/i);
            const viewsMatch = inner.match(/data-e2e="video-views"[^>]*>([^<]+)</i);

            const embedItem = embedVideos.get(vid);
            const ldItem = jsonLdStats.get(vid);

            const rawImg = imgSrcMatch ? decodeEntities(imgSrcMatch[1]) : '';
            const coverUrl = embedItem?.coverUrl || wrapProxy(rawImg);
            const playCount =
              embedItem?.playCount ||
              ldItem?.playCount ||
              (viewsMatch ? parseCompactViews(viewsMatch[1]) : 0);
            const desc =
              embedItem?.desc ||
              ldItem?.desc ||
              (imgAltMatch ? cleanCaption(imgAltMatch[1], nickname || uniqueId) : '') ||
              `@${uniqueId} Video`;

            videoMap.set(vid, {
              id: vid,
              desc,
              coverUrl,
              playCount,
              videoUrl: `https://www.tiktok.com/@${uniqueId}/video/${vid}`,
            });
          }
        }
      }

      // Append any embed videos not already captured by Googlebot DOM
      for (const [vid, item] of embedVideos.entries()) {
        if (!videoMap.has(vid)) {
          videoMap.set(vid, {
            ...item,
            videoUrl: `https://www.tiktok.com/@${uniqueId}/video/${vid}`,
          });
        }
      }

      // Final fallback to WhatsApp OG metadata if profile wasn't resolved yet
      if (!profileFound) {
        const ogRes = await fetch(`https://www.tiktok.com/@${encodedUser}`, {
          redirect: 'error',
          headers: { 'User-Agent': 'WhatsApp/2.23.20.0 A' },
        });
        if (ogRes.ok) {
          const ogHtml = await ogRes.text();
          const getMeta = (prop: string) => {
            const m =
              ogHtml.match(
                new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'),
              ) ||
              ogHtml.match(
                new RegExp(`<meta[^>]+name=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'),
              );
            return m ? decodeEntities(m[1]) : '';
          };
          const ogTitle = getMeta('og:title').replace(/\s+on\s+TikTok$/i, '').trim();
          const ogImage = getMeta('og:image');
          const ogDesc = getMeta('og:description');
          if (ogTitle || ogImage) {
            profileFound = true;
            nickname = ogTitle || cleaned;
            avatarUrl = wrapProxy(ogImage);
            signature = ogDesc;
          }
        }
      }

      if (!profileFound) {
        res.status(404).json({
          error: 'এই ইউজারনেমের কোনো পাবলিক TikTok আইডি খুঁজে পাওয়া যায়নি। সঠিক @username দিন।',
        });
        return;
      }

      const videos = Array.from(videoMap.values());
      res.json({
        profile: {
          username: uniqueId,
          nickname: nickname || uniqueId,
          avatarUrl,
          verified,
          followerCount,
          followingCount,
          heartCount,
          videoCount: videoCount ?? videos.length,
          signature,
          privateAccount,
          videos,
        },
      });
    } catch {
      res.status(502).json({ error: 'TikTok সার্ভার থেকে তথ্য আনা যায়নি, আবার চেষ্টা করুন।' });
    }
  });

  // Register
  app.post('/api/auth/register', async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const emailRaw = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const countryCode = typeof req.body?.countryCode === 'string' ? req.body.countryCode : 'BD';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'সঠিক সম্পূর্ণ নাম লিখুন' });
      return;
    }
    if (!/^[0-9+\-\s]{6,20}$/.test(phone)) {
      res.status(400).json({ error: 'সঠিক মোবাইল নম্বর দিন' });
      return;
    }
    if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      res.status(400).json({ error: 'সঠিক ইমেইল ঠিকানা লিখুন' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
      return;
    }

    const normalizedPhone = phone.replace(/\s+/g, '');
    const validCountries = ['BD', 'IN', 'MM', 'US', 'SA', 'MY'] as const;
    const safeCountry = validCountries.includes(countryCode as (typeof validCountries)[number])
      ? (countryCode as StoredUser['countryCode'])
      : 'BD';

    const randomDigits = String(crypto.randomInt(100000, 999999));
    const userId = `usr_${randomDigits}`;
    const pwHash = hashPassword(password);

    if (isSupabaseConfigured()) {
      try {
        const { user, sessionSecret } = await sbRegisterUser({
          id: userId,
          name,
          phone: normalizedPhone,
          email: emailRaw || null,
          passwordHash: pwHash,
          countryCode: safeCountry,
        });
        const welcomeTpl = PUSH_MESSAGE_TEMPLATES.find((t) => t.id === 'day0_welcome');
        if (welcomeTpl) {
          const fmt = formatPushTemplate(welcomeTpl, user.name);
          await sbCreateNotification({
            id: `notif_welcome_${user.id}`,
            userId: user.id,
            sessionSecret,
            title: fmt.title,
            message: fmt.message,
            ruleKey: `push_${welcomeTpl.id}`,
            category: welcomeTpl.category,
            isPromo: welcomeTpl.promoToBuyVip,
          }).catch(() => {});
        }
        const token = signToken({
          sub: user.id,
          role: 'user',
          ss: sessionSecret,
          exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
        });
        res.status(201).json({ token, user });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const duplicate = store.users.find(
      (u) => u.phone === normalizedPhone || (emailRaw && u.email === emailRaw),
    );
    if (duplicate) {
      res.status(409).json({ error: 'এই মোবাইল নম্বর বা ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে' });
      return;
    }

    const newUser: StoredUser = {
      id: userId,
      name,
      phone: normalizedPhone,
      email: emailRaw || null,
      avatarDataUrl: null,
      passwordHash: pwHash,
      countryCode: safeCountry,
      vipStatus: 'none',
      vipPlan: null,
      vipExpiresAt: null,
      triggeredAutoNotifs: [],
      sentNotifVariantIds: [],
      notifDailyCounts: {},
      createdAt: new Date().toISOString(),
    };

    store.users.unshift(newUser);
    syncUserAutoNotifications(newUser);
    saveStore();

    const token = signToken({
      sub: newUser.id,
      role: 'user',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  function normalizePhoneKey(raw: string): string {
    const stripped = raw.replace(/[\s\-()+]/g, '');
    if (stripped.startsWith('8801') && stripped.length === 13) {
      return stripped.slice(2); // normalize 88017... -> 017...
    }
    return stripped;
  }

  // Login
  app.post('/api/auth/login', async (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'মোবাইল নম্বর/ইমেইল এবং পাসওয়ার্ড দিন' });
      return;
    }

    if (isSupabaseConfigured()) {
      try {
        const candidates = await sbAuthLookup(identifier);
        const match = candidates.find((c) => verifyPassword(password, c.passwordHash));
        if (!match) {
          res.status(401).json({ error: 'মোবাইল নম্বর/ইমেইল অথবা পাসওয়ার্ড সঠিক নয়' });
          return;
        }
        const loginFmt = formatEventNotification('login', 'BN', { name: match.user.name });
        await sbCreateNotification({
          id: `notif_login_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          userId: match.user.id,
          sessionSecret: match.sessionSecret,
          title: loginFmt.title,
          message: loginFmt.message,
          ruleKey: 'event_login',
          category: 'creator_dashboard',
          isPromo: false,
        }).catch(() => {});
        const token = signToken({
          sub: match.user.id,
          role: 'user',
          ss: match.sessionSecret,
          exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
        });
        res.json({ token, user: match.user });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const normalizedTrimLower = identifier.trim().toLowerCase();
    const normalizedLower = identifier.toLowerCase().replace(/\s+/g, '');
    const normalizedPhone = normalizePhoneKey(identifier);
    const candidates = store.users.filter(
      (u) =>
        u.id.toLowerCase() === normalizedLower ||
        normalizePhoneKey(u.phone) === normalizedPhone ||
        (u.email && u.email.toLowerCase() === normalizedLower) ||
        u.name.trim().toLowerCase() === normalizedTrimLower ||
        u.name.toLowerCase().replace(/\s+/g, '') === normalizedLower,
    );
    const user = candidates.find((u) => verifyPassword(password, u.passwordHash));

    if (!user) {
      res.status(401).json({ error: 'মোবাইল নম্বর/ইমেইল অথবা পাসওয়ার্ড সঠিক নয়' });
      return;
    }

    reconcileUserVipStatus(user, store.payments);
    const loginFmt = formatEventNotification('login', 'BN', { name: user.name });
    store.notifications.unshift({
      id: `notif_login_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      userId: user.id,
      ruleKey: 'event_login',
      category: 'creator_dashboard',
      isPromo: false,
      title: loginFmt.title,
      message: loginFmt.message,
      readBy: [],
      viewedBy: {},
      deletedBy: [],
      createdAt: new Date().toISOString(),
    });
    saveStore();

    const token = signToken({
      sub: user.id,
      role: 'user',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });
    res.json({ token, user: sanitizeUser(user) });
  });

  // Current user
  app.get('/api/auth/me', requireUser, (req: AuthedRequest, res) => {
    if (req.sbBundle) {
      res.json({
        user: req.sbBundle.user,
        supportUnreadCount: req.sbBundle.supportUnreadCount ?? 0,
      });
      return;
    }
    const user = req.user!;
    if (reconcileUserVipStatus(user, store.payments)) {
      saveStore();
    }
    const supportUnreadCount = store.supportChatMeta?.[user.id]?.userUnreadCount ?? 0;
    res.json({ user: sanitizeUser(user), supportUnreadCount });
  });

  app.patch('/api/auth/country', requireUser, async (req: AuthedRequest, res) => {
    const code = typeof req.body?.countryCode === 'string' ? req.body.countryCode : '';
    const validCountries = ['BD', 'IN', 'MM', 'US', 'SA', 'MY'] as const;
    if (validCountries.includes(code as (typeof validCountries)[number])) {
      const typedCode = code as StoredUser['countryCode'];
      const langMap: Record<StoredUser['countryCode'], 'BN' | 'HI' | 'MY' | 'EN' | 'AR' | 'MS'> = {
        BD: 'BN',
        IN: 'HI',
        MM: 'MY',
        US: 'EN',
        SA: 'AR',
        MY: 'MS',
      };
      if (isSupabaseConfigured() && req.userSessionSecret) {
        try {
          const updated = await sbUpdateUserProfile({
            userId: req.user!.id,
            sessionSecret: req.userSessionSecret,
            countryCode: typedCode,
          });
          const fmt = formatEventNotification('country_changed', langMap[typedCode], {
            name: updated.name,
            countryCode: typedCode,
          });
          await sbCreateNotification({
            id: `notif_country_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
            userId: updated.id,
            sessionSecret: req.userSessionSecret,
            title: fmt.title,
            message: fmt.message,
            ruleKey: `event_country_changed|${typedCode}`,
            category: 'creator_dashboard',
            isPromo: false,
          }).catch(() => {});
          res.json({ user: updated });
        } catch (err) {
          handleSupabaseError(res, err);
        }
        return;
      }

      req.user!.countryCode = typedCode;
      const fmt = formatEventNotification('country_changed', langMap[typedCode], {
        name: req.user!.name,
        countryCode: typedCode,
      });
      store.notifications.unshift({
        id: `notif_country_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        userId: req.user!.id,
        ruleKey: `event_country_changed|${typedCode}`,
        category: 'creator_dashboard',
        isPromo: false,
        title: fmt.title,
        message: fmt.message,
        readBy: [],
        viewedBy: {},
        deletedBy: [],
        createdAt: new Date().toISOString(),
      });
      saveStore();
    }
    res.json({ user: sanitizeUser(req.user!) });
  });

  // Update Profile & Avatar
  app.patch('/api/auth/profile', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    let nextName: string | undefined;
    let nextEmail: string | null | undefined;
    let nextAvatar: string | undefined;
    let nextPasswordHash: string | undefined;

    if (typeof req.body?.name === 'string') {
      const n = req.body.name.trim();
      if (n.length < 2 || n.length > 80) {
        res.status(400).json({ error: 'সঠিক নাম লিখুন' });
        return;
      }
      nextName = n;
      user.name = n;
    }
    if (typeof req.body?.email === 'string') {
      const em = req.body.email.trim().toLowerCase();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        res.status(400).json({ error: 'সঠিক ইমেইল দিন' });
        return;
      }
      const resolvedEmail = em || null;
      nextEmail = resolvedEmail;
      user.email = resolvedEmail;
    }
    if (typeof req.body?.avatarDataUrl === 'string' && req.body.avatarDataUrl.length > 0) {
      if (!isValidImageDataUrl(req.body.avatarDataUrl)) {
        res.status(400).json({ error: 'প্রোফাইল ছবি PNG/JPG/WEBP (সর্বোচ্চ ৪MB) হতে হবে' });
        return;
      }
      nextAvatar = req.body.avatarDataUrl;
      user.avatarDataUrl = nextAvatar;
    }
    if (typeof req.body?.newPassword === 'string' && req.body.newPassword.length > 0) {
      if (req.body.newPassword.length < 6) {
        res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
        return;
      }
      nextPasswordHash = hashPassword(req.body.newPassword);
      user.passwordHash = nextPasswordHash;
    }

    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const updated = await sbUpdateUserProfile({
          userId: user.id,
          sessionSecret: req.userSessionSecret,
          name: nextName,
          email: nextEmail,
          avatarDataUrl: nextAvatar,
          newPasswordHash: nextPasswordHash,
        });
        res.json({ user: updated });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    saveStore();
    res.json({ user: sanitizeUser(user) });
  });

  function wrapSocialImageUrl(rawImgUrl: string): string {
    if (!rawImgUrl) return '';
    if (rawImgUrl.startsWith('/api/social/image?url=')) return rawImgUrl;
    try {
      const parsed = new URL(rawImgUrl);
      if (parsed.protocol !== 'https:') return '';
      const host = parsed.hostname.toLowerCase();
      const allowedSuffixes = [
        '.tiktokcdn.com',
        '.tiktokcdn-us.com',
        '.tiktokcdn-eu.com',
        '.tiktokv.com',
        '.ibytedtos.com',
        '.byteoversea.com',
        '.fbcdn.net',
        '.fbsbx.com',
      ];
      const isTikTokApiImg =
        host === 'www.tiktok.com' &&
        parsed.pathname === '/api/img/' &&
        /^\d+$/.test(parsed.searchParams.get('itemId') || '');
      if (allowedSuffixes.some((s) => host.endsWith(s)) || isTikTokApiImg) {
        return `/api/social/image?url=${encodeURIComponent(parsed.toString())}`;
      }
      return '';
    } catch {
      return '';
    }
  }

  function decodeHtmlEntitiesLite(str: string): string {
    return str
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  async function resolveSocialPostMetadata(
    link: string,
    platform: 'tiktok' | 'facebook',
  ): Promise<{ videoTitle: string; thumbnailUrl: string; authorHandle: string }> {
    let videoTitle = '';
    let thumbnailUrl = '';
    let authorHandle = '';

    try {
      const parsed = new URL(link);
      const host = parsed.hostname.toLowerCase();

      if (platform === 'tiktok' || host.endsWith('tiktok.com')) {
        const handleMatch = parsed.pathname.match(/\/@([a-zA-Z0-9._]+)/);
        if (handleMatch) authorHandle = handleMatch[1];
        const videoIdMatch = parsed.pathname.match(/\/video\/(\d+)/);
        const videoId = videoIdMatch ? videoIdMatch[1] : '';

        try {
          const oembedRes = await fetch(
            `https://www.tiktok.com/oembed?url=${encodeURIComponent(link)}`,
            {
              redirect: 'error',
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
                Accept: 'application/json',
              },
              signal: AbortSignal.timeout(4500),
            },
          );
          if (oembedRes.ok) {
            const data = (await oembedRes.json()) as Record<string, unknown>;
            const rawTitle = typeof data.title === 'string' ? data.title.trim() : '';
            const rawAuthorName = typeof data.author_name === 'string' ? data.author_name.trim() : '';
            const rawAuthorUnique =
              typeof data.author_unique_id === 'string' ? data.author_unique_id.trim() : '';
            const rawThumb =
              typeof data.thumbnail_url === 'string' ? data.thumbnail_url.trim() : '';

            if (rawAuthorUnique) authorHandle = rawAuthorUnique;
            else if (!authorHandle && rawAuthorName) authorHandle = rawAuthorName;

            if (rawTitle) {
              videoTitle = rawTitle.slice(0, 180);
            } else if (rawAuthorName || authorHandle) {
              videoTitle = `${rawAuthorName || `@${authorHandle}`}-এর ভিডিও`;
            }

            if (rawThumb) {
              thumbnailUrl = wrapSocialImageUrl(rawThumb);
            }
          }
        } catch {
          // Ignore transient TikTok oEmbed timeout
        }

        if (!thumbnailUrl && videoId) {
          thumbnailUrl = wrapSocialImageUrl(`https://www.tiktok.com/api/img/?itemId=${videoId}`);
        }
        if (!videoTitle && authorHandle) {
          videoTitle = `@${authorHandle}-এর ভিডিও`;
        }
      } else if (platform === 'facebook' || host.endsWith('facebook.com') || host === 'fb.watch') {
        const cleanParts = parsed.pathname.split('/').filter(Boolean);
        if (cleanParts.length > 0 && cleanParts[0] !== 'reel' && cleanParts[0] !== 'share' && cleanParts[0] !== 'watch') {
          authorHandle = cleanParts[0].slice(0, 48);
        }
        try {
          const fbRes = await fetch(parsed.toString(), {
            redirect: 'error',
            headers: {
              'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
              Accept: 'text/html,application/xhtml+xml',
            },
            signal: AbortSignal.timeout(4000),
          });
          if (fbRes.ok) {
            const html = await fbRes.text();
            const ogTitle = html.match(/<meta\s+(?:property|name)="og:title"\s+content="([^"]+)"/i);
            const ogImg = html.match(/<meta\s+(?:property|name)="og:image"\s+content="([^"]+)"/i);
            if (ogTitle?.[1]) {
              const cleaned = decodeHtmlEntitiesLite(ogTitle[1]);
              if (cleaned && !/^log into facebook/i.test(cleaned)) {
                videoTitle = cleaned.slice(0, 180);
              }
            }
            if (ogImg?.[1]) {
              thumbnailUrl = wrapSocialImageUrl(decodeHtmlEntitiesLite(ogImg[1]));
            }
          }
        } catch {
          // Ignore Facebook scrape errors
        }
        if (!videoTitle) {
          videoTitle = parsed.pathname.includes('/reel')
            ? authorHandle
              ? `${authorHandle} • Facebook Reel`
              : 'Facebook Reel ভিডিও'
            : authorHandle
            ? `${authorHandle}-এর পোস্ট`
            : 'Facebook প্রমোশন ভিডিও';
        }
      }
    } catch {
      // Ignore malformed URLs
    }

    return { videoTitle, thumbnailUrl, authorHandle };
  }

  // User Campaigns
  app.get('/api/campaigns', requireUser, async (req: AuthedRequest, res) => {
    if (req.sbBundle && req.userSessionSecret) {
      const list = req.sbBundle.campaigns;
      const toEnrich = list.filter((c) => !c.thumbnailUrl || !c.videoTitle).slice(0, 2);
      if (toEnrich.length > 0) {
        await Promise.all(
          toEnrich.map(async (camp) => {
            const meta = await resolveSocialPostMetadata(camp.link, camp.platform);
            if (!camp.videoTitle && meta.videoTitle) camp.videoTitle = meta.videoTitle;
            if (!camp.thumbnailUrl && meta.thumbnailUrl) camp.thumbnailUrl = meta.thumbnailUrl;
            if (!camp.authorHandle && meta.authorHandle) camp.authorHandle = meta.authorHandle;
            await sbEnrichCampaign({
              userId: req.user!.id,
              sessionSecret: req.userSessionSecret!,
              campaignId: camp.id,
              videoTitle: camp.videoTitle,
              thumbnailUrl: camp.thumbnailUrl,
              authorHandle: camp.authorHandle,
            }).catch(() => {});
          }),
        );
      }
      res.json({ campaigns: list });
      return;
    }

    advanceCampaignDelivery();
    const list = store.campaigns.filter((c) => c.userId === req.user!.id);
    const toEnrich = list
      .filter((c) => !c.metadataChecked && (!c.thumbnailUrl || !c.videoTitle))
      .slice(0, 3);
    if (toEnrich.length > 0) {
      let enrichedAny = false;
      await Promise.all(
        toEnrich.map(async (camp) => {
          const meta = await resolveSocialPostMetadata(camp.link, camp.platform);
          if (!camp.videoTitle && meta.videoTitle) {
            camp.videoTitle = meta.videoTitle;
            enrichedAny = true;
          }
          if (!camp.thumbnailUrl && meta.thumbnailUrl) {
            camp.thumbnailUrl = meta.thumbnailUrl;
            enrichedAny = true;
          }
          if (!camp.authorHandle && meta.authorHandle) {
            camp.authorHandle = meta.authorHandle;
            enrichedAny = true;
          }
          camp.metadataChecked = true;
          enrichedAny = true;
        }),
      );
      if (enrichedAny) saveStore();
    }
    res.json({ campaigns: list });
  });

  app.post('/api/campaigns', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    if (user.vipStatus !== 'active') {
      res.status(403).json({ error: 'ক্যাম্পেইন শুরু করতে সক্রিয় VIP সাবস্ক্রিপশন প্রয়োজন' });
      return;
    }

    const rawPlatform = typeof req.body?.platform === 'string' ? req.body.platform : '';
    const contentType =
      req.body?.contentType === 'photo' || req.body?.contentType === 'post' ? req.body.contentType : 'video';
    const link = typeof req.body?.link === 'string' ? req.body.link.trim() : '';
    const packageId = typeof req.body?.packageId === 'string' ? req.body.packageId : '';

    if (!isValidHttpUrl(link)) {
      res.status(400).json({ error: 'সঠিক https:// পোস্ট বা ভিডিও লিংক দিন' });
      return;
    }

    const spec = PACKAGE_SPEC[packageId];
    if (!spec) {
      res.status(400).json({ error: 'সঠিক প্যাকেজ নির্বাচন করুন' });
      return;
    }
    if (rawPlatform && rawPlatform !== spec.platform) {
      res.status(400).json({ error: 'প্ল্যাটফর্ম ও প্যাকেজ মিলছে না' });
      return;
    }

    let videoTitle =
      typeof req.body?.videoTitle === 'string' ? req.body.videoTitle.trim().slice(0, 180) : '';
    let thumbnailUrl =
      typeof req.body?.thumbnailUrl === 'string'
        ? wrapSocialImageUrl(req.body.thumbnailUrl.trim())
        : '';
    let authorHandle =
      typeof req.body?.authorHandle === 'string'
        ? req.body.authorHandle.replace(/^@+/, '').trim().slice(0, 48)
        : '';

    if (!videoTitle || !thumbnailUrl) {
      const fetchedMeta = await resolveSocialPostMetadata(link, spec.platform);
      if (!videoTitle && fetchedMeta.videoTitle) videoTitle = fetchedMeta.videoTitle;
      if (!thumbnailUrl && fetchedMeta.thumbnailUrl) thumbnailUrl = fetchedMeta.thumbnailUrl;
      if (!authorHandle && fetchedMeta.authorHandle) authorHandle = fetchedMeta.authorHandle;
    }

    const targetViews = applyOrganicVariance(spec.views);
    const targetLikes = applyOrganicVariance(spec.likes);
    const targetComments = applyOrganicVariance(spec.comments);
    const targetFollowers = applyOrganicVariance(spec.followers);
    const durationHours = spec.minHours + Math.random() * (spec.maxHours - spec.minHours);
    const durationMs = Math.round(durationHours * 3600 * 1000);
    const nowMs = Date.now();
    const campId = `cmp_${crypto.randomBytes(5).toString('hex')}`;
    const startAtIso = new Date(nowMs + CAMPAIGN_START_DELAY_MS).toISOString();

    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const campaign = await sbCreateCampaign({
          id: campId,
          userId: user.id,
          sessionSecret: req.userSessionSecret,
          platform: spec.platform,
          contentType,
          link,
          packageId,
          packageName: spec.name,
          targetViews,
          targetLikes,
          targetComments,
          targetFollowers,
          speedLabel: spec.speedLabel,
          durationMs,
          startAt: startAtIso,
          videoTitle: videoTitle || undefined,
          thumbnailUrl: thumbnailUrl || undefined,
          authorHandle: authorHandle || undefined,
        });
        res.status(201).json({ campaign });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const campaign: StoredCampaign = {
      id: campId,
      userId: user.id,
      userName: user.name,
      platform: spec.platform,
      contentType,
      link,
      packageId,
      packageName: spec.name,
      targetViews,
      targetLikes,
      targetComments,
      targetFollowers,
      deliveredViews: 0,
      deliveredLikes: 0,
      deliveredComments: 0,
      deliveredFollowers: 0,
      status: 'pending',
      speedLabel: spec.speedLabel,
      durationMs,
      startAt: startAtIso,
      videoTitle: videoTitle || undefined,
      thumbnailUrl: thumbnailUrl || undefined,
      authorHandle: authorHandle || undefined,
      metadataChecked: true,
      createdAt: new Date(nowMs).toISOString(),
    };

    store.campaigns.unshift(campaign);
    const pendingFmt = formatEventNotification('campaign_pending', 'BN', {
      name: user.name,
      platform: spec.platform,
      packageName: spec.name,
    });
    store.notifications.unshift({
      id: `notif_camp_pend_${campaign.id}`,
      userId: user.id,
      ruleKey: `event_campaign_pending|${spec.platform}|${spec.name}`,
      category: 'campaign_management',
      isPromo: false,
      title: pendingFmt.title,
      message: pendingFmt.message,
      readBy: [],
      viewedBy: {},
      deletedBy: [],
      createdAt: campaign.createdAt,
    });
    saveStore();
    res.status(201).json({ campaign });
  });

  // User Payments (supports any country's localized gateway id)
  app.get('/api/payments', requireUser, (req: AuthedRequest, res) => {
    if (req.sbBundle) {
      res.json({ payments: req.sbBundle.payments });
      return;
    }
    const cutoff = Date.now() - 60 * 60 * 1000;
    const prevLen = store.payments.length;
    store.payments = store.payments.filter((p) => {
      if (p.status !== 'rejected') return true;
      const ts = Date.parse(p.reviewedAt || p.createdAt);
      return !Number.isFinite(ts) || ts > cutoff;
    });
    if (store.payments.length !== prevLen) saveStore();
    const list = store.payments.filter((p) => p.userId === req.user!.id);
    res.json({ payments: list });
  });

  app.post('/api/payments', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    const rawPlanId = req.body?.planId;
    if (rawPlanId !== '3m' && rawPlanId !== '1y' && rawPlanId !== '2y') {
      res.status(400).json({ error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' });
      return;
    }
    const planId: '3m' | '1y' | '2y' = rawPlanId;

    // 3-month VIP Pro plan is strictly unlocked 24 hours after account creation
    if (planId === '3m') {
      const createdMs = new Date(user.createdAt).getTime();
      const elapsedMs = Number.isFinite(createdMs) ? Date.now() - createdMs : 0;
      const requiredMs = 24 * 60 * 60 * 1000;
      if (elapsedMs < requiredMs) {
        res.status(403).json({
          error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
        });
        return;
      }
    }

    const allowedGateways = [
      'bkash',
      'nagad',
      'upi',
      'phonepe',
      'kpay',
      'wavepay',
      'paypal',
      'cashapp',
      'stcpay',
      'mada',
      'tng',
      'duitnow',
      'visa_dual',
      'mastercard_dual',
      'amex_dual',
    ];
    const gatewayRaw = typeof req.body?.gateway === 'string' ? req.body.gateway.trim().toLowerCase() : 'bkash';
    const gateway = allowedGateways.includes(gatewayRaw) ? gatewayRaw : 'bkash';
    const trxId = typeof req.body?.trxId === 'string' ? req.body.trxId.trim().toUpperCase().slice(0, 50) : '';
    const senderPhone = typeof req.body?.senderPhone === 'string' ? req.body.senderPhone.trim() : '';
    const amountDisplay = typeof req.body?.amountDisplay === 'string' ? req.body.amountDisplay.trim() : '';
    const screenshot =
      typeof req.body?.screenshotDataUrl === 'string' && req.body.screenshotDataUrl.length > 0
        ? req.body.screenshotDataUrl
        : null;

    if (senderPhone.length < 3 || senderPhone.length > 60) {
      res.status(400).json({ error: 'পেমেন্ট প্রেরকের নম্বর বা অ্যাকাউন্ট সঠিকভাবে দিন' });
      return;
    }
    if (screenshot && !isValidImageDataUrl(screenshot)) {
      res.status(400).json({ error: 'স্ক্রিনশট অবশ্যই PNG/JPG/WEBP ইমেজ (সর্বোচ্চ ৪MB) হতে হবে' });
      return;
    }

    const activeSettings = req.sbBundle ? req.sbBundle.settings : store.settings;
    const amountBDT =
      planId === '2y'
        ? activeSettings.vip2YearPriceBDT
        : planId === '3m'
        ? activeSettings.vip3MonthPriceBDT || 700
        : activeSettings.vip1YearPriceBDT;
    const payId = `pay_${crypto.randomBytes(5).toString('hex')}`;

    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const result = await sbSubmitPayment({
          id: payId,
          userId: user.id,
          sessionSecret: req.userSessionSecret,
          planId,
          amountBDT,
          amountDisplay: amountDisplay || `৳${amountBDT}`,
          gateway,
          trxId,
          senderPhone,
          screenshotDataUrl: screenshot,
        });
        res.status(201).json(result);
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const payment: StoredPayment = {
      id: payId,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      planId,
      amountBDT,
      amountDisplay: amountDisplay || `৳${amountBDT}`,
      gateway,
      trxId,
      senderPhone,
      screenshotDataUrl: screenshot,
      status: 'pending',
      adminNote: '',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };

    store.payments.unshift(payment);
    if (user.vipStatus !== 'active') {
      user.vipStatus = 'pending';
    }

    store.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      title: 'পেমেন্ট তথ্য জমা হয়েছে',
      message: trxId
        ? `${gateway.toUpperCase()} (${senderPhone}) • TrxID ${trxId} যাচাইয়ের জন্য জমা হয়েছে।`
        : `${gateway.toUpperCase()} (${senderPhone}) পেমেন্ট যাচাইয়ের জন্য জমা হয়েছে।`,
      readBy: [],
      createdAt: new Date().toISOString(),
    });

    saveStore();
    res.status(201).json({ payment, user: sanitizeUser(user) });
  });

  // Pro Activation Code verification (strictly accepts only the official ViralBoost Pro code)
  const VIP_PRO_CODE_SHA256 =
    'e526846e4accbdd5541dac85d02be485375eb188aaacb6f1c7bba71c2b7a93af';

  app.post('/api/payments/activate-code', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

    if (!rawCode) {
      res.status(400).json({
        error: 'পেমেন্ট তথ্য যাচাই সম্পন্ন হলেই Support Team থেকে VIP Pro সক্রিয় হবে।',
      });
      return;
    }

    const submittedDigest = crypto.createHash('sha256').update(rawCode).digest();
    const expectedDigest = Buffer.from(VIP_PRO_CODE_SHA256, 'hex');
    if (
      submittedDigest.length !== expectedDigest.length ||
      !crypto.timingSafeEqual(submittedDigest, expectedDigest)
    ) {
      res.status(403).json({
        error:
          'Support Team আপনার পেমেন্ট তথ্য যাচাই করছে। যাচাই সম্পন্ন হলেই VIP Pro সক্রিয় হয়ে যাবে।',
      });
      return;
    }

    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const result = await sbActivateProCode(user.id, req.userSessionSecret);
        res.json(result);
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const pendingPayments = store.payments.filter(
      (p) => p.userId === user.id && p.status === 'pending',
    );
    if (pendingPayments.length === 0 && user.vipStatus !== 'pending') {
      res.status(400).json({ error: 'প্রথমে সাবস্ক্রিপশনের জন্য আবেদন করুন' });
      return;
    }

    const nowIso = new Date().toISOString();
    const targetPayment = pendingPayments[0];
    const planId: '3m' | '1y' | '2y' = targetPayment?.planId || '1y';

    for (const p of pendingPayments) {
      p.status = 'approved';
      p.reviewedAt = nowIso;
      p.adminNote = 'Activated via ViralBoost Pro Support Code';
    }

    const months = planId === '2y' ? 24 : planId === '3m' ? 3 : 12;
    const expiry = new Date();
    expiry.setMonth(expiry.getMonth() + months);

    user.vipStatus = 'active';
    user.vipPlan = planId;
    user.vipExpiresAt = expiry.toISOString();

    onVipActivatedNotifications(user);

    saveStore();
    const userPayments = store.payments.filter((p) => p.userId === user.id);
    res.json({
      user: sanitizeUser(user),
      payments: userPayments,
      planId,
    });
  });

  // Real Stripe Dual Currency Card endpoints
  app.get('/api/payments/card-config', (_req, res) => {
    const stripe = getStripeClient();
    const publishableKey = process.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim() || '';
    const validPubKey = /^pk_(test|live)_/.test(publishableKey) ? publishableKey : null;
    res.json({
      configured: Boolean(stripe && validPubKey),
      publishableKey: stripe && validPubKey ? validPubKey : null,
    });
  });

  app.post('/api/payments/create-intent', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({
        error: 'কার্ড পেমেন্ট গেটওয়ে এখনও কনফিগার করা হয়নি',
      });
      return;
    }

    const rawPlanId = req.body?.planId;
    if (rawPlanId !== '3m' && rawPlanId !== '1y' && rawPlanId !== '2y') {
      res.status(400).json({ error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' });
      return;
    }
    const planId: '3m' | '1y' | '2y' = rawPlanId;

    if (planId === '3m') {
      const createdMs = new Date(user.createdAt).getTime();
      const elapsedMs = Number.isFinite(createdMs) ? Date.now() - createdMs : 0;
      if (elapsedMs < 24 * 60 * 60 * 1000) {
        res.status(403).json({
          error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
        });
        return;
      }
    }

    const gatewayRaw = typeof req.body?.gateway === 'string' ? req.body.gateway.trim().toLowerCase() : '';
    const gateway =
      gatewayRaw === 'mastercard_dual' || gatewayRaw === 'amex_dual' ? gatewayRaw : 'visa_dual';

    const activeSettings = req.sbBundle ? req.sbBundle.settings : store.settings;
    const amountBDT =
      planId === '2y'
        ? activeSettings.vip2YearPriceBDT
        : planId === '3m'
        ? activeSettings.vip3MonthPriceBDT || 700
        : activeSettings.vip1YearPriceBDT;

    const amountCents = Math.max(50, Math.round(amountBDT * 0.0085 * 100));

    try {
      const intent = await stripe.paymentIntents.create({
        amount: amountCents,
        currency: 'usd',
        allowed_payment_method_types: ['card'],
        description: `ViralBoost Pro ${planId.toUpperCase()} VIP (${gateway})`,
        metadata: {
          userId: user.id,
          planId,
          gateway,
          amountBDT: String(amountBDT),
        },
      });

      res.json({
        clientSecret: intent.client_secret,
        intentId: intent.id,
        amountCents,
        currency: 'usd',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Stripe payment initialization failed';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/payments/confirm-stripe', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    const stripe = getStripeClient();
    if (!stripe) {
      res.status(503).json({ error: 'কার্ড পেমেন্ট গেটওয়ে কনফিগার করা হয়নি' });
      return;
    }

    const paymentIntentId =
      typeof req.body?.paymentIntentId === 'string' ? req.body.paymentIntentId.trim() : '';
    const rawPlanId = req.body?.planId;
    const gatewayRaw = typeof req.body?.gateway === 'string' ? req.body.gateway.trim().toLowerCase() : '';
    const cardholderName =
      typeof req.body?.cardholderName === 'string'
        ? req.body.cardholderName.trim().slice(0, 60)
        : user.name;

    if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) {
      res.status(400).json({ error: 'অবৈধ পেমেন্ট আইডি' });
      return;
    }
    if (rawPlanId !== '3m' && rawPlanId !== '1y' && rawPlanId !== '2y') {
      res.status(400).json({ error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' });
      return;
    }
    const planId: '3m' | '1y' | '2y' = rawPlanId;

    // Prevent replay of an already-credited PaymentIntent
    const existingList = req.sbBundle ? req.sbBundle.payments : store.payments;
    const existing = existingList.find((p) => p.trxId === paymentIntentId);
    if (existing) {
      res.json({ payment: existing, user: req.sbBundle ? req.sbBundle.user : sanitizeUser(user) });
      return;
    }

    try {
      const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
        expand: ['latest_charge'],
      });
      if (intent.status !== 'succeeded') {
        res.status(402).json({ error: 'কার্ড পেমেন্ট সম্পূর্ণ হয়নি, অনুগ্রহ করে আবার চেষ্টা করুন' });
        return;
      }
      if (intent.metadata?.userId !== user.id || intent.metadata?.planId !== planId) {
        res.status(403).json({ error: 'পেমেন্ট তথ্য অ্যাকাউন্টের সাথে মেলেনি' });
        return;
      }

      const activeSettings = req.sbBundle ? req.sbBundle.settings : store.settings;
      const amountBDT =
        planId === '2y'
          ? activeSettings.vip2YearPriceBDT
          : planId === '3m'
          ? activeSettings.vip3MonthPriceBDT || 700
          : activeSettings.vip1YearPriceBDT;

      const charge =
        typeof intent.latest_charge === 'object' && intent.latest_charge !== null
          ? intent.latest_charge
          : null;
      const cardDetails = charge?.payment_method_details?.card;
      const brandLabel = (cardDetails?.brand || gatewayRaw.replace('_dual', '') || 'card').toUpperCase();
      const last4 = cardDetails?.last4 ? `•••• ${cardDetails.last4}` : 'CARD';
      const usdAmount = `$${(intent.amount / 100).toFixed(2)} USD`;

      const gateway =
        gatewayRaw === 'mastercard_dual' || gatewayRaw === 'amex_dual' ? gatewayRaw : 'visa_dual';
      const payId = `pay_${crypto.randomBytes(5).toString('hex')}`;

      if (isSupabaseConfigured() && req.userSessionSecret) {
        const result = await sbConfirmStripePayment({
          id: payId,
          userId: user.id,
          sessionSecret: req.userSessionSecret,
          planId,
          amountBDT,
          amountDisplay: `${usdAmount} (৳${amountBDT})`,
          gateway,
          trxId: intent.id,
          senderPhone: `${brandLabel} ${last4} (${cardholderName})`,
        });
        res.status(201).json(result);
        return;
      }

      const payment: StoredPayment = {
        id: payId,
        userId: user.id,
        userName: user.name,
        userPhone: user.phone,
        planId,
        amountBDT,
        amountDisplay: `${usdAmount} (৳${amountBDT})`,
        gateway,
        trxId: intent.id,
        senderPhone: `${brandLabel} ${last4} (${cardholderName})`,
        screenshotDataUrl: null,
        status: 'approved',
        adminNote: 'Instant Dual Currency Card Verified via Stripe',
        createdAt: new Date().toISOString(),
        reviewedAt: new Date().toISOString(),
      };

      const months = planId === '2y' ? 24 : planId === '3m' ? 3 : 12;
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + months);
      user.vipStatus = 'active';
      user.vipPlan = planId;
      user.vipExpiresAt = expiry.toISOString();

      store.payments.unshift(payment);
      onVipActivatedNotifications(user);

      saveStore();
      res.status(201).json({ payment, user: sanitizeUser(user) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Stripe verification failed';
      res.status(502).json({ error: msg });
    }
  });

  // Safe Dual Currency Card subscription application (only last 4 digits & brand stored, never PAN/CVV)
  app.post('/api/payments/card-application', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;

    // Defense-in-depth: reject if raw PAN or CVV fields are ever sent
    if (req.body?.cardNumber !== undefined || req.body?.cvv !== undefined || req.body?.cvc !== undefined) {
      res.status(400).json({ error: 'নিরাপত্তার জন্য পূর্ণ কার্ড নম্বর বা CVV পাঠানো যাবে না' });
      return;
    }

    const rawPlanId = req.body?.planId;
    if (rawPlanId !== '3m' && rawPlanId !== '1y' && rawPlanId !== '2y') {
      res.status(400).json({ error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' });
      return;
    }
    const planId: '3m' | '1y' | '2y' = rawPlanId;

    if (planId === '3m') {
      const createdMs = new Date(user.createdAt).getTime();
      const elapsedMs = Number.isFinite(createdMs) ? Date.now() - createdMs : 0;
      if (elapsedMs < 24 * 60 * 60 * 1000) {
        res.status(403).json({
          error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
        });
        return;
      }
    }

    const gatewayRaw = typeof req.body?.gateway === 'string' ? req.body.gateway.trim().toLowerCase() : '';
    const gateway =
      gatewayRaw === 'mastercard_dual' || gatewayRaw === 'amex_dual' ? gatewayRaw : 'visa_dual';

    const last4 = typeof req.body?.last4 === 'string' ? req.body.last4.trim() : '';
    if (!/^\d{4}$/.test(last4)) {
      res.status(400).json({ error: 'কার্ডের শেষ ৪ সংখ্যা সঠিকভাবে দিন' });
      return;
    }

    const cardholderName =
      typeof req.body?.cardholderName === 'string' ? req.body.cardholderName.trim().slice(0, 60) : '';
    if (cardholderName.length < 2) {
      res.status(400).json({ error: 'কার্ডহোল্ডারের নাম লিখুন' });
      return;
    }

    const dualCurrencyEnabled = Boolean(req.body?.dualCurrencyEnabled);
    if (!dualCurrencyEnabled) {
      res.status(400).json({ error: 'ডুয়েল কারেন্সি কার্ড অপশনটি নিশ্চিত করুন' });
      return;
    }

    const brandLabel =
      gateway === 'mastercard_dual' ? 'MASTERCARD' : gateway === 'amex_dual' ? 'AMEX' : 'VISA';

    const activeSettings = req.sbBundle ? req.sbBundle.settings : store.settings;
    const amountBDT =
      planId === '2y'
        ? activeSettings.vip2YearPriceBDT
        : planId === '3m'
        ? activeSettings.vip3MonthPriceBDT || 700
        : activeSettings.vip1YearPriceBDT;
    const usdDisplay = `$${Math.max(0.5, amountBDT * 0.0085).toFixed(2)} USD`;
    const payId = `pay_${crypto.randomBytes(5).toString('hex')}`;

    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const result = await sbSubmitPayment({
          id: payId,
          userId: user.id,
          sessionSecret: req.userSessionSecret,
          planId,
          amountBDT,
          amountDisplay: `${usdDisplay} (৳${amountBDT})`,
          gateway,
          trxId: '',
          senderPhone: `${brandLabel} •••• ${last4} (${cardholderName})`,
          screenshotDataUrl: null,
          adminNote: 'Dual Currency Card Subscription Application (BDT/USD)',
        });
        res.status(201).json(result);
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const payment: StoredPayment = {
      id: payId,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      planId,
      amountBDT,
      amountDisplay: `${usdDisplay} (৳${amountBDT})`,
      gateway,
      trxId: '',
      senderPhone: `${brandLabel} •••• ${last4} (${cardholderName})`,
      screenshotDataUrl: null,
      status: 'pending',
      adminNote: 'Dual Currency Card Subscription Application (BDT/USD)',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };

    store.payments.unshift(payment);
    if (user.vipStatus !== 'active') {
      user.vipStatus = 'pending';
    }

    store.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: user.id,
      title: 'কার্ড সাবস্ক্রিপশন আবেদন জমা হয়েছে',
      message: `${brandLabel} •••• ${last4} (${usdDisplay}) কার্ড আবেদন যাচাইয়ের জন্য জমা হয়েছে। ১–২ ঘণ্টার মধ্যে VIP Pro সক্রিয় হবে।`,
      readBy: [],
      viewedBy: {},
      deletedBy: [],
      createdAt: new Date().toISOString(),
    });

    saveStore();
    res.status(201).json({ payment, user: sanitizeUser(user) });
  });

  // Support Tickets
  app.get('/api/tickets', requireUser, (req: AuthedRequest, res) => {
    if (req.sbBundle) {
      res.json({ tickets: req.sbBundle.tickets });
      return;
    }
    const list = store.tickets.filter((t) => t.userId === req.user!.id);
    res.json({ tickets: list });
  });

  app.post('/api/tickets', requireUser, async (req: AuthedRequest, res) => {
    const user = req.user!;
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : 'General';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (subject.length < 3 || message.length < 5) {
      res.status(400).json({ error: 'বিষয় এবং বিস্তারিত সমস্যা সঠিকভাবে লিখুন' });
      return;
    }

    const ticketId = `tkt_${crypto.randomBytes(5).toString('hex')}`;
    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const ticket = await sbCreateTicket({
          id: ticketId,
          userId: user.id,
          sessionSecret: req.userSessionSecret,
          subject,
          category,
          message,
        });
        res.status(201).json({ ticket });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const now = new Date().toISOString();
    const ticket: StoredTicket = {
      id: ticketId,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      subject,
      category,
      message,
      status: 'open',
      adminReply: null,
      createdAt: now,
      updatedAt: now,
    };

    store.tickets.unshift(ticket);
    saveStore();
    res.status(201).json({ ticket });
  });

  // Direct Two-Way Support Chat (Strictly isolated per user + Support Team replies + Block check)
  app.get('/api/support-chat', async (req, res) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const payload = token ? verifyToken(token) : null;
    const markRead = req.query.markRead === '1';

    if (isSupabaseConfigured() && payload?.role === 'user' && payload.ss) {
      try {
        const bundle = await sbGetUserBundle(payload.sub, payload.ss);
        if (markRead && bundle.supportUnreadCount > 0) {
          await sbUserMarkSupportRead(payload.sub, payload.ss).catch(() => {});
        }
        res.json({
          messages: bundle.supportMessages,
          unreadCount: markRead ? 0 : bundle.supportUnreadCount ?? 0,
          isBlocked: Boolean(bundle.user.isBlocked),
        });
        return;
      } catch (err) {
        handleSupabaseError(res, err);
        return;
      }
    }

    const uid = payload?.role === 'user' ? payload.sub : null;
    const user = uid ? store.users.find((u) => u.id === uid) : null;
    const list = uid && store.supportChats?.[uid] ? store.supportChats[uid] : [];
    const meta = uid ? store.supportChatMeta?.[uid] : undefined;
    if (uid && markRead && meta && meta.userUnreadCount > 0) {
      meta.userUnreadCount = 0;
      saveStore();
    }
    res.json({
      messages: list,
      unreadCount: markRead ? 0 : meta?.userUnreadCount ?? 0,
      isBlocked: Boolean(user?.isBlocked),
    });
  });

  app.post('/api/support-chat/read', requireUser, async (req: AuthedRequest, res) => {
    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        await sbUserMarkSupportRead(req.user!.id, req.userSessionSecret);
        res.json({ ok: true });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }
    if (!store.supportChatMeta) store.supportChatMeta = {};
    const existing = store.supportChatMeta[req.user!.id];
    if (existing && existing.userUnreadCount > 0) {
      existing.userUnreadCount = 0;
      saveStore();
    }
    res.json({ ok: true });
  });

  app.post('/api/support-chat', async (req, res) => {
    const rawMsg = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (rawMsg.length < 1 || rawMsg.length > 800) {
      res.status(400).json({ error: 'অনুগ্রহ করে আপনার বার্তাটি লিখুন' });
      return;
    }

    const fromFaqChip = Boolean(req.body?.fromFaqChip);
    const matchedFaqId = matchSupportFaqQuestion(rawMsg);
    const isFaqChipTap = fromFaqChip && matchedFaqId !== null;

    const rawLang = typeof req.body?.lang === 'string' ? req.body.lang.trim().toUpperCase() : '';
    const lang =
      rawLang === 'EN' ||
      rawLang === 'HI' ||
      rawLang === 'MY' ||
      rawLang === 'AR' ||
      rawLang === 'MS' ||
      rawLang === 'BN'
        ? rawLang
        : 'BN';

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const payload = token ? verifyToken(token) : null;

    if (!payload || payload.role !== 'user') {
      if (isFaqChipTap) {
        const intentReply = generateSupportAutoReply(rawMsg, undefined, lang);
        const nowMs = Date.now();
        res.status(201).json({
          userMessage: {
            id: `msg_${crypto.randomBytes(5).toString('hex')}`,
            sender: 'user',
            text: rawMsg,
            createdAt: new Date(nowMs).toISOString(),
          },
          replyMessage: {
            id: `msg_${crypto.randomBytes(5).toString('hex')}`,
            sender: 'support',
            senderLabel: 'Support Team',
            text: intentReply.text,
            createdAt: new Date(nowMs + 150).toISOString(),
            actionType: intentReply.actionType,
            isAuto: true,
          },
        });
        return;
      }
      res.status(401).json({
        error: 'Support Team-কে সরাসরি মেসেজ পাঠাতে অনুগ্রহ করে প্রথমে লগইন করুন।',
      });
      return;
    }

    let sbBundle: UserBundleResult | null = null;
    if (isSupabaseConfigured()) {
      if (!payload.ss) {
        res.status(401).json({ error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
        return;
      }
      try {
        sbBundle = await sbGetUserBundle(payload.sub, payload.ss);
      } catch (err) {
        handleSupabaseError(res, err);
        return;
      }
    }

    const user = sbBundle
      ? sbBundle.user
      : store.users.find((u) => u.id === payload.sub);

    if (!user) {
      res.status(401).json({ error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({
        error: 'Support Team আপনার অ্যাকাউন্টের মেসেজ সুবিধা সাময়িকভাবে ব্লক করেছে।',
        isBlocked: true,
      });
      return;
    }

    const nowMs = Date.now();
    const userMessage: SupportChatMessage = {
      id: `msg_${crypto.randomBytes(5).toString('hex')}`,
      sender: 'user',
      text: rawMsg,
      createdAt: new Date(nowMs).toISOString(),
    };

    let autoReplyMessage: SupportChatMessage | null = null;
    if (isFaqChipTap) {
      const intentReply = generateSupportAutoReply(rawMsg, user.name, lang);
      autoReplyMessage = {
        id: `msg_${crypto.randomBytes(5).toString('hex')}`,
        sender: 'support',
        senderLabel: 'Support Team',
        text: intentReply.text,
        createdAt: new Date(nowMs + 150).toISOString(),
        actionType: intentReply.actionType,
        isAuto: true,
      };
    }

    if (sbBundle && payload.ss) {
      try {
        const result = await sbUserSendSupportMessage({
          userId: sbBundle.user.id,
          sessionSecret: payload.ss,
          message: userMessage,
          autoReply: autoReplyMessage,
          incrementAdminUnread: !isFaqChipTap,
        });
        res.status(201).json({
          userMessage,
          replyMessage: autoReplyMessage ?? undefined,
          messages: result.messages,
        });
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const code = err instanceof SupabaseRpcError ? err.code : undefined;
        if (code === 'PGRST202' || msg.includes('Could not find the')) {
          const history = autoReplyMessage
            ? [...sbBundle.supportMessages, userMessage, autoReplyMessage].slice(-80)
            : [...sbBundle.supportMessages, userMessage].slice(-80);
          await sbSaveSupportChat(sbBundle.user.id, payload.ss, history);
          res.status(201).json({
            userMessage,
            replyMessage: autoReplyMessage ?? undefined,
            messages: history,
          });
          return;
        }
        handleSupabaseError(res, err);
        return;
      }
    }

    if (!store.supportChats || typeof store.supportChats !== 'object') {
      store.supportChats = {};
    }
    if (!store.supportChatMeta || typeof store.supportChatMeta !== 'object') {
      store.supportChatMeta = {};
    }
    const history = Array.isArray(store.supportChats[user.id]) ? [...store.supportChats[user.id]] : [];
    history.push(userMessage);
    if (autoReplyMessage) history.push(autoReplyMessage);
    store.supportChats[user.id] = history.slice(-80);

    const prevMeta = store.supportChatMeta[user.id] || {
      adminUnreadCount: 0,
      userUnreadCount: 0,
      updatedAt: new Date(nowMs).toISOString(),
    };
    store.supportChatMeta[user.id] = {
      adminUnreadCount: isFaqChipTap ? prevMeta.adminUnreadCount : prevMeta.adminUnreadCount + 1,
      userUnreadCount: 0,
      updatedAt: new Date(nowMs).toISOString(),
    };
    saveStore();

    res.status(201).json({
      userMessage,
      replyMessage: autoReplyMessage ?? undefined,
      messages: store.supportChats[user.id],
    });
  });

  // Notifications
  app.get('/api/notifications', async (req, res) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const payload = token ? verifyToken(token) : null;

    if (isSupabaseConfigured()) {
      try {
        if (payload?.role === 'user' && payload.ss) {
          const bundle = await sbGetUserBundle(payload.sub, payload.ss);
          res.json({ notifications: bundle.notifications });
          return;
        }
        const pub = await sbGetPublicBundle();
        res.json({ notifications: pub.notifications });
        return;
      } catch {
        // Fallback if schema pending
      }
    }

    const userId = payload?.role === 'user' ? payload.sub : null;
    const list = purgeAndSerializeNotifications(userId);
    res.json({ notifications: list });
  });

  const markNotificationsReadForUser = async (req: AuthedRequest, res: Response) => {
    const uid = req.user!.id;
    const rawIds: unknown = req.body?.ids;

    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const ids = Array.isArray(rawIds)
          ? rawIds.filter((v): v is string => typeof v === 'string')
          : undefined;
        const list = await sbMarkNotificationsRead(uid, req.userSessionSecret, ids);
        res.json({ ok: true, notifications: list });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const idFilter =
      Array.isArray(rawIds) && rawIds.length > 0
        ? new Set(rawIds.filter((v): v is string => typeof v === 'string'))
        : null;

    syncUserAutoNotifications(req.user!);

    const nowIso = new Date().toISOString();
    let changed = false;
    for (const n of store.notifications) {
      const visibleToUser =
        (n.userId === 'all' && !(n.deletedBy || []).includes(uid)) || n.userId === uid;
      if (!visibleToUser) continue;
      if (idFilter && !idFilter.has(n.id)) continue;

      if (!n.readBy.includes(uid)) {
        n.readBy.push(uid);
        changed = true;
      }
      if (!n.viewedBy || typeof n.viewedBy !== 'object') {
        n.viewedBy = {};
      }
      if (!n.viewedBy[uid]) {
        n.viewedBy[uid] = nowIso;
        changed = true;
      }
    }
    if (changed) saveStore();

    const list = purgeAndSerializeNotifications(uid);
    res.json({ ok: true, notifications: list });
  };

  app.post('/api/notifications/read', requireUser, markNotificationsReadForUser);
  app.post('/api/notifications/viewed', requireUser, markNotificationsReadForUser);

  app.post('/api/notifications/read-all', requireUser, async (req: AuthedRequest, res) => {
    const uid = req.user!.id;
    if (isSupabaseConfigured() && req.userSessionSecret) {
      try {
        const list = await sbMarkNotificationsRead(uid, req.userSessionSecret);
        res.json({ ok: true, notifications: list });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }
    const nowIso = new Date().toISOString();
    let changed = false;
    for (const n of store.notifications) {
      if ((n.userId === 'all' || n.userId === uid) && !(n.deletedBy || []).includes(uid)) {
        if (!n.readBy.includes(uid)) {
          n.readBy.push(uid);
          changed = true;
        }
        if (!n.viewedBy || typeof n.viewedBy !== 'object') {
          n.viewedBy = {};
        }
        if (!n.viewedBy[uid]) {
          n.viewedBy[uid] = nowIso;
          changed = true;
        }
      }
    }
    if (changed) saveStore();
    const list = purgeAndSerializeNotifications(uid);
    res.json({ ok: true, notifications: list });
  });

  // ---------------- ADMIN PANEL ROUTES ----------------
  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPasscode(password)) {
      res.status(401).json({ error: 'অ্যাডমিন পাসওয়ার্ড সঠিক নয়!' });
      return;
    }
    const token = signToken({
      sub: 'admin_root',
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    if (isSupabaseConfigured()) {
      try {
        const overview = await sbAdminOverview(ADMIN_RPC_PROOF);
        res.json(overview);
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    advanceCampaignDelivery();
    const totalRevenueBDT = store.payments
      .filter((p) => p.status === 'approved')
      .reduce((sum, p) => sum + p.amountBDT, 0);

    const supportChats = Object.entries(store.supportChats || {})
      .map(([userId, messages]) => {
        const meta = store.supportChatMeta?.[userId];
        const lastCreated =
          messages.length > 0 ? messages[messages.length - 1].createdAt : new Date().toISOString();
        return {
          userId,
          messages,
          adminUnreadCount: meta?.adminUnreadCount ?? 0,
          userUnreadCount: meta?.userUnreadCount ?? 0,
          updatedAt: meta?.updatedAt || lastCreated,
        };
      })
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    const unreadSupportChats = supportChats.reduce(
      (sum, c) => sum + (c.adminUnreadCount > 0 ? 1 : 0),
      0,
    );

    res.json({
      stats: {
        totalUsers: store.users.length,
        activeVips: store.users.filter((u) => u.vipStatus === 'active').length,
        pendingPayments: store.payments.filter((p) => p.status === 'pending').length,
        totalRevenueBDT,
        runningCampaigns: store.campaigns.filter((c) => c.status === 'running').length,
        openTickets: store.tickets.filter((t) => t.status !== 'resolved').length,
        unreadSupportChats,
      },
      users: store.users.map(sanitizeUser),
      payments: store.payments,
      campaigns: store.campaigns,
      tickets: store.tickets,
      notifications: store.notifications,
      supportChats,
      schemaNeedsChatUpdate: false,
      settings: store.settings,
    });
  });

  app.get('/api/admin/chat-schema-parts', requireAdmin, (_req, res) => {
    const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      res.status(404).json({ error: 'Schema file not found' });
      return;
    }
    const sqlText = fs.readFileSync(schemaPath, 'utf8');
    const compactSql = (raw: string): string =>
      raw
        .split('\n')
        .filter((line) => !line.trimStart().startsWith('--'))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    const sliceBetween = (startMarker: string, endMarker?: string): string => {
      const s = sqlText.indexOf(startMarker);
      if (s < 0) return '';
      if (!endMarker) return sqlText.slice(s);
      const e = sqlText.indexOf(endMarker, s);
      return e < 0 ? '' : sqlText.slice(s, e);
    };
    const alterBlockColSql =
      'ALTER TABLE public.vb_users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT false; ' +
      'ALTER TABLE public.vb_support_chats ADD COLUMN IF NOT EXISTS admin_unread INTEGER NOT NULL DEFAULT 0; ' +
      'ALTER TABLE public.vb_support_chats ADD COLUMN IF NOT EXISTS user_unread INTEGER NOT NULL DEFAULT 0;';
    const bundleSql = sliceBetween(
      '-- RPC: Full Authenticated User Bundle',
      '-- RPC: Update User Profile / Country / Avatar / Password',
    );
    const userChatRpcSql = sliceBetween(
      '-- RPC: Send Real-Time User Support Chat Message',
      '-- RPC: Create User Notification',
    );
    const adminOverviewSql = sliceBetween(
      '-- RPC: Admin Overview',
      '-- RPC: Admin Approve or Reject Subscription Payment',
    );
    const adminChatBlockRpcSql = sliceBetween(
      '-- RPC: Admin Send Direct Support Team Message',
      '-- Enable Supabase Realtime',
    );
    res.json({
      parts: [
        {
          id: 'Chat-1',
          title: 'ধাপ ১: কলাম ও ইউজার ব্যান্ডেল',
          sql: compactSql(`${alterBlockColSql}\n${bundleSql}`),
        },
        {
          id: 'Chat-2',
          title: 'ধাপ ২: ইউজার Support Chat',
          sql: compactSql(userChatRpcSql),
        },
        {
          id: 'Chat-3',
          title: 'ধাপ ৩: অ্যাডমিন চ্যাট ও Block',
          sql: compactSql(`${adminOverviewSql}\n${adminChatBlockRpcSql}`),
        },
      ],
    });
  });

  app.patch('/api/admin/payments/:id', requireAdmin, async (req, res) => {
    const action = req.body?.status === 'approved' ? 'approved' : 'rejected';
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim() : '';

    if (isSupabaseConfigured()) {
      try {
        const payment = await sbAdminReviewPayment({
          adminProof: ADMIN_RPC_PROOF,
          paymentId: req.params.id,
          status: action,
          adminNote,
        });
        res.json({ payment });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const payment = store.payments.find((p) => p.id === req.params.id);
    if (!payment) {
      res.status(404).json({ error: 'পেমেন্ট পাওয়া যায়নি' });
      return;
    }

    payment.status = action;
    payment.adminNote = adminNote;
    payment.reviewedAt = new Date().toISOString();

    const user = store.users.find((u) => u.id === payment.userId);
    if (user) {
      if (action === 'approved') {
        const months = payment.planId === '2y' ? 24 : payment.planId === '3m' ? 3 : 12;
        const expiry = new Date();
        expiry.setMonth(expiry.getMonth() + months);
        user.vipStatus = 'active';
        user.vipPlan = payment.planId;
        user.vipExpiresAt = expiry.toISOString();

        onVipActivatedNotifications(user);
      } else {
        if (user.vipStatus === 'pending') {
          user.vipStatus = 'none';
        }
        store.notifications.unshift({
          id: `notif_${crypto.randomBytes(5).toString('hex')}`,
          userId: user.id,
          title: 'পেমেন্ট ভেরিফিকেশন বাতিল হয়েছে',
          message:
            adminNote ||
            (payment.trxId
              ? `TrxID ${payment.trxId} যাচাই করা যায়নি। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।`
              : `${payment.senderPhone} নম্বরের পেমেন্ট যাচাই করা যায়নি। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।`),
          readBy: [],
          createdAt: new Date().toISOString(),
        });
      }
    }

    saveStore();
    res.json({ payment });
  });

  app.patch('/api/admin/users/:id', requireAdmin, async (req, res) => {
    const vipStatus = req.body?.vipStatus;
    const vipPlan =
      req.body?.vipPlan === '2y' ? '2y' : req.body?.vipPlan === '3m' ? '3m' : '1y';

    if (isSupabaseConfigured()) {
      try {
        const user = await sbAdminSetVip({
          adminProof: ADMIN_RPC_PROOF,
          userId: req.params.id,
          vipStatus: vipStatus === 'active' ? 'active' : 'none',
          vipPlan,
        });
        res.json({ user });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'ইউজার পাওয়া যায়নি' });
      return;
    }
    if (vipStatus === 'active') {
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + (vipPlan === '2y' ? 24 : vipPlan === '3m' ? 3 : 12));
      user.vipStatus = 'active';
      user.vipPlan = vipPlan;
      user.vipExpiresAt = expiry.toISOString();
      onVipActivatedNotifications(user);
    } else if (vipStatus === 'none') {
      user.vipStatus = 'none';
      user.vipPlan = null;
      user.vipExpiresAt = null;
    }
    saveStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.patch('/api/admin/users/:id/block', requireAdmin, async (req, res) => {
    const isBlocked = Boolean(req.body?.isBlocked);
    if (isSupabaseConfigured()) {
      try {
        const user = await sbAdminSetUserBlock({
          adminProof: ADMIN_RPC_PROOF,
          userId: req.params.id,
          isBlocked,
        });
        res.json({ user });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const user = store.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'ইউজার পাওয়া যায়নি' });
      return;
    }
    user.isBlocked = isBlocked;
    saveStore();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/support-chats/:userId/messages', requireAdmin, async (req, res) => {
    const userId = req.params.userId;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (text.length < 1 || text.length > 1000) {
      res.status(400).json({ error: 'অনুগ্রহ করে বার্তাটি লিখুন' });
      return;
    }

    const msgId = `msg_${crypto.randomBytes(5).toString('hex')}`;
    if (isSupabaseConfigured()) {
      try {
        const thread = await sbAdminSendSupportMessage({
          adminProof: ADMIN_RPC_PROOF,
          userId,
          text,
          messageId: msgId,
        });
        res.status(201).json({ thread });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'ইউজার পাওয়া যায়নি' });
      return;
    }
    if (!store.supportChats) store.supportChats = {};
    if (!store.supportChatMeta) store.supportChatMeta = {};

    const nowIso = new Date().toISOString();
    const msg: SupportChatMessage = {
      id: msgId,
      sender: 'support',
      senderLabel: 'Support Team',
      text,
      createdAt: nowIso,
      isAuto: false,
    };
    const existing = Array.isArray(store.supportChats[userId]) ? [...store.supportChats[userId]] : [];
    existing.push(msg);
    store.supportChats[userId] = existing.slice(-80);

    const prevMeta = store.supportChatMeta[userId] || {
      adminUnreadCount: 0,
      userUnreadCount: 0,
      updatedAt: nowIso,
    };
    store.supportChatMeta[userId] = {
      adminUnreadCount: 0,
      userUnreadCount: prevMeta.userUnreadCount + 1,
      updatedAt: nowIso,
    };
    saveStore();

    res.status(201).json({
      thread: {
        userId,
        messages: store.supportChats[userId],
        ...store.supportChatMeta[userId],
      },
    });
  });

  app.post('/api/admin/support-chats/:userId/read', requireAdmin, async (req, res) => {
    const userId = req.params.userId;
    if (isSupabaseConfigured()) {
      try {
        await sbAdminMarkSupportRead({
          adminProof: ADMIN_RPC_PROOF,
          userId,
        });
        res.json({ ok: true });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }
    if (!store.supportChatMeta) store.supportChatMeta = {};
    const existing = store.supportChatMeta[userId];
    if (existing && existing.adminUnreadCount > 0) {
      existing.adminUnreadCount = 0;
      saveStore();
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/campaigns/:id', requireAdmin, async (req, res) => {
    const status = req.body?.status;
    if (
      isSupabaseConfigured() &&
      (status === 'pending' || status === 'running' || status === 'completed')
    ) {
      try {
        const campaign = await sbAdminUpdateCampaign({
          adminProof: ADMIN_RPC_PROOF,
          campaignId: req.params.id,
          status,
        });
        res.json({ campaign });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const camp = store.campaigns.find((c) => c.id === req.params.id);
    if (!camp) {
      res.status(404).json({ error: 'ক্যাম্পেইন পাওয়া যায়নি' });
      return;
    }
    if (status === 'pending' || status === 'running' || status === 'completed') {
      camp.status = status;
      if (status === 'completed') {
        camp.deliveredViews = camp.targetViews;
        camp.deliveredLikes = camp.targetLikes;
        camp.deliveredComments = camp.targetComments;
      }
    }
    saveStore();
    res.json({ campaign: camp });
  });

  app.patch('/api/admin/tickets/:id', requireAdmin, async (req, res) => {
    const reply = typeof req.body?.adminReply === 'string' ? req.body.adminReply.trim() : '';
    const status =
      req.body?.status === 'resolved' || req.body?.status === 'replied' ? req.body.status : 'replied';

    if (isSupabaseConfigured()) {
      try {
        const ticket = await sbAdminReplyTicket({
          adminProof: ADMIN_RPC_PROOF,
          ticketId: req.params.id,
          adminReply: reply,
          status,
        });
        res.json({ ticket });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const ticket = store.tickets.find((t) => t.id === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'টিকেট পাওয়া যায়নি' });
      return;
    }

    if (reply) {
      ticket.adminReply = reply;
    }
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();

    store.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: ticket.userId,
      title: 'সাপোর্টটিকেটে উত্তর এসেছে',
      message: reply || `আপনার "${ticket.subject}" টিকেটের স্ট্যাটাস আপডেট হয়েছে।`,
      readBy: [],
      createdAt: new Date().toISOString(),
    });

    saveStore();
    res.json({ ticket });
  });

  app.post('/api/admin/notifications', requireAdmin, async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (title.length < 2 || message.length < 3) {
      res.status(400).json({ error: 'শিরোনাম ও বার্তা লিখুন' });
      return;
    }

    if (isSupabaseConfigured()) {
      try {
        const notification = await sbAdminBroadcast({
          adminProof: ADMIN_RPC_PROOF,
          title,
          message,
        });
        res.status(201).json({ notification });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    const notif: StoredNotification = {
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: 'all',
      title,
      message,
      readBy: [],
      createdAt: new Date().toISOString(),
    };
    store.notifications.unshift(notif);
    saveStore();
    res.status(201).json({ notification: notif });
  });

  app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
    const bkashNumber =
      typeof req.body?.bkashNumber === 'string' ? req.body.bkashNumber.trim() : store.settings.bkashNumber;
    const nagadNumber =
      typeof req.body?.nagadNumber === 'string' ? req.body.nagadNumber.trim() : store.settings.nagadNumber;
    const vip3 = Number(req.body?.vip3MonthPriceBDT);
    const vip1 = Number(req.body?.vip1YearPriceBDT);
    const vip2 = Number(req.body?.vip2YearPriceBDT);
    const announcement =
      typeof req.body?.announcement === 'string'
        ? req.body.announcement.trim()
        : store.settings.announcement;

    if (isSupabaseConfigured()) {
      try {
        const settings = await sbAdminUpdateSettings({
          adminProof: ADMIN_RPC_PROOF,
          bkashNumber,
          nagadNumber,
          vip3MonthPriceBDT: Number.isFinite(vip3) && vip3 > 0 ? Math.round(vip3) : 700,
          vip1YearPriceBDT: Number.isFinite(vip1) && vip1 > 0 ? Math.round(vip1) : 1200,
          vip2YearPriceBDT: Number.isFinite(vip2) && vip2 > 0 ? Math.round(vip2) : 2000,
          announcement,
        });
        res.json({ settings });
      } catch (err) {
        handleSupabaseError(res, err);
      }
      return;
    }

    if (bkashNumber) store.settings.bkashNumber = bkashNumber;
    if (nagadNumber) store.settings.nagadNumber = nagadNumber;
    if (Number.isFinite(vip3) && vip3 > 0) store.settings.vip3MonthPriceBDT = Math.round(vip3);
    if (Number.isFinite(vip1) && vip1 > 0) store.settings.vip1YearPriceBDT = Math.round(vip1);
    if (Number.isFinite(vip2) && vip2 > 0) store.settings.vip2YearPriceBDT = Math.round(vip2);
    if (announcement) store.settings.announcement = announcement;

    saveStore();
    res.json({ settings: store.settings });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Background scheduler: runs every 30s to advance campaigns, deliver scheduled notifications, check VIP expiry & purge >=12h expired messages
  const runBackgroundScheduler = () => {
    try {
      advanceCampaignDelivery();
      let changed = false;
      for (const u of store.users) {
        if (syncUserAutoNotifications(u)) {
          changed = true;
        }
      }
      if (purgeExpiredNotifications()) {
        changed = true;
      }
      if (changed) {
        saveStore();
      }
    } catch {
      // Non-fatal background tick guard
    }
  };
  runBackgroundScheduler();
  setInterval(runBackgroundScheduler, 10_000);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ViralBoost Pro server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
