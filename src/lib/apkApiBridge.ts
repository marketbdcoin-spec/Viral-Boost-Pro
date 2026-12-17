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
} from '../data/pushNotifications';
import {
  formatEventNotification,
  translatePushTemplate,
} from '../data/pushNotificationsI18n';
import {
  generateSupportAutoReply,
  matchSupportFaqQuestion,
  SupportChatMessage,
} from '../data/supportAssistant';
import { LanguageCode } from '../types';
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
} from './supabaseDb';

interface AndroidBridgeNative {
  httpGetAsync?: (requestId: string, url: string, userAgent: string) => void;
  schedulePushNotifications?: (alarmsJson: string) => void;
  showNotificationNow?: (id: string, title: string, message: string) => void;
  chooseGoogleAccount?: () => void;
  requestSimPhoneNumbers?: (askPermission: boolean) => void;
  saveUserAvatar?: (userId: string, dataUrl: string) => void;
  getUserAvatar?: (userId: string) => string;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeNative;
    __VB_APK_MODE__?: boolean;
    __onAndroidHttp?: (requestId: string, payloadJson: string) => void;
    __onAndroidGoogleAccount?: (email: string) => void;
    __onAndroidSimNumbers?: (simListJson: string) => void;
  }
}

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
  triggeredAutoNotifs?: string[];
  sentNotifVariantIds?: string[];
  notifDailyCounts?: Record<string, number>;
  isBlocked?: boolean;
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
  supportChats: Record<string, SupportChatMessage[]>;
  supportChatMeta?: Record<
    string,
    { adminUnreadCount: number; userUnreadCount: number; updatedAt: string }
  >;
  guestSupportChat: SupportChatMessage[];
}

const STORAGE_KEY = 'vb_apk_store_v1';
const CAMPAIGN_START_DELAY_MS = 60_000;

const VIP_PRO_CODE_SHA256 =
  'e526846e4accbdd5541dac85d02be485375eb188aaacb6f1c7bba71c2b7a93af';

const ADMIN_SALT = 'vbpro_admin_salt_2026';
const ADMIN_HASH_HEX =
  '00e0176b44a830c844e3f409baa548df6eb50272a70cb78f9bec7eb8d1ac0761ca2417b86db0b086c98c1c275b5f93add9ccbebfd43c2628c4ed560c843d09ac';
const ADMIN_RPC_PROOF = `vbpro_rpc_gate:${ADMIN_HASH_HEX}`;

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

function randomHex(byteLen: number): string {
  const arr = new Uint8Array(byteLen);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < byteLen; i += 1) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Pure JS SHA-256 fallback when WebCrypto subtle is unavailable
function sha256BytesFallback(data: Uint8Array): Uint8Array {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const len = data.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[len] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i += 1) {
      W[i] = view.getUint32(off + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) ov.setUint32(i * 4, H[i], false);
  return out;
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', bytes);
      return bytesToHex(new Uint8Array(buf));
    } catch {
      // Fallback below
    }
  }
  return bytesToHex(sha256BytesFallback(bytes));
}

function pbkdf2HmacSha256(passwordBytes: Uint8Array, saltBytes: Uint8Array, dkLen: number): Uint8Array {
  const blockSize = 64;
  let key = passwordBytes;
  if (key.length > blockSize) key = sha256BytesFallback(key);
  const paddedKey = new Uint8Array(blockSize);
  paddedKey.set(key);

  const ipad = new Uint8Array(blockSize);
  const opad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i += 1) {
    ipad[i] = paddedKey[i] ^ 0x36;
    opad[i] = paddedKey[i] ^ 0x5c;
  }

  const hmac = (msg: Uint8Array): Uint8Array => {
    const inner = new Uint8Array(blockSize + msg.length);
    inner.set(ipad);
    inner.set(msg, blockSize);
    const innerHash = sha256BytesFallback(inner);
    const outer = new Uint8Array(blockSize + innerHash.length);
    outer.set(opad);
    outer.set(innerHash, blockSize);
    return sha256BytesFallback(outer);
  };

  const out = new Uint8Array(dkLen);
  const blockCount = Math.ceil(dkLen / 32);
  const msg = new Uint8Array(saltBytes.length + 4);
  msg.set(saltBytes);

  for (let block = 1; block <= blockCount; block += 1) {
    msg[saltBytes.length] = (block >>> 24) & 0xff;
    msg[saltBytes.length + 1] = (block >>> 16) & 0xff;
    msg[saltBytes.length + 2] = (block >>> 8) & 0xff;
    msg[saltBytes.length + 3] = block & 0xff;
    const u = hmac(msg);
    const offset = (block - 1) * 32;
    out.set(u.subarray(0, Math.min(32, dkLen - offset)), offset);
  }
  return out;
}

function salsa208(b: Uint32Array, off: number) {
  const x = new Uint32Array(16);
  for (let i = 0; i < 16; i += 1) x[i] = b[off + i];
  const r = (v: number, n: number) => (v << n) | (v >>> (32 - n));
  for (let i = 0; i < 8; i += 2) {
    x[4] ^= r((x[0] + x[12]) | 0, 7); x[8] ^= r((x[4] + x[0]) | 0, 9);
    x[12] ^= r((x[8] + x[4]) | 0, 13); x[0] ^= r((x[12] + x[8]) | 0, 18);
    x[9] ^= r((x[5] + x[1]) | 0, 7); x[13] ^= r((x[9] + x[5]) | 0, 9);
    x[1] ^= r((x[13] + x[9]) | 0, 13); x[5] ^= r((x[1] + x[13]) | 0, 18);
    x[14] ^= r((x[10] + x[6]) | 0, 7); x[2] ^= r((x[14] + x[10]) | 0, 9);
    x[6] ^= r((x[2] + x[14]) | 0, 13); x[10] ^= r((x[6] + x[2]) | 0, 18);
    x[3] ^= r((x[15] + x[11]) | 0, 7); x[7] ^= r((x[3] + x[15]) | 0, 9);
    x[11] ^= r((x[7] + x[3]) | 0, 13); x[15] ^= r((x[11] + x[7]) | 0, 18);
    x[1] ^= r((x[0] + x[3]) | 0, 7); x[2] ^= r((x[1] + x[0]) | 0, 9);
    x[3] ^= r((x[2] + x[1]) | 0, 13); x[0] ^= r((x[3] + x[2]) | 0, 18);
    x[6] ^= r((x[5] + x[4]) | 0, 7); x[7] ^= r((x[6] + x[5]) | 0, 9);
    x[4] ^= r((x[7] + x[6]) | 0, 13); x[5] ^= r((x[4] + x[7]) | 0, 18);
    x[11] ^= r((x[10] + x[9]) | 0, 7); x[8] ^= r((x[11] + x[10]) | 0, 9);
    x[9] ^= r((x[8] + x[11]) | 0, 13); x[10] ^= r((x[9] + x[8]) | 0, 18);
    x[12] ^= r((x[15] + x[14]) | 0, 7); x[13] ^= r((x[12] + x[15]) | 0, 9);
    x[14] ^= r((x[13] + x[12]) | 0, 13); x[15] ^= r((x[14] + x[13]) | 0, 18);
  }
  for (let i = 0; i < 16; i += 1) b[off + i] = (b[off + i] + x[i]) >>> 0;
}

