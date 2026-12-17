export type NotificationCategory =
  | 'welcome'
  | 'vip_subscription'
  | 'congratulations'
  | 'promotion_benefits'
  | 'tiktok_promotion'
  | 'facebook_promotion'
  | 'campaign_management'
  | 'package_unlock'
  | 'creator_dashboard'
  | 'income_opportunity'
  | 'special_reminder'
  | 'support_team';

export interface PushMessageTemplate {
  id: string;
  category: NotificationCategory;
  /** True if message pitches buying/activating VIP (blocked once user is verified VIP) */
  promoToBuyVip: boolean;
  title: string;
  message: string;
}

export const NOTIF_TTL_MS = 12 * 60 * 60 * 1000; // Strictly 12 hours from creation (read & unread)

export const PROMO_CATEGORIES = new Set<NotificationCategory>([
  'welcome',
  'vip_subscription',
  'package_unlock',
  'special_reminder',
]);

export const DAY0_PUSH_SLOTS: { offsetMs: number; category: NotificationCategory; slot: number }[] = [
  { offsetMs: 0, category: 'welcome', slot: 0 },
  { offsetMs: 2 * 60_000, category: 'vip_subscription', slot: 1 },
  { offsetMs: 10 * 60_000, category: 'promotion_benefits', slot: 2 },
  { offsetMs: 30 * 60_000, category: 'tiktok_promotion', slot: 3 },
  { offsetMs: 2 * 3600_000, category: 'facebook_promotion', slot: 4 },
  { offsetMs: 6 * 3600_000, category: 'income_opportunity', slot: 5 },
];

export const DAILY_SLOT_OFFSETS: number[] = [
  0,
  2.5 * 3600_000,
  5.5 * 3600_000,
  8.5 * 3600_000,
  11.5 * 3600_000,
  14.5 * 3600_000,
];

export const ONGOING_NON_VIP_CATEGORIES: NotificationCategory[] = [
  'vip_subscription',
  'tiktok_promotion',
  'facebook_promotion',
  'promotion_benefits',
  'campaign_management',
  'package_unlock',
  'creator_dashboard',
  'income_opportunity',
  'special_reminder',
  'support_team',
];

export const ONGOING_VIP_CATEGORIES: NotificationCategory[] = [
  'tiktok_promotion',
  'facebook_promotion',
  'promotion_benefits',
  'campaign_management',
  'creator_dashboard',
  'income_opportunity',
  'support_team',
  'congratulations',
];

export const NOTIFICATION_CATEGORY_META: Record<
  NotificationCategory,
  { labelBn: string; labelEn: string; badgeClass: string }
