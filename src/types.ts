import type { NotificationCategory } from './data/pushNotifications';
import type { SupportChatMessage } from './data/supportAssistant';

export type TabId = 'home' | 'packages' | 'campaigns' | 'support' | 'profile';

export type CountryCode = 'BD' | 'IN' | 'MM' | 'US' | 'SA' | 'MY';

export type LanguageCode = 'BN' | 'HI' | 'MY' | 'EN' | 'AR' | 'MS';

export interface CountryGateway {
  id: string;
  name: string;
  subtitle: string;
  accountNumber: string;
  instructionsBn: string;
  instructionsEn: string;
  badgeText: string;
  badgeClass: string;
  isDualCurrency?: boolean;
}

export interface CountryConfig {
  code: CountryCode;
  flag: string;
  nativeName: string;
  englishName: string;
  currencyCode: string;
  currencySymbol: string;
  langLabel: LanguageCode;
  rateFromBDT: number;
  gateways: [CountryGateway, CountryGateway];
}

export interface AppSettings {
  bkashNumber: string;
  nagadNumber: string;
  vip3MonthPriceBDT: number;
  vip1YearPriceBDT: number;
  vip2YearPriceBDT: number;
  announcement: string;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  avatarDataUrl?: string | null;
  countryCode: CountryCode;
  vipStatus: 'none' | 'pending' | 'active';
  vipPlan: '3m' | '1y' | '2y' | null;
  vipExpiresAt: string | null;
  isBlocked?: boolean;
  createdAt: string;
}

export interface PackageItem {
  id: string;
  platform: 'tiktok' | 'facebook';
  name: string;
  badge: string;
  badgeTone: 'amber' | 'blue' | 'emerald';
  views: number;
  likes: number;
  comments: number;
  followers: number;
  speed: string;
  viewsBn: string;
  likesBn: string;
  commentsBn: string;
  followersBn: string;
}

export interface CampaignItem {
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
  createdAt: string;
}

export interface PaymentItem {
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

export interface SupportTicket {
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

export interface NotificationItem {
  id: string;
  userId: string;
  ruleKey?: string;
  category?: NotificationCategory;
  isPromo?: boolean;
  title: string;
  message: string;
  readBy: string[];
  viewedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
}

export interface AdminSupportChatThread {
  userId: string;
  messages: SupportChatMessage[];
  adminUnreadCount: number;
  userUnreadCount: number;
  updatedAt: string;
}

export interface AdminOverviewData {
  stats: {
    totalUsers: number;
    activeVips: number;
    pendingPayments: number;
    totalRevenueBDT: number;
    runningCampaigns: number;
    openTickets: number;
    unreadSupportChats?: number;
  };
  users: UserProfile[];
  payments: PaymentItem[];
  campaigns: CampaignItem[];
  tickets: SupportTicket[];
  notifications: NotificationItem[];
  supportChats?: AdminSupportChatThread[];
  schemaNeedsChatUpdate?: boolean;
  settings: AppSettings;
}

export interface TikTokVideoItem {
  id: string;
  desc: string;
  coverUrl: string;
  playCount: number;
  videoUrl: string;
}

export interface TikTokProfileLookup {
  username: string;
  nickname: string;
  avatarUrl: string;
  verified: boolean;
  followerCount: number;
  followingCount: number;
  heartCount: number;
  videoCount?: number;
  signature: string;
  privateAccount: boolean;
  videos: TikTokVideoItem[];
}