function scryptNodeDefaultHex(password: string, salt: string, dkLen = 64): string {
  const N = 16384;
  const r = 8;
  const wordsPerBlock = 32 * r;
  const passBytes = new TextEncoder().encode(password);
  const saltBytes = new TextEncoder().encode(salt);
  const bBytes = pbkdf2HmacSha256(passBytes, saltBytes, wordsPerBlock * 4);
  const bWords = new Uint32Array(bBytes.buffer, bBytes.byteOffset, wordsPerBlock);
  const x = new Uint32Array(bWords);
  const tmp = new Uint32Array(16);
  const v = new Uint32Array(N * wordsPerBlock);

  const blockMix = (arr: Uint32Array) => {
    tmp.set(arr.subarray(wordsPerBlock - 16, wordsPerBlock));
    const y = new Uint32Array(wordsPerBlock);
    for (let i = 0; i < 2 * r; i += 1) {
      const sOff = i * 16;
      for (let k = 0; k < 16; k += 1) tmp[k] ^= arr[sOff + k];
      salsa208(tmp, 0);
      const dOff = (i & 1 ? r + (i >> 1) : i >> 1) * 16;
      y.set(tmp, dOff);
    }
    arr.set(y);
  };

  for (let i = 0; i < N; i += 1) {
    v.set(x, i * wordsPerBlock);
    blockMix(x);
  }
  for (let i = 0; i < N; i += 1) {
    const j = x[wordsPerBlock - 16] & (N - 1);
    const vOff = j * wordsPerBlock;
    for (let k = 0; k < wordsPerBlock; k += 1) x[k] ^= v[vOff + k];
    blockMix(x);
  }
  const finalSalt = new Uint8Array(x.buffer, x.byteOffset, wordsPerBlock * 4);
  return bytesToHex(pbkdf2HmacSha256(passBytes, finalSalt, dkLen));
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomHex(16);
  const digest = await sha256Hex(`${salt}:${password}`);
  return `sha256:${salt}:${digest}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length === 3 && parts[0] === 'sha256') {
    const computed = await sha256Hex(`${parts[1]}:${password}`);
    return computed === parts[2];
  }
  if (parts.length === 2) {
    const [salt, hashHex] = parts;
    const computed = scryptNodeDefaultHex(password, salt, 64);
    return computed === hashHex;
  }
  return false;
}

interface ApkTokenPayload {
  sub: string;
  role: 'user' | 'admin';
  exp: number;
  ss?: string;
}

function signToken(payload: ApkTokenPayload): string {
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return `vbapk.${b64}`;
}

function verifyToken(token: string): ApkTokenPayload | null {
  if (!token.startsWith('vbapk.')) return null;
  try {
    const b64 = token.slice(6);
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed as ApkTokenPayload;
  } catch {
    return null;
  }
}

function buildInitialStore(): StoreData {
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
    guestSupportChat: [],
  };
}

function persistUserAvatarBackup(userId: string, dataUrl: string | null | undefined) {
  if (!userId || !dataUrl) return;
  try {
    window.localStorage.setItem(`vb_avatar_${userId}`, dataUrl);
  } catch {
    // Ignore localStorage quota warning
  }
  try {
    window.AndroidBridge?.saveUserAvatar?.(userId, dataUrl);
  } catch {
    // Ignore native preference warning
  }
}

function readUserAvatarBackup(userId: string): string | null {
  if (!userId) return null;
  try {
    const fromNative = window.AndroidBridge?.getUserAvatar?.(userId);
    if (typeof fromNative === 'string' && fromNative.startsWith('data:image/')) {
      return fromNative;
    }
  } catch {
    // Ignore native read error
  }
  try {
    const fromLs = window.localStorage.getItem(`vb_avatar_${userId}`);
    if (typeof fromLs === 'string' && fromLs.startsWith('data:image/')) {
      return fromLs;
    }
  } catch {
    // Ignore localStorage read error
  }
  return null;
}

function loadStore(): StoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = buildInitialStore();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const base = buildInitialStore();
    const mergedSettings = { ...base.settings, ...(parsed.settings || {}) };
    let settingsMigrated = false;
    if (mergedSettings.bkashNumber === '01310608569') {
      mergedSettings.bkashNumber = '01931522988';
      settingsMigrated = true;
    }
    const loaded: StoreData = {
      settings: mergedSettings,
      users: Array.isArray(parsed.users)
        ? parsed.users.map((u) => ({
            ...u,
            avatarDataUrl: u.avatarDataUrl || readUserAvatarBackup(u.id),
          }))
        : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      supportChats:
        parsed.supportChats && typeof parsed.supportChats === 'object' ? parsed.supportChats : {},
      supportChatMeta:
        parsed.supportChatMeta && typeof parsed.supportChatMeta === 'object'
          ? parsed.supportChatMeta
          : {},
      guestSupportChat: Array.isArray(parsed.guestSupportChat) ? parsed.guestSupportChat : [],
    };
    if (settingsMigrated) saveStore(loaded);
    return loaded;
  } catch {
    return buildInitialStore();
  }
}

function saveStore(store: StoreData) {
  for (const u of store.users) {
    if (u.avatarDataUrl) {
      persistUserAvatarBackup(u.id, u.avatarDataUrl);
    }
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    try {
      const trimmed: StoreData = {
        ...store,
        payments: store.payments.map((p) =>
          p.status !== 'pending' && p.screenshotDataUrl && p.screenshotDataUrl.length > 50_000
            ? { ...p, screenshotDataUrl: null }
            : p,
        ),
        notifications: store.notifications.slice(0, 60),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore quota warnings after compaction attempt
    }
  }
}

function applyOrganicVariance(base: number): number {
  const goHigher = Math.random() >= 0.45;
  const factor = goHigher ? 1.03 + Math.random() * 0.055 : 0.915 + Math.random() * 0.055;
  const jitter = base >= 500 ? Math.floor(Math.random() * 19) - 9 : 0;
  let varied = Math.max(1, Math.round(base * factor) + jitter);
  if (varied === base) varied = Math.max(1, base + (goHigher ? 3 : -3));
  return varied;
}

function campaignSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h;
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
        const latestApproved = paymentsList.find(
          (p) => p.userId === user.id && p.status === 'approved',
        );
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

function previewPickVariant(
  usedIds: Set<string>,
  category: NotificationCategory,
  allowPromo: boolean,
): PushMessageTemplate | null {
  const pool = PUSH_MESSAGE_TEMPLATES.filter(
    (t) => t.category === category && (allowPromo || !t.promoToBuyVip),
  );
  if (pool.length === 0) return null;
  let candidate = pool.find((t) => !usedIds.has(t.id));
  if (!candidate) {
    pool.forEach((p) => usedIds.delete(p.id));
    candidate = pool[0];
  }
  usedIds.add(candidate.id);
  return candidate;
}

type NativePushUser = Pick<
  StoredUser,
  'id' | 'name' | 'countryCode' | 'vipStatus' | 'vipExpiresAt' | 'createdAt'
> & {
  sentNotifVariantIds?: string[];
  triggeredAutoNotifs?: string[];
};

type NativePushCampaign = Pick<
  StoredCampaign,
  'id' | 'userId' | 'status' | 'startAt' | 'createdAt' | 'platform' | 'packageName'
>;

function syncNativeAndroidPushAlarms(
  user: NativePushUser | null,
  campaigns?: NativePushCampaign[],
): void {
  const bridge = typeof window !== 'undefined' ? window.AndroidBridge : undefined;
  if (!bridge || typeof bridge.schedulePushNotifications !== 'function') return;

  if (!user) {
    try {
      bridge.schedulePushNotifications('[]');
    } catch {
      // Ignore native bridge error
    }
    return;
  }

  const createdMs = new Date(user.createdAt).getTime();
  if (!Number.isFinite(createdMs)) return;

  const now = Date.now();
  const horizonMs = now + 72 * 3600_000;
  const usedIds = new Set<string>(user.sentNotifVariantIds || []);
  const triggered = new Set<string>(user.triggeredAutoNotifs || []);
  const alarms: { id: string; title: string; message: string; dueMs: number }[] = [];

  const countryToLang = (cc?: string): LanguageCode => {
    if (cc === 'IN') return 'HI';
    if (cc === 'MM') return 'MY';
    if (cc === 'US') return 'EN';
    if (cc === 'SA') return 'AR';
    if (cc === 'MY') return 'MS';
    return 'BN';
  };
  const userLang = countryToLang(user.countryCode);

  const addAlarm = (triggerKey: string, dueMs: number, category: NotificationCategory, allowPromo: boolean) => {
    if (dueMs <= now + 1500 || dueMs > horizonMs) return;
    if (triggered.has(triggerKey)) return;
    const tpl = previewPickVariant(usedIds, category, allowPromo);
    if (!tpl) return;
    const formatted =
      (userLang !== 'BN' && translatePushTemplate(tpl.id, tpl.category, userLang, user.name)) ||
      formatPushTemplate(tpl, user.name);
    triggered.add(triggerKey);
    alarms.push({
      id: triggerKey,
      title: formatted.title,
      message: formatted.message,
      dueMs,
    });
  };

  const vipExpMs = user.vipExpiresAt ? Date.parse(user.vipExpiresAt) : NaN;
  const startDay = Math.max(0, Math.floor(Math.max(0, now - createdMs) / 86_400_000));
  const endDay = Math.floor(Math.max(0, horizonMs - createdMs) / 86_400_000);

  if (user.vipStatus === 'active') {
    const vipSlots = DAILY_SLOT_OFFSETS.slice(0, 5);
    for (let d = Math.max(1, startDay); d <= endDay; d += 1) {
      for (let slot = 0; slot < vipSlots.length; slot += 1) {
        const dueMs = createdMs + d * 86_400_000 + vipSlots[slot];
        if (Number.isFinite(vipExpMs) && dueMs >= vipExpMs) continue;
        const cat = ONGOING_VIP_CATEGORIES[(d * 5 + slot) % ONGOING_VIP_CATEGORIES.length];
        addAlarm(`vip_d${d}_s${slot}`, dueMs, cat, false);
      }
    }
    if (Number.isFinite(vipExpMs) && vipExpMs > now + 1500 && vipExpMs <= horizonMs && user.vipExpiresAt) {
      addAlarm(`vip_expired_${user.vipExpiresAt}`, vipExpMs, 'special_reminder', true);
    }
  } else {
    for (let d = startDay; d <= endDay; d += 1) {
      if (d === 0) {
        for (const s of DAY0_PUSH_SLOTS) {
          addAlarm(`push_d0_s${s.slot}`, createdMs + s.offsetMs, s.category, true);
        }
      } else {
        const dailyCap = d % 2 === 1 ? 5 : 6;
        for (let slot = 0; slot < dailyCap; slot += 1) {
          const dueMs = createdMs + d * 86_400_000 + DAILY_SLOT_OFFSETS[slot];
          const cat = ONGOING_NON_VIP_CATEGORIES[(d * 6 + slot) % ONGOING_NON_VIP_CATEGORIES.length];
          addAlarm(`push_d${d}_s${slot}`, dueMs, cat, true);
        }
      }
    }
  }

  if (Array.isArray(campaigns)) {
    for (const camp of campaigns) {
      if (camp.userId !== user.id || camp.status !== 'pending') continue;
      const parsedStart = camp.startAt ? Date.parse(camp.startAt) : NaN;
      const fallbackStart = Date.parse(camp.createdAt) + 60_000;
      const startMs = Number.isFinite(parsedStart) ? parsedStart : fallbackStart;
      if (!Number.isFinite(startMs) || startMs <= now + 1000 || startMs > horizonMs) continue;
      const fmt = formatEventNotification('campaign_approved', userLang, {
        name: user.name,
        platform: camp.platform,
        packageName: camp.packageName,
      });
      alarms.push({
        id: `notif_camp_app_${camp.id}`,
        title: fmt.title,
        message: fmt.message,
        dueMs: startMs,
      });
    }
  }

  alarms.sort((a, b) => a.dueMs - b.dueMs);
  try {
    bridge.schedulePushNotifications(JSON.stringify(alarms.slice(0, 20)));
  } catch {
    // Ignore native bridge error
  }
}

function getBdDayKey(ms: number): string {
  return new Date(ms + 6 * 3600_000).toISOString().slice(0, 10);
}

function pickPushVariant(
  user: StoredUser,
  category: NotificationCategory,
  allowPromo: boolean,
): PushMessageTemplate | null {
  if (!Array.isArray(user.sentNotifVariantIds)) user.sentNotifVariantIds = [];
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

function purgePromoNotificationsForUser(store: StoreData, userId: string): boolean {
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
  store: StoreData,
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
  if (user.vipStatus === 'active' && (opts.allowPromo || PROMO_CATEGORIES.has(opts.category))) {
    return false;
  }
  if (opts.triggerKey && user.triggeredAutoNotifs.includes(opts.triggerKey)) {
    return false;
  }
  const now = Date.now();
  const createdMs = opts.createdAtMs ? Math.min(now, opts.createdAtMs) : now;
  if (now - createdMs >= NOTIF_TTL_MS) {
    if (opts.triggerKey) user.triggeredAutoNotifs.push(opts.triggerKey);
    return false;
  }
  const dayKey = getBdDayKey(now);
  const sentToday = user.notifDailyCounts[dayKey] || 0;
  const dailyCap = opts.dailyCap ?? 6;
  if (!opts.bypassDailyCap && sentToday >= dailyCap) return false;

  const tpl = pickPushVariant(user, opts.category, opts.allowPromo);
  if (!tpl) return false;

  const formatted = formatPushTemplate(tpl, user.name);
  if (opts.triggerKey) user.triggeredAutoNotifs.push(opts.triggerKey);
  user.notifDailyCounts[dayKey] = sentToday + 1;

  store.notifications.unshift({
    id: `notif_${randomHex(5)}`,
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

function onVipActivatedNotifications(store: StoreData, user: StoredUser): boolean {
  let changed = purgePromoNotificationsForUser(store, user.id);
  if (
    pushCategoryNotificationToUser(store, user, {
      category: 'congratulations',
      allowPromo: false,
      bypassDailyCap: true,
    })
  ) {
    changed = true;
  }
  syncNativeAndroidPushAlarms(user, store.campaigns);
  return changed;
}

function syncUserAutoNotifications(store: StoreData, user: StoredUser): boolean {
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
  if (reconcileUserVipStatus(user, store.payments)) changed = true;

  const createdMs = new Date(user.createdAt).getTime();
  if (!Number.isFinite(createdMs)) return changed;

  const now = Date.now();
  const elapsedMs = Math.max(0, now - createdMs);
  const dayNumber = Math.floor(elapsedMs / 86_400_000);

  if (user.vipStatus === 'none' && user.vipExpiresAt) {
    const expMs = Date.parse(user.vipExpiresAt);
    if (Number.isFinite(expMs) && expMs <= now) {
      if (
        pushCategoryNotificationToUser(store, user, {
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

  if (user.vipStatus === 'active') {
    if (purgePromoNotificationsForUser(store, user.id)) changed = true;
    if (dayNumber >= 1) {
      const vipSlotOffsets = DAILY_SLOT_OFFSETS.slice(0, 5);
      for (let slot = 0; slot < vipSlotOffsets.length; slot += 1) {
        const dueMs = createdMs + dayNumber * 86_400_000 + vipSlotOffsets[slot];
        if (now < dueMs) continue;
        const cat = ONGOING_VIP_CATEGORIES[(dayNumber * 5 + slot) % ONGOING_VIP_CATEGORIES.length];
        if (
          pushCategoryNotificationToUser(store, user, {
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

  if (dayNumber === 0) {
    for (const s of DAY0_PUSH_SLOTS) {
      if (elapsedMs < s.offsetMs) continue;
      if (
        pushCategoryNotificationToUser(store, user, {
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

  const dailyCap = dayNumber % 2 === 1 ? 5 : 6;
  for (let slot = 0; slot < dailyCap; slot += 1) {
    const dueMs = createdMs + dayNumber * 86_400_000 + DAILY_SLOT_OFFSETS[slot];
    if (now < dueMs) continue;
    const cat = ONGOING_NON_VIP_CATEGORIES[(dayNumber * 6 + slot) % ONGOING_NON_VIP_CATEGORIES.length];
    if (
      pushCategoryNotificationToUser(store, user, {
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

function purgeAndSerializeNotifications(store: StoreData, userId: string | null) {
  let changed = false;
  const now = Date.now();
  if (userId) {
    advanceCampaignDelivery(store);
  }
  const activeUser = userId ? store.users.find((u) => u.id === userId) : undefined;
  if (activeUser && syncUserAutoNotifications(store, activeUser)) changed = true;

  const surviving = store.notifications.filter((n) => {
    const createdMs = Date.parse(n.createdAt);
    if (!Number.isFinite(createdMs)) return true;
    return now - createdMs < NOTIF_TTL_MS;
  });
  if (surviving.length !== store.notifications.length) {
    store.notifications = surviving;
    changed = true;
  }
  if (changed) saveStore(store);

  if (activeUser) {
    syncNativeAndroidPushAlarms(activeUser, store.campaigns);
  }

  return store.notifications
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
}

function advanceCampaignDelivery(store: StoreData) {
  let changed = false;
  const now = Date.now();
  for (const camp of store.campaigns) {
    if (camp.status === 'pending') {
      const createdMs = Date.parse(camp.createdAt);
      const parsedStartMs = camp.startAt ? Date.parse(camp.startAt) : NaN;
      const startMs = Number.isFinite(parsedStartMs)
        ? parsedStartMs
        : (Number.isFinite(createdMs) ? createdMs : now) + CAMPAIGN_START_DELAY_MS;
      if (now < startMs) continue;
      camp.status = 'running';
      if (!camp.startAt) camp.startAt = new Date(startMs).toISOString();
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
  if (changed) saveStore(store);
}

// Async Native Android HTTP helper (non-blocking)
const pendingAndroidHttp = new Map<
  string,
  (res: { ok: boolean; status: number; body: string }) => void
>();

function nativeHttpGet(
  url: string,
  userAgent: string,
): Promise<{ ok: boolean; status: number; body: string }> {
  const bridge = window.AndroidBridge;
  if (!bridge || typeof bridge.httpGetAsync !== 'function') {
    return Promise.resolve({ ok: false, status: 0, body: '' });
  }
  return new Promise((resolve) => {
    const id = `req_${randomHex(6)}`;
    const timer = setTimeout(() => {
      pendingAndroidHttp.delete(id);
      resolve({ ok: false, status: 504, body: '' });
    }, 9500);
    pendingAndroidHttp.set(id, (res) => {
      clearTimeout(timer);
      resolve(res);
    });
    try {
      bridge.httpGetAsync!(id, url, userAgent);
    } catch {
      clearTimeout(timer);
      pendingAndroidHttp.delete(id);
      resolve({ ok: false, status: 500, body: '' });
    }
  });
}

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

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

async function resolveSocialPostMetadataNative(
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

      const oembed = await nativeHttpGet(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(link)}`,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
      );
      if (oembed.ok && oembed.body) {
        try {
          const data = JSON.parse(oembed.body) as Record<string, unknown>;
          const rawTitle = typeof data.title === 'string' ? data.title.trim() : '';
          const rawAuthorName = typeof data.author_name === 'string' ? data.author_name.trim() : '';
          const rawAuthorUnique =
            typeof data.author_unique_id === 'string' ? data.author_unique_id.trim() : '';
          const rawThumb =
            typeof data.thumbnail_url === 'string' ? data.thumbnail_url.trim() : '';

          if (rawAuthorUnique) authorHandle = rawAuthorUnique;
          else if (!authorHandle && rawAuthorName) authorHandle = rawAuthorName;

          if (rawTitle) videoTitle = rawTitle.slice(0, 180);
          else if (rawAuthorName || authorHandle) {
            videoTitle = `${rawAuthorName || `@${authorHandle}`}-এর ভিডিও`;
          }
          if (rawThumb) thumbnailUrl = wrapSocialImageUrl(rawThumb);
        } catch {
          // Ignore JSON parse error
        }
      }
      if (!thumbnailUrl && videoId) {
        thumbnailUrl = wrapSocialImageUrl(`https://www.tiktok.com/api/img/?itemId=${videoId}`);
      }
      if (!videoTitle && authorHandle) {
        videoTitle = `@${authorHandle}-এর ভিডিও`;
      }
    } else if (platform === 'facebook' || host.endsWith('facebook.com') || host === 'fb.watch') {
      const cleanParts = parsed.pathname.split('/').filter(Boolean);
      if (
        cleanParts.length > 0 &&
        cleanParts[0] !== 'reel' &&
        cleanParts[0] !== 'share' &&
        cleanParts[0] !== 'watch'
      ) {
        authorHandle = cleanParts[0].slice(0, 48);
      }
      const fb = await nativeHttpGet(
        parsed.toString(),
        'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      );
      if (fb.ok && fb.body) {
        const ogTitle = fb.body.match(/<meta\s+(?:property|name)="og:title"\s+content="([^"]+)"/i);
        const ogImg = fb.body.match(/<meta\s+(?:property|name)="og:image"\s+content="([^"]+)"/i);
        if (ogTitle?.[1]) {
          const cleaned = decodeEntities(ogTitle[1]);
          if (cleaned && !/^log into facebook/i.test(cleaned)) {
            videoTitle = cleaned.slice(0, 180);
          }
        }
        if (ogImg?.[1]) {
          thumbnailUrl = wrapSocialImageUrl(decodeEntities(ogImg[1]));
        }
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
    // Ignore malformed link
  }
  return { videoTitle, thumbnailUrl, authorHandle };
}