> = {
  welcome: {
    labelBn: 'Welcome',
    labelEn: 'Welcome',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  vip_subscription: {
    labelBn: 'VIP Plan',
    labelEn: 'VIP Plan',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  congratulations: {
    labelBn: 'VIP Active',
    labelEn: 'VIP Active',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  },
  promotion_benefits: {
    labelBn: 'VIP Benefits',
    labelEn: 'VIP Benefits',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  tiktok_promotion: {
    labelBn: 'TikTok Boost',
    labelEn: 'TikTok Boost',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  facebook_promotion: {
    labelBn: 'Facebook Boost',
    labelEn: 'Facebook Boost',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  campaign_management: {
    labelBn: 'Campaigns',
    labelEn: 'Campaigns',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  package_unlock: {
    labelBn: 'Packages',
    labelEn: 'Packages',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
  },
  creator_dashboard: {
    labelBn: 'Dashboard',
    labelEn: 'Dashboard',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  income_opportunity: {
    labelBn: 'Client Service',
    labelEn: 'Client Service',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  special_reminder: {
    labelBn: 'Reminder',
    labelEn: 'Reminder',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  support_team: {
    labelBn: 'Support',
    labelEn: 'Support',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const PUSH_MESSAGE_TEMPLATES: PushMessageTemplate[] = [
  // =========================================================
  // 1. WELCOME (5 templates)
  // =========================================================
  {
    id: 'welcome_01',
    category: 'welcome',
    promoToBuyVip: true,
    title: '🎉 অভিনন্দন {name}!',
    message:
      'ViralBoost Pro-তে আপনাকে স্বাগতম। এখানে আপনি TikTok ও Facebook ভিডিও প্রমোশনের সব সুবিধা সহজেই ব্যবহার করতে পারবেন।',
  },
  {
    id: 'welcome_02',
    category: 'welcome',
    promoToBuyVip: true,
    title: '🚀 স্বাগতম {name}, ড্যাশবোর্ড এখন প্রস্তুত!',
    message:
      'আপনার অ্যাকাউন্ট তৈরি হয়েছে। TikTok ও Facebook প্রমোশন ফিচারগুলো ঘুরে দেখুন এবং পছন্দমতো VIP প্ল্যান বেছে নিন।',
  },
  {
    id: 'welcome_03',
    category: 'welcome',
    promoToBuyVip: true,
    title: '✨ দারুণ শুরু {name} — ViralBoost Pro-তে স্বাগতম',
    message:
      'একই অ্যাপ থেকে TikTok ও Facebook ক্যাম্পেইন পরিচালনা করুন। সব প্রিমিয়াম সুবিধা চালু করতে VIP অপশনটি দেখুন।',
  },
  {
    id: 'welcome_04',
    category: 'welcome',
    promoToBuyVip: true,
    title: '🏆 অভিনন্দন {name}! অ্যাকাউন্ট সক্রিয় হয়েছে',
    message:
      'আপনার Creator Dashboard এখন লাইভ। রিয়েল-টাইম ক্যাম্পেইন ট্র্যাকিং ও প্যাকেজ সুবিধা পেতে আজই এক্সপ্লোর করুন।',
  },
  {
    id: 'welcome_05',
    category: 'welcome',
    promoToBuyVip: true,
    title: '🌟 হ্যালো {name}, ViralBoost Pro-তে স্বাগতম!',
    message:
      'ভিডিও প্রমোশনের স্মার্ট টুলস এখন আপনার হাতের নাগালে। সম্পূর্ণ সুবিধা আনলক করতে VIP মেম্বারশিপ সম্পর্কে জেনে নিন।',
  },

  // =========================================================
  // 2. VIP SUBSCRIPTION OFFER (7 templates)
  // =========================================================
  {
    id: 'vip_01',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '👑 {name}, VIP Subscription সম্পর্কে জেনে নিন!',
    message:
      'আমাদের VIP Pro প্ল্যান ৳১২০০ (১ বছর) এবং Ultra VIP প্ল্যান ৳২০০০ (২ বছর)। পছন্দের প্ল্যান নিয়ে ব্যবহার করুন প্রিমিয়াম সুবিধাগুলো।',
  },
  {
    id: 'vip_02',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '⚡ {name} — আপনার জন্য রয়েছে দুটি VIP প্ল্যান!',
    message:
      '৳১২০০ VIP Pro অথবা ৳২০০০ Ultra VIP। আপনার প্রয়োজন অনুযায়ী প্ল্যান বেছে নিয়ে আজই প্রিমিয়াম প্রমোশন সুবিধা চালু করুন।',
  },
  {
    id: 'vip_03',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '💎 {name}, Ultra VIP-তে পাচ্ছেন দীর্ঘমেয়াদি সুবিধা!',
    message:
      'একটানা দুই বছরের নিরবচ্ছিন্ন প্রমোশন অ্যাক্সেসের জন্য বেছে নিন ৳২০০০ Ultra VIP অথবা শুরু করুন ৳১২০০ VIP Pro দিয়ে।',
  },
  {
    id: 'vip_04',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '💳 {name}, সহজ পেমেন্টেই VIP সাবস্ক্রিপশন!',
    message:
      'bKash, Nagad বা কার্ডের মাধ্যমে আবেদন জমা দিলে Support Team যাচাই করে স্বয়ংক্রিয়ভাবে আপনার VIP প্ল্যান চালু করে দেবে।',
  },
  {
    id: 'vip_05',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '🔥 {name}, এক সাবস্ক্রিপশনেই পুরো বছরের প্রমোশন!',
    message:
      'বারবার আলাদা প্যাকেজ কেনার ঝামেলা নেই—৳১২০০ বা ৳২০০০ VIP মেম্বারশিপেই পাবেন সব প্রমোশন ফিচারের অ্যাক্সেস।',
  },
  {
    id: 'vip_06',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '🏅 {name}, আপনার ব্র্যান্ডের জন্য সেরা VIP প্ল্যান',
    message:
      'নিজের চ্যানেল বা পেজ নিয়মিত এগিয়ে নিতে আজই VIP Pro (৳১২০০) অথবা Ultra VIP (৳২০০০) সাবস্ক্রিপশন বেছে নিন।',
  },
  {
    id: 'vip_07',
    category: 'vip_subscription',
    promoToBuyVip: true,
    title: '✨ {name}, প্রিমিয়াম মেম্বারশিপে পূর্ণ স্বাধীনতা!',
    message:
      'অ্যাকাউন্টের সম্পূর্ণ ক্ষমতা চালু করতে প্রোফাইল বা প্যাকেজ বিভাগ থেকে আপনার পছন্দের VIP প্ল্যানের আবেদন সম্পন্ন করুন।',
  },

  // =========================================================
  // 3. CONGRATULATIONS / VIP ACTIVE (7 templates, non-promo)
  // =========================================================
  {
    id: 'congrats_01',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '👑 অভিনন্দন {name}!',
    message:
      'আপনার VIP Membership সফলভাবে চালু হয়েছে। এখন আপনার প্ল্যানের অন্তর্ভুক্ত TikTok ও Facebook Promotion, Premium Packages এবং অন্যান্য সুবিধা ব্যবহার করুন।',
  },
  {
    id: 'congrats_02',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '🎊 {name}, আপনার VIP Pro ব্যাজ এখন সক্রিয়!',
    message:
      'সব প্রিমিয়াম প্যাকেজ ও দৈনিক ৩০টি পর্যন্ত অর্ডার সুবিধা আপনার অ্যাকাউন্টে আনলক করা হয়েছে—এখনই ক্যাম্পেইন শুরু করুন।',
  },
  {
    id: 'congrats_03',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '🏆 {name} — আপনার প্রিমিয়াম অ্যাক্সেস প্রস্তুত!',
    message:
      'হোম কিংবা প্যাকেজ ট্যাব থেকে TikTok এবং Facebook-এর যেকোনো প্রমোশন অর্ডার এখন কোনো বাধা ছাড়াই সাবমিট করতে পারবেন।',
  },
  {
    id: 'congrats_04',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '💎 অভিনন্দন {name}, সব VIP টুলস আনলক হয়েছে!',
    message:
      'প্রোফাইল পেজ থেকে আপনার সক্রিয় VIP মেয়াদ দেখে নিন এবং প্রতিটি ক্যাম্পেইনের লাইভ অগ্রগতি পর্যবেক্ষণ করুন।',
  },
  {
    id: 'congrats_05',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '🚀 {name}, প্রো মেম্বারশিপ ভেরিফিকেশন সম্পন্ন!',
    message:
      'এখন ১ মিনিট পর্যালোচনার পরই আপনার প্রতিটি প্রমোশন ক্যাম্পেইন স্বয়ংক্রিয়ভাবে সক্রিয় অবস্থায় ডেলিভারি শুরু করবে।',
  },
  {
    id: 'congrats_06',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '🔥 স্বাগতম {name} — VIP Creator ক্লাবে!',
    message:
      'নিজের ভিডিও প্রমোশনের পাশাপাশি বন্ধু ও ক্লায়েন্টদের ভিডিও প্রমোশন করে দেওয়ার পূর্ণ সুবিধা এখন আপনার হাতে।',
  },
  {
    id: 'congrats_07',
    category: 'congratulations',
    promoToBuyVip: false,
    title: '🌟 {name}, আপনার VIP অ্যাকাউন্ট ১০০% রেডি!',
    message:
      'Campaigns ট্যাবে গিয়ে চলমান প্রোগ্রেস দেখুন এবং সেরা ভিডিওগুলো এক ক্লিকে “আবার প্রচার করুন” ব্যবহার করে বুস্ট করুন।',
  },

  // =========================================================
  // 4. VIP BENEFITS & DAILY ORDER (7 templates)
  // =========================================================
  {
    id: 'benefits_01',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '💎 {name}, VIP নিলে কী কী সুবিধা পাবেন?',
    message:
      'VIP সদস্যরা তাদের প্ল্যান অনুযায়ী প্রিমিয়াম প্যাকেজ, প্রতিদিন সর্বোচ্চ ৩০টি প্রমোশন অর্ডার এবং আনলিমিটেড ক্যাম্পেইন সুবিধা ব্যবহার করতে পারেন।',
  },
  {
    id: 'benefits_02',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '⚡ {name}, প্রতিদিনের প্রমোশন সুবিধা কাজে লাগান!',
    message:
      'আপনার VIP প্ল্যান অনুযায়ী প্রতিদিন সর্বোচ্চ ৩০টি প্রমোশন অর্ডার করার সুযোগ রয়েছে—নিয়মিত আপলোডে এটি দারুণ কার্যকর।',
  },
  {
    id: 'benefits_03',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '🚀 {name}, আরও বেশি সুবিধা ব্যবহার করতে চান?',
    message:
      'VIP Subscription চালু থাকলে আলাদা কোনো প্যাকেজ কিনতে হয় না—প্ল্যানের অন্তর্ভুক্ত সব প্রিমিয়াম ফিচার একসাথে উন্মুক্ত থাকে।',
  },
  {
    id: 'benefits_04',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '📈 {name}, ১ মিনিটেই “সক্রিয়” হয় ক্যাম্পেইন!',
    message:
      'যেকোনো ভিডিও অর্ডার সাবমিট করার পর মাত্র ১ মিনিট পর্যালোচনার ভেতরেই আপনার ক্যাম্পেইন স্বয়ংক্রিয়ভাবে সক্রিয় হয়ে যায়।',
  },
  {
    id: 'benefits_05',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '♾️ {name}, একসাথে একাধিক ভিডিও প্রমোশন!',
    message:
      'VIP সদস্যরা একই সময়ে একাধিক TikTok ও Facebook ভিডিওতে প্রমোশন ক্যাম্পেইন চালু রেখে লাইভ ফলাফল দেখতে পারেন।',
  },
  {
    id: 'benefits_06',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '🎯 {name}, অর্গানিক গতিতে ন্যাচারাল ডেলিভারি',
    message:
      'প্রতিটি প্যাকেজের নির্ধারিত সময় অনুযায়ী ভিউ, লাইক, কমেন্ট ও ফলোয়ার ধাপে ধাপে স্বাভাবিকভাবে যুক্ত হতে থাকে।',
  },
  {
    id: 'benefits_07',
    category: 'promotion_benefits',
    promoToBuyVip: false,
    title: '🔁 {name}, পছন্দের ভিডিও আবার প্রমোশন করুন',
    message:
      'যেকোনো সফল ক্যাম্পেইন কার্ডের নিচে থাকা “আবার প্রচার করুন” বাটনে ক্লিক করে দ্রুত নতুন অর্ডার চালু করা যায়।',
  },

  // =========================================================
  // 5. TIKTOK PROMOTION GUIDE (6 templates)
  // =========================================================
  {
    id: 'tiktok_01',
    category: 'tiktok_promotion',
    promoToBuyVip: false,
    title: '🎵 {name}, নিজের TikTok ভিডিও প্রমোট করতে চান?',
    message:
      'ViralBoost Pro থেকে TikTok @username দিয়ে অ্যাকাউন্ট খুঁজুন, উপলব্ধ ভিডিও নির্বাচন করুন এবং পছন্দের প্যাকেজ দেখে আবেদন করুন।',
  },
  {
    id: 'tiktok_02',
    category: 'tiktok_promotion',
    promoToBuyVip: false,
    title: '🎬 {name}, TikTok ভিডিও প্রমোট করা এখন আরও সহজ!',
    message:
      'হোম পেজের TikTok অপশন থেকে @username লিখলেই আপনার পাবলিক ভিডিওগুলোর তালিকা চলে আসবে—তালিকা থেকে পছন্দমতো বাছুন।',
  },
  {
    id: 'tiktok_03',
    category: 'tiktok_promotion',
    promoToBuyVip: false,
    title: '🔍 {name}, TikTok আইডি পাবলিক রাখা কেন জরুরি?',
    message:
      '@username দিয়ে সহজেই ভিডিও লোড করতে চাইলে TikTok অ্যাকাউন্ট Public রাখুন অথবা সরাসরি ভিডিওর https:// লিংক ব্যবহার করুন।',
  },
  {
    id: 'tiktok_04',
    category: 'tiktok_promotion',
    promoToBuyVip: false,
    title: '🌟 {name}, TikTok FYP Kickstart থেকে Viral Storm',
    message:
      'আপনার ভিডিওর ধরন অনুযায়ী ৩টি আলাদা TikTok প্যাকেজ রয়েছে—প্রতিটির ডেলিভারি সময় ও লক্ষ্য প্যাকেজ ট্যাবে দেখে নিন।',
  },
  {
    id: 'tiktok_05',
    category: 'tiktok_promotion',
    promoToBuyVip: false,
    title: '📲 {name}, সরাসরি TikTok লিংক দিয়েও অর্ডার দিন',
    message:
      'ইউজারনেম সার্চ ছাড়াও আপনার TikTok ভিডিওর লিংক কপি করে “নতুন ক্যাম্পেইন” অপশনে পেস্ট করে দ্রুত বুস্ট শুরু করা যায়।',
  },
  {
    id: 'tiktok_06',
    category: 'tiktok_promotion',
    promoToBuyVip: false,
    title: '🎯 {name}, প্রতিটি TikTok ভিডিওর প্রিভিউ দেখুন',
    message:
      'অর্ডার করার পর আপনার ক্যাম্পেইন কার্ডে ভিডিওর থাম্বনেইল, শিরোনাম এবং রিয়েল-টাইম অগ্রগতি সুন্দরভাবে দেখা যাবে।',
  },

  // =========================================================
  // 6. FACEBOOK PROMOTION GUIDE (6 templates)
  // =========================================================
  {
    id: 'fb_01',
    category: 'facebook_promotion',
    promoToBuyVip: false,
    title: '📘 {name}, Facebook ভিডিও প্রমোশনের সুবিধা দেখুন!',
    message:
      'আপনার Facebook ভিডিও বা Reels-এর লিংক দিয়ে উপলব্ধ প্রমোশন প্যাকেজ সম্পর্কে জেনে সহজেই ক্যাম্পেইন চালু করতে পারবেন।',
  },
  {
    id: 'fb_02',
    category: 'facebook_promotion',
    promoToBuyVip: false,
    title: '🎥 {name}, Facebook ভিডিও ও Reels বুস্ট করতে চান?',
    message:
      'হোম বা প্যাকেজ ট্যাব থেকে Facebook নির্বাচন করে আপনার পাবলিক ভিডিও বা Reels লিংক পেস্ট করে প্যাকেজ বেছে নিন।',
  },
  {
    id: 'fb_03',
    category: 'facebook_promotion',
    promoToBuyVip: false,
    title: '📣 {name}, Facebook Page ও Post এগিয়ে নিন!',
    message:
      'Page Spark, Reel Amplifier এবং Authority Max—এই ৩টি ফেসবুক প্যাকেজের মাধ্যমে ভিডিও ও পোস্টে এনগেজমেন্ট বাড়ান।',
  },
  {
    id: 'fb_04',
    category: 'facebook_promotion',
    promoToBuyVip: false,
    title: '🔗 {name}, সঠিক Facebook লিংক ব্যবহারের টিপস',
    message:
      'ভালো ফলাফলের জন্য আপনার পাবলিক Facebook ভিডিও, ফটো বা Reels-এর সম্পূর্ণ https:// লিংকটি কপি করে দিন।',
  },
  {
    id: 'fb_05',
    category: 'facebook_promotion',
    promoToBuyVip: false,
    title: '📊 {name}, Facebook ক্যাম্পেইনের অগ্রগতি দেখুন',
    message:
      'অর্ডার সাবমিটের পর Campaigns বিভাগে গিয়ে Facebook ভিডিওর ভিউ, লাইক ও কমেন্টের লাইভ আপডেট অনুসরণ করুন।',
  },
  {
    id: 'fb_06',
    category: 'facebook_promotion',
    promoToBuyVip: false,
    title: '✨ {name}, পেজ ও রিলস গ্রোথের স্মার্ট সমাধান',
    message:
      'নিজের ব্যবসায়িক পেজ বা কনটেন্ট পেজের ভিডিওগুলোতে নিয়মিত প্রচার চালিয়ে দর্শকদের কাছে সহজে পৌঁছে যান।',
  },

  // =========================================================
  // 7. CAMPAIGN MANAGEMENT (6 templates)
  // =========================================================
  {
    id: 'camp_01',
    category: 'campaign_management',
    promoToBuyVip: false,
    title: '📊 {name}, আপনার সব Campaign এক জায়গায়!',
    message:
      'Campaigns বিভাগে গিয়ে আপনার সবুজ “সক্রিয়”, “পেন্ডিং” এবং “সম্পন্ন” ক্যাম্পেইনগুলোর বর্তমান অবস্থা একসাথে দেখতে পারবেন।',
  },
  {
    id: 'camp_02',
    category: 'campaign_management',
    promoToBuyVip: false,
    title: '⏱️ {name}, ক্যাম্পেইন পেন্ডিং থেকে সক্রিয় হওয়ার নিয়ম',
    message:
      'নতুন অর্ডার প্রথমে ১ মিনিট “পর্যালোচনার অধীনে প্রচার” থাকে এবং সময় পূর্ণ হলেই স্বয়ংক্রিয়ভাবে সবুজ “সক্রিয়” হয়ে যায়।',
  },
  {
    id: 'camp_03',
    category: 'campaign_management',
    promoToBuyVip: false,
    title: '📈 {name}, লাইভ শতাংশ ও ডেলিভারি হিসাব দেখুন',
    message:
      'প্রতিটি ক্যাম্পেইন কার্ডে ডেলিভারি হওয়া ভিউ, লাইক, কমেন্ট, ফলোয়ার এবং শতকরা প্রোগ্রেস বার রিয়েল টাইমে আপডেট হয়।',
  },
  {
    id: 'camp_04',
    category: 'campaign_management',
    promoToBuyVip: false,
    title: '🔎 {name}, ফিল্টার দিয়ে দ্রুত ক্যাম্পেইন খুঁজুন',
    message:
      'Campaigns ট্যাবের উপরে “সকল”, “সক্রিয়”, “সম্পন্ন” ও “পেন্ডিং” ফিল্টার ব্যবহার করে পছন্দের অর্ডার আলাদা করে দেখুন।',
  },
  {
    id: 'camp_05',
    category: 'campaign_management',
    promoToBuyVip: false,
    title: '🔗 {name}, কার্ড থেকেই সরাসরি ভিডিও ওপেন করুন',
    message:
      'প্রতিটি ক্যাম্পেইন কার্ডের লিংক আইকনে ট্যাপ করেই সরাসরি আপনার প্রমোশন চলা TikTok বা Facebook পোস্টটি দেখে নিতে পারেন।',
  },
  {
    id: 'camp_06',
    category: 'campaign_management',
    promoToBuyVip: false,
    title: '✅ {name}, লক্ষ্য পূরণ হলেই সম্পন্ন স্ট্যাটাস',
    message:
      'প্যাকেজের নির্ধারিত ডেলিভারি শেষ হলেই ক্যাম্পেইন “সম্পন্ন” হিসেবে সংরক্ষিত হয়—প্রয়োজনে আবারও প্রচার শুরু করতে পারবেন।',
  },

  // =========================================================
  // 8. PREMIUM PACKAGES (6 templates, promoToBuyVip: true)
  // =========================================================
  {
    id: 'unlock_01',
    category: 'package_unlock',
    promoToBuyVip: true,
    title: '🔓 {name}, আপনার জন্য রয়েছে ৬টি প্রিমিয়াম প্যাকেজ!',
    message:
      'TikTok ও Facebook-এর স্টার্টার থেকে মাস্টার লেভেলের সব প্যাকেজ দেখে আপনার VIP প্ল্যান অ্যাক্টিভ করে ব্যবহার করুন।',
  },
  {
    id: 'unlock_02',
    category: 'package_unlock',
    promoToBuyVip: true,
    title: '🎵 {name}, TikTok প্রমোশন প্যাকেজগুলো দেখুন',
    message:
      'TikTok FYP Kickstart, Trend Surge এবং Viral Storm প্যাকেজগুলোর মেয়াদ ও লক্ষ্য প্যাকেজ ট্যাব থেকে বিস্তারিত দেখুন।',
  },
  {
    id: 'unlock_03',
    category: 'package_unlock',
    promoToBuyVip: true,
    title: '📘 {name}, Facebook প্রমোশন প্যাকেজ আনলক করুন',
    message:
      'Facebook Page Spark, Reel Amplifier এবং Authority Max প্যাকেজগুলো ব্যবহারের জন্য আপনার VIP মেম্বারশিপ সক্রিয় করুন।',
  },
  {
    id: 'unlock_04',
    category: 'package_unlock',
    promoToBuyVip: true,
    title: '🔑 {name}, একটি VIP পাসেই আনলক সব প্যাকেজ!',
    message:
      'প্যাকেজগুলোর জন্য আলাদা করে বারবার পেমেন্ট করতে হয় না—VIP সাবস্ক্রিপশন চালু করলেই সব প্যাকেজ উন্মুক্ত হয়ে যাবে।',
  },
  {
    id: 'unlock_05',
    category: 'package_unlock',
    promoToBuyVip: true,
    title: '⚡ {name}, প্যাকেজের মেয়াদ অনুযায়ী অর্গানিক গতি',
    message:
      '৬–১২ ঘণ্টা থেকে ৪৮–৭২ ঘণ্টার ডেলিভারি টাইমলাইনসহ প্রতিটি প্যাকেজ ব্যবহার করতে আজই VIP সাবস্ক্রিপশন নিন।',
  },
  {
    id: 'unlock_06',
    category: 'package_unlock',
    promoToBuyVip: true,
    title: '🎁 {name}, সব প্যাকেজ একসাথে এক্সপ্লোর করুন',
    message:
      'নিচের “প্যাকেজ” মেনুতে গিয়ে প্রতিটি প্যাকেজের টার্গেট ভিউ, লাইক ও ডেলিভারি সময় দেখে আপনার VIP প্ল্যান বেছে নিন।',
  },

  // =========================================================
  // 9. CREATOR DASHBOARD (5 templates)
  // =========================================================
  {
    id: 'dash_01',
    category: 'creator_dashboard',
    promoToBuyVip: false,
    title: '📱 {name}, Creator Dashboard দিয়ে কাজ সহজ করুন!',
    message:
      'হোম ও প্রোফাইল বিভাগ থেকে আপনার মোট ক্যাম্পেইন, সক্রিয় প্রমোশন এবং VIP স্ট্যাটাসের সব তথ্য এক নজরে দেখুন।',
  },
  {
    id: 'dash_02',
    category: 'creator_dashboard',
    promoToBuyVip: false,
    title: '🖼️ {name}, প্রোফাইল ও কাস্টম ছবি আপডেট করুন',
    message:
      'প্রোফাইল ট্যাব থেকে আপনার নাম, ইমেইল, প্রোফাইল ছবি কিংবা পছন্দের দেশ ও মুদ্রা যেকোনো সময় পরিবর্তন করতে পারবেন।',
  },
  {
    id: 'dash_03',
    category: 'creator_dashboard',
    promoToBuyVip: false,
    title: '🌍 {name}, আপনার দেশের কারেন্সি সেট করুন',
    message:
      'প্রোফাইলে গিয়ে দেশ পরিবর্তন করলে বাংলাদেশ, ভারত, যুক্তরাষ্ট্র, সৌদি আরবসহ সব দেশের স্থানীয় পেমেন্ট অপশন দেখতে পাবেন।',
  },
  {
    id: 'dash_04',
    category: 'creator_dashboard',
    promoToBuyVip: false,
    title: '🛡️ {name}, Support Team যাচাইয়েই স্বয়ংক্রিয় VIP!',
    message:
      'পেমেন্ট আবেদন জমা দেওয়ার পর Support Team তথ্য যাচাই সম্পন্ন করলেই আপনার অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে VIP Pro সক্রিয় হয়ে যাবে।',
  },
  {
    id: 'dash_05',
    category: 'creator_dashboard',
    promoToBuyVip: false,
    title: '🔔 {name}, সব আপডেট পাবেন নোটিফিকেশন বেল-এ',
    message:
      'নতুন মেসেজ আসলে উপরের বেল আইকনে লাল ব্যাজ দেখাবে—ক্লিক করে অ্যাপের প্রতিটি নতুন ফিচার টিপস পড়ে নিতে পারেন।',
  },

  // =========================================================
  // 10. PROMOTING OTHERS' VIDEOS / CLIENT SERVICE (5 templates)
  // =========================================================
  {
    id: 'income_01',
    category: 'income_opportunity',
    promoToBuyVip: false,
    title: '💼 {name}, নিজের পাশাপাশি অন্যদের ভিডিও প্রমোশন করুন!',
    message:
      'বন্ধু, পরিচিত ব্যক্তি বা ক্লায়েন্টদের TikTok ও Facebook ভিডিও প্রমোশন সার্ভিস দিয়ে নিজের কাজের পরিধি বাড়ানোর সুযোগ রয়েছে।',
  },
  {
    id: 'income_02',
    category: 'income_opportunity',
    promoToBuyVip: false,
    title: '🌟 {name}, অন্যের ভিডিও প্রমোট করার সহজ উপায়',
    message:
      'যেকোনো ক্লায়েন্টের পাবলিক TikTok @username বা Facebook ভিডিও লিংক ব্যবহার করে আপনার অ্যাকাউন্ট থেকেই ক্যাম্পেইন চালিয়ে দিতে পারবেন।',
  },
  {
    id: 'income_03',
    category: 'income_opportunity',
    promoToBuyVip: false,
    title: '🤝 {name}, বন্ধু বা স্থানীয় পেজকে সহযোগিতা করুন!',
    message:
      'প্রতিদিন ৩০টি পর্যন্ত প্রমোশন অর্ডার সুবিধার মাধ্যমে পরিচিত পেজ ও কনটেন্ট ক্রিয়েটরদের ভিডিওতে রিচ বাড়াতে সাহায্য করতে পারেন।',
  },
  {
    id: 'income_04',
    category: 'income_opportunity',
    promoToBuyVip: false,
    title: '📲 {name}, এক অ্যাকাউন্টেই একাধিক প্রোফাইল প্রমোশন',
    message:
      'শুধু নিজের আইডি নয়—প্রয়োজন অনুযায়ী অন্য যেকোনো পাবলিক TikTok বা Facebook লিংক দিয়ে আলাদা ক্যাম্পেইন পরিচালনা করা যায়।',
  },
  {
    id: 'income_05',
    category: 'income_opportunity',
    promoToBuyVip: false,
    title: '🚀 {name}, প্রমোশন সার্ভিস ম্যানেজমেন্ট আরও সহজ!',
    message:
      'ক্লায়েন্টদের জন্য চালু করা প্রতিটি ক্যাম্পেইনের লাইভ অগ্রগতি ও সম্পন্ন স্ট্যাটাস আপনার Campaigns ট্যাবেই সংরক্ষিত থাকবে।',
  },

  // =========================================================
  // 11. SUBSCRIPTION REMINDER (5 templates, promoToBuyVip: true)
  // =========================================================
  {
    id: 'reminder_01',
    category: 'special_reminder',
    promoToBuyVip: true,
    title: '⏰ {name}, VIP সুবিধাগুলো কি একবার দেখেছেন?',
    message:
      'VIP Pro (৳১২০০) ও Ultra VIP (৳২০০০) প্ল্যানের বিস্তারিত দেখে আপনার পছন্দের Subscription নির্বাচন করতে পারেন।',
  },
  {
    id: 'reminder_02',
    category: 'special_reminder',
    promoToBuyVip: true,
    title: '🔔 {name}, আপনার অ্যাকাউন্ট এখনও ফ্রি মোডে আছে',
    message:
      'TikTok ও Facebook-এর ৬টি প্রমোশন প্যাকেজ ব্যবহার করতে আপনার পছন্দের VIP প্ল্যানের আবেদন সম্পন্ন করুন।',
  },
  {
    id: 'reminder_03',
    category: 'special_reminder',
    promoToBuyVip: true,
    title: '📌 {name}, প্রমোশন শুরু করার সহজ ধাপ!',
    message:
      'VIP সাবস্ক্রিপশন আবেদন জমা দিলে Support Team যাচাই শেষে আপনার VIP সক্রিয় করবে এবং তখনই ভিডিও প্রমোশন শুরু করতে পারবেন।',
  },
  {
    id: 'reminder_04',
    category: 'special_reminder',
    promoToBuyVip: true,
    title: '👑 {name}, ১ বছর নাকি ২ বছরের Ultra VIP?',
    message:
      'আপনার কাজের পরিকল্পনা অনুযায়ী ৳১২০০ অথবা ৳২০০০ প্ল্যান বেছে নিন—প্রতিটি প্ল্যানেই থাকছে সম্পূর্ণ VIP প্রমোশন অ্যাক্সেস।',
  },
  {
    id: 'reminder_05',
    category: 'special_reminder',
    promoToBuyVip: true,
    title: '✨ {name}, আপনার ভিডিও প্রমোশনের প্রস্তুতি সম্পন্ন!',
    message:
      'অ্যাকাউন্টের সব ফিচার প্রস্তুত—শুধু VIP মেম্বারশিপ সক্রিয় করলেই দৈনিক প্রমোশন অর্ডার সুবিধা চালু হয়ে যাবে।',
  },

  // =========================================================
  // 12. SUPPORT TEAM (5 templates)
  // =========================================================
  {
    id: 'support_01',
    category: 'support_team',
    promoToBuyVip: false,
    title: '💬 {name}, কোনো কিছু বুঝতে সমস্যা হচ্ছে?',
    message:
      'আমাদের Telegram অথবা WhatsApp-এ সরাসরি মেসেজ করুন। ViralBoost Pro Support Team আপনাকে সহযোগিতা করবে।',
  },
  {
    id: 'support_02',
    category: 'support_team',
    promoToBuyVip: false,
    title: '🛟 {name}, সরাসরি Support ট্যাব ব্যবহার করুন!',
    message:
      'পেমেন্ট, VIP অ্যাক্টিভেশন বা প্রমোশন নিয়ম জানতে নিচের “সাপোর্ট” মেনুতে থাকা প্রশ্নোত্তর দেখুন বা Telegram/WhatsApp-এ যোগাযোগ করুন।',
  },
  {
    id: 'support_03',
    category: 'support_team',
    promoToBuyVip: false,
    title: '📲 {name}, পেমেন্ট যাচাই ও সহায়তায় সাপোর্টে মেসেজ দিন',
    message:
      'সাবস্ক্রিপশন আবেদন জমা দেওয়ার পর সরাসরি আমাদের অফিসিয়াল Telegram চ্যানেল বা WhatsApp সাপোর্টে যোগাযোগ করলেই দ্রুত সহায়তা পাবেন।',
  },
  {
    id: 'support_04',
    category: 'support_team',
    promoToBuyVip: false,
    title: '❓ {name}, সাধারণ প্রশ্নোত্তর দেখে নিন ১ ক্লিকে',
    message:
      'সাপোর্ট পেজের প্রশ্নগুলোতে ট্যাপ করলেই রিফান্ড নিশ্চয়তা, VIP সুবিধা ও অ্যাকাউন্ট ব্যবহারের নিয়ম সহজে জানতে পারবেন।',
  },
  {
    id: 'support_05',
    category: 'support_team',
    promoToBuyVip: false,
    title: '🛡️ {name}, নিরাপদ ও নির্ভরযোগ্য সাপোর্ট ব্যবস্থা',
    message:
      'পেমেন্ট করার পর কোনো কারণে সাবস্ক্রিপশন না পেলে যাচাই সাপেক্ষে ১০০% টাকা ফেরতের নিশ্চয়তাসহ সাপোর্ট টিম পাশে রয়েছে।',
  },
];

export function formatPushTemplate(
  tpl: PushMessageTemplate,
  userName: string,
): { title: string; message: string } {
  const safeName = userName.trim() || 'Creator';
  return {
    title: tpl.title.replace(/\{name\}/g, safeName),
    message: tpl.message.replace(/\{name\}/g, safeName),
  };
}