async function handleTikTokLookupNative(raw: string) {
  const cleaned = raw
    .replace(/^https?:\/\/(www\.|m\.)?tiktok\.com\/@/i, '')
    .replace(/^@+/, '')
    .split(/[/?#]/)[0]
    .trim();

  if (!/^[a-zA-Z0-9._]{1,32}$/.test(cleaned)) {
    return jsonResp(400, { error: 'সঠিক TikTok ইউজারনেম লিখুন (যেমন: @username)' });
  }

  const encodedUser = encodeURIComponent(cleaned);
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
    const idx = text.indexOf(' created by ');
    if (idx > 0) text = text.slice(0, idx).trim();
    if (!text && nickname) return nickname;
    return text;
  };

  try {
    const [mob, bot, emb] = await Promise.all([
      nativeHttpGet(
        `https://www.tiktok.com/@${encodedUser}`,
        'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
      ),
      nativeHttpGet(
        `https://www.tiktok.com/@${encodedUser}`,
        'Googlebot/2.1 (+http://www.google.com/bot.html)',
      ),
      nativeHttpGet(
        `https://www.tiktok.com/embed/@${encodedUser}`,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      ),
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

    const videoMap = new Map<
      string,
      { id: string; desc: string; coverUrl: string; playCount: number; videoUrl: string }
    >();

    if (mob.ok && mob.body) {
      const uniMatch = mob.body.match(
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
            avatarUrl = wrapSocialImageUrl(String(u.avatarLarger || u.avatarMedium || u.avatarThumb || ''));
            verified = Boolean(u.verified);
            signature = String(u.signature || '');
            privateAccount = Boolean(u.privateAccount || u.secret);
            if (st) {
              followerCount = Math.max(0, Number(st.followerCount || 0));
              followingCount = Math.max(0, Number(st.followingCount || 0));
              heartCount = Math.max(0, Number(st.heartCount ?? st.heart ?? 0));
              if (typeof st.videoCount === 'number') videoCount = Math.max(0, st.videoCount);
            }
          }
        } catch {
          // Ignore parse errors
        }
      }
    }

    const embedVideos = new Map<
      string,
      { id: string; desc: string; coverUrl: string; playCount: number }
    >();
    if (emb.ok && emb.body) {
      const stateMatch = emb.body.match(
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
            if (!avatarUrl) avatarUrl = wrapSocialImageUrl(String(userInfo.avatarThumbUrl || ''));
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
                coverUrl: wrapSocialImageUrl(rawCover),
                playCount: Number(v.playCount || 0),
              });
            }
          }
        } catch {
          // Ignore parse errors
        }
      }
    }

    if (bot.ok && bot.body.length > 2000) {
      profileFound = true;
      const jsonLdStats = new Map<string, { desc: string; playCount: number }>();
      const itemListMatch = bot.body.match(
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
          // Ignore
        }
      }
      const cardRegex =
        /<a[^>]+href="https:\/\/www\.tiktok\.com\/@[^/"]+\/video\/(\d+)"[^>]*>([\s\S]*?)<\/a>/g;
      let cardMatch: RegExpExecArray | null;
      while ((cardMatch = cardRegex.exec(bot.body)) !== null) {
        const vid = cardMatch[1];
        const inner = cardMatch[2];
        if (videoMap.has(vid)) continue;
        const imgSrcMatch = inner.match(/<img[^>]+src="([^"]+)"/i);
        const imgAltMatch = inner.match(/<img[^>]+alt="([^"]*)"/i);
        const viewsMatch = inner.match(/data-e2e="video-views"[^>]*>([^<]+)</i);
        const embedItem = embedVideos.get(vid);
        const ldItem = jsonLdStats.get(vid);
        const rawImg = imgSrcMatch ? decodeEntities(imgSrcMatch[1]) : '';
        videoMap.set(vid, {
          id: vid,
          desc:
            embedItem?.desc ||
            ldItem?.desc ||
            (imgAltMatch ? cleanCaption(imgAltMatch[1], nickname || uniqueId) : '') ||
            `@${uniqueId} Video`,
          coverUrl: embedItem?.coverUrl || wrapSocialImageUrl(rawImg),
          playCount:
            embedItem?.playCount ||
            ldItem?.playCount ||
            (viewsMatch ? parseCompactViews(viewsMatch[1]) : 0),
          videoUrl: `https://www.tiktok.com/@${uniqueId}/video/${vid}`,
        });
      }
    }

    for (const [vid, item] of embedVideos.entries()) {
      if (!videoMap.has(vid)) {
        videoMap.set(vid, {
          ...item,
          videoUrl: `https://www.tiktok.com/@${uniqueId}/video/${vid}`,
        });
      }
    }

    if (!profileFound) {
      const og = await nativeHttpGet(
        `https://www.tiktok.com/@${encodedUser}`,
        'WhatsApp/2.23.20.0 A',
      );
      if (og.ok && og.body) {
        const getMeta = (prop: string) => {
          const m =
            og.body.match(
              new RegExp(`<meta[^>]+property=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i'),
            ) ||
            og.body.match(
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
          avatarUrl = wrapSocialImageUrl(ogImage);
          signature = ogDesc;
        }
      }
    }

    if (!profileFound) {
      return jsonResp(404, {
        error: 'এই ইউজারনেমের কোনো পাবলিক TikTok আইডি খুঁজে পাওয়া যায়নি। সঠিক @username দিন।',
      });
    }

    const videos = Array.from(videoMap.values());
    return jsonResp(200, {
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
    return jsonResp(502, {
      error: 'TikTok সার্ভার থেকে তথ্য আনা যায়নি, আবার চেষ্টা করুন।',
    });
  }
}

function jsonResp(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function getHeader(init: RequestInit | undefined, name: string): string {
  const h = init?.headers;
  if (!h) return '';
  if (h instanceof Headers) return h.get(name) || '';
  if (Array.isArray(h)) {
    const found = h.find(([k]) => k.toLowerCase() === name.toLowerCase());
    return found ? found[1] : '';
  }
  const rec = h as Record<string, string>;
  const matchKey = Object.keys(rec).find((k) => k.toLowerCase() === name.toLowerCase());
  return matchKey ? rec[matchKey] : '';
}

function parseJsonBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function normalizePhoneKey(raw: string): string {
  const stripped = raw.replace(/[\s\-()+]/g, '');
  if (stripped.startsWith('8801') && stripped.length === 13) return stripped.slice(2);
  return stripped;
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

function apkSupabaseErrorResp(err: unknown): Response {
  const msg = err instanceof Error ? err.message : 'Database request failed';
  const code = err instanceof SupabaseRpcError ? err.code : undefined;
  if (msg.includes('PHONE_EXISTS')) {
    return jsonResp(409, { error: 'এই মোবাইল নম্বর বা ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে' });
  }
  if (msg.includes('USER_BLOCKED')) {
    return jsonResp(403, {
      error: 'Support Team আপনার অ্যাকাউন্টের মেসেজ সুবিধা সাময়িকভাবে ব্লক করেছে।',
      isBlocked: true,
    });
  }
  if (msg.includes('USER_UNAUTHORIZED') || msg.includes('USER_NOT_FOUND')) {
    return jsonResp(401, { error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
  }
  if (msg.includes('EMPTY_MESSAGE')) {
    return jsonResp(400, { error: 'অনুগ্রহ করে আপনার বার্তাটি লিখুন' });
  }
  if (msg.includes('ADMIN_UNAUTHORIZED')) {
    return jsonResp(403, { error: 'অ্যাডমিন অনুমোদন প্রয়োজন' });
  }
  if (msg.includes('PLAN_3M_LOCKED_24H')) {
    return jsonResp(403, {
      error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
    });
  }
  if (msg.includes('VIP_REQUIRED')) {
    return jsonResp(403, { error: 'ক্যাম্পেইন শুরু করতে সক্রিয় VIP সাবস্ক্রিপশন প্রয়োজন' });
  }
  if (msg.includes('NO_PENDING_SUBSCRIPTION')) {
    return jsonResp(400, { error: 'প্রথমে সাবস্ক্রিপশনের জন্য আবেদন করুন' });
  }
  if (msg.includes('PAYMENT_NOT_FOUND')) {
    return jsonResp(404, { error: 'পেমেন্ট পাওয়া যায়নি' });
  }
  if (
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    msg.includes('schema cache') ||
    msg.includes('Could not find the')
  ) {
    return jsonResp(503, {
      error: 'Supabase ডাটাবেস টেবিল এখনো তৈরি হয়নি — Supabase SQL Editor-এ schema.sql রান করুন।',
    });
  }
  return jsonResp(500, { error: msg });
}

async function handleApiRequest(urlObj: URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const pathname = urlObj.pathname;
  const store = loadStore();

  const authHeader = getHeader(init, 'authorization');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const tokenPayload = bearerToken ? verifyToken(bearerToken) : null;

  const getAuthedUser = (): StoredUser | null => {
    if (!tokenPayload || tokenPayload.role !== 'user') return null;
    return store.users.find((u) => u.id === tokenPayload.sub) || null;
  };
  const isAdmin = (): boolean => Boolean(tokenPayload && tokenPayload.role === 'admin');
  const sbEnabled = isSupabaseConfigured();

  const getSupabaseAuthedBundle = async (): Promise<
    { bundle: UserBundleResult; sessionSecret: string } | { errorResponse: Response }
  > => {
    if (!tokenPayload || tokenPayload.role !== 'user') {
      return { errorResponse: jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' }) };
    }
    if (!tokenPayload.ss) {
      return { errorResponse: jsonResp(401, { error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' }) };
    }
    try {
      const bundle = await sbGetUserBundle(tokenPayload.sub, tokenPayload.ss);
      if (bundle.user.avatarDataUrl) {
        persistUserAvatarBackup(bundle.user.id, bundle.user.avatarDataUrl);
      } else {
        const cached = readUserAvatarBackup(bundle.user.id);
        if (cached) bundle.user.avatarDataUrl = cached;
      }
      return { bundle, sessionSecret: tokenPayload.ss };
    } catch (err) {
      return { errorResponse: apkSupabaseErrorResp(err) };
    }
  };

  if (method === 'GET' && pathname === '/api/health') {
    return jsonResp(200, { ok: true, ts: Date.now() });
  }

  if (method === 'GET' && pathname === '/api/config') {
    if (sbEnabled) {
      try {
        const pub = await sbGetPublicBundle();
        return jsonResp(200, { settings: pub.settings });
      } catch {
        // Fallback to default settings while schema is pending initialization
      }
    }
    return jsonResp(200, { settings: store.settings });
  }

  if (method === 'GET' && pathname === '/api/social/tiktok-lookup') {
    const username = urlObj.searchParams.get('username') || '';
    return handleTikTokLookupNative(username);
  }

  // AUTH
  if (method === 'POST' && pathname === '/api/auth/register') {
    const body = parseJsonBody(init);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const countryCode = typeof body.countryCode === 'string' ? body.countryCode : 'BD';

    if (name.length < 2 || name.length > 80) {
      return jsonResp(400, { error: 'সঠিক সম্পূর্ণ নাম লিখুন' });
    }
    if (!/^[0-9+\-\s]{6,20}$/.test(phone)) {
      return jsonResp(400, { error: 'সঠিক মোবাইল নম্বর দিন' });
    }
    if (emailRaw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw)) {
      return jsonResp(400, { error: 'সঠিক ইমেইল ঠিকানা লিখুন' });
    }
    if (password.length < 6) {
      return jsonResp(400, { error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
    }

    const normalizedPhone = phone.replace(/\s+/g, '');
    const validCountries = ['BD', 'IN', 'MM', 'US', 'SA', 'MY'] as const;
    const safeCountry = validCountries.includes(countryCode as (typeof validCountries)[number])
      ? (countryCode as StoredUser['countryCode'])
      : 'BD';

    const randomDigits = String(100000 + Math.floor(Math.random() * 900000));
    const userId = `usr_${randomDigits}`;
    const pwHash = await hashPassword(password);

    if (sbEnabled) {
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
        syncNativeAndroidPushAlarms(user);
        const token = signToken({
          sub: user.id,
          role: 'user',
          ss: sessionSecret,
          exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
        });
        return jsonResp(201, { token, user });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const duplicate = store.users.find(
      (u) => u.phone === normalizedPhone || (emailRaw && u.email === emailRaw),
    );
    if (duplicate) {
      return jsonResp(409, { error: 'এই মোবাইল নম্বর বা ইমেইল দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে' });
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
    syncUserAutoNotifications(store, newUser);
    saveStore(store);
    syncNativeAndroidPushAlarms(newUser);

    const token = signToken({
      sub: newUser.id,
      role: 'user',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });
    return jsonResp(201, { token, user: sanitizeUser(newUser) });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = parseJsonBody(init);
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!identifier || !password) {
      return jsonResp(400, { error: 'মোবাইল নম্বর/ইমেইল এবং পাসওয়ার্ড দিন' });
    }

    if (sbEnabled) {
      try {
        const candidates = await sbAuthLookup(identifier);
        let matched: (typeof candidates)[number] | null = null;
        for (const candidate of candidates) {
          if (await verifyPassword(password, candidate.passwordHash)) {
            matched = candidate;
            break;
          }
        }
        if (!matched) {
          return jsonResp(401, { error: 'মোবাইল নম্বর/ইমেইল অথবা পাসওয়ার্ড সঠিক নয়' });
        }
        if (matched.user.avatarDataUrl) {
          persistUserAvatarBackup(matched.user.id, matched.user.avatarDataUrl);
        } else {
          const cached = readUserAvatarBackup(matched.user.id);
          if (cached) matched.user.avatarDataUrl = cached;
        }
        const loginFmt = formatEventNotification('login', 'BN', { name: matched.user.name });
        await sbCreateNotification({
          id: `notif_login_${Date.now()}_${randomHex(3)}`,
          userId: matched.user.id,
          sessionSecret: matched.sessionSecret,
          title: loginFmt.title,
          message: loginFmt.message,
          ruleKey: 'event_login',
          category: 'creator_dashboard',
          isPromo: false,
        }).catch(() => {});
        syncNativeAndroidPushAlarms(matched.user);
        const token = signToken({
          sub: matched.user.id,
          role: 'user',
          ss: matched.sessionSecret,
          exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
        });
        return jsonResp(200, { token, user: matched.user });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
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
    let user: StoredUser | undefined;
    for (const candidate of candidates) {
      if (await verifyPassword(password, candidate.passwordHash)) {
        user = candidate;
        break;
      }
    }
    if (!user) {
      return jsonResp(401, { error: 'মোবাইল নম্বর/ইমেইল অথবা পাসওয়ার্ড সঠিক নয়' });
    }
    reconcileUserVipStatus(user, store.payments);
    const loginFmt = formatEventNotification('login', 'BN', { name: user.name });
    store.notifications.unshift({
      id: `notif_login_${Date.now()}_${randomHex(3)}`,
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
    saveStore(store);
    syncNativeAndroidPushAlarms(user, store.campaigns);
    const token = signToken({
      sub: user.id,
      role: 'user',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });
    return jsonResp(200, { token, user: sanitizeUser(user) });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      return jsonResp(200, {
        user: res.bundle.user,
        supportUnreadCount: res.bundle.supportUnreadCount ?? 0,
      });
    }
    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });
    if (reconcileUserVipStatus(user, store.payments)) saveStore(store);
    const meta = store.supportChatMeta?.[user.id];
    return jsonResp(200, {
      user: sanitizeUser(user),
      supportUnreadCount: meta?.userUnreadCount ?? 0,
    });
  }

  if (method === 'PATCH' && pathname === '/api/auth/country') {
    const body = parseJsonBody(init);
    const code = typeof body.countryCode === 'string' ? body.countryCode : '';
    const validCountries = ['BD', 'IN', 'MM', 'US', 'SA', 'MY'] as const;
    const langMap: Record<StoredUser['countryCode'], LanguageCode> = {
      BD: 'BN',
      IN: 'HI',
      MM: 'MY',
      US: 'EN',
      SA: 'AR',
      MY: 'MS',
    };

    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      if (validCountries.includes(code as (typeof validCountries)[number])) {
        try {
          const typedCode = code as StoredUser['countryCode'];
          const updated = await sbUpdateUserProfile({
            userId: res.bundle.user.id,
            sessionSecret: res.sessionSecret,
            countryCode: typedCode,
          });
          const fmt = formatEventNotification('country_changed', langMap[typedCode], {
            name: updated.name,
            countryCode: typedCode,
          });
          await sbCreateNotification({
            id: `notif_country_${Date.now()}_${randomHex(3)}`,
            userId: updated.id,
            sessionSecret: res.sessionSecret,
            title: fmt.title,
            message: fmt.message,
            ruleKey: `event_country_changed|${typedCode}`,
            category: 'creator_dashboard',
            isPromo: false,
          }).catch(() => {});
          syncNativeAndroidPushAlarms(updated, res.bundle.campaigns);
          return jsonResp(200, { user: updated });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }
      return jsonResp(200, { user: res.bundle.user });
    }

    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    if (validCountries.includes(code as (typeof validCountries)[number])) {
      const typedCode = code as StoredUser['countryCode'];
      user.countryCode = typedCode;
      const fmt = formatEventNotification('country_changed', langMap[typedCode], {
        name: user.name,
        countryCode: typedCode,
      });
      store.notifications.unshift({
        id: `notif_country_${Date.now()}_${randomHex(3)}`,
        userId: user.id,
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
      saveStore(store);
      syncNativeAndroidPushAlarms(user, store.campaigns);
    }
    return jsonResp(200, { user: sanitizeUser(user) });
  }

  if (method === 'PATCH' && pathname === '/api/auth/profile') {
    const body = parseJsonBody(init);
    let nextName: string | undefined;
    let nextEmail: string | null | undefined;
    let nextAvatar: string | undefined;
    let nextPasswordHash: string | undefined;

    if (typeof body.name === 'string') {
      const n = body.name.trim();
      if (n.length < 2 || n.length > 80) return jsonResp(400, { error: 'সঠিক নাম লিখুন' });
      nextName = n;
    }
    if (typeof body.email === 'string') {
      const em = body.email.trim().toLowerCase();
      if (em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        return jsonResp(400, { error: 'সঠিক ইমেইল দিন' });
      }
      nextEmail = em || null;
    }
    if (typeof body.avatarDataUrl === 'string' && body.avatarDataUrl.length > 0) {
      if (!isValidImageDataUrl(body.avatarDataUrl)) {
        return jsonResp(400, { error: 'প্রোফাইল ছবি PNG/JPG/WEBP (সর্বোচ্চ ৪MB) হতে হবে' });
      }
      nextAvatar = body.avatarDataUrl;
    }
    if (typeof body.newPassword === 'string' && body.newPassword.length > 0) {
      if (body.newPassword.length < 6) {
        return jsonResp(400, { error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
      }
      nextPasswordHash = await hashPassword(body.newPassword);
    }

    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      try {
        const updated = await sbUpdateUserProfile({
          userId: res.bundle.user.id,
          sessionSecret: res.sessionSecret,
          name: nextName,
          email: nextEmail,
          avatarDataUrl: nextAvatar,
          newPasswordHash: nextPasswordHash,
        });
        if (nextAvatar) persistUserAvatarBackup(updated.id, nextAvatar);
        return jsonResp(200, { user: updated });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    if (nextName !== undefined) user.name = nextName;
    if (nextEmail !== undefined) user.email = nextEmail;
    if (nextAvatar !== undefined) {
      user.avatarDataUrl = nextAvatar;
      persistUserAvatarBackup(user.id, nextAvatar);
    }
    if (nextPasswordHash !== undefined) user.passwordHash = nextPasswordHash;
    saveStore(store);
    return jsonResp(200, { user: sanitizeUser(user) });
  }

  // CAMPAIGNS
  if (method === 'GET' && pathname === '/api/campaigns') {
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      const list = res.bundle.campaigns;
      const toEnrich = list.filter((c) => !c.thumbnailUrl || !c.videoTitle).slice(0, 2);
      if (toEnrich.length > 0) {
        await Promise.all(
          toEnrich.map(async (camp) => {
            const meta = await resolveSocialPostMetadataNative(camp.link, camp.platform);
            if (!camp.videoTitle && meta.videoTitle) camp.videoTitle = meta.videoTitle;
            if (!camp.thumbnailUrl && meta.thumbnailUrl) camp.thumbnailUrl = meta.thumbnailUrl;
            if (!camp.authorHandle && meta.authorHandle) camp.authorHandle = meta.authorHandle;
            await sbEnrichCampaign({
              userId: res.bundle.user.id,
              sessionSecret: res.sessionSecret,
              campaignId: camp.id,
              videoTitle: camp.videoTitle,
              thumbnailUrl: camp.thumbnailUrl,
              authorHandle: camp.authorHandle,
            }).catch(() => {});
          }),
        );
      }
      syncNativeAndroidPushAlarms(res.bundle.user, list);
      return jsonResp(200, { campaigns: list });
    }

    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    advanceCampaignDelivery(store);
    const list = store.campaigns.filter((c) => c.userId === user.id);
    return jsonResp(200, { campaigns: list });
  }

  if (method === 'POST' && pathname === '/api/campaigns') {
    const sbRes = sbEnabled ? await getSupabaseAuthedBundle() : null;
    if (sbRes && 'errorResponse' in sbRes) return sbRes.errorResponse;

    const activeUser = sbRes ? sbRes.bundle.user : getAuthedUser();
    if (!activeUser) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    if (activeUser.vipStatus !== 'active') {
      return jsonResp(403, { error: 'ক্যাম্পেইন শুরু করতে সক্রিয় VIP সাবস্ক্রিপশন প্রয়োজন' });
    }
    const body = parseJsonBody(init);
    const rawPlatform = typeof body.platform === 'string' ? body.platform : '';
    const contentType =
      body.contentType === 'photo' || body.contentType === 'post' ? body.contentType : 'video';
    const link = typeof body.link === 'string' ? body.link.trim() : '';
    const packageId = typeof body.packageId === 'string' ? body.packageId : '';

    if (!isValidHttpUrl(link)) {
      return jsonResp(400, { error: 'সঠিক https:// পোস্ট বা ভিডিও লিংক দিন' });
    }
    const spec = PACKAGE_SPEC[packageId];
    if (!spec) return jsonResp(400, { error: 'সঠিক প্যাকেজ নির্বাচন করুন' });
    if (rawPlatform && rawPlatform !== spec.platform) {
      return jsonResp(400, { error: 'প্ল্যাটফর্ম ও প্যাকেজ মিলছে না' });
    }

    let videoTitle = typeof body.videoTitle === 'string' ? body.videoTitle.trim().slice(0, 180) : '';
    let thumbnailUrl =
      typeof body.thumbnailUrl === 'string' ? wrapSocialImageUrl(body.thumbnailUrl.trim()) : '';
    let authorHandle =
      typeof body.authorHandle === 'string'
        ? body.authorHandle.replace(/^@+/, '').trim().slice(0, 48)
        : '';

    if (!videoTitle || !thumbnailUrl) {
      const meta = await resolveSocialPostMetadataNative(link, spec.platform);
      if (!videoTitle && meta.videoTitle) videoTitle = meta.videoTitle;
      if (!thumbnailUrl && meta.thumbnailUrl) thumbnailUrl = meta.thumbnailUrl;
      if (!authorHandle && meta.authorHandle) authorHandle = meta.authorHandle;
    }

    const durationHours = spec.minHours + Math.random() * (spec.maxHours - spec.minHours);
    const durationMs = Math.round(durationHours * 3600 * 1000);
    const nowMs = Date.now();
    const targetViews = applyOrganicVariance(spec.views);
    const targetLikes = applyOrganicVariance(spec.likes);
    const targetComments = applyOrganicVariance(spec.comments);
    const targetFollowers = applyOrganicVariance(spec.followers);
    const campId = `cmp_${randomHex(5)}`;
    const startAtIso = new Date(nowMs + CAMPAIGN_START_DELAY_MS).toISOString();

    if (sbRes && !('errorResponse' in sbRes)) {
      try {
        const campaign = await sbCreateCampaign({
          id: campId,
          userId: sbRes.bundle.user.id,
          sessionSecret: sbRes.sessionSecret,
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
        syncNativeAndroidPushAlarms(sbRes.bundle.user, [campaign, ...sbRes.bundle.campaigns]);
        return jsonResp(201, { campaign });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = activeUser as StoredUser;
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
    saveStore(store);
    syncNativeAndroidPushAlarms(user, store.campaigns);
    return jsonResp(201, { campaign });
  }

  // PAYMENTS
  if (method === 'GET' && pathname === '/api/payments') {
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      return jsonResp(200, { payments: res.bundle.payments });
    }
    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    const cutoff = Date.now() - 60 * 60 * 1000;
    const prevLen = store.payments.length;
    store.payments = store.payments.filter((p) => {
      if (p.status !== 'rejected') return true;
      const ts = Date.parse(p.reviewedAt || p.createdAt);
      return !Number.isFinite(ts) || ts > cutoff;
    });
    if (store.payments.length !== prevLen) saveStore(store);
    return jsonResp(200, { payments: store.payments.filter((p) => p.userId === user.id) });
  }

  if (method === 'POST' && pathname === '/api/payments') {
    const sbRes = sbEnabled ? await getSupabaseAuthedBundle() : null;
    if (sbRes && 'errorResponse' in sbRes) return sbRes.errorResponse;

    const activeUser = sbRes ? sbRes.bundle.user : getAuthedUser();
    if (!activeUser) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });

    const body = parseJsonBody(init);
    const rawPlanId = body.planId;
    if (rawPlanId !== '3m' && rawPlanId !== '1y' && rawPlanId !== '2y') {
      return jsonResp(400, { error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' });
    }
    const planId: '3m' | '1y' | '2y' = rawPlanId;

    if (planId === '3m') {
      const createdMs = new Date(activeUser.createdAt).getTime();
      const elapsedMs = Number.isFinite(createdMs) ? Date.now() - createdMs : 0;
      if (elapsedMs < 24 * 60 * 60 * 1000) {
        return jsonResp(403, {
          error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
        });
      }
    }

    const allowedGateways = [
      'bkash', 'nagad', 'upi', 'phonepe', 'kpay', 'wavepay', 'paypal',
      'cashapp', 'stcpay', 'mada', 'tng', 'duitnow', 'visa_dual', 'mastercard_dual', 'amex_dual',
    ];
    const gwRaw = typeof body.gateway === 'string' ? body.gateway.trim().toLowerCase() : 'bkash';
    const gateway = allowedGateways.includes(gwRaw) ? gwRaw : 'bkash';
    const trxId = typeof body.trxId === 'string' ? body.trxId.trim().toUpperCase().slice(0, 50) : '';
    const senderPhone = typeof body.senderPhone === 'string' ? body.senderPhone.trim() : '';
    const amountDisplay = typeof body.amountDisplay === 'string' ? body.amountDisplay.trim() : '';
    const screenshot =
      typeof body.screenshotDataUrl === 'string' && body.screenshotDataUrl.length > 0
        ? body.screenshotDataUrl
        : null;

    if (senderPhone.length < 3 || senderPhone.length > 60) {
      return jsonResp(400, { error: 'পেমেন্ট প্রেরকের নম্বর বা অ্যাকাউন্ট সঠিকভাবে দিন' });
    }
    if (screenshot && !isValidImageDataUrl(screenshot)) {
      return jsonResp(400, { error: 'স্ক্রিনশট অবশ্যই PNG/JPG/WEBP ইমেজ (সর্বোচ্চ ৪MB) হতে হবে' });
    }

    const activeSettings = sbRes ? sbRes.bundle.settings : store.settings;
    const amountBDT =
      planId === '2y'
        ? activeSettings.vip2YearPriceBDT
        : planId === '3m'
        ? activeSettings.vip3MonthPriceBDT || 700
        : activeSettings.vip1YearPriceBDT;
    const payId = `pay_${randomHex(5)}`;

    if (sbRes && !('errorResponse' in sbRes)) {
      try {
        const result = await sbSubmitPayment({
          id: payId,
          userId: sbRes.bundle.user.id,
          sessionSecret: sbRes.sessionSecret,
          planId,
          amountBDT,
          amountDisplay: amountDisplay || `৳${amountBDT}`,
          gateway,
          trxId,
          senderPhone,
          screenshotDataUrl: screenshot,
        });
        return jsonResp(201, result);
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = activeUser as StoredUser;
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
    if (user.vipStatus !== 'active') user.vipStatus = 'pending';
    store.notifications.unshift({
      id: `notif_${randomHex(5)}`,
      userId: user.id,
      title: 'পেমেন্ট তথ্য জমা হয়েছে',
      message: trxId
        ? `${gateway.toUpperCase()} (${senderPhone}) • TrxID ${trxId} যাচাইয়ের জন্য জমা হয়েছে।`
        : `${gateway.toUpperCase()} (${senderPhone}) পেমেন্ট যাচাইয়ের জন্য জমা হয়েছে।`,
      readBy: [],
      viewedBy: {},
      deletedBy: [],
      createdAt: new Date().toISOString(),
    });

    saveStore(store);
    return jsonResp(201, { payment, user: sanitizeUser(user) });
  }

  if (method === 'POST' && pathname === '/api/payments/activate-code') {
    const sbRes = sbEnabled ? await getSupabaseAuthedBundle() : null;
    if (sbRes && 'errorResponse' in sbRes) return sbRes.errorResponse;

    const activeUser = sbRes ? sbRes.bundle.user : getAuthedUser();
    if (!activeUser) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    const body = parseJsonBody(init);
    const rawCode = typeof body.code === 'string' ? body.code.trim() : '';
    if (!rawCode) {
      return jsonResp(400, {
        error: 'পেমেন্ট তথ্য যাচাই সম্পন্ন হলেই Support Team থেকে VIP Pro সক্রিয় হবে।',
      });
    }

    const digest = await sha256Hex(rawCode);
    if (digest !== VIP_PRO_CODE_SHA256) {
      return jsonResp(403, {
        error:
          'Support Team আপনার পেমেন্ট তথ্য যাচাই করছে। যাচাই সম্পন্ন হলেই VIP Pro সক্রিয় হয়ে যাবে।',
      });
    }

    if (sbRes && !('errorResponse' in sbRes)) {
      try {
        const result = await sbActivateProCode(sbRes.bundle.user.id, sbRes.sessionSecret);
        syncNativeAndroidPushAlarms(result.user, sbRes.bundle.campaigns);
        return jsonResp(200, result);
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = activeUser as StoredUser;
    const pendingPayments = store.payments.filter(
      (p) => p.userId === user.id && p.status === 'pending',
    );
    if (pendingPayments.length === 0 && user.vipStatus !== 'pending') {
      return jsonResp(400, { error: 'প্রথমে সাবস্ক্রিপশনের জন্য আবেদন করুন' });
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
    onVipActivatedNotifications(store, user);
    saveStore(store);

    return jsonResp(200, {
      user: sanitizeUser(user),
      payments: store.payments.filter((p) => p.userId === user.id),
      planId,
    });
  }

  if (method === 'GET' && pathname === '/api/payments/card-config') {
    return jsonResp(200, { configured: false, publishableKey: null });
  }

  if (method === 'POST' && pathname === '/api/payments/card-application') {
    const sbRes = sbEnabled ? await getSupabaseAuthedBundle() : null;
    if (sbRes && 'errorResponse' in sbRes) return sbRes.errorResponse;

    const activeUser = sbRes ? sbRes.bundle.user : getAuthedUser();
    if (!activeUser) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    const body = parseJsonBody(init);
    if (body.cardNumber !== undefined || body.cvv !== undefined || body.cvc !== undefined) {
      return jsonResp(400, { error: 'নিরাপত্তার জন্য পূর্ণ কার্ড নম্বর বা CVV পাঠানো যাবে না' });
    }
    const rawPlanId = body.planId;
    if (rawPlanId !== '3m' && rawPlanId !== '1y' && rawPlanId !== '2y') {
      return jsonResp(400, { error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন' });
    }
    const planId: '3m' | '1y' | '2y' = rawPlanId;
    if (planId === '3m') {
      const createdMs = new Date(activeUser.createdAt).getTime();
      if (Date.now() - createdMs < 24 * 60 * 60 * 1000) {
        return jsonResp(403, {
          error: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৩ মাসের ৳৭০০ সাবস্ক্রিপশন নিতে পারবেন',
        });
      }
    }
    const gwRaw = typeof body.gateway === 'string' ? body.gateway.trim().toLowerCase() : '';
    const gateway =
      gwRaw === 'mastercard_dual' || gwRaw === 'amex_dual' ? gwRaw : 'visa_dual';
    const last4 = typeof body.last4 === 'string' ? body.last4.trim() : '';
    if (!/^\d{4}$/.test(last4)) return jsonResp(400, { error: 'কার্ডের শেষ ৪ সংখ্যা সঠিকভাবে দিন' });
    const cardholderName =
      typeof body.cardholderName === 'string' ? body.cardholderName.trim().slice(0, 60) : '';
    if (cardholderName.length < 2) return jsonResp(400, { error: 'কার্ডহোল্ডারের নাম লিখুন' });
    if (!body.dualCurrencyEnabled) {
      return jsonResp(400, { error: 'ডুয়েল কারেন্সি কার্ড অপশনটি নিশ্চিত করুন' });
    }

    const brandLabel =
      gateway === 'mastercard_dual' ? 'MASTERCARD' : gateway === 'amex_dual' ? 'AMEX' : 'VISA';
    const activeSettings = sbRes ? sbRes.bundle.settings : store.settings;
    const amountBDT =
      planId === '2y'
        ? activeSettings.vip2YearPriceBDT
        : planId === '3m'
        ? activeSettings.vip3MonthPriceBDT || 700
        : activeSettings.vip1YearPriceBDT;
    const usdDisplay = `$${Math.max(0.5, amountBDT * 0.0085).toFixed(2)} USD`;
    const payId = `pay_${randomHex(5)}`;

    if (sbRes && !('errorResponse' in sbRes)) {
      try {
        const result = await sbSubmitPayment({
          id: payId,
          userId: sbRes.bundle.user.id,
          sessionSecret: sbRes.sessionSecret,
          planId,
          amountBDT,
          amountDisplay: `${usdDisplay} (৳${amountBDT})`,
          gateway,
          trxId: '',
          senderPhone: `${brandLabel} •••• ${last4} (${cardholderName})`,
          screenshotDataUrl: null,
          adminNote: 'Dual Currency Card Subscription Application (BDT/USD)',
        });
        return jsonResp(201, result);
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = activeUser as StoredUser;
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
    if (user.vipStatus !== 'active') user.vipStatus = 'pending';
    store.notifications.unshift({
      id: `notif_${randomHex(5)}`,
      userId: user.id,
      title: 'কার্ড সাবস্ক্রিপশন আবেদন জমা হয়েছে',
      message: `${brandLabel} •••• ${last4} (${usdDisplay}) কার্ড আবেদন যাচাইয়ের জন্য জমা হয়েছে।`,
      readBy: [],
      viewedBy: {},
      deletedBy: [],
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
    return jsonResp(201, { payment, user: sanitizeUser(user) });
  }

  // TICKETS
  if (method === 'GET' && pathname === '/api/tickets') {
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      return jsonResp(200, { tickets: res.bundle.tickets });
    }
    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    return jsonResp(200, { tickets: store.tickets.filter((t) => t.userId === user.id) });
  }

  if (method === 'POST' && pathname === '/api/tickets') {
    const sbRes = sbEnabled ? await getSupabaseAuthedBundle() : null;
    if (sbRes && 'errorResponse' in sbRes) return sbRes.errorResponse;

    const activeUser = sbRes ? sbRes.bundle.user : getAuthedUser();
    if (!activeUser) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    const body = parseJsonBody(init);
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : 'General';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (subject.length < 3 || message.length < 5) {
      return jsonResp(400, { error: 'বিষয় এবং বিস্তারিত সমস্যা সঠিকভাবে লিখুন' });
    }
    const ticketId = `tkt_${randomHex(5)}`;
    if (sbRes && !('errorResponse' in sbRes)) {
      try {
        const ticket = await sbCreateTicket({
          id: ticketId,
          userId: sbRes.bundle.user.id,
          sessionSecret: sbRes.sessionSecret,
          subject,
          category,
          message,
        });
        return jsonResp(201, { ticket });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }
    const user = activeUser as StoredUser;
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
    saveStore(store);
    return jsonResp(201, { ticket });
  }

  // DIRECT SUPPORT CHAT (User-isolated two-way messaging with Support Team)
  if (method === 'GET' && pathname === '/api/support-chat') {
    const markRead = urlObj.searchParams.get('markRead') === '1';

    if (sbEnabled && tokenPayload?.role === 'user' && tokenPayload.ss) {
      try {
        const bundle = await sbGetUserBundle(tokenPayload.sub, tokenPayload.ss);
        if (markRead && bundle.supportUnreadCount > 0) {
          await sbUserMarkSupportRead(tokenPayload.sub, tokenPayload.ss).catch(() => {});
        }
        return jsonResp(200, {
          messages: bundle.supportMessages,
          unreadCount: markRead ? 0 : bundle.supportUnreadCount ?? 0,
          isBlocked: Boolean(bundle.user.isBlocked),
        });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = getAuthedUser();
    const list = user && store.supportChats?.[user.id] ? store.supportChats[user.id] : [];
    const meta = user ? store.supportChatMeta?.[user.id] : undefined;
    if (user && markRead && meta && meta.userUnreadCount > 0) {
      meta.userUnreadCount = 0;
      saveStore(store);
    }
    return jsonResp(200, {
      messages: list,
      unreadCount: markRead ? 0 : meta?.userUnreadCount ?? 0,
      isBlocked: Boolean(user?.isBlocked),
    });
  }

  if (method === 'POST' && pathname === '/api/support-chat/read') {
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      try {
        await sbUserMarkSupportRead(res.bundle.user.id, res.sessionSecret);
        return jsonResp(200, { ok: true });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }
    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    if (!store.supportChatMeta) store.supportChatMeta = {};
    const existing = store.supportChatMeta[user.id];
    if (existing && existing.userUnreadCount > 0) {
      existing.userUnreadCount = 0;
      saveStore(store);
    }
    return jsonResp(200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/support-chat') {
    const body = parseJsonBody(init);
    const rawMsg = typeof body.message === 'string' ? body.message.trim() : '';
    if (rawMsg.length < 1 || rawMsg.length > 800) {
      return jsonResp(400, { error: 'অনুগ্রহ করে আপনার বার্তাটি লিখুন' });
    }

    const fromFaqChip = Boolean(body.fromFaqChip);
    const matchedFaqId = matchSupportFaqQuestion(rawMsg);
    const isFaqChipTap = fromFaqChip && matchedFaqId !== null;

    const rawLang = typeof body.lang === 'string' ? body.lang.trim().toUpperCase() : '';
    const lang: LanguageCode =
      rawLang === 'EN' ||
      rawLang === 'HI' ||
      rawLang === 'MY' ||
      rawLang === 'AR' ||
      rawLang === 'MS' ||
      rawLang === 'BN'
        ? rawLang
        : 'BN';

    if (!tokenPayload || tokenPayload.role !== 'user') {
      if (isFaqChipTap) {
        const intentReply = generateSupportAutoReply(rawMsg, undefined, lang);
        const nowMs = Date.now();
        return jsonResp(201, {
          userMessage: {
            id: `msg_${randomHex(5)}`,
            sender: 'user',
            text: rawMsg,
            createdAt: new Date(nowMs).toISOString(),
          },
          replyMessage: {
            id: `msg_${randomHex(5)}`,
            sender: 'support',
            senderLabel: 'Support Team',
            text: intentReply.text,
            createdAt: new Date(nowMs + 150).toISOString(),
            actionType: intentReply.actionType,
            isAuto: true,
          },
        });
      }
      return jsonResp(401, {
        error: 'Support Team-কে সরাসরি মেসেজ পাঠাতে অনুগ্রহ করে প্রথমে লগইন করুন।',
      });
    }

    let sbBundle: UserBundleResult | null = null;
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      sbBundle = res.bundle;
    }

    const user = sbBundle ? sbBundle.user : getAuthedUser();
    if (!user) return jsonResp(401, { error: 'সেশন মেয়াদোত্তীর্ণ হয়েছে, আবার লগইন করুন' });

    if (user.isBlocked) {
      return jsonResp(403, {
        error: 'Support Team আপনার অ্যাকাউন্টের মেসেজ সুবিধা সাময়িকভাবে ব্লক করেছে।',
        isBlocked: true,
      });
    }

    const nowMs = Date.now();
    const userMessage: SupportChatMessage = {
      id: `msg_${randomHex(5)}`,
      sender: 'user',
      text: rawMsg,
      createdAt: new Date(nowMs).toISOString(),
    };

    let autoReplyMessage: SupportChatMessage | null = null;
    if (isFaqChipTap) {
      const intentReply = generateSupportAutoReply(rawMsg, user.name, lang);
      autoReplyMessage = {
        id: `msg_${randomHex(5)}`,
        sender: 'support',
        senderLabel: 'Support Team',
        text: intentReply.text,
        createdAt: new Date(nowMs + 150).toISOString(),
        actionType: intentReply.actionType,
        isAuto: true,
      };
    }

    if (sbBundle && tokenPayload.ss) {
      try {
        const result = await sbUserSendSupportMessage({
          userId: sbBundle.user.id,
          sessionSecret: tokenPayload.ss,
          message: userMessage,
          autoReply: autoReplyMessage,
          incrementAdminUnread: !isFaqChipTap,
        });
        return jsonResp(201, {
          userMessage,
          replyMessage: autoReplyMessage ?? undefined,
          messages: result.messages,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const code = err instanceof SupabaseRpcError ? err.code : undefined;
        if (code === 'PGRST202' || msg.includes('Could not find the')) {
          const history = autoReplyMessage
            ? [...sbBundle.supportMessages, userMessage, autoReplyMessage].slice(-80)
            : [...sbBundle.supportMessages, userMessage].slice(-80);
          await sbSaveSupportChat(sbBundle.user.id, tokenPayload.ss, history);
          return jsonResp(201, {
            userMessage,
            replyMessage: autoReplyMessage ?? undefined,
            messages: history,
          });
        }
        return apkSupabaseErrorResp(err);
      }
    }

    if (!store.supportChats || typeof store.supportChats !== 'object') store.supportChats = {};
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
    saveStore(store);

    return jsonResp(201, {
      userMessage,
      replyMessage: autoReplyMessage ?? undefined,
      messages: store.supportChats[user.id],
    });
  }

  // NOTIFICATIONS
  if (method === 'GET' && pathname === '/api/notifications') {
    if (sbEnabled) {
      try {
        if (tokenPayload?.role === 'user' && tokenPayload.ss) {
          const bundle = await sbGetUserBundle(tokenPayload.sub, tokenPayload.ss);
          syncNativeAndroidPushAlarms(bundle.user, bundle.campaigns);
          return jsonResp(200, { notifications: bundle.notifications });
        }
        const pub = await sbGetPublicBundle();
        return jsonResp(200, { notifications: pub.notifications });
      } catch {
        // Fallback if schema pending
      }
    }
    const user = getAuthedUser();
    return jsonResp(200, { notifications: purgeAndSerializeNotifications(store, user?.id || null) });
  }

  if (method === 'POST' && (pathname === '/api/notifications/read' || pathname === '/api/notifications/viewed')) {
    const body = parseJsonBody(init);
    const rawIds = body.ids;
    const ids = Array.isArray(rawIds) ? rawIds.filter((v): v is string => typeof v === 'string') : undefined;

    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      try {
        const list = await sbMarkNotificationsRead(res.bundle.user.id, res.sessionSecret, ids);
        return jsonResp(200, { ok: true, notifications: list });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    const idFilter = ids && ids.length > 0 ? new Set(ids) : null;

    syncUserAutoNotifications(store, user);
    const nowIso = new Date().toISOString();
    let changed = false;
    for (const n of store.notifications) {
      const visibleToUser =
        (n.userId === 'all' && !(n.deletedBy || []).includes(user.id)) || n.userId === user.id;
      if (!visibleToUser) continue;
      if (idFilter && !idFilter.has(n.id)) continue;
      if (!n.readBy.includes(user.id)) {
        n.readBy.push(user.id);
        changed = true;
      }
      if (!n.viewedBy || typeof n.viewedBy !== 'object') n.viewedBy = {};
      if (!n.viewedBy[user.id]) {
        n.viewedBy[user.id] = nowIso;
        changed = true;
      }
    }
    if (changed) saveStore(store);
    return jsonResp(200, {
      ok: true,
      notifications: purgeAndSerializeNotifications(store, user.id),
    });
  }

  if (method === 'POST' && pathname === '/api/notifications/read-all') {
    if (sbEnabled) {
      const res = await getSupabaseAuthedBundle();
      if ('errorResponse' in res) return res.errorResponse;
      try {
        const list = await sbMarkNotificationsRead(res.bundle.user.id, res.sessionSecret);
        return jsonResp(200, { ok: true, notifications: list });
      } catch (err) {
        return apkSupabaseErrorResp(err);
      }
    }

    const user = getAuthedUser();
    if (!user) return jsonResp(401, { error: 'অনুগ্রহ করে প্রথমে লগইন করুন' });
    const nowIso = new Date().toISOString();
    let changed = false;
    for (const n of store.notifications) {
      if ((n.userId === 'all' || n.userId === user.id) && !(n.deletedBy || []).includes(user.id)) {
        if (!n.readBy.includes(user.id)) {
          n.readBy.push(user.id);
          changed = true;
        }
        if (!n.viewedBy || typeof n.viewedBy !== 'object') n.viewedBy = {};
        if (!n.viewedBy[user.id]) {
          n.viewedBy[user.id] = nowIso;
          changed = true;
        }
      }
    }
    if (changed) saveStore(store);
    return jsonResp(200, {
      ok: true,
      notifications: purgeAndSerializeNotifications(store, user.id),
    });
  }

  // ADMIN ROUTES
  if (method === 'POST' && pathname === '/api/admin/login') {
    const body = parseJsonBody(init);
    const password = typeof body.password === 'string' ? body.password : '';
    const computedHex = scryptNodeDefaultHex(password, ADMIN_SALT, 64);
    if (computedHex !== ADMIN_HASH_HEX) {
      return jsonResp(401, { error: 'অ্যাডমিন পাসওয়ার্ড সঠিক নয়!' });
    }
    const token = signToken({
      sub: 'admin_root',
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });
    return jsonResp(200, { token });
  }

  if (pathname.startsWith('/api/admin/')) {
    if (!isAdmin()) return jsonResp(403, { error: 'অ্যাডমিন অনুমোদন প্রয়োজন' });

    if (method === 'GET' && pathname === '/api/admin/overview') {
      if (sbEnabled) {
        try {
          const overview = await sbAdminOverview(ADMIN_RPC_PROOF);
          return jsonResp(200, overview);
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }
      advanceCampaignDelivery(store);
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
      return jsonResp(200, {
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
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/payments/')) {
      const id = pathname.slice('/api/admin/payments/'.length);
      const body = parseJsonBody(init);
      const action = body.status === 'approved' ? 'approved' : 'rejected';
      const adminNote = typeof body.adminNote === 'string' ? body.adminNote.trim() : '';

      if (sbEnabled) {
        try {
          const payment = await sbAdminReviewPayment({
            adminProof: ADMIN_RPC_PROOF,
            paymentId: id,
            status: action,
            adminNote,
          });
          return jsonResp(200, { payment });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }

      const payment = store.payments.find((p) => p.id === id);
      if (!payment) return jsonResp(404, { error: 'পেমেন্ট পাওয়া যায়নি' });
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
          onVipActivatedNotifications(store, user);
        } else {
          if (user.vipStatus === 'pending') user.vipStatus = 'none';
          store.notifications.unshift({
            id: `notif_${randomHex(5)}`,
            userId: user.id,
            title: 'পেমেন্ট ভেরিফিকেশন বাতিল হয়েছে',
            message:
              adminNote ||
              `${payment.senderPhone} নম্বরের পেমেন্ট যাচাই করা যায়নি। অনুগ্রহ করে সাপোর্টে যোগাযোগ করুন।`,
            readBy: [],
            viewedBy: {},
            deletedBy: [],
            createdAt: new Date().toISOString(),
          });
        }
      }
      saveStore(store);
      return jsonResp(200, { payment });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/users/') && pathname.endsWith('/block')) {
      const id = pathname.slice('/api/admin/users/'.length, -'/block'.length);
      const body = parseJsonBody(init);
      const isBlocked = Boolean(body.isBlocked);
      if (sbEnabled) {
        try {
          const user = await sbAdminSetUserBlock({
            adminProof: ADMIN_RPC_PROOF,
            userId: id,
            isBlocked,
          });
          return jsonResp(200, { user });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }
      const user = store.users.find((u) => u.id === id);
      if (!user) return jsonResp(404, { error: 'ইউজার পাওয়া যায়নি' });
      user.isBlocked = isBlocked;
      saveStore(store);
      return jsonResp(200, { user: sanitizeUser(user) });
    }

    if (
      method === 'POST' &&
      pathname.startsWith('/api/admin/support-chats/') &&
      pathname.endsWith('/messages')
    ) {
      const userId = pathname.slice('/api/admin/support-chats/'.length, -'/messages'.length);
      const body = parseJsonBody(init);
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (text.length < 1 || text.length > 1000) {
        return jsonResp(400, { error: 'অনুগ্রহ করে বার্তাটি লিখুন' });
      }
      const msgId = `msg_${randomHex(5)}`;
      if (sbEnabled) {
        try {
          const thread = await sbAdminSendSupportMessage({
            adminProof: ADMIN_RPC_PROOF,
            userId,
            text,
            messageId: msgId,
          });
          return jsonResp(201, { thread });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }
      const user = store.users.find((u) => u.id === userId);
      if (!user) return jsonResp(404, { error: 'ইউজার পাওয়া যায়নি' });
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
      saveStore(store);
      return jsonResp(201, {
        thread: {
          userId,
          messages: store.supportChats[userId],
          ...store.supportChatMeta[userId],
        },
      });
    }

    if (
      method === 'POST' &&
      pathname.startsWith('/api/admin/support-chats/') &&
      pathname.endsWith('/read')
    ) {
      const userId = pathname.slice('/api/admin/support-chats/'.length, -'/read'.length);
      if (sbEnabled) {
        try {
          await sbAdminMarkSupportRead({
            adminProof: ADMIN_RPC_PROOF,
            userId,
          });
          return jsonResp(200, { ok: true });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }
      if (!store.supportChatMeta) store.supportChatMeta = {};
      const existing = store.supportChatMeta[userId];
      if (existing && existing.adminUnreadCount > 0) {
        existing.adminUnreadCount = 0;
        saveStore(store);
      }
      return jsonResp(200, { ok: true });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/users/')) {
      const id = pathname.slice('/api/admin/users/'.length);
      const body = parseJsonBody(init);
      const vipStatus = body.vipStatus;
      const vipPlan = body.vipPlan === '2y' ? '2y' : body.vipPlan === '3m' ? '3m' : '1y';

      if (sbEnabled) {
        try {
          const user = await sbAdminSetVip({
            adminProof: ADMIN_RPC_PROOF,
            userId: id,
            vipStatus: vipStatus === 'active' ? 'active' : 'none',
            vipPlan,
          });
          return jsonResp(200, { user });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }

      const user = store.users.find((u) => u.id === id);
      if (!user) return jsonResp(404, { error: 'ইউজার পাওয়া যায়নি' });
      if (vipStatus === 'active') {
        const expiry = new Date();
        expiry.setMonth(expiry.getMonth() + (vipPlan === '2y' ? 24 : vipPlan === '3m' ? 3 : 12));
        user.vipStatus = 'active';
        user.vipPlan = vipPlan;
        user.vipExpiresAt = expiry.toISOString();
        onVipActivatedNotifications(store, user);
      } else if (vipStatus === 'none') {
        user.vipStatus = 'none';
        user.vipPlan = null;
        user.vipExpiresAt = null;
      }
      saveStore(store);
      return jsonResp(200, { user: sanitizeUser(user) });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/campaigns/')) {
      const id = pathname.slice('/api/admin/campaigns/'.length);
      const body = parseJsonBody(init);
      const status = body.status;

      if (
        sbEnabled &&
        (status === 'pending' || status === 'running' || status === 'completed')
      ) {
        try {
          const campaign = await sbAdminUpdateCampaign({
            adminProof: ADMIN_RPC_PROOF,
            campaignId: id,
            status,
          });
          return jsonResp(200, { campaign });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }

      const camp = store.campaigns.find((c) => c.id === id);
      if (!camp) return jsonResp(404, { error: 'ক্যাম্পেইন পাওয়া যায়নি' });
      if (status === 'pending' || status === 'running' || status === 'completed') {
        camp.status = status;
        if (status === 'completed') {
          camp.deliveredViews = camp.targetViews;
          camp.deliveredLikes = camp.targetLikes;
          camp.deliveredComments = camp.targetComments;
        }
      }
      saveStore(store);
      return jsonResp(200, { campaign: camp });
    }

    if (method === 'PATCH' && pathname.startsWith('/api/admin/tickets/')) {
      const id = pathname.slice('/api/admin/tickets/'.length);
      const body = parseJsonBody(init);
      const reply = typeof body.adminReply === 'string' ? body.adminReply.trim() : '';
      const status =
        body.status === 'resolved' || body.status === 'replied' ? body.status : 'replied';

      if (sbEnabled) {
        try {
          const ticket = await sbAdminReplyTicket({
            adminProof: ADMIN_RPC_PROOF,
            ticketId: id,
            adminReply: reply,
            status,
          });
          return jsonResp(200, { ticket });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }

      const ticket = store.tickets.find((t) => t.id === id);
      if (!ticket) return jsonResp(404, { error: 'টিকেট পাওয়া যায়নি' });
      if (reply) ticket.adminReply = reply;
      ticket.status = status;
      ticket.updatedAt = new Date().toISOString();
      store.notifications.unshift({
        id: `notif_${randomHex(5)}`,
        userId: ticket.userId,
        title: 'সাপোর্ট টিকেটে উত্তর এসেছে',
        message: reply || `আপনার "${ticket.subject}" টিকেটের স্ট্যাটাস আপডেট হয়েছে।`,
        readBy: [],
        viewedBy: {},
        deletedBy: [],
        createdAt: new Date().toISOString(),
      });
      saveStore(store);
      return jsonResp(200, { ticket });
    }

    if (method === 'POST' && pathname === '/api/admin/notifications') {
      const body = parseJsonBody(init);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (title.length < 2 || message.length < 3) {
        return jsonResp(400, { error: 'শিরোনাম ও বার্তা লিখুন' });
      }

      if (sbEnabled) {
        try {
          const notification = await sbAdminBroadcast({
            adminProof: ADMIN_RPC_PROOF,
            title,
            message,
          });
          return jsonResp(201, { notification });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }

      const notif: StoredNotification = {
        id: `notif_${randomHex(5)}`,
        userId: 'all',
        title,
        message,
        readBy: [],
        viewedBy: {},
        deletedBy: [],
        createdAt: new Date().toISOString(),
      };
      store.notifications.unshift(notif);
      saveStore(store);
      return jsonResp(201, { notification: notif });
    }

    if (method === 'PATCH' && pathname === '/api/admin/settings') {
      const body = parseJsonBody(init);
      const bkashNumber =
        typeof body.bkashNumber === 'string' ? body.bkashNumber.trim() : store.settings.bkashNumber;
      const nagadNumber =
        typeof body.nagadNumber === 'string' ? body.nagadNumber.trim() : store.settings.nagadNumber;
      const vip3 = Number(body.vip3MonthPriceBDT);
      const vip1 = Number(body.vip1YearPriceBDT);
      const vip2 = Number(body.vip2YearPriceBDT);
      const announcement =
        typeof body.announcement === 'string'
          ? body.announcement.trim()
          : store.settings.announcement;

      if (sbEnabled) {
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
          return jsonResp(200, { settings });
        } catch (err) {
          return apkSupabaseErrorResp(err);
        }
      }

      if (bkashNumber) store.settings.bkashNumber = bkashNumber;
      if (nagadNumber) store.settings.nagadNumber = nagadNumber;
      if (Number.isFinite(vip3) && vip3 > 0) store.settings.vip3MonthPriceBDT = Math.round(vip3);
      if (Number.isFinite(vip1) && vip1 > 0) store.settings.vip1YearPriceBDT = Math.round(vip1);
      if (Number.isFinite(vip2) && vip2 > 0) store.settings.vip2YearPriceBDT = Math.round(vip2);
      if (announcement) store.settings.announcement = announcement;
      saveStore(store);
      return jsonResp(200, { settings: store.settings });
    }
  }

  return jsonResp(404, { error: 'API endpoint not found' });
}

export function isApkRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.__VB_APK_MODE__ ||
      window.AndroidBridge ||
      window.navigator.userAgent.includes('ViralBoostAPK') ||
      window.location.hostname === 'appassets.androidplatform.net' ||
      window.location.protocol === 'file:',
  );
}

export function installApkApiBridgeIfNeeded(): void {
  if (!isApkRuntime()) return;

  window.__onAndroidHttp = (requestId: string, payloadJson: string) => {
    const cb = pendingAndroidHttp.get(requestId);
    if (!cb) return;
    pendingAndroidHttp.delete(requestId);
    try {
      const parsed = JSON.parse(payloadJson) as { ok: boolean; status: number; body: string };
      cb(parsed);
    } catch {
      cb({ ok: false, status: 500, body: '' });
    }
  };

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    let parsed: URL;
    try {
      parsed = new URL(rawUrl, window.location.origin);
    } catch {
      return originalFetch(input, init);
    }

    if (
      parsed.origin === window.location.origin &&
      parsed.pathname.startsWith('/api/') &&
      !parsed.pathname.startsWith('/api/social/image')
    ) {
      try {
        return await handleApiRequest(parsed, init);
      } catch {
        return jsonResp(500, { error: 'সংযোগে সমস্যা হয়েছে, আবার চেষ্টা করুন' });
      }
    }

    return originalFetch(input, init);
  };
}
