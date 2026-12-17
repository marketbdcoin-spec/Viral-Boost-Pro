import {
  AppSettings,
  CountryConfig,
  CountryGateway,
  LanguageCode,
  NotificationItem,
  PackageItem,
} from '../types';
import {
  extractNameFromBengaliNotification,
  translateEventNotificationRuleKey,
  translatePushTemplate,
  translateSystemNotificationText,
} from './pushNotificationsI18n';

export const COUNTRIES: CountryConfig[] = [
  {
    code: 'BD',
    flag: '🇧🇩',
    nativeName: 'বাংলাদেশ',
    englishName: 'Bangladesh',
    currencyCode: 'BDT',
    currencySymbol: '৳',
    langLabel: 'BN',
    rateFromBDT: 1,
    gateways: [
      {
        id: 'bkash',
        name: 'bKash (বিকাশ)',
        subtitle: 'Personal / Send Money',
        accountNumber: '01931522988',
        instructionsBn:
          'বিকাশ অ্যাপ বা *247# ডায়াল করে "Send Money" অপশনে গিয়ে উপরের নম্বরে সঠিক টাকা পাঠান। পাঠানোর পর যে নম্বর থেকে পাঠিয়েছেন তা ও স্ক্রিনশট সাবমিট করুন।',
        instructionsEn:
          'Open bKash app or dial *247# and use Send Money to the number above. Then submit your sender number & screenshot.',
        badgeText: 'bKash',
        badgeClass: 'bg-[#E2136E] text-white',
      },
      {
        id: 'nagad',
        name: 'Nagad (নগদ)',
        subtitle: 'Personal / Send Money',
        accountNumber: '01931522988',
        instructionsBn:
          'নগদ অ্যাপ বা *167# ডায়াল করে "Send Money" অপশনে গিয়ে নিচের নম্বরে সঠিক টাকা পাঠান। পাঠানোর পর যে নম্বর থেকে পাঠিয়েছেন তা ও স্ক্রিনশট সাবমিট করুন।',
        instructionsEn:
          'Open Nagad app or dial *167# and use Send Money to the number below. Then submit your sender number & screenshot.',
        badgeText: 'নগদ',
        badgeClass: 'bg-gradient-to-br from-[#F7941D] to-[#ED1C24] text-white',
      },
    ],
  },
  {
    code: 'IN',
    flag: '🇮🇳',
    nativeName: 'भारत',
    englishName: 'India',
    currencyCode: 'INR',
    currencySymbol: '₹',
    langLabel: 'HI',
    rateFromBDT: 0.72,
    gateways: [
      {
        id: 'upi',
        name: 'UPI / Google Pay',
        subtitle: 'Instant UPI Transfer',
        accountNumber: 'viralboost.pro@okaxis',
        instructionsBn: 'UPI / GPay ব্যবহার করে নিচের UPI আইডিতে পেমেন্ট পাঠিয়ে আপনার নম্বর ও স্ক্রিনশট দিন।',
        instructionsEn:
          'Send the exact amount via Google Pay or any UPI app to the UPI ID below and submit your sender account & screenshot.',
        badgeText: 'UPI',
        badgeClass: 'bg-[#1A73E8] text-white',
      },
      {
        id: 'phonepe',
        name: 'PhonePe / Paytm',
        subtitle: 'Instant Wallet / UPI',
        accountNumber: '+91 98301-44520',
        instructionsBn: 'PhonePe বা Paytm নম্বরে পেমেন্ট পাঠিয়ে আপনার নম্বর ও স্ক্রিনশট সাবমিট করুন।',
        instructionsEn:
          'Transfer via PhonePe or Paytm to the number below and submit your sender number & screenshot.',
        badgeText: 'Pay',
        badgeClass: 'bg-[#5F259F] text-white',
      },
    ],
  },
  {
    code: 'MM',
    flag: '🇲🇲',
    nativeName: 'မြန်မာ',
    englishName: 'Myanmar',
    currencyCode: 'MMK',
    currencySymbol: 'Ks',
    langLabel: 'MY',
    rateFromBDT: 17.5,
    gateways: [
      {
        id: 'kpay',
        name: 'KBZPay (KPay)',
        subtitle: 'Mobile Wallet Transfer',
        accountNumber: '09-784512390',
        instructionsBn: 'KPay থেকে নিচের নম্বরে ট্রান্সফার করে আপনার নম্বর ও স্ক্রিনশট দিন।',
        instructionsEn:
          'Transfer via KBZPay to the account number below and submit your sender number & screenshot.',
        badgeText: 'KPay',
        badgeClass: 'bg-[#0054A6] text-white',
      },
      {
        id: 'wavepay',
        name: 'WavePay',
        subtitle: 'Instant Wallet Transfer',
        accountNumber: '09-421198745',
        instructionsBn: 'WavePay থেকে নিচের নম্বরে টাকা পাঠিয়ে আপনার নম্বর ও স্ক্রিনশট দিন।',
        instructionsEn:
          'Send money via WavePay to the number below and submit your sender number & screenshot.',
        badgeText: 'Wave',
        badgeClass: 'bg-[#FFC400] text-slate-950',
      },
    ],
  },
  {
    code: 'US',
    flag: '🇺🇸',
    nativeName: 'United States',
    englishName: 'United States',
    currencyCode: 'USD',
    currencySymbol: '$',
    langLabel: 'EN',
    rateFromBDT: 0.0085,
    gateways: [
      {
        id: 'paypal',
        name: 'PayPal Instant',
        subtitle: 'Friends & Family / Fast Pay',
        accountNumber: 'pay@viralboostpro.com',
        instructionsBn: 'PayPal এ পেমেন্ট পাঠিয়ে আপনার অ্যাকাউন্ট ও স্ক্রিনশট সাবমিট করুন।',
        instructionsEn:
          'Send the exact USD amount via PayPal to the address below and submit your sender account & screenshot.',
        badgeText: 'PayPal',
        badgeClass: 'bg-[#003087] text-white',
      },
      {
        id: 'cashapp',
        name: 'Cash App / Zelle',
        subtitle: 'Instant US Transfer',
        accountNumber: '$ViralBoostPro',
        instructionsBn: 'Cash App এ পেমেন্ট পাঠিয়ে আপনার অ্যাকাউন্ট ও স্ক্রিনশট সাবমিট করুন।',
        instructionsEn:
          'Send via Cash App or Zelle to $ViralBoostPro and submit your sender account & screenshot.',
        badgeText: '$Cash',
        badgeClass: 'bg-[#00D632] text-slate-950',
      },
    ],
  },
  {
    code: 'SA',
    flag: '🇸🇦',
    nativeName: 'العربية السعودية',
    englishName: 'Saudi Arabia / Mid...',
    currencyCode: 'SAR',
    currencySymbol: '﷼',
    langLabel: 'AR',
    rateFromBDT: 0.032,
    gateways: [
      {
        id: 'stcpay',
        name: 'STC Pay',
        subtitle: 'Instant Mobile Wallet',
        accountNumber: '055-842-9104',
        instructionsBn: 'STC Pay থেকে নিচের নম্বরে পাঠিয়ে আপনার নম্বর ও স্ক্রিনশট দিন।',
        instructionsEn:
          'Send via STC Pay to the mobile number below and submit your sender number & screenshot.',
        badgeText: 'STC',
        badgeClass: 'bg-[#4F008C] text-white',
      },
      {
        id: 'mada',
        name: 'Al Rajhi / Mada',
        subtitle: 'Instant Bank Transfer',
        accountNumber: 'SA44 8000 0219 6080',
        instructionsBn: 'Al Rajhi / Mada অ্যাকাউন্টে পাঠিয়ে আপনার অ্যাকাউন্ট নম্বর ও স্ক্রিনশট দিন।',
        instructionsEn:
          'Transfer to the Al Rajhi IBAN below and submit your sender account & screenshot.',
        badgeText: 'Mada',
        badgeClass: 'bg-[#004C97] text-white',
      },
    ],
  },
  {
    code: 'MY',
    flag: '🇲🇾',
    nativeName: 'Malaysia',
    englishName: 'Malaysia',
    currencyCode: 'MYR',
    currencySymbol: 'RM',
    langLabel: 'MS',
    rateFromBDT: 0.038,
    gateways: [
      {
        id: 'tng',
        name: "Touch 'n Go (TNG)",
        subtitle: 'eWallet Instant Transfer',
        accountNumber: '012-849-3310',
        instructionsBn: "Touch 'n Go eWallet থেকে নিচের নম্বরে পেমেন্ট পাঠিয়ে আপনার নম্বর ও স্ক্রিনশট দিন।",
        instructionsEn:
          "Transfer via Touch 'n Go eWallet to the number below and submit your sender number & screenshot.",
        badgeText: 'TNG',
        badgeClass: 'bg-[#005EB8] text-white',
      },
      {
        id: 'duitnow',
        name: 'DuitNow / Maybank',
        subtitle: 'Instant Local Bank',
        accountNumber: '1628-4910-5528',
        instructionsBn: 'DuitNow / Maybank অ্যাকাউন্টে পেমেন্ট করে আপনার নম্বর ও স্ক্রিনশট দিন।',
        instructionsEn:
          'Transfer via DuitNow or Maybank to the account below and submit your sender account & screenshot.',
        badgeText: 'Duit',
        badgeClass: 'bg-[#ED1C5B] text-white',
      },
    ],
  },
];

export function getCountryGateways(
  country: CountryConfig,
  settings: AppSettings,
): [CountryGateway, CountryGateway] {
  if (country.code === 'BD') {
    return [
      { ...country.gateways[0], accountNumber: settings.bkashNumber },
      { ...country.gateways[1], accountNumber: settings.nagadNumber },
    ];
  }
  return country.gateways;
}

export function getDualCurrencyCards(country: CountryConfig): CountryGateway[] {
  const pair = country.currencyCode === 'USD' ? 'USD / EUR' : `USD / ${country.currencyCode}`;
  return [
    {
      id: 'visa_dual',
      name: 'Visa Dual Currency',
      subtitle: pair,
      accountNumber: '',
      instructionsBn:
        'নিচে আপনার Visa ডুয়েল কারেন্সি কার্ডের নম্বর, মেয়াদ ও CVC দিয়ে সরাসরি রিয়েল পেমেন্ট সম্পন্ন করুন।',
      instructionsEn:
        'Enter your Visa Dual Currency card number, expiry, and CVC below to complete instant payment.',
      badgeText: 'VISA',
      badgeClass: 'bg-[#1A1F71] text-white',
      isDualCurrency: true,
    },
    {
      id: 'mastercard_dual',
      name: 'Mastercard Dual',
      subtitle: pair,
      accountNumber: '',
      instructionsBn:
        'নিচে আপনার Mastercard ডুয়েল কারেন্সি কার্ডের নম্বর, মেয়াদ ও CVC দিয়ে সরাসরি রিয়েল পেমেন্ট সম্পন্ন করুন।',
      instructionsEn:
        'Enter your Mastercard Dual Currency card number, expiry, and CVC below to complete instant payment.',
      badgeText: 'MC',
      badgeClass: 'bg-[#111827] text-white',
      isDualCurrency: true,
    },
    {
      id: 'amex_dual',
      name: 'Amex Dual Card',
      subtitle: pair,
      accountNumber: '',
      instructionsBn:
        'নিচে আপনার Amex ডুয়েল কারেন্সি কার্ডের নম্বর, মেয়াদ ও CVC দিয়ে সরাসরি রিয়েল পেমেন্ট সম্পন্ন করুন।',
      instructionsEn:
        'Enter your Amex Dual Currency card number, expiry, and CVC below to complete instant payment.',
      badgeText: 'AMEX',
      badgeClass: 'bg-[#016FD0] text-white',
      isDualCurrency: true,
    },
  ];
}

export const PACKAGES: PackageItem[] = [
  {
    id: 'tt_starter',
    platform: 'tiktok',
    name: 'TikTok FYP Kickstart',
    badge: 'QUICK BOOST',
    badgeTone: 'amber',
    views: 6500,
    likes: 1850,
    comments: 65,
    followers: 85,
    viewsBn: '৬,৫০০',
    likesBn: '১,৮৫০',
    commentsBn: '৬৫',
    followersBn: '৮৫',
    speed: '6 - 12 Hours',
  },
  {
    id: 'tt_pro',
    platform: 'tiktok',
    name: 'TikTok Trend Surge',
    badge: 'FYP FAVORITE',
    badgeTone: 'amber',
    views: 24000,
    likes: 7200,
    comments: 190,
    followers: 280,
    viewsBn: '২৪,০০০',
    likesBn: '৭,২০০',
    commentsBn: '১৯০',
    followersBn: '২৮০',
    speed: '18 - 36 Hours',
  },
  {
    id: 'tt_master',
    platform: 'tiktok',
    name: 'TikTok Viral Storm',
    badge: 'CREATOR MAX',
    badgeTone: 'amber',
    views: 65000,
    likes: 18500,
    comments: 480,
    followers: 650,
    viewsBn: '৬৫,০০০',
    likesBn: '১৮,৫০০',
    commentsBn: '৪৮০',
    followersBn: '৬৫০',
    speed: '36 - 72 Hours',
  },
  {
    id: 'fb_starter',
    platform: 'facebook',
    name: 'Facebook Page Spark',
    badge: 'PAGE REACH',
    badgeTone: 'blue',
    views: 4200,
    likes: 1350,
    comments: 42,
    followers: 60,
    viewsBn: '৪,২০০',
    likesBn: '১,৩৫০',
    commentsBn: '৪২',
    followersBn: '৬০',
    speed: '12 - 24 Hours',
  },
  {
    id: 'fb_pro',
    platform: 'facebook',
    name: 'Facebook Reel Amplifier',
    badge: 'BEST VALUE',
    badgeTone: 'blue',
    views: 16500,
    likes: 5400,
    comments: 135,
    followers: 210,
    viewsBn: '১৬,৫০০',
    likesBn: '৫,৪০০',
    commentsBn: '১৩৫',
    followersBn: '২১০',
    speed: '24 - 48 Hours',
  },
  {
    id: 'fb_master',
    platform: 'facebook',
    name: 'Facebook Authority Max',
    badge: 'VIP ELITE',
    badgeTone: 'blue',
    views: 42000,
    likes: 12800,
    comments: 360,
    followers: 520,
    viewsBn: '৪২,০০০',
    likesBn: '১২,৮০০',
    commentsBn: '৩৬০',
    followersBn: '৫২০',
    speed: '48 - 72 Hours',
  },
];

export function formatLocalizedPrice(amountBDT: number, country: CountryConfig): string {
  if (country.code === 'BD') {
    return `৳${amountBDT}`;
  }
  const converted = amountBDT * country.rateFromBDT;
  const formatted =
    converted < 100
      ? converted.toFixed(converted < 25 ? 2 : 0)
      : Math.round(converted).toLocaleString('en-US');
  return `${country.currencySymbol}${formatted}`;
}

export function formatDualUsdPrice(amountBDT: number): string {
  const usd = amountBDT * 0.0085;
  return `$${usd.toFixed(2)} USD`;
}

export interface UIStrings {
  navHome: string;
  navPackages: string;
  navCampaigns: string;
  navSupport: string;
  navProfile: string;
  loginBtn: string;
  heroSubtitle: string;
  buySubBtn: string;
  vipActiveBtn: string;
  servicesHeading: string;
  tiktokTitle: string;
  tiktokDesc: string;
  fbTitle: string;
  fbDesc: string;
  startOrder: string;
  myCampaignShortcut: string;
  campaignsTitle: string;
  allFilter: string;
  runningFilter: string;
  doneFilter: string;
  pendingFilter: string;
  supportTitle: string;
  noTicketsTitle: string;
  openTicketBtn: string;
  profileTitle: string;
  settingsBtn: string;
  settingsEditLink: string;
  accountIdLabel: string;
  createdAtLabel: string;
  totalCampaignsLabel: string;
  changeCountryBtn: string;
  logoutBtn: string;
  proAppsTitle: string;
  proAppsSub: string;
  noProAppsText: string;
  loginRegisterBtn: string;
  countryModalTitle: string;
  saveContinueBtn: string;
  offlineTitle: string;
  offlineDesc: string;
  retryBtn: string;
  tiktokLookupTitle: string;
  tiktokLookupSubtitle: string;
  tiktokLookupPrompt: string;
  tiktokLookupPlaceholder: string;
  tiktokConfirmBtn: string;
  tiktokSearchingBtn: string;
  tiktokLoadingMsg: string;
  tiktokSelectVideoStep: string;
  tiktokSelectPkgStep: string;
  tiktokSubmitCampaignBtn: string;
  tiktokSubmittingBtn: string;
  pendingCardTitle: string;
  pendingCardSub: string;
  telegramSupportBtn: string;
  whatsappSupportBtn: string;
  activationCodeLabel: string;
  activationCodePlaceholder: string;
  activateProBtn: string;
  activatingProBtn: string;
  proActivatedCongratsTitle: string;
  proActivatedCongratsSub: string;
  vipMemberBadge: string;
  vipPriorityTag: string;
  invalidProCodeErr: string;
  pendingBrandBadge: string;
  pendingStep1Title: string;
  pendingStep2Title: string;
  vipFeaturesHeading: string;
  vipFeature1: string;
  vipFeature2: string;
  vipFeature3: string;
  vipFeature4: string;
  vipSyncNote: string;
  telegramShortBtn: string;
  whatsappShortBtn: string;
  pendingCompactHint: string;
  activateShortBtn: string;
  vipExpiryLabel: string;
  vipRemainingDaysLabel: string;
  daysLeftSuffix: string;
}

const TRANSLATIONS: Record<LanguageCode, UIStrings> = {
  BN: {
    navHome: 'হোম',
    navPackages: 'প্যাকেজ',
    navCampaigns: 'ক্যাম্পেইন',
    navSupport: 'সাপোর্ট',
    navProfile: 'প্রোফাইল',
    loginBtn: 'লগইন করুন',
    heroSubtitle: 'আনলিমিটেড বুস্ট ও প্রমোশন...',
    buySubBtn: 'সাবস্ক্রিপশন কিনুন',
    vipActiveBtn: 'VIP মেম্বার সক্রিয়',
    servicesHeading: 'আমাদের প্রিমিয়াম প্রমোশন সার্ভিস',
    tiktokTitle: 'TikTok প্রমোশন',
    tiktokDesc: 'ভিউজ, লাইক, কমেন্ট ও FYP ভাইরাল রিচ',
    fbTitle: 'Facebook প্রমোশন',
    fbDesc: 'পেজ গ্রোথ, ভিডিও রিচ, এনগেজমেন্ট বুস্ট',
    startOrder: 'অর্ডার শুরু করুন',
    myCampaignShortcut: 'আমার Campaign',
    campaignsTitle: 'আমার সকল ক্যাম্পেইন',
    allFilter: 'সকল',
    runningFilter: 'সক্রিয়',
    doneFilter: 'সম্পন্ন',
    pendingFilter: 'পেন্ডিং',
    supportTitle: 'সাহায্য ও সাপোর্ট সেন্টার',
    noTicketsTitle: 'কোনো সাপোর্ট টিকেট নেই',
    openTicketBtn: 'নতুন সাপোর্ট টিকেট খুলুন',
    profileTitle: 'ইউজার প্রোফাইল',
    settingsBtn: 'সেটিংস',
    settingsEditLink: 'সেটিংস এডিট',
    accountIdLabel: 'অ্যাকাউন্ট আইডি',
    createdAtLabel: 'তৈরির তারিখ',
    totalCampaignsLabel: 'মোট ক্যাম্পেইন',
    changeCountryBtn: 'দেশ ও ভাষা পরিবর্তন',
    logoutBtn: 'লগআউট',
    proAppsTitle: 'প্রো সাবস্ক্রিপশন আবেদনসমূহ',
    proAppsSub: 'আবেদনের বর্তমান অবস্থা ও Support Team অনুমোদন',
    noProAppsText: 'আপনি এখনো কোনো প্রো আবেদন করেননি। আনলিমিটেড বুস্ট পেতে + Apply for PRO বাটনে ক্লিক করুন।',
    loginRegisterBtn: 'লগইন করুন / রেজিস্ট্রেশন করুন',
    countryModalTitle: 'দেশ ও ভাষা নির্বাচন করুন',
    saveContinueBtn: 'সংরক্ষণ ও এগিয়ে যান',
    offlineTitle: 'ইন্টারনেট সংযোগ নেই',
    offlineDesc: 'ViralBoost Pro ব্যবহার করার জন্য অনুগ্রহ করে আপনার ইন্টারনেট সংযোগ চালু করুন।',
    retryBtn: 'পুনরায় চেষ্টা করুন',
    tiktokLookupTitle: 'TikTok ভিডিও প্রমোশন',
    tiktokLookupSubtitle: 'আইডির ইউজারনেম লিখে ভিডিও সিলেক্ট করুন',
    tiktokLookupPrompt: 'আপনার TikTok অ্যাকাউন্টটি খুঁজে পেতে Username লিখুন।',
    tiktokLookupPlaceholder: '@username (যেমন: tiktok বা আপনার আইডি)',
    tiktokConfirmBtn: 'কনফার্ম করুন',
    tiktokSearchingBtn: 'খুঁজছে...',
    tiktokLoadingMsg: 'TikTok থেকে রিয়েল প্রোফাইল ও ভিডিও লোড হচ্ছে...',
    tiktokSelectVideoStep: '১. একটি ভিডিও সিলেক্ট করুন',
    tiktokSelectPkgStep: '২. প্রমোশন প্যাকেজ সিলেক্ট করুন',
    tiktokSubmitCampaignBtn: 'ক্যাম্পেইনের জন্য সাবমিট করুন',
    tiktokSubmittingBtn: 'সাবমিট হচ্ছে...',
    pendingCardTitle: 'আবেদন পেন্ডিং আছে',
    pendingCardSub:
      'আপনার আবেদনটি Support Team যাচাই করছে। যাচাই সম্পন্ন হলেই আপনার অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে VIP Pro সক্রিয় হয়ে যাবে।',
    telegramSupportBtn: 'টেলিগ্রাম সাপোর্ট',
    whatsappSupportBtn: 'হোয়াটসঅ্যাপ সাপোর্ট',
    activationCodeLabel: 'Support Team ভেরিফিকেশন',
    activationCodePlaceholder: 'Support Team যাচাই চলছে...',
    activateProBtn: 'VIP Pro সক্রিয় করুন',
    activatingProBtn: 'যাচাই হচ্ছে...',
    proActivatedCongratsTitle: '🎉 অভিনন্দন! VIP Pro সক্রিয় হয়েছে!',
    proActivatedCongratsSub:
      'আপনার অ্যাকাউন্টটি এখন অফিসিয়াল VIP Pro-তে উন্নীত হয়েছে। আনলিমিটেড ক্যাম্পেইন ও প্রিমিয়াম ইন্টারফেস উপভোগ করুন।',
    vipMemberBadge: 'VIP PRO সক্রিয়',
    vipPriorityTag: 'VIP প্রায়োরিটি ইঞ্জিন',
    invalidProCodeErr: 'পেমেন্ট তথ্য যাচাই সম্পন্ন হলেই VIP Pro সক্রিয় হবে।',
    pendingBrandBadge: 'ViralBoost Pro™ অফিশিয়াল ভেরিফিকেশন',
    pendingStep1Title: '১. আবেদন সফলভাবে জমা হয়েছে',
    pendingStep2Title: '২. Support Team যাচাই করছে',
    vipFeaturesHeading: 'VIP Pro সক্রিয় হলে যেসব ফিচার পাবেন',
    vipFeature1: 'আনলিমিটেড TikTok ও Facebook ক্যাম্পেইন',
    vipFeature2: 'সুপারফাস্ট রিয়েল অ্যালগরিদম ডেলিভারি',
    vipFeature3: 'লগআউট করে পুনরায় লগইনেও অটো VIP Pro',
    vipFeature4: '২৪/৭ ডাইরেক্ট টেলিগ্রাম ও হোয়াটসঅ্যাপ সাপোর্ট',
    vipSyncNote:
      'অ্যাকাউন্টে স্থায়ীভাবে যুক্ত — লগআউট করে আবার লগইন করলেও অটোমেটিক VIP Pro সক্রিয় থাকবে।',
    telegramShortBtn: 'Telegram Support',
    whatsappShortBtn: 'WhatsApp Support',
    pendingCompactHint:
      'আপনার আবেদনটি Support Team যাচাই করছে। সাধারণত ৩০ মিনিট থেকে ১ ঘণ্টার মধ্যে যাচাই সম্পন্ন হবে। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।',
    activateShortBtn: 'VIP চালু করুন',
    vipExpiryLabel: 'মেয়াদ শেষ হবে',
    vipRemainingDaysLabel: 'বাকি সময়',
    daysLeftSuffix: 'দিন বাকি',
  },
  HI: {
    navHome: 'होम',
    navPackages: 'पैकेज',
    navCampaigns: 'कैंपेन',
    navSupport: 'सपोर्ट',
    navProfile: 'प्रोफ़ाइल',
    loginBtn: 'लॉगिन करें',
    heroSubtitle: 'अनलिमिटेड बूस्ट और प्रमोशन...',
    buySubBtn: 'सब्सक्रिप्शन खरीदें',
    vipActiveBtn: 'VIP Active',
    servicesHeading: 'हमारी प्रीमियम प्रमोशन सेवाएं',
    tiktokTitle: 'TikTok प्रमोशन',
    tiktokDesc: 'व्यूज़, लाइक्स, कमेंट्स और FYP वायरल रीच',
    fbTitle: 'Facebook प्रमोशन',
    fbDesc: 'पेज ग्रोथ, वीडियो रीच और एंगेजमेंट बूस्ट',
    startOrder: 'ऑर्डर शुरू करें',
    myCampaignShortcut: 'मेरे Campaign',
    campaignsTitle: 'मेरे सभी कैंपेन',
    allFilter: 'सभी',
    runningFilter: 'रनिंग',
    doneFilter: 'पूर्ण',
    pendingFilter: 'पेंडिंग',
    supportTitle: 'सहायता और सपोर्ट सेंटर',
    noTicketsTitle: 'कोई सपोर्ट टिकट नहीं है',
    openTicketBtn: 'नया सपोर्ट टिकट खोलें',
    profileTitle: 'यूज़र प्रोफ़ाइल',
    settingsBtn: 'सेटिंग्स',
    settingsEditLink: 'सेटिंग्स एडिट',
    accountIdLabel: 'अकाउंट आईडी',
    createdAtLabel: 'निर्माण तिथि',
    totalCampaignsLabel: 'कुल कैंपेन',
    changeCountryBtn: 'देश और भाषा बदलें',
    logoutBtn: 'लॉगआउट',
    proAppsTitle: 'प्रो सब्सक्रिप्शन आवेदन',
    proAppsSub: 'आवेदन की वर्तमान स्थिति और Support Team अनुमोदन',
    noProAppsText: 'आपने अभी तक कोई प्रो आवेदन नहीं किया है। अनलिमिटेड बूस्ट के लिए + Apply for PRO पर क्लिक करें।',
    loginRegisterBtn: 'लॉगिन / रजिस्टर करें',
    countryModalTitle: 'देश और भाषा चुनें',
    saveContinueBtn: 'सेव करें और आगे बढ़ें',
    offlineTitle: 'इंटरनेट कनेक्शन नहीं है',
    offlineDesc: 'ViralBoost Pro का उपयोग करने के लिए कृपया इंटरनेट कनेक्ट करें।',
    retryBtn: 'पुनः प्रयास करें',
    tiktokLookupTitle: 'TikTok वीडियो प्रमोशन',
    tiktokLookupSubtitle: 'आईडी का यूज़रनेम लिखकर वीडियो चुनें',
    tiktokLookupPrompt: 'अपना TikTok अकाउंट खोजने के लिए Username दर्ज करें।',
    tiktokLookupPlaceholder: '@username (जैसे: tiktok या आपकी आईडी)',
    tiktokConfirmBtn: 'कन्फर्म करें',
    tiktokSearchingBtn: 'खोज रहा है...',
    tiktokLoadingMsg: 'TikTok से असली प्रोफ़ाइल और वीडियो लोड हो रहे हैं...',
    tiktokSelectVideoStep: '1. एक वीडियो चुनें',
    tiktokSelectPkgStep: '2. प्रमोशन पैकेज चुनें',
    tiktokSubmitCampaignBtn: 'कैंपेन सबमिट करें',
    tiktokSubmittingBtn: 'सबमिट हो रहा है...',
    pendingCardTitle: 'आवेदन पेंडिंग है',
    pendingCardSub:
      'Support Team द्वारा आपके पेमेंट की जांच की जा रही है। जांच पूरी होते ही आपका अकाउंट अपने-आप VIP Pro सक्रिय हो जाएगा।',
    telegramSupportBtn: 'Telegram सपोर्ट',
    whatsappSupportBtn: 'WhatsApp सपोर्ट',
    activationCodeLabel: 'Support Team सत्यापन',
    activationCodePlaceholder: 'Support Team जांच चल रही है...',
    activateProBtn: 'VIP Pro सक्रिय करें',
    activatingProBtn: 'जाँच हो रही है...',
    proActivatedCongratsTitle: '🎉 बधाई हो! VIP Pro सक्रिय हो गया है!',
    proActivatedCongratsSub:
      'आपका अकाउंट अब VIP Pro में अपग्रेड हो गया है। अनलिमिटेड कैंपेन और प्रीमियम इंटरफ़ेस का आनंद लें।',
    vipMemberBadge: 'VIP PRO ACTIVE',
    vipPriorityTag: 'VIP Priority Engine',
    invalidProCodeErr: 'पेमेंट जांच पूरी होते ही VIP Pro सक्रिय होगा।',
    pendingBrandBadge: 'ViralBoost Pro™ ऑफिशियल वेरिफिकेशन',
    pendingStep1Title: '1. आवेदन सफलतापूर्वक जमा हुआ',
    pendingStep2Title: '2. Support Team जांच कर रही है',
    vipFeaturesHeading: 'VIP Pro के साथ मिलने वाले सभी फीचर्स',
    vipFeature1: 'अनलिमिटेड TikTok और Facebook कैंपेन',
    vipFeature2: 'सुपरफास्ट रियल एल्गोरिदम डिलीवरी',
    vipFeature3: 'लॉगआउट के बाद दोबारा लॉगिन पर भी ऑटो VIP Pro',
    vipFeature4: '24/7 डायरेक्ट Telegram और WhatsApp सपोर्ट',
    vipSyncNote:
      'आपके अकाउंट में स्थायी रूप से सेव — लॉगआउट करके दोबारा लॉगिन करने पर भी VIP Pro सक्रिय रहेगा।',
    telegramShortBtn: 'Telegram',
    whatsappShortBtn: 'WhatsApp',
    pendingCompactHint:
      'आपका आवेदन Support Team द्वारा जांचा जा रहा है। आमतौर पर 30 मिनट से 1 घंटे के भीतर जांच पूरी हो जाएगी। कृपया थोड़ा प्रतीक्षा करें।',
    activateShortBtn: 'सक्रिय करें',
    vipExpiryLabel: 'समाप्ति तिथि',
    vipRemainingDaysLabel: 'शेष समय',
    daysLeftSuffix: 'दिन शेष',
  },
  MY: {
    navHome: 'ပင်မ',
    navPackages: 'ပက်ကေ့ချ်',
    navCampaigns: 'ကမ်ပိန်း',
    navSupport: 'အကူအညီ',
    navProfile: 'ပရိုဖိုင်',
    loginBtn: 'ဝင်ရောက်ရန်',
    heroSubtitle: 'အကန့်အသတ်မဲ့ Boost & Promotion...',
    buySubBtn: 'စာရင်းသွင်းရန်',
    vipActiveBtn: 'VIP Active',
    servicesHeading: 'ကျွန်ုပ်တို့၏ Premium Promotion ဝန်ဆောင်မှုများ',
    tiktokTitle: 'TikTok Promotion',
    tiktokDesc: 'Views, Likes, Comments နှင့် FYP Viral Reach',
    fbTitle: 'Facebook Promotion',
    fbDesc: 'Page Growth, Video Reach နှင့် Engagement Boost',
    startOrder: 'အော်ဒါစတင်ရန်',
    myCampaignShortcut: 'ကျွန်ုပ်၏ Campaign',
    campaignsTitle: 'ကျွန်ုပ်၏ ကမ်ပိန်းများ',
    allFilter: 'အားလုံး',
    runningFilter: 'လုပ်ဆောင်နေ',
    doneFilter: 'ပြီးစီး',
    pendingFilter: 'စောင့်ဆိုင်း',
    supportTitle: 'အကူအညီနှင့် ပံ့ပိုးမှုစင်တာ',
    noTicketsTitle: 'Support Ticket မရှိသေးပါ',
    openTicketBtn: 'Support Ticket အသစ်ဖွင့်ရန်',
    profileTitle: 'အသုံးပြုသူ ပရိုဖိုင်',
    settingsBtn: 'ဆက်တင်',
    settingsEditLink: 'ဆက်တင်ပြင်ရန်',
    accountIdLabel: 'အကောင့် ID',
    createdAtLabel: 'ဖွင့်သည့်ရက်စွဲ',
    totalCampaignsLabel: 'စုစုပေါင်း ကမ်ပိန်း',
    changeCountryBtn: 'နိုင်ငံနှင့် ဘာသာစကားပြောင်းရန်',
    logoutBtn: 'ထွက်ရန်',
    proAppsTitle: 'PRO စာရင်းသွင်းမှု လျှောက်လွှာများ',
    proAppsSub: 'လျှောက်လွှာအခြေအနေနှင့် Support Team အတည်ပြုချက်',
    noProAppsText: 'PRO လျှောက်လွှာ မတင်ရသေးပါ။ + Apply for PRO ကိုနှိပ်ပါ။',
    loginRegisterBtn: 'Login / Register',
    countryModalTitle: 'နိုင်ငံနှင့် ဘာသာစကားရွေးပါ',
    saveContinueBtn: 'သိမ်းဆည်းပြီး ရှေ့ဆက်ရန်',
    offlineTitle: 'အင်တာနက် ချိတ်ဆက်မှု မရှိပါ',
    offlineDesc: 'ViralBoost Pro ကိုအသုံးပြုရန် အင်တာနက် ချိတ်ဆက်ပေးပါ။',
    retryBtn: 'ထပ်မံကြိုးစားရန်',
    tiktokLookupTitle: 'TikTok ဗီဒီယို ပရိုမိုးရှင်း',
    tiktokLookupSubtitle: 'အကောင့် Username ထည့်ပြီး ဗီဒီယိုရွေးချယ်ပါ',
    tiktokLookupPrompt: 'သင့် TikTok အကောင့်ကို ရှာဖွေရန် Username ထည့်သွင်းပါ။',
    tiktokLookupPlaceholder: '@username (ဥပမာ: tiktok သို့မဟုတ် သင့်အိုင်ဒီ)',
    tiktokConfirmBtn: 'အတည်ပြုရန်',
    tiktokSearchingBtn: 'ရှာဖွေနေသည်...',
    tiktokLoadingMsg: 'TikTok မှ ပရိုဖိုင်နှင့် ဗီဒီယိုအစစ်များ ရယူနေသည်...',
    tiktokSelectVideoStep: '၁. ဗီဒီယိုတစ်ခု ရွေးချယ်ပါ',
    tiktokSelectPkgStep: '၂. ပရိုမိုးရှင်း ပက်ကေ့ချ် ရွေးချယ်ပါ',
    tiktokSubmitCampaignBtn: 'ကမ်ပိန်း တင်သွင်းရန်',
    tiktokSubmittingBtn: 'တင်သွင်းနေသည်...',
    pendingCardTitle: 'လျှောက်လွှာ စောင့်ဆိုင်းဆဲ ဖြစ်ပါသည်',
    pendingCardSub:
      'Support Team မှ သင့်ငွေပေးချေမှုကို စစ်ဆေးနေပါသည်။ စစ်ဆေးပြီးသည်နှင့် VIP Pro အလိုအလျောက် ပွင့်သွားပါမည်။',
    telegramSupportBtn: 'Telegram Support',
    whatsappSupportBtn: 'WhatsApp Support',
    activationCodeLabel: 'Support Team စစ်ဆေးမှု',
    activationCodePlaceholder: 'Support Team စစ်ဆေးနေပါသည်...',
    activateProBtn: 'VIP Pro ဖွင့်မည်',
    activatingProBtn: 'စစ်ဆေးနေသည်...',
    proActivatedCongratsTitle: '🎉 ဂုဏ်ယူပါတယ်! VIP Pro ဖွင့်ပြီးပါပြီ!',
    proActivatedCongratsSub:
      'သင့်အကောင့်သည် VIP Pro အဆင့်သို့ ရောက်ရှိသွားပါပြီ။ အကန့်အသတ်မဲ့ ကမ်ပိန်းများနှင့် Premium Interface ကို ခံစားလိုက်ပါ။',
    vipMemberBadge: 'VIP PRO ACTIVE',
    vipPriorityTag: 'VIP Priority Engine',
    invalidProCodeErr: 'စစ်ဆေးပြီးသည်နှင့် VIP Pro အလိုအလျောက် ဖွင့်ပေးပါမည်။',
    pendingBrandBadge: 'ViralBoost Pro™ တရားဝင် အတည်ပြုချက်',
    pendingStep1Title: '၁. လျှောက်လွှာ တင်သွင်းပြီးပါပြီ',
    pendingStep2Title: '၂. Support Team စစ်ဆေးနေပါသည်',
    vipFeaturesHeading: 'VIP Pro တွင် ပါဝင်သော Feature များ',
    vipFeature1: 'TikTok နှင့် Facebook ကမ်ပိန်း အကန့်အသတ်မဲ့',
    vipFeature2: 'အမြန်ဆုံး Real Algorithm Delivery',
    vipFeature3: 'Logout လုပ်ပြီး ပြန်ဝင်လည်း VIP Pro အလိုအလျောက်ရှိမည်',
    vipFeature4: '၂၄/၇ Telegram နှင့် WhatsApp VIP Support',
    vipSyncNote:
      'သင့်အကောင့်တွင် အမြဲတမ်း ချိတ်ဆက်ထားပြီး Logout/Login ပြန်ဝင်တိုင်း VIP Pro အလိုအလျောက် ပါဝင်နေမည်။',
    telegramShortBtn: 'Telegram',
    whatsappShortBtn: 'WhatsApp',
    pendingCompactHint:
      'သင့်လျှောက်လွှာကို Support Team မှ စစ်ဆေးနေပါသည်။ ပုံမှန်အားဖြင့် မိနစ် ၃၀ မှ ၁ နာရီအတွင်း စစ်ဆေးပြီးစီးပါမည်။ ကျေးဇူးပြု၍ ခဏစောင့်ဆိုင်းပေးပါ။',
    activateShortBtn: 'ဖွင့်မည်',
    vipExpiryLabel: 'သက်တမ်းကုန်ဆုံးရက်',
    vipRemainingDaysLabel: 'ကျန်ရှိရက်',
    daysLeftSuffix: 'ရက်ကျန်',
  },
  EN: {
    navHome: 'Home',
    navPackages: 'Packages',
    navCampaigns: 'Campaigns',
    navSupport: 'Support',
    navProfile: 'Profile',
    loginBtn: 'Login',
    heroSubtitle: 'Unlimited viral boosts & promotion...',
    buySubBtn: 'Buy Subscription',
    vipActiveBtn: 'VIP Active',
    servicesHeading: 'Our Premium Promotion Services',
    tiktokTitle: 'TikTok Promotion',
    tiktokDesc: 'Views, likes, comments & FYP viral reach',
    fbTitle: 'Facebook Promotion',
    fbDesc: 'Page growth, video reach & engagement boost',
    startOrder: 'Start Order',
    myCampaignShortcut: 'My Campaign',
    campaignsTitle: 'My All Campaigns',
    allFilter: 'All',
    runningFilter: 'Running',
    doneFilter: 'Done',
    pendingFilter: 'Pending',
    supportTitle: 'Help & Support Center',
    noTicketsTitle: 'No support tickets yet',
    openTicketBtn: 'Open New Support Ticket',
    profileTitle: 'User Profile',
    settingsBtn: 'Settings',
    settingsEditLink: 'Edit Settings',
    accountIdLabel: 'ACCOUNT ID',
    createdAtLabel: 'CREATED DATE',
    totalCampaignsLabel: 'TOTAL CAMPAIGNS',
    changeCountryBtn: 'Change Country & Language',
    logoutBtn: 'Logout',
    proAppsTitle: 'Pro Subscription Applications',
    proAppsSub: 'Current application status & Support Team approval',
    noProAppsText: 'You have not submitted a PRO application yet. Tap + Apply for PRO to unlock unlimited boosts.',
    loginRegisterBtn: 'Login / Register',
    countryModalTitle: 'Select Country & Language',
    saveContinueBtn: 'Save & Continue',
    offlineTitle: 'No Internet Connection',
    offlineDesc: 'Please connect to the internet to use ViralBoost Pro.',
    retryBtn: 'Retry Connection',
    tiktokLookupTitle: 'TikTok Video Promotion',
    tiktokLookupSubtitle: 'Enter account username and select a video',
    tiktokLookupPrompt: 'Enter your Username to find your TikTok account.',
    tiktokLookupPlaceholder: '@username (e.g. tiktok or your handle)',
    tiktokConfirmBtn: 'Confirm',
    tiktokSearchingBtn: 'Searching...',
    tiktokLoadingMsg: 'Loading real profile and videos from TikTok...',
    tiktokSelectVideoStep: '1. Select a Video',
    tiktokSelectPkgStep: '2. Select Promotion Package',
    tiktokSubmitCampaignBtn: 'Submit Campaign',
    tiktokSubmittingBtn: 'Submitting...',
    pendingCardTitle: 'Application Pending Verification',
    pendingCardSub:
      'Our Support Team is reviewing your payment details. Once verified, VIP Pro will be automatically activated on your account.',
    telegramSupportBtn: 'Telegram Support',
    whatsappSupportBtn: 'WhatsApp Support',
    activationCodeLabel: 'Support Team Verification',
    activationCodePlaceholder: 'Verification in progress...',
    activateProBtn: 'Activate VIP Pro',
    activatingProBtn: 'Verifying...',
    proActivatedCongratsTitle: '🎉 Congratulations! VIP Pro Is Now Active!',
    proActivatedCongratsSub:
      'Your account has been upgraded to VIP Pro Executive. Enjoy unlimited campaigns and the priority Pro interface.',
    vipMemberBadge: 'VIP PRO ACTIVE',
    vipPriorityTag: 'VIP Priority Engine',
    invalidProCodeErr: 'VIP Pro will activate once payment verification is complete.',
    pendingBrandBadge: 'ViralBoost Pro™ Official Verification',
    pendingStep1Title: '1. Application Submitted',
    pendingStep2Title: '2. Support Team Verification',
    vipFeaturesHeading: 'Everything Included With VIP Pro',
    vipFeature1: 'Unlimited TikTok & Facebook Campaigns',
    vipFeature2: 'Superfast Real Algorithm Delivery',
    vipFeature3: 'Auto VIP Pro Preserved Across Logout & Login',
    vipFeature4: '24/7 Direct Telegram & WhatsApp Support',
    vipSyncNote:
      'Permanently linked to your account — logging out and logging back in keeps VIP Pro active automatically.',
    telegramShortBtn: 'Telegram',
    whatsappShortBtn: 'WhatsApp',
    pendingCompactHint:
      'Your application is being reviewed by our Support Team. Verification usually takes 30 minutes to 1 hour. Please wait a moment.',
    activateShortBtn: 'Activate',
    vipExpiryLabel: 'Expires On',
    vipRemainingDaysLabel: 'Remaining',
    daysLeftSuffix: 'days left',
  },
  AR: {
    navHome: 'الرئيسية',
    navPackages: 'الباقات',
    navCampaigns: 'الحملات',
    navSupport: 'الدعم',
    navProfile: 'الحساب',
    loginBtn: 'تسجيل الدخول',
    heroSubtitle: 'تعزيز وترويج غير محدود...',
    buySubBtn: 'شراء اشتراك',
    vipActiveBtn: 'VIP Active',
    servicesHeading: 'خدمات الترويج المميزة لدينا',
    tiktokTitle: 'ترويج TikTok',
    tiktokDesc: 'مشاهدات وإعجابات وتعليقات ووصول FYP',
    fbTitle: 'ترويج Facebook',
    fbDesc: 'نمو الصفحات ووصول الفيديو والتفاعل',
    startOrder: 'ابدأ الطلب',
    myCampaignShortcut: 'حملاتي Campaign',
    campaignsTitle: 'جميع حملاتي',
    allFilter: 'الكل',
    runningFilter: 'نشط',
    doneFilter: 'مكتمل',
    pendingFilter: 'قيد الانتظار',
    supportTitle: 'مركز المساعدة والدعم',
    noTicketsTitle: 'لا توجد تذاكر دعم',
    openTicketBtn: 'فتح تذكرة دعم جديدة',
    profileTitle: 'ملف المستخدم',
    settingsBtn: 'الإعدادات',
    settingsEditLink: 'تعديل الإعدادات',
    accountIdLabel: 'معرف الحساب',
    createdAtLabel: 'تاريخ الإنشاء',
    totalCampaignsLabel: 'إجمالي الحملات',
    changeCountryBtn: 'تغيير الدولة واللغة',
    logoutBtn: 'تسجيل الخروج',
    proAppsTitle: 'طلبات اشتراك برو',
    proAppsSub: 'حالة الطلب الحالية وموافقة Support Team',
    noProAppsText: 'لم تقم بتقديم طلب PRO بعد. اضغط على + Apply for PRO لفتح التعزيز غير المحدود.',
    loginRegisterBtn: 'تسجيل الدخول / حساب جديد',
    countryModalTitle: 'اختر الدولة واللغة',
    saveContinueBtn: 'حفظ ومتابعة',
    offlineTitle: 'لا يوجد اتصال بالإنترنت',
    offlineDesc: 'يرجى الاتصال بالإنترنت لاستخدام ViralBoost Pro.',
    retryBtn: 'إعادة المحاولة',
    tiktokLookupTitle: 'ترويج فيديو TikTok',
    tiktokLookupSubtitle: 'أدخل اسم المستخدم واختر الفيديو',
    tiktokLookupPrompt: 'أدخل اسم المستخدم (Username) للعثور على حسابك في TikTok.',
    tiktokLookupPlaceholder: '@username (مثال: tiktok أو معرفك)',
    tiktokConfirmBtn: 'تأكيد',
    tiktokSearchingBtn: 'جارٍ البحث...',
    tiktokLoadingMsg: 'جارٍ تحميل الملف الشخصي ومقاطع الفيديو الحقيقية من TikTok...',
    tiktokSelectVideoStep: '١. اختر مقطع فيديو',
    tiktokSelectPkgStep: '٢. اختر باقة الترويج',
    tiktokSubmitCampaignBtn: 'إرسال الحملة',
    tiktokSubmittingBtn: 'جارٍ الإرسال...',
    pendingCardTitle: 'الطلب قيد الانتظار',
    pendingCardSub:
      'يقوم فريق Support Team بمراجعة بيانات الدفع الخاصة بك. وبمجرد اكتمال التحقق، سيتم تفعيل VIP Pro تلقائيًا في حسابك.',
    telegramSupportBtn: 'دعم تيليجرام',
    whatsappSupportBtn: 'دعم واتساب',
    activationCodeLabel: 'تحقق Support Team',
    activationCodePlaceholder: 'جارٍ التحقق من الطلب...',
    activateProBtn: 'تفعيل VIP Pro',
    activatingProBtn: 'جارٍ التحقق...',
    proActivatedCongratsTitle: '🎉 تهانينا! تم تفعيل VIP Pro بنجاح!',
    proActivatedCongratsSub:
      'تمت ترقية حسابك إلى VIP Pro التنفيذي. استمتع بحملات غير محدودة وواجهة احترافية متكاملة.',
    vipMemberBadge: 'VIP PRO ACTIVE',
    vipPriorityTag: 'VIP Priority Engine',
    invalidProCodeErr: 'سيتم تفعيل VIP Pro بمجرد اكتمال التحقق من الدفع.',
    pendingBrandBadge: 'التحقق الرسمي من ViralBoost Pro™',
    pendingStep1Title: '١. تم تقديم الطلب بنجاح',
    pendingStep2Title: '٢. مراجعة Support Team',
    vipFeaturesHeading: 'جميع مميزات VIP Pro المتاحة لك',
    vipFeature1: 'حملات TikTok و Facebook غير محدودة',
    vipFeature2: 'توصيل فائق السرعة بخوارزمية حقيقية',
    vipFeature3: 'يظل VIP Pro نشطًا تلقائيًا بعد تسجيل الخروج والدخول',
    vipFeature4: 'دعم مباشر ٢٤/٧ عبر تيليجرام وواتساب',
    vipSyncNote:
      'مرتبط بحسابك بشكل دائم — حتى بعد تسجيل الخروج وإعادة الدخول يبقى VIP Pro مفعلاً تلقائيًا.',
    telegramShortBtn: 'تيليجرام',
    whatsappShortBtn: 'واتساب',
    pendingCompactHint:
      'يتم مراجعة طلبك من قِبل فريق Support Team الآن. عادةً ما تكتمل المراجعة خلال ٣٠ دقيقة إلى ساعة واحدة. يرجى الانتظار قليلاً.',
    activateShortBtn: 'تفعيل',
    vipExpiryLabel: 'تاريخ الانتهاء',
    vipRemainingDaysLabel: 'المتبقي',
    daysLeftSuffix: 'يوم متبقي',
  },
  MS: {
    navHome: 'Utama',
    navPackages: 'Pakej',
    navCampaigns: 'Kempen',
    navSupport: 'Sokongan',
    navProfile: 'Profil',
    loginBtn: 'Log Masuk',
    heroSubtitle: 'Promosi & boost tanpa had...',
    buySubBtn: 'Beli Langganan',
    vipActiveBtn: 'VIP Active',
    servicesHeading: 'Perkhidmatan Promosi Premium Kami',
    tiktokTitle: 'Promosi TikTok',
    tiktokDesc: 'Views, likes, komen & capaian viral FYP',
    fbTitle: 'Promosi Facebook',
    fbDesc: 'Pertumbuhan page, capaian video & engagement',
    startOrder: 'Mula Pesanan',
    myCampaignShortcut: 'Campaign Saya',
    campaignsTitle: 'Semua Kempen Saya',
    allFilter: 'Semua',
    runningFilter: 'Berjalan',
    doneFilter: 'Selesai',
    pendingFilter: 'Menunggu',
    supportTitle: 'Pusat Bantuan & Sokongan',
    noTicketsTitle: 'Tiada tiket sokongan',
    openTicketBtn: 'Buka Tiket Sokongan Baru',
    profileTitle: 'Profil Pengguna',
    settingsBtn: 'Tetapan',
    settingsEditLink: 'Edit Tetapan',
    accountIdLabel: 'ID AKAUN',
    createdAtLabel: 'TARIKH DIBUAT',
    totalCampaignsLabel: 'JUMLAH KEMPEN',
    changeCountryBtn: 'Tukar Negara & Bahasa',
    logoutBtn: 'Log Keluar',
    proAppsTitle: 'Permohonan Langganan Pro',
    proAppsSub: 'Status semasa & kelulusan Support Team',
    noProAppsText: 'Anda belum membuat permohonan PRO lagi. Tekan + Apply for PRO untuk boost tanpa had.',
    loginRegisterBtn: 'Log Masuk / Daftar',
    countryModalTitle: 'Pilih Negara & Bahasa',
    saveContinueBtn: 'Simpan & Teruskan',
    offlineTitle: 'Tiada Sambungan Internet',
    offlineDesc: 'Sila sambungkan internet untuk menggunakan ViralBoost Pro.',
    retryBtn: 'Cuba Semula',
    tiktokLookupTitle: 'Promosi Video TikTok',
    tiktokLookupSubtitle: 'Masukkan nama pengguna akaun dan pilih video',
    tiktokLookupPrompt: 'Masukkan Username untuk mencari akaun TikTok anda.',
    tiktokLookupPlaceholder: '@username (cth: tiktok atau ID anda)',
    tiktokConfirmBtn: 'Sahkan',
    tiktokSearchingBtn: 'Mencari...',
    tiktokLoadingMsg: 'Memuatkan profil dan video sebenar daripada TikTok...',
    tiktokSelectVideoStep: '1. Pilih Video',
    tiktokSelectPkgStep: '2. Pilih Pakej Promosi',
    tiktokSubmitCampaignBtn: 'Hantar Kempen',
    tiktokSubmittingBtn: 'Menghantar...',
    pendingCardTitle: 'Permohonan Sedang Menunggu',
    pendingCardSub:
      'Support Team sedang menyemak maklumat pembayaran anda. Setelah disahkan, VIP Pro akan diaktifkan secara automatik.',
    telegramSupportBtn: 'Sokongan Telegram',
    whatsappSupportBtn: 'Sokongan WhatsApp',
    activationCodeLabel: 'Pengesahan Support Team',
    activationCodePlaceholder: 'Semakan sedang dijalankan...',
    activateProBtn: 'Aktifkan VIP Pro',
    activatingProBtn: 'Mengesahkan...',
    proActivatedCongratsTitle: '🎉 Tahniah! VIP Pro Kini Aktif!',
    proActivatedCongratsSub:
      'Akaun anda telah dinaik taraf kepada VIP Pro. Nikmati kempen tanpa had dan antara muka Pro eksklusif.',
    vipMemberBadge: 'VIP PRO ACTIVE',
    vipPriorityTag: 'VIP Priority Engine',
    invalidProCodeErr: 'VIP Pro akan diaktifkan selepas pengesahan pembayaran selesai.',
    pendingBrandBadge: 'Pengesahan Rasmi ViralBoost Pro™',
    pendingStep1Title: '1. Permohonan Dihantar',
    pendingStep2Title: '2. Semakan Support Team',
    vipFeaturesHeading: 'Semua Ciri Yang Anda Dapat Dengan VIP Pro',
    vipFeature1: 'Kempen TikTok & Facebook Tanpa Had',
    vipFeature2: 'Penghantaran Algoritma Sebenar Super Pantas',
    vipFeature3: 'VIP Pro Kekal Automatik Selepas Log Keluar & Masuk',
    vipFeature4: 'Sokongan Terus Telegram & WhatsApp 24/7',
    vipSyncNote:
      'Dipautkan secara kekal pada akaun anda — log keluar dan log masuk semula mengekalkan VIP Pro secara automatik.',
    telegramShortBtn: 'Telegram',
    whatsappShortBtn: 'WhatsApp',
    pendingCompactHint:
      'Permohonan anda sedang disemak oleh Support Team. Pengesahan biasanya mengambil masa 30 minit hingga 1 jam. Sila tunggu sebentar.',
    activateShortBtn: 'Aktifkan',
    vipExpiryLabel: 'Tamat Pada',
    vipRemainingDaysLabel: 'Baki Tempoh',
    daysLeftSuffix: 'hari lagi',
  },
};

export function getUIStrings(lang: LanguageCode): UIStrings {
  return TRANSLATIONS[lang] || TRANSLATIONS.BN;
}

export interface ModalStrings {
  networkErr: string;
  // AuthModal
  loginTitle: string;
  registerTitle: string;
  loginSub: string;
  registerSub: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  emailOptionalLabel: string;
  passwordLabel: string;
  confirmPasswordLabel: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  pleaseWait: string;
  loginSubmit: string;
  registerSubmit: string;
  noAccountLink: string;
  hasAccountLink: string;
  passwordMismatch: string;
  registerFailed: string;
  loginFailed: string;
  // SubscriptionModal
  vipHeaderSub: string;
  campaignReadyTitle: string;
  campaignReadySub: string;
  okBtn: string;
  selectPlanTitle: string;
  unlimitedCampaignBadge: string;
  bestOfferBadge: string;
  plan1yTitle: string;
  plan1yValidity: string;
  plan1yPeriod: string;
  plan1yPerk1: string;
  plan1yPerk2: string;
  plan2yTitle: string;
  plan2yValidity: string;
  plan2yPeriod: string;
  plan2yPerk1: string;
  plan2yPerk2: string;
  plan3mBadge: string;
  plan3mTitle: string;
  plan3mValidity: string;
  plan3mPeriod: string;
  plan3mPerk1: string;
  plan3mPerk2: string;
  plan3mLockNotice: string;
  plan3mLoginToUnlock: string;
  plan3mUnlockedTag: string;
  plan3mLockedTag: string;
  plan3mRemainingPrefix: string;
  swipePlansHint: string;
  paymentGatewayTitlePrefix: string;
  amountLabel: string;
  accountNumberLabel: string;
  cardBillingLabel: string;
  dualCurrencyTag: string;
  copyBtn: string;
  copiedBtn: string;
  step3Title: string;
  trxIdLabel: string;
  trxIdPlaceholder: string;
  senderPhoneLabel: string;
  senderPhonePlaceholder: string;
  senderCardLabel: string;
  senderCardPlaceholder: string;
  uploadScreenshotText: string;
  screenshotAttachedText: string;
  submittingPaymentBtn: string;
  submitPaymentBtn: string;
  loginToCompleteBtn: string;
  invalidImageType: string;
  imageTooLarge: string;
  paymentFailed: string;
  paymentSuccess: string;
  // NewCampaignModal
  fbCampaignTitle: string;
  ttCampaignTitle: string;
  newCampaignTitle: string;
  resultNoteTitle: string;
  resultNoteBody: string;
  campaignStartFailed: string;
  // SupportTicketModal
  newTicketTitle: string;
  ticketFailed: string;
  // ProfileSettingsModal
  editProfileTitle: string;
  updateFailed: string;
  // AdminGateModal
  adminPassLabel: string;
  verifyingBtn: string;
  enterAdminBtn: string;
  invalidPassErr: string;
  // TikTokLookupModal extra strings
  enterUsernameErr: string;
  lookupNotFoundErr: string;
  selectVideoErr: string;
  submitCampaignErr: string;
  selectedPrefix: string;
  tapVideoHint: string;
  hideLinkBox: string;
  useLinkInstead: string;
  privateAccountMsg: string;
  noPublicVideosMsg: string;
  // NotificationsModal
  notificationsTitle: string;
  notificationsSub: string;
  markAllReadBtn: string;
  emptyNotificationsTitle: string;
  emptyNotificationsSub: string;
  autoDeletePrefix: string;
  // Live Dual Currency Card Checkout
  cardDetailsStepTitle: string;
  cardholderLabel: string;
  cardholderPlaceholder: string;
  cardNumberLabel: string;
  cardExpiryLabel: string;
  cardCvcLabel: string;
  payNowCardBtn: string;
  cardProcessingBtn: string;
  cardSuccessMsg: string;
  cardNotConfiguredTitle: string;
  cardNotConfiguredDesc: string;
  cardSecuredByNote: string;
  cardholderRequiredErr: string;
  cardSheetTitle: string;
  cardSecurityNotice: string;
  dualCurrencyCheckboxLabel: string;
  dualCurrencyRequiredErr: string;
  invalidCardNumberErr: string;
  invalidExpiryErr: string;
  invalidCvcErr: string;
  applyCardSubscriptionBtn: string;
  cardApplicationSuccessMsg: string;
  cardHelpText: string;
  openCardFormBtn: string;
  subCongratsBadge: string;
  subCongratsTitle: string;
  subCongratsDesc: string;
  goToProfileCodeBtn: string;
  stayHereBtn: string;
}

const MODAL_TRANSLATIONS: Record<LanguageCode, ModalStrings> = {
  BN: {
    networkErr: 'সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে',
    loginTitle: 'লগইন করুন',
    registerTitle: 'নতুন অ্যাকাউন্ট খুলুন',
    loginSub: 'আপনার সংরক্ষিত অ্যাকাউন্টে প্রবেশ করুন',
    registerSub: 'তথ্য স্থায়ীভাবে সংরক্ষিত থাকবে',
    fullNameLabel: 'আপনার সম্পূর্ণ নাম',
    fullNamePlaceholder: 'নাম লিখুন',
    phoneLabel: 'মোবাইল নম্বর',
    phonePlaceholder: '০১৩... বা মোবাইল নম্বর দিন',
    emailOptionalLabel: 'ইমেইল ঠিকানা (ঐচ্ছিক)',
    passwordLabel: 'পাসওয়ার্ড',
    confirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
    identifierLabel: 'মোবাইল নম্বর অথবা ইমেইল',
    identifierPlaceholder: '017XXXXXXXX বা name@example.com',
    pleaseWait: 'অপেক্ষা করুন...',
    loginSubmit: 'লগইন করুন',
    registerSubmit: 'রেজিস্ট্রেশন করুন',
    noAccountLink: 'অ্যাকাউন্ট নেই? নতুন অ্যাকাউন্ট খুলুন',
    hasAccountLink: 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন',
    passwordMismatch: 'পাসওয়ার্ড এবং নিশ্চিত পাসওয়ার্ড মেলেনি',
    registerFailed: 'রেজিস্ট্রেশন ব্যর্থ হয়েছে',
    loginFailed: 'লগইন ব্যর্থ হয়েছে',
    vipHeaderSub: 'আনলিমিটেড ক্যাম্পেইন ও সুপারফাস্ট ডেলিভারি সক্রিয় করুন',
    campaignReadyTitle: 'নির্বাচিত ক্যাম্পেইন প্রস্তুত!',
    campaignReadySub: 'ক্যাম্পেইনটি চালু করতে নিচে থেকে VIP সাবস্ক্রিপশন সক্রিয় করুন।',
    okBtn: 'ঠিক আছে',
    selectPlanTitle: 'প্ল্যান নির্বাচন করুন',
    unlimitedCampaignBadge: 'আনলিমিটেড ক্যাম্পেইন',
    bestOfferBadge: '⚡ সেরা অফার',
    plan1yTitle: '১ বছরের VIP সাবস্ক্রিপশন',
    plan1yValidity: '১২ মাস মেয়াদি',
    plan1yPeriod: '/ ১ বছর',
    plan1yPerk1: 'আনলিমিটেড ক্যাম্পেইন',
    plan1yPerk2: 'সুপারফাস্ট ডেলিভারি',
    plan2yTitle: '২ বছরের Ultra VIP সাবস্ক্রিপশন',
    plan2yValidity: '২৪ মাস মেয়াদি',
    plan2yPeriod: '/ ২ বছর',
    plan2yPerk1: '২৪ মাস সম্পূর্ণ মেম্বারশিপ',
    plan2yPerk2: 'সর্বোচ্চ সাশ্রয়ী ও ভিআইপি সাপোর্ট',
    plan3mBadge: '👑 VIP PRO',
    plan3mTitle: '৩ মাসের VIP সাবস্ক্রিপশন',
    plan3mValidity: '৩ মাস মেয়াদি',
    plan3mPeriod: '/ ৩ মাস',
    plan3mPerk1: 'আনলিমিটেড ক্যাম্পেইন',
    plan3mPerk2: 'সুপারফাস্ট ডেলিভারি',
    plan3mLockNotice: 'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পরে ৭০০ টাকার এই সাবস্ক্রিপশনটি নিতে পারবেন',
    plan3mLoginToUnlock: '২৪ ঘণ্টার পর আনলক — অ্যাকাউন্ট লগইন করুন',
    plan3mUnlockedTag: '৩ মাস আনলক',
    plan3mLockedTag: '২৪ ঘণ্টা লক',
    plan3mRemainingPrefix: 'বাকি:',
    swipePlansHint: 'ডান দিকে টানুন',
    paymentGatewayTitlePrefix: 'পেমেন্ট মাধ্যম',
    amountLabel: 'টাকার পরিমাণ:',
    accountNumberLabel: 'SEND MONEY NUMBER',
    cardBillingLabel: 'DUAL CURRENCY MERCHANT ID',
    dualCurrencyTag: 'DUAL CURRENCY',
    copyBtn: 'নম্বর কপি করুন',
    copiedBtn: 'কপি হয়েছে',
    step3Title: 'পেমেন্ট যাচাইকরণ',
    trxIdLabel: 'ট্রানজেকশন আইডি (TrxID)',
    trxIdPlaceholder: 'যেমন: 9K8L7M6N5P',
    senderPhoneLabel: 'যে নম্বর থেকে পাঠিয়েছেন',
    senderPhonePlaceholder: '013XXXXXXXX / অ্যাকাউন্ট',
    senderCardLabel: 'কার্ডের শেষ ৪ সংখ্যা / বিলিং নম্বর',
    senderCardPlaceholder: 'যেমন: **** 4821 বা 013XXXXXXXX',
    uploadScreenshotText: 'পেমেন্ট স্ক্রিনশট আপলোড করুন (ঐচ্ছিক)',
    screenshotAttachedText: 'স্ক্রিনশট যুক্ত হয়েছে (পরিবর্তন করতে ট্যাপ করুন)',
    submittingPaymentBtn: 'সাবমিট হচ্ছে...',
    submitPaymentBtn: 'পেমেন্ট ভেরিফিকেশন সাবমিট করুন',
    loginToCompleteBtn: 'সম্পন্ন করতে লগইন / রেজিস্টার করুন',
    invalidImageType: 'শুধুমাত্র PNG বা JPG ছবি আপলোড করুন',
    imageTooLarge: 'ছবির সাইজ ৩.৫ MB এর কম হতে হবে',
    paymentFailed: 'পেমেন্ট সাবমিট ব্যর্থ হয়েছে',
    paymentSuccess: 'আপনার পেমেন্ট তথ্য সফলভাবে জমা হয়েছে! দ্রুত যাচাই করে VIP সক্রিয় করা হবে।',
    fbCampaignTitle: 'Facebook প্রমোশন ক্যাম্পেইন',
    ttCampaignTitle: 'TikTok প্রমোশন ক্যাম্পেইন',
    newCampaignTitle: 'নতুন ক্যাম্পেইন তৈরি করুন',
    resultNoteTitle: 'রেজাল্টের ক্ষেত্রে:',
    resultNoteBody:
      'আপনার ভিডিওর কনটেন্ট কোয়ালিটি, এনগেজমেন্ট ও ক্যাটাগরির ওপর ভিত্তি করে লাইক, ভিউ ও কমেন্টের সংখ্যা কিছুটা কম-বেশি হতে পারে।',
    campaignStartFailed: 'ক্যাম্পেইন শুরু করা যায়নি',
    newTicketTitle: 'নতুন সাপোর্ট টিকেট',
    ticketFailed: 'টিকেট তৈরি করা যায়নি',
    editProfileTitle: 'প্রোফাইল সেটিংস এডিট',
    updateFailed: 'আপডেট করা যায়নি',
    adminPassLabel: 'অ্যাডমিন পাসওয়ার্ড দিন',
    verifyingBtn: 'যাচাই হচ্ছে...',
    enterAdminBtn: 'অ্যাডমিন প্যানেলে প্রবেশ করুন',
    invalidPassErr: 'পাসওয়ার্ড সঠিক নয়',
    enterUsernameErr: 'TikTok আইডির ইউজারনেম লিখুন',
    lookupNotFoundErr: 'TikTok আইডি খুঁজে পাওয়া যায়নি',
    selectVideoErr: 'অনুগ্রহ করে একটি ভিডিও সিলেক্ট করুন',
    submitCampaignErr: 'ক্যাম্পেইন সাবমিট করা যায়নি',
    selectedPrefix: 'সিলেক্টেড:',
    tapVideoHint: 'উপরে থেকে যেকোনো একটি ভিডিও ট্যাপ করুন',
    hideLinkBox: 'লিংক বক্স লুকান',
    useLinkInstead: 'লিংক দিয়ে দিবেন?',
    privateAccountMsg:
      'এই TikTok অ্যাকাউন্টটি Private করা রয়েছে। ভিডিও দেখতে অ্যাকাউন্টটি Public করুন।',
    noPublicVideosMsg:
      'TikTok সার্ভারে এই আইডিতে বর্তমানে 0টি পাবলিক ভিডিও দেখাচ্ছে (ভিডিওগুলো Private/Friends-only হতে পারে)। পাবলিক ভিডিও থাকলে এখানে সব দেখা যাবে, অথবা সরাসরি ভিডিও লিংক দিন:',
    notificationsTitle: 'নোটিফিকেশন',
    notificationsSub: 'ViralBoost Pro আপডেট ও অফার',
    markAllReadBtn: 'সব পড়া হয়েছে',
    emptyNotificationsTitle: 'কোনো নোটিফিকেশন নেই',
    emptyNotificationsSub: 'এই মুহূর্তে কোনো নতুন বার্তা আসেনি।',
    autoDeletePrefix: 'অটো-ডিলিট:',
    cardDetailsStepTitle: 'ডুয়েল কারেন্সি কার্ডের তথ্য দিন',
    cardholderLabel: 'কার্ডহোল্ডারের নাম',
    cardholderPlaceholder: 'যেমন: MD RAHIM UDDIN',
    cardNumberLabel: 'কার্ড নম্বর',
    cardExpiryLabel: 'মেয়াদ (MM/YY)',
    cardCvcLabel: 'CVC / CVV',
    payNowCardBtn: 'কার্ড দিয়ে পেমেন্ট সম্পন্ন করুন',
    cardProcessingBtn: 'কার্ড যাচাই হচ্ছে...',
    cardSuccessMsg: 'কার্ড পেমেন্ট সফল হয়েছে! আপনার VIP Pro এখনই সক্রিয় হয়েছে।',
    cardNotConfiguredTitle: 'লাইভ কার্ড গেটওয়ে সেটআপ প্রয়োজন',
    cardNotConfiguredDesc:
      '১০০% রিয়েল ডুয়েল কারেন্সি কার্ড পেমেন্ট চালু করতে Settings → Secrets এ STRIPE_SECRET_KEY এবং VITE_STRIPE_PUBLISHABLE_KEY যোগ করুন।',
    cardSecuredByNote: 'এনক্রিপ্টেড লাইভ কার্ড চেকআউট · তাৎক্ষণিক VIP অ্যাক্টিভেশন',
    cardholderRequiredErr: 'কার্ডহোল্ডারের নাম লিখুন',
    cardSheetTitle: 'ডুয়েল কারেন্সি কার্ড যোগ করুন',
    cardSecurityNotice:
      'ডুয়েল কারেন্সি কার্ড সাপোর্টেড (BDT / USD)। শুধুমাত্র শেষ ৪ সংখ্যা প্রদর্শনের জন্য সেভ হয়; কার্ড নম্বর ও CVV কখনো সংরক্ষণ করা হয় না।',
    dualCurrencyCheckboxLabel: 'ডুয়েল কারেন্সি কার্ড (International / USD ও BDT সক্রিয়)',
    dualCurrencyRequiredErr: 'অনুগ্রহ করে ডুয়েল কারেন্সি কার্ড অপশনটি টিক দিন',
    invalidCardNumberErr: 'সঠিক ১৩–১৯ সংখ্যার কার্ড নম্বর দিন',
    invalidExpiryErr: 'সঠিক মেয়াদ (MM/YY) দিন',
    invalidCvcErr: 'সঠিক ৩ বা ৪ সংখ্যার CVV / CVC দিন',
    applyCardSubscriptionBtn: 'সাবস্ক্রিপশনের আবেদন করুন',
    cardApplicationSuccessMsg:
      'কার্ডের তথ্যসহ আপনার VIP সাবস্ক্রিপশন আবেদন সফলভাবে জমা হয়েছে! দ্রুত যাচাই করে VIP সক্রিয় করা হবে।',
    cardHelpText:
      'যেকোনো ব্যাংক বা ভার্চুয়াল ডুয়েল কারেন্সি Visa, Mastercard বা Amex কার্ড দিয়ে BDT বা USD-তে আবেদন করতে পারবেন।',
    openCardFormBtn: 'কার্ডের তথ্য দিন',
    subCongratsBadge: 'VIP আবেদন সম্পন্ন',
    subCongratsTitle: 'অভিনন্দন! আপনার সাবস্ক্রিপশন আবেদন সফলভাবে জমা হয়েছে।',
    subCongratsDesc:
      'আপনার আবেদনটি বর্তমানে যাচাইয়ের অপেক্ষায় রয়েছে। Support Team আপনার পেমেন্ট তথ্য যাচাই সম্পন্ন করলেই আপনার অ্যাকাউন্টে VIP Pro সক্রিয় হয়ে যাবে। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন।',
    goToProfileCodeBtn: 'প্রোফাইলে স্ট্যাটাস দেখুন',
    stayHereBtn: 'ঠিক আছে',
  },
  HI: {
    networkErr: 'सर्वर से कनेक्शन विफल रहा, कृपया पुनः प्रयास करें।',
    loginTitle: 'लॉगिन करें',
    registerTitle: 'नया अकाउंट बनाएं',
    loginSub: 'अपने सुरक्षित अकाउंट में साइन इन करें',
    registerSub: 'आपकी जानकारी सुरक्षित रूप से सहेजी जाएगी',
    fullNameLabel: 'पूरा नाम',
    fullNamePlaceholder: 'अपना नाम लिखें',
    phoneLabel: 'मोबाइल नंबर',
    phonePlaceholder: '+91... मोबाइल नंबर दर्ज करें',
    emailOptionalLabel: 'ईमेल पता (वैकल्पिक)',
    passwordLabel: 'पासवर्ड',
    confirmPasswordLabel: 'पासवर्ड की पुष्टि करें',
    identifierLabel: 'मोबाइल नंबर या ईमेल',
    identifierPlaceholder: 'Phone or name@example.com',
    pleaseWait: 'कृपया प्रतीक्षा करें...',
    loginSubmit: 'लॉगिन करें',
    registerSubmit: 'रजिस्टर करें',
    noAccountLink: 'अकाउंट नहीं है? नया अकाउंट बनाएं',
    hasAccountLink: 'पहले से अकाउंट है? लॉगिन करें',
    passwordMismatch: 'पासवर्ड और कन्फर्म पासवर्ड मेल नहीं खाते',
    registerFailed: 'रजिस्ट्रेशन विफल रहा',
    loginFailed: 'लॉगिन विफल रहा',
    vipHeaderSub: 'अनलिमिटेड कैंपेन और सुपरफास्ट डिलीवरी सक्रिय करें',
    campaignReadyTitle: 'चयनित कैंपेन तैयार है!',
    campaignReadySub: 'इस कैंपेन को लॉन्च करने के लिए नीचे VIP सब्सक्रिप्शन सक्रिय करें।',
    okBtn: 'ठीक है',
    selectPlanTitle: 'अपना प्लान चुनें',
    unlimitedCampaignBadge: 'अनलिमिटेड कैंपेन',
    bestOfferBadge: '⚡ Best Offer',
    plan1yTitle: '1 Year VIP Pro Plan',
    plan1yValidity: '12 Months Validity',
    plan1yPeriod: '/ 1Y',
    plan1yPerk1: 'Unlimited Campaigns',
    plan1yPerk2: 'Superfast Delivery',
    plan2yTitle: '2 Years Ultra VIP Pro',
    plan2yValidity: '24 Months Validity',
    plan2yPeriod: '/ 2Y',
    plan2yPerk1: '24 Months Full Membership',
    plan2yPerk2: 'Best Value & VIP Support',
    plan3mBadge: '👑 VIP PRO',
    plan3mTitle: '3 Months VIP Pro Plan',
    plan3mValidity: '3 Months Validity',
    plan3mPeriod: '/ 3M',
    plan3mPerk1: 'Unlimited Campaigns',
    plan3mPerk2: 'Superfast Delivery',
    plan3mLockNotice: 'नया अकाउंट बनाने के 24 घंटे बाद यह 3 महीने का प्लान अनलॉक होगा',
    plan3mLoginToUnlock: 'अनलॉक चेक करने के लिए लॉगिन करें (24h नियम)',
    plan3mUnlockedTag: '3M Unlocked',
    plan3mLockedTag: '24h Locked',
    plan3mRemainingPrefix: 'शेष:',
    swipePlansHint: 'Swipe right • 3M VIP',
    paymentGatewayTitlePrefix: 'Payment Gateway •',
    amountLabel: 'Amount:',
    accountNumberLabel: 'PAYMENT ACCOUNT / NUMBER',
    cardBillingLabel: 'DUAL CURRENCY MERCHANT ID',
    dualCurrencyTag: 'DUAL CURRENCY',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    step3Title: 'Payment Verification',
    trxIdLabel: 'Transaction ID (TrxID)',
    trxIdPlaceholder: 'e.g. 9K8L7M6N5P',
    senderPhoneLabel: 'Sender Number / Account',
    senderPhonePlaceholder: '+91... / UPI ID',
    senderCardLabel: 'Card Last 4 Digits / Billing Phone',
    senderCardPlaceholder: 'e.g. **** 4821 or +91...',
    uploadScreenshotText: 'Upload Payment Screenshot (Optional)',
    screenshotAttachedText: 'Screenshot attached (tap to change)',
    submittingPaymentBtn: 'Submitting...',
    submitPaymentBtn: 'Submit Payment Verification',
    loginToCompleteBtn: 'Login / Register to Complete',
    invalidImageType: 'कृपया केवल PNG या JPG इमेज अपलोड करें',
    imageTooLarge: 'इमेज का आकार 3.5 MB से कम होना चाहिए',
    paymentFailed: 'पेमेंट सबमिट विफल रहा',
    paymentSuccess: 'आपका पेमेंट सफलतापूर्वक जमा हो गया है! सत्यापन के बाद VIP सक्रिय हो जाएगा।',
    fbCampaignTitle: 'Facebook Promotion Campaign',
    ttCampaignTitle: 'TikTok Promotion Campaign',
    newCampaignTitle: 'नया कैंपेन बनाएं',
    resultNoteTitle: 'रिज़ल्ट नोट:',
    resultNoteBody:
      'आपके वीडियो की क्वालिटी, एंगेजमेंट और कैटेगरी के आधार पर लाइक्स, व्यूज़ और कमेंट्स की संख्या थोड़ी कम या ज़्यादा हो सकती है।',
    campaignStartFailed: 'कैंपेन शुरू नहीं हो सका',
    newTicketTitle: 'New Support Ticket',
    ticketFailed: 'टिकट बनाया नहीं जा सका',
    editProfileTitle: 'प्रोफ़ाइल सेटिंग्स एडिट करें',
    updateFailed: 'प्रोफ़ाइल अपडेट विफल रहा',
    adminPassLabel: 'Enter Admin Password',
    verifyingBtn: 'Verifying...',
    enterAdminBtn: 'Enter Admin Panel',
    invalidPassErr: 'Incorrect password',
    enterUsernameErr: 'कृपया TikTok यूज़रनेम दर्ज करें',
    lookupNotFoundErr: 'TikTok अकाउंट नहीं मिला',
    selectVideoErr: 'कृपया एक वीडियो चुनें',
    submitCampaignErr: 'कैंपेन सबमिट नहीं हो सका',
    selectedPrefix: 'चयनित:',
    tapVideoHint: 'ऊपर से कोई भी एक वीडियो चुनें',
    hideLinkBox: 'लिंक बॉक्स छिपाएं',
    useLinkInstead: 'सीधे लिंक पेस्ट करें?',
    privateAccountMsg:
      'यह TikTok अकाउंट Private है। वीडियो देखने के लिए अकाउंट को Public करें।',
    noPublicVideosMsg:
      'इस TikTok अकाउंट पर अभी 0 पब्लिक वीडियो दिखाई दे रहे हैं। यदि वीडियो उपलब्ध हैं तो वे यहां दिखेंगे, या सीधे वीडियो लिंक पेस्ट करें:',
    notificationsTitle: 'Notifications',
    notificationsSub: 'ViralBoost Pro Updates & Offers',
    markAllReadBtn: 'Mark all read',
    emptyNotificationsTitle: 'No notifications yet',
    emptyNotificationsSub: 'There are currently no new alerts.',
    autoDeletePrefix: 'Auto-deletes in',
    cardDetailsStepTitle: 'Enter Dual Currency Card Details',
    cardholderLabel: 'Cardholder Name',
    cardholderPlaceholder: 'Full name on card',
    cardNumberLabel: 'Card Number',
    cardExpiryLabel: 'Expiry (MM/YY)',
    cardCvcLabel: 'CVC / CVV',
    payNowCardBtn: 'Pay Securely with Card',
    cardProcessingBtn: 'Processing Card...',
    cardSuccessMsg: 'Card payment succeeded! Your VIP Pro is now active.',
    cardNotConfiguredTitle: 'Live Card Gateway Setup Required',
    cardNotConfiguredDesc:
      'Add STRIPE_SECRET_KEY and VITE_STRIPE_PUBLISHABLE_KEY in Settings → Secrets to enable 100% real Dual Currency card payments.',
    cardSecuredByNote: 'Encrypted live card checkout · Instant VIP activation',
    cardholderRequiredErr: 'Please enter the cardholder name',
    cardSheetTitle: 'Add Credit Or Debit Card',
    cardSecurityNotice:
      'Dual Currency Card supported (BDT / USD). Only the last 4 digits are saved for display; card number and CVV are never stored.',
    dualCurrencyCheckboxLabel: 'Dual Currency Card (International / USD & BDT Enabled)',
    dualCurrencyRequiredErr: 'Please confirm Dual Currency Card is enabled',
    invalidCardNumberErr: 'Please enter a valid 13–19 digit card number',
    invalidExpiryErr: 'Please enter a valid expiry date (MM/YY)',
    invalidCvcErr: 'Please enter a valid 3 or 4 digit CVV / CVC',
    applyCardSubscriptionBtn: 'Apply for Subscription',
    cardApplicationSuccessMsg:
      'Your card subscription application has been submitted! VIP Pro will be activated shortly after verification.',
    cardHelpText:
      'Use any bank or virtual Dual Currency Visa, Mastercard, or Amex card with USD/BDT international payment enabled.',
    openCardFormBtn: 'Enter Card Details',
    subCongratsBadge: 'APPLICATION SUBMITTED',
    subCongratsTitle: 'Congratulations! Your subscription application has been submitted.',
    subCongratsDesc:
      'आपका आवेदन वर्तमान में सत्यापन की प्रतीक्षा में है। Support Team द्वारा आपकी पेमेंट जानकारी की जांच पूरी होते ही आपके अकाउंट में VIP Pro सक्रिय हो जाएगा। कृपया थोड़ा प्रतीक्षा करें।',
    goToProfileCodeBtn: 'प्रोफ़ाइल में स्टेटस देखें',
    stayHereBtn: 'OK',
  },
  MY: {
    networkErr: 'ဆာဗာနှင့် ချိတ်ဆက်မှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။',
    loginTitle: 'အကောင့်ဝင်ရန်',
    registerTitle: 'အကောင့်အသစ်ဖွင့်ရန်',
    loginSub: 'သင့်အကောင့်သို့ ဝင်ရောက်ပါ',
    registerSub: 'သင့်အချက်အလက်များကို လုံခြုံစွာ သိမ်းဆည်းပါမည်',
    fullNameLabel: 'အမည်အပြည့်အစုံ',
    fullNamePlaceholder: 'သင့်အမည် ထည့်ပါ',
    phoneLabel: 'ဖုန်းနံပါတ်',
    phonePlaceholder: '09... ဖုန်းနံပါတ် ထည့်ပါ',
    emailOptionalLabel: 'အီးမေးလ် (ရွေးချယ်နိုင်သည်)',
    passwordLabel: 'စကားဝှက် (Password)',
    confirmPasswordLabel: 'စကားဝှက် အတည်ပြုပါ',
    identifierLabel: 'ဖုန်းနံပါတ် သို့မဟုတ် အီးမေးလ်',
    identifierPlaceholder: 'Phone or name@example.com',
    pleaseWait: 'ခဏစောင့်ပါ...',
    loginSubmit: 'Login',
    registerSubmit: 'Register',
    noAccountLink: 'အကောင့်မရှိသေးပါသလား? အသစ်ဖွင့်ရန်',
    hasAccountLink: 'အကောင့်ရှိပြီးသားလား? Login ဝင်ရန်',
    passwordMismatch: 'စကားဝှက်နှစ်ခု မတူညီပါ',
    registerFailed: 'အကောင့်ဖွင့်ခြင်း မအောင်မြင်ပါ',
    loginFailed: 'အကောင့်ဝင်ခြင်း မအောင်မြင်ပါ',
    vipHeaderSub: 'အကန့်အသတ်မဲ့ Campaigns နှင့် Superfast Delivery ဖွင့်လှစ်ပါ',
    campaignReadyTitle: 'ရွေးချယ်ထားသော Campaign အဆင်သင့်ဖြစ်ပါပြီ!',
    campaignReadySub: 'Campaign စတင်ရန် အောက်မှ VIP Subscription ကို ဖွင့်ပါ။',
    okBtn: 'OK',
    selectPlanTitle: 'VIP Plan ရွေးချယ်ပါ',
    unlimitedCampaignBadge: 'Unlimited Campaigns',
    bestOfferBadge: '⚡ Best Offer',
    plan1yTitle: '1 Year VIP Pro Plan',
    plan1yValidity: '12 Months Validity',
    plan1yPeriod: '/ 1Y',
    plan1yPerk1: 'Unlimited Campaigns',
    plan1yPerk2: 'Superfast Delivery',
    plan2yTitle: '2 Years Ultra VIP Pro',
    plan2yValidity: '24 Months Validity',
    plan2yPeriod: '/ 2Y',
    plan2yPerk1: '24 Months Full Membership',
    plan2yPerk2: 'Best Value & VIP Support',
    plan3mBadge: '👑 VIP PRO',
    plan3mTitle: '3 Months VIP Pro Plan',
    plan3mValidity: '3 Months Validity',
    plan3mPeriod: '/ 3M',
    plan3mPerk1: 'Unlimited Campaigns',
    plan3mPerk2: 'Superfast Delivery',
    plan3mLockNotice: 'အကောင့်အသစ်ဖွင့်ပြီး ၂၄ နာရီကြာမှ ဤ ၃ လ Plan ကို ဝယ်ယူနိုင်ပါမည်',
    plan3mLoginToUnlock: '၂၄ နာရီပြည့်မပြည့် စစ်ဆေးရန် Login ဝင်ပါ',
    plan3mUnlockedTag: '3M Unlocked',
    plan3mLockedTag: '24h Locked',
    plan3mRemainingPrefix: 'ကျန်ရှိချိန်:',
    swipePlansHint: 'Swipe right • 3M VIP',
    paymentGatewayTitlePrefix: 'Payment Gateway •',
    amountLabel: 'Amount:',
    accountNumberLabel: 'PAYMENT ACCOUNT / NUMBER',
    cardBillingLabel: 'DUAL CURRENCY MERCHANT ID',
    dualCurrencyTag: 'DUAL CURRENCY',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    step3Title: 'Payment Verification',
    trxIdLabel: 'Transaction ID (TrxID)',
    trxIdPlaceholder: 'e.g. 9K8L7M6N5P',
    senderPhoneLabel: 'Sender Number / Account',
    senderPhonePlaceholder: '09XXXXXXXX / Account',
    senderCardLabel: 'Card Last 4 Digits / Billing Phone',
    senderCardPlaceholder: 'e.g. **** 4821 or 09XXXXXXXX',
    uploadScreenshotText: 'Upload Payment Screenshot (Optional)',
    screenshotAttachedText: 'Screenshot attached (tap to change)',
    submittingPaymentBtn: 'Submitting...',
    submitPaymentBtn: 'Submit Payment Verification',
    loginToCompleteBtn: 'Login / Register to Complete',
    invalidImageType: 'PNG သို့မဟုတ် JPG ပုံသာ တင်ပါ',
    imageTooLarge: 'ပုံအရွယ်အစား 3.5 MB အောက် ဖြစ်ရပါမည်',
    paymentFailed: 'ငွေပေးချေမှု တင်သွင်းခြင်း မအောင်မြင်ပါ',
    paymentSuccess: 'ငွေပေးချေမှု တင်သွင်းပြီးပါပြီ! စစ်ဆေးပြီး VIP ကို အမြန်ဖွင့်ပေးပါမည်။',
    fbCampaignTitle: 'Facebook Promotion Campaign',
    ttCampaignTitle: 'TikTok Promotion Campaign',
    newCampaignTitle: 'Create New Campaign',
    resultNoteTitle: 'Performance Note:',
    resultNoteBody:
      'ဗီဒီယိုအရည်အသွေး၊ Engagement နှင့် Content အမျိုးအစားပေါ်မူတည်၍ Views, Likes နှင့် Comments အရေအတွက် အနည်းငယ် ကွာခြားနိုင်ပါသည်။',
    campaignStartFailed: 'Campaign စတင်၍ မရပါ',
    newTicketTitle: 'New Support Ticket',
    ticketFailed: 'Support Ticket ဖွင့်၍ မရပါ',
    editProfileTitle: 'Edit Profile Settings',
    updateFailed: 'Profile ပြင်ဆင်၍ မရပါ',
    adminPassLabel: 'Enter Admin Password',
    verifyingBtn: 'Verifying...',
    enterAdminBtn: 'Enter Admin Panel',
    invalidPassErr: 'Incorrect password',
    enterUsernameErr: 'TikTok Username ထည့်သွင်းပါ',
    lookupNotFoundErr: 'TikTok အကောင့် ရှာမတွေ့ပါ',
    selectVideoErr: 'ကျေးဇူးပြု၍ ဗီဒီယိုတစ်ခု ရွေးချယ်ပါ',
    submitCampaignErr: 'Campaign တင်သွင်း၍ မရပါ',
    selectedPrefix: 'Selected:',
    tapVideoHint: 'အပေါ်မှ ဗီဒီယိုတစ်ခုကို ရွေးချယ်ပါ',
    hideLinkBox: 'Link Box ဖျောက်ရန်',
    useLinkInstead: 'Link တိုက်ရိုက်ထည့်မလား?',
    privateAccountMsg:
      'ဤ TikTok အကောင့်သည် Private ဖြစ်နေပါသည်။ ဗီဒီယိုများကြည့်ရန် Public ပြောင်းပါ။',
    noPublicVideosMsg:
      'ဤ TikTok အကောင့်တွင် Public ဗီဒီယို 0 ခုသာ တွေ့ရှိရပါသည်။ သို့မဟုတ် အောက်တွင် ဗီဒီယို Link တိုက်ရိုက်ထည့်ပါ:',
    notificationsTitle: 'Notifications',
    notificationsSub: 'ViralBoost Pro Updates & Offers',
    markAllReadBtn: 'အားလုံးဖတ်ပြီး',
    emptyNotificationsTitle: 'No notifications yet',
    emptyNotificationsSub: 'လက်ရှိတွင် အကြောင်းကြားချက်အသစ် မရှိသေးပါ။',
    autoDeletePrefix: 'Auto-deletes in',
    cardDetailsStepTitle: 'Dual Currency Card အချက်အလက်ထည့်ပါ',
    cardholderLabel: 'Cardholder Name',
    cardholderPlaceholder: 'Name on card',
    cardNumberLabel: 'Card Number',
    cardExpiryLabel: 'Expiry (MM/YY)',
    cardCvcLabel: 'CVC / CVV',
    payNowCardBtn: 'Pay Securely with Card',
    cardProcessingBtn: 'Processing Card...',
    cardSuccessMsg: 'Card payment succeeded! Your VIP Pro is now active.',
    cardNotConfiguredTitle: 'Live Card Gateway Setup Required',
    cardNotConfiguredDesc:
      'Add STRIPE_SECRET_KEY and VITE_STRIPE_PUBLISHABLE_KEY in Settings → Secrets to process real card payments.',
    cardSecuredByNote: 'Encrypted live card checkout · Instant VIP activation',
    cardholderRequiredErr: 'Please enter cardholder name',
    cardSheetTitle: 'Add Credit Or Debit Card',
    cardSecurityNotice:
      'Dual Currency Card supported (BDT / USD). Only the last 4 digits are saved for display; card number and CVV are never stored.',
    dualCurrencyCheckboxLabel: 'Dual Currency Card (International / USD & BDT Enabled)',
    dualCurrencyRequiredErr: 'Please confirm Dual Currency Card is enabled',
    invalidCardNumberErr: 'Please enter a valid 13–19 digit card number',
    invalidExpiryErr: 'Please enter a valid expiry date (MM/YY)',
    invalidCvcErr: 'Please enter a valid 3 or 4 digit CVV / CVC',
    applyCardSubscriptionBtn: 'Apply for Subscription',
    cardApplicationSuccessMsg:
      'Your card subscription application has been submitted! VIP Pro will be activated shortly after verification.',
    cardHelpText:
      'Use any bank or virtual Dual Currency Visa, Mastercard, or Amex card with USD/BDT international payment enabled.',
    openCardFormBtn: 'Enter Card Details',
    subCongratsBadge: 'APPLICATION SUBMITTED',
    subCongratsTitle: 'Congratulations! Your subscription application has been submitted.',
    subCongratsDesc:
      'သင့်လျှောက်လွှာကို လက်ရှိတွင် စစ်ဆေးရန် စောင့်ဆိုင်းနေပါသည်။ Support Team မှ သင့်ငွေပေးချေမှုအချက်အလက်ကို စစ်ဆေးပြီးသည်နှင့် သင့်အကောင့်တွင် VIP Pro အလိုအလျောက် ပွင့်သွားပါမည်။ ကျေးဇူးပြု၍ ခဏစောင့်ဆိုင်းပေးပါ။',
    goToProfileCodeBtn: 'ပရိုဖိုင်တွင် အခြေအနေကြည့်မည်',
    stayHereBtn: 'OK',
  },
  EN: {
    networkErr: 'Failed to connect to server. Please try again.',
    loginTitle: 'Sign In',
    registerTitle: 'Create New Account',
    loginSub: 'Access your ViralBoost Pro account',
    registerSub: 'Your profile & campaigns stay securely saved',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'Enter your full name',
    phoneLabel: 'Phone Number',
    phonePlaceholder: 'Enter your phone number',
    emailOptionalLabel: 'Email Address (Optional)',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm Password',
    identifierLabel: 'Phone Number or Email',
    identifierPlaceholder: 'Phone or name@example.com',
    pleaseWait: 'Please wait...',
    loginSubmit: 'Sign In',
    registerSubmit: 'Create Account',
    noAccountLink: "Don't have an account? Register now",
    hasAccountLink: 'Already have an account? Sign in',
    passwordMismatch: 'Password and confirmation do not match',
    registerFailed: 'Registration failed',
    loginFailed: 'Sign in failed',
    vipHeaderSub: 'Unlock unlimited campaigns & superfast algorithmic delivery',
    campaignReadyTitle: 'Selected Campaign Ready!',
    campaignReadySub: 'Activate your VIP subscription below to launch this campaign.',
    okBtn: 'Got it',
    selectPlanTitle: 'Select Your Plan',
    unlimitedCampaignBadge: 'Unlimited Campaigns',
    bestOfferBadge: '⚡ Best Offer',
    plan1yTitle: '1 Year VIP Pro Plan',
    plan1yValidity: '12 Months Validity',
    plan1yPeriod: '/ 1Y',
    plan1yPerk1: 'Unlimited Campaigns',
    plan1yPerk2: 'Superfast Delivery',
    plan2yTitle: '2 Years Ultra VIP Pro',
    plan2yValidity: '24 Months Validity',
    plan2yPeriod: '/ 2Y',
    plan2yPerk1: '24 Months Full Membership',
    plan2yPerk2: 'Best Value & VIP Support',
    plan3mBadge: '👑 VIP PRO',
    plan3mTitle: '3 Months VIP Pro Plan',
    plan3mValidity: '3 Months Validity',
    plan3mPeriod: '/ 3M',
    plan3mPerk1: 'Unlimited Campaigns',
    plan3mPerk2: 'Superfast Delivery',
    plan3mLockNotice: 'Unlocks 24 hours after creating a new account',
    plan3mLoginToUnlock: 'Sign in to unlock after 24h account age',
    plan3mUnlockedTag: '3M Unlocked',
    plan3mLockedTag: '24h Locked',
    plan3mRemainingPrefix: 'Unlocks in:',
    swipePlansHint: 'Swipe right • 3M VIP',
    paymentGatewayTitlePrefix: 'Payment Gateway •',
    amountLabel: 'Amount:',
    accountNumberLabel: 'PAYMENT ACCOUNT / NUMBER',
    cardBillingLabel: 'DUAL CURRENCY MERCHANT ID',
    dualCurrencyTag: 'DUAL CURRENCY',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    step3Title: 'Payment Verification',
    trxIdLabel: 'Transaction ID (TrxID)',
    trxIdPlaceholder: 'e.g. 9K8L7M6N5P',
    senderPhoneLabel: 'Sender Number / Account',
    senderPhonePlaceholder: 'Phone or Account ID',
    senderCardLabel: 'Card Last 4 Digits / Billing Phone',
    senderCardPlaceholder: 'e.g. **** 4821 or Billing Phone',
    uploadScreenshotText: 'Upload Payment Screenshot (Optional)',
    screenshotAttachedText: 'Screenshot attached (tap to change)',
    submittingPaymentBtn: 'Submitting...',
    submitPaymentBtn: 'Submit Payment Verification',
    loginToCompleteBtn: 'Login / Register to Complete',
    invalidImageType: 'Please upload a PNG or JPG image only',
    imageTooLarge: 'Image size must be under 3.5 MB',
    paymentFailed: 'Payment submission failed',
    paymentSuccess: 'Payment submitted successfully! Your VIP pass will be activated after verification.',
    fbCampaignTitle: 'Facebook Promotion Campaign',
    ttCampaignTitle: 'TikTok Promotion Campaign',
    newCampaignTitle: 'Create New Campaign',
    resultNoteTitle: 'Performance Note:',
    resultNoteBody:
      'Actual views, likes, and comments may vary slightly depending on your video content quality, engagement, and category.',
    campaignStartFailed: 'Failed to launch campaign',
    newTicketTitle: 'New Support Ticket',
    ticketFailed: 'Failed to create ticket',
    editProfileTitle: 'Edit Profile Settings',
    updateFailed: 'Failed to update profile',
    adminPassLabel: 'Enter Admin Password',
    verifyingBtn: 'Verifying...',
    enterAdminBtn: 'Enter Admin Panel',
    invalidPassErr: 'Incorrect password',
    enterUsernameErr: 'Please enter a TikTok username',
    lookupNotFoundErr: 'TikTok account not found',
    selectVideoErr: 'Please select a video first',
    submitCampaignErr: 'Failed to submit campaign',
    selectedPrefix: 'Selected:',
    tapVideoHint: 'Tap any video above to select it',
    hideLinkBox: 'Hide link box',
    useLinkInstead: 'Paste video link?',
    privateAccountMsg:
      'This TikTok account is set to Private. Switch it to Public to load videos.',
    noPublicVideosMsg:
      'TikTok currently reports 0 public videos on this account (videos may be Private/Friends-only). Paste a direct video link below instead:',
    notificationsTitle: 'Notifications',
    notificationsSub: 'ViralBoost Pro Updates & Offers',
    markAllReadBtn: 'Mark all read',
    emptyNotificationsTitle: 'No notifications yet',
    emptyNotificationsSub: 'You are all caught up—no alerts right now.',
    autoDeletePrefix: 'Auto-deletes in',
    cardDetailsStepTitle: 'Enter Dual Currency Card Details',
    cardholderLabel: 'Cardholder Name',
    cardholderPlaceholder: 'Full name on card',
    cardNumberLabel: 'Card Number',
    cardExpiryLabel: 'Expiry (MM/YY)',
    cardCvcLabel: 'CVC / CVV',
    payNowCardBtn: 'Pay Securely with Card',
    cardProcessingBtn: 'Processing Card...',
    cardSuccessMsg: 'Card payment succeeded! Your VIP Pro is now active.',
    cardNotConfiguredTitle: 'Live Card Gateway Setup Required',
    cardNotConfiguredDesc:
      'Add STRIPE_SECRET_KEY and VITE_STRIPE_PUBLISHABLE_KEY in Settings → Secrets to enable 100% real Dual Currency card payments.',
    cardSecuredByNote: 'Encrypted live card checkout · Instant VIP activation',
    cardholderRequiredErr: 'Please enter the cardholder name',
    cardSheetTitle: 'Add Credit Or Debit Card',
    cardSecurityNotice:
      'Dual Currency Card supported (BDT / USD). Only the last 4 digits are saved for display; card number and CVV are never stored.',
    dualCurrencyCheckboxLabel: 'Dual Currency Card (International / USD & BDT Enabled)',
    dualCurrencyRequiredErr: 'Please confirm Dual Currency Card is enabled',
    invalidCardNumberErr: 'Please enter a valid 13–19 digit card number',
    invalidExpiryErr: 'Please enter a valid expiry date (MM/YY)',
    invalidCvcErr: 'Please enter a valid 3 or 4 digit CVV / CVC',
    applyCardSubscriptionBtn: 'Apply for Subscription',
    cardApplicationSuccessMsg:
      'Your card subscription application has been submitted! VIP Pro will be activated shortly after verification.',
    cardHelpText:
      'Use any bank or virtual Dual Currency Visa, Mastercard, or Amex card with USD/BDT international payment enabled.',
    openCardFormBtn: 'Enter Card Details',
    subCongratsBadge: 'APPLICATION SUBMITTED',
    subCongratsTitle: 'Congratulations! Your subscription application has been submitted.',
    subCongratsDesc:
      'Your application is currently awaiting verification. As soon as our Support Team completes verifying your payment details, VIP Pro will be activated on your account. Please wait a moment.',
    goToProfileCodeBtn: 'View Status in Profile',
    stayHereBtn: 'Got it',
  },
  AR: {
    networkErr: 'تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
    loginTitle: 'تسجيل الدخول',
    registerTitle: 'إنشاء حساب جديد',
    loginSub: 'ادخل إلى حسابك في ViralBoost Pro',
    registerSub: 'يتم حفظ بياناتك وحملاتك بأمان',
    fullNameLabel: 'الاسم الكامل',
    fullNamePlaceholder: 'أدخل اسمك الكامل',
    phoneLabel: 'رقم الهاتف',
    phonePlaceholder: 'أدخل رقم الهاتف',
    emailOptionalLabel: 'البريد الإلكتروني (اختياري)',
    passwordLabel: 'كلمة المرور',
    confirmPasswordLabel: 'تأكيد كلمة المرور',
    identifierLabel: 'رقم الهاتف أو البريد الإلكتروني',
    identifierPlaceholder: 'Phone or name@example.com',
    pleaseWait: 'يرجى الانتظار...',
    loginSubmit: 'تسجيل الدخول',
    registerSubmit: 'إنشاء حساب',
    noAccountLink: 'ليس لديك حساب؟ أنشئ حسابًا جديدًا',
    hasAccountLink: 'لديك حساب بالفعل؟ تسجيل الدخول',
    passwordMismatch: 'كلمة المرور وتأكيدها غير متطابقتين',
    registerFailed: 'فشل إنشاء الحساب',
    loginFailed: 'فشل تسجيل الدخول',
    vipHeaderSub: 'افتح الحملات غير المحدودة والتوصيل فائق السرعة',
    campaignReadyTitle: 'الحملة المحددة جاهزة!',
    campaignReadySub: 'فعّل اشتراك VIP أدناه لإطلاق هذه الحملة فورًا.',
    okBtn: 'حسنًا',
    selectPlanTitle: 'اختر خطتك',
    unlimitedCampaignBadge: 'حملات غير محدودة',
    bestOfferBadge: '⚡ Best Offer',
    plan1yTitle: '1 Year VIP Pro Plan',
    plan1yValidity: 'صلاحية 12 شهرًا',
    plan1yPeriod: '/ 1Y',
    plan1yPerk1: 'حملات غير محدودة',
    plan1yPerk2: 'توصيل فائق السرعة',
    plan2yTitle: '2 Years Ultra VIP Pro',
    plan2yValidity: 'صلاحية 24 شهرًا',
    plan2yPeriod: '/ 2Y',
    plan2yPerk1: 'عضوية كاملة لمدة 24 شهرًا',
    plan2yPerk2: 'أفضل قيمة ودعم VIP',
    plan3mBadge: '👑 VIP PRO',
    plan3mTitle: '3 Months VIP Pro Plan',
    plan3mValidity: 'صلاحية 3 أشهر',
    plan3mPeriod: '/ 3M',
    plan3mPerk1: 'حملات غير محدودة',
    plan3mPerk2: 'توصيل فائق السرعة',
    plan3mLockNotice: 'تُفتح باقة 3 أشهر بعد مرور 24 ساعة من إنشاء الحساب الجديد',
    plan3mLoginToUnlock: 'سجل الدخول للتحقق من الفتح بعد 24 ساعة',
    plan3mUnlockedTag: 'متاح الآن',
    plan3mLockedTag: 'مقفل 24 ساعة',
    plan3mRemainingPrefix: 'المتبقي:',
    swipePlansHint: 'اسحب لليمين • 3M VIP',
    paymentGatewayTitlePrefix: 'Payment Gateway •',
    amountLabel: 'Amount:',
    accountNumberLabel: 'PAYMENT ACCOUNT / NUMBER',
    cardBillingLabel: 'DUAL CURRENCY MERCHANT ID',
    dualCurrencyTag: 'DUAL CURRENCY',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    step3Title: 'Payment Verification',
    trxIdLabel: 'Transaction ID (TrxID)',
    trxIdPlaceholder: 'e.g. 9K8L7M6N5P',
    senderPhoneLabel: 'Sender Number / Account',
    senderPhonePlaceholder: '05X-XXX-XXXX / Account',
    senderCardLabel: 'Card Last 4 Digits / Billing Phone',
    senderCardPlaceholder: 'e.g. **** 4821 or 05X-XXX-XXXX',
    uploadScreenshotText: 'Upload Payment Screenshot (Optional)',
    screenshotAttachedText: 'Screenshot attached (tap to change)',
    submittingPaymentBtn: 'Submitting...',
    submitPaymentBtn: 'Submit Payment Verification',
    loginToCompleteBtn: 'Login / Register to Complete',
    invalidImageType: 'يرجى رفع صورة بصيغة PNG أو JPG فقط',
    imageTooLarge: 'يجب أن يكون حجم الصورة أقل من 3.5 MB',
    paymentFailed: 'فشل إرسال بيانات الدفع',
    paymentSuccess: 'تم إرسال الدفع بنجاح! سيتم تفعيل VIP بعد المراجعة.',
    fbCampaignTitle: 'Facebook Promotion Campaign',
    ttCampaignTitle: 'TikTok Promotion Campaign',
    newCampaignTitle: 'إنشاء حملة جديدة',
    resultNoteTitle: 'ملاحظة النتائج:',
    resultNoteBody:
      'قد تختلف أعداد المشاهدات والإعجابات والتعليقات قليلًا حسب جودة المحتوى والتفاعل وفئة الفيديو.',
    campaignStartFailed: 'تعذر بدء الحملة',
    newTicketTitle: 'New Support Ticket',
    ticketFailed: 'تعذر إنشاء التذكرة',
    editProfileTitle: 'تعديل إعدادات الحساب',
    updateFailed: 'تعذر تحديث البيانات',
    adminPassLabel: 'Enter Admin Password',
    verifyingBtn: 'Verifying...',
    enterAdminBtn: 'Enter Admin Panel',
    invalidPassErr: 'Incorrect password',
    enterUsernameErr: 'يرجى إدخال اسم مستخدم TikTok',
    lookupNotFoundErr: 'لم يتم العثور على حساب TikTok',
    selectVideoErr: 'يرجى اختيار مقطع فيديو أولًا',
    submitCampaignErr: 'تعذر إرسال الحملة',
    selectedPrefix: 'المحدد:',
    tapVideoHint: 'اضغط على أي فيديو أعلاه لاختياره',
    hideLinkBox: 'إخفاء خانة الرابط',
    useLinkInstead: 'لصق رابط مباشر؟',
    privateAccountMsg:
      'حساب TikTok هذا خاص (Private). اجعله عامًا لعرض مقاطع الفيديو.',
    noPublicVideosMsg:
      'يعرض TikTok حاليًا 0 مقاطع فيديو عامة لهذا الحساب. يمكنك لصق رابط الفيديو مباشرة أدناه:',
    notificationsTitle: 'الإشعارات',
    notificationsSub: 'تحديثات وعروض ViralBoost Pro',
    markAllReadBtn: 'تحديد الكل كمقروء',
    emptyNotificationsTitle: 'لا توجد إشعارات حاليًا',
    emptyNotificationsSub: 'لا توجد تنبيهات جديدة في الوقت الحالي.',
    autoDeletePrefix: 'حذف تلقائي خلال',
    cardDetailsStepTitle: 'أدخل بيانات البطاقة مزدوجة العملة',
    cardholderLabel: 'اسم حامل البطاقة',
    cardholderPlaceholder: 'الاسم الكامل على البطاقة',
    cardNumberLabel: 'رقم البطاقة',
    cardExpiryLabel: 'تاريخ الانتهاء (MM/YY)',
    cardCvcLabel: 'رمز CVC / CVV',
    payNowCardBtn: 'ادفع الآن بالبطاقة',
    cardProcessingBtn: 'جارٍ معالجة الدفع...',
    cardSuccessMsg: 'تم الدفع بالبطاقة بنجاح! حساب VIP Pro الخاص بك مفعل الآن.',
    cardNotConfiguredTitle: 'يتطلب إعداد بوابة الدفع المباشر',
    cardNotConfiguredDesc:
      'أضف STRIPE_SECRET_KEY و VITE_STRIPE_PUBLISHABLE_KEY في Settings → Secrets لتفعيل الدفع الحقيقي بالبطاقة.',
    cardSecuredByNote: 'دفع مشفر ومباشر بالبطاقة · تفعيل فوري لـ VIP',
    cardholderRequiredErr: 'يرجى إدخال اسم حامل البطاقة',
    cardSheetTitle: 'إضافة بطاقة ائتمان أو خصم',
    cardSecurityNotice:
      'البطاقات مزدوجة العملة مدعومة (BDT / USD). يتم حفظ آخر 4 أرقام للعرض فقط؛ ولا يتم تخزين رقم البطاقة أو CVV أبدًا.',
    dualCurrencyCheckboxLabel: 'بطاقة مزدوجة العملة (مفعلة دوليًا / USD و BDT)',
    dualCurrencyRequiredErr: 'يرجى تأكيد تفعيل البطاقة مزدوجة العملة',
    invalidCardNumberErr: 'يرجى إدخال رقم بطاقة صحيح من 13 إلى 19 رقمًا',
    invalidExpiryErr: 'يرجى إدخال تاريخ انتهاء صحيح (MM/YY)',
    invalidCvcErr: 'يرجى إدخال رمز CVV / CVC صحيح من 3 أو 4 أرقام',
    applyCardSubscriptionBtn: 'تقديم طلب الاشتراك',
    cardApplicationSuccessMsg:
      'تم إرسال طلب اشتراك البطاقة بنجاح! سيتم تفعيل VIP Pro بعد المراجعة.',
    cardHelpText:
      'يمكنك التقديم باستخدام أي بطاقة Visa أو Mastercard أو Amex مزدوجة العملة مفعلة للدفع الدولي.',
    openCardFormBtn: 'إدخال بيانات البطاقة',
    subCongratsBadge: 'تم إرسال الطلب',
    subCongratsTitle: 'تهانينا! تم إرسال طلب الاشتراك بنجاح.',
    subCongratsDesc:
      'طلبك حاليًا قيد انتظار التحقق. بمجرد أن ينتهي فريق Support Team من التحقق من بيانات الدفع الخاصة بك، سيتم تفعيل VIP Pro في حسابك. يرجى الانتظار قليلاً.',
    goToProfileCodeBtn: 'عرض الحالة في الحساب',
    stayHereBtn: 'حسنًا',
  },
  MS: {
    networkErr: 'Sambungan ke pelayan gagal. Sila cuba lagi.',
    loginTitle: 'Log Masuk',
    registerTitle: 'Cipta Akaun Baru',
    loginSub: 'Akses akaun ViralBoost Pro anda',
    registerSub: 'Maklumat dan kempen anda disimpan dengan selamat',
    fullNameLabel: 'Nama Penuh',
    fullNamePlaceholder: 'Masukkan nama penuh anda',
    phoneLabel: 'Nombor Telefon',
    phonePlaceholder: 'Masukkan nombor telefon',
    emailOptionalLabel: 'Alamat E-mel (Pilihan)',
    passwordLabel: 'Kata Laluan',
    confirmPasswordLabel: 'Sahkan Kata Laluan',
    identifierLabel: 'Nombor Telefon atau E-mel',
    identifierPlaceholder: 'Phone or name@example.com',
    pleaseWait: 'Sila tunggu...',
    loginSubmit: 'Log Masuk',
    registerSubmit: 'Daftar Akaun',
    noAccountLink: 'Tiada akaun? Daftar akaun baru',
    hasAccountLink: 'Sudah ada akaun? Log masuk',
    passwordMismatch: 'Kata laluan dan pengesahan tidak sepadan',
    registerFailed: 'Pendaftaran gagal',
    loginFailed: 'Log masuk gagal',
    vipHeaderSub: 'Aktifkan kempen tanpa had & penghantaran pantas',
    campaignReadyTitle: 'Kempen Dipilih Sedia!',
    campaignReadySub: 'Aktifkan langganan VIP di bawah untuk melancarkan kempen ini.',
    okBtn: 'Faham',
    selectPlanTitle: 'Pilih Pelan Anda',
    unlimitedCampaignBadge: 'Kempen Tanpa Had',
    bestOfferBadge: '⚡ Best Offer',
    plan1yTitle: '1 Year VIP Pro Plan',
    plan1yValidity: 'Sah 12 Bulan',
    plan1yPeriod: '/ 1Y',
    plan1yPerk1: 'Kempen Tanpa Had',
    plan1yPerk2: 'Penghantaran Pantas',
    plan2yTitle: '2 Years Ultra VIP Pro',
    plan2yValidity: 'Sah 24 Bulan',
    plan2yPeriod: '/ 2Y',
    plan2yPerk1: 'Keahlian Penuh 24 Bulan',
    plan2yPerk2: 'Nilai Terbaik & Sokongan VIP',
    plan3mBadge: '👑 VIP PRO',
    plan3mTitle: '3 Months VIP Pro Plan',
    plan3mValidity: 'Sah 3 Bulan',
    plan3mPeriod: '/ 3M',
    plan3mPerk1: 'Kempen Tanpa Had',
    plan3mPerk2: 'Penghantaran Pantas',
    plan3mLockNotice: 'Pelan 3 bulan dibuka selepas 24 jam akaun baharu didaftarkan',
    plan3mLoginToUnlock: 'Log masuk untuk buka selepas 24 jam akaun',
    plan3mUnlockedTag: '3M Dibuka',
    plan3mLockedTag: 'Dikunci 24j',
    plan3mRemainingPrefix: 'Baki:',
    swipePlansHint: 'Leret kanan • 3M VIP',
    paymentGatewayTitlePrefix: 'Payment Gateway •',
    amountLabel: 'Amount:',
    accountNumberLabel: 'PAYMENT ACCOUNT / NUMBER',
    cardBillingLabel: 'DUAL CURRENCY MERCHANT ID',
    dualCurrencyTag: 'DUAL CURRENCY',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    step3Title: 'Payment Verification',
    trxIdLabel: 'Transaction ID (TrxID)',
    trxIdPlaceholder: 'e.g. 9K8L7M6N5P',
    senderPhoneLabel: 'Sender Number / Account',
    senderPhonePlaceholder: '01X-XXX-XXXX / Account',
    senderCardLabel: 'Card Last 4 Digits / Billing Phone',
    senderCardPlaceholder: 'e.g. **** 4821 or 01X-XXX-XXXX',
    uploadScreenshotText: 'Upload Payment Screenshot (Optional)',
    screenshotAttachedText: 'Screenshot attached (tap to change)',
    submittingPaymentBtn: 'Submitting...',
    submitPaymentBtn: 'Submit Payment Verification',
    loginToCompleteBtn: 'Login / Register to Complete',
    invalidImageType: 'Sila muat naik imej PNG atau JPG sahaja',
    imageTooLarge: 'Saiz imej mestilah di bawah 3.5 MB',
    paymentFailed: 'Penghantaran bayaran gagal',
    paymentSuccess: 'Maklumat bayaran berjaya dihantar! VIP akan diaktifkan selepas semakan.',
    fbCampaignTitle: 'Facebook Promotion Campaign',
    ttCampaignTitle: 'TikTok Promotion Campaign',
    newCampaignTitle: 'Cipta Kempen Baru',
    resultNoteTitle: 'Nota Keputusan:',
    resultNoteBody:
      'Jumlah tontonan, suka dan komen mungkin berbeza sedikit bergantung kepada kualiti kandungan, interaksi dan kategori video anda.',
    campaignStartFailed: 'Gagal memulakan kempen',
    newTicketTitle: 'New Support Ticket',
    ticketFailed: 'Gagal mencipta tiket',
    editProfileTitle: 'Edit Tetapan Profil',
    updateFailed: 'Gagal mengemas kini profil',
    adminPassLabel: 'Enter Admin Password',
    verifyingBtn: 'Verifying...',
    enterAdminBtn: 'Enter Admin Panel',
    invalidPassErr: 'Incorrect password',
    enterUsernameErr: 'Sila masukkan nama pengguna TikTok',
    lookupNotFoundErr: 'Akaun TikTok tidak ditemui',
    selectVideoErr: 'Sila pilih satu video dahulu',
    submitCampaignErr: 'Gagal menghantar kempen',
    selectedPrefix: 'Dipilih:',
    tapVideoHint: 'Ketik mana-mana video di atas untuk memilih',
    hideLinkBox: 'Sembunyikan kotak pautan',
    useLinkInstead: 'Tampal pautan video?',
    privateAccountMsg:
      'Akaun TikTok ini ditetapkan kepada Private. Tukar ke Public untuk melihat video.',
    noPublicVideosMsg:
      'TikTok melaporkan 0 video awam pada akaun ini buat masa ini. Tampal pautan video terus di bawah:',
    notificationsTitle: 'Notifikasi',
    notificationsSub: 'Kemas kini & Tawaran ViralBoost Pro',
    markAllReadBtn: 'Tanda semua dibaca',
    emptyNotificationsTitle: 'Tiada notifikasi lagi',
    emptyNotificationsSub: 'Tiada makluman baharu buat masa ini.',
    autoDeletePrefix: 'Padam auto dalam',
    cardDetailsStepTitle: 'Masukkan Maklumat Kad Dwi-Mata Wang',
    cardholderLabel: 'Nama Pemegang Kad',
    cardholderPlaceholder: 'Nama penuh pada kad',
    cardNumberLabel: 'Nombor Kad',
    cardExpiryLabel: 'Tarikh Luput (MM/YY)',
    cardCvcLabel: 'CVC / CVV',
    payNowCardBtn: 'Bayar Selamat dengan Kad',
    cardProcessingBtn: 'Memproses Kad...',
    cardSuccessMsg: 'Bayaran kad berjaya! VIP Pro anda kini aktif serta-merta.',
    cardNotConfiguredTitle: 'Persediaan Gerbang Kad Diperlukan',
    cardNotConfiguredDesc:
      'Tambah STRIPE_SECRET_KEY dan VITE_STRIPE_PUBLISHABLE_KEY di Settings → Secrets untuk bayaran kad sebenar.',
    cardSecuredByNote: 'Pembayaran kad disulitkan · Pengaktifan VIP segera',
    cardholderRequiredErr: 'Sila masukkan nama pemegang kad',
    cardSheetTitle: 'Tambah Kad Kredit Atau Debit',
    cardSecurityNotice:
      'Kad Dwi-Mata Wang disokong (BDT / USD). Hanya 4 digit terakhir disimpan untuk paparan; nombor kad dan CVV tidak pernah disimpan.',
    dualCurrencyCheckboxLabel: 'Kad Dwi-Mata Wang (Antarabangsa / USD & BDT Aktif)',
    dualCurrencyRequiredErr: 'Sila sahkan Kad Dwi-Mata Wang anda aktif',
    invalidCardNumberErr: 'Sila masukkan nombor kad 13–19 digit yang sah',
    invalidExpiryErr: 'Sila masukkan tarikh luput yang sah (MM/YY)',
    invalidCvcErr: 'Sila masukkan kod CVV / CVC 3 atau 4 digit yang sah',
    applyCardSubscriptionBtn: 'Mohon Langganan VIP',
    cardApplicationSuccessMsg:
      'Permohonan langganan kad anda berjaya dihantar! VIP Pro akan diaktifkan selepas pengesahan.',
    cardHelpText:
      'Gunakan mana-mana kad Visa, Mastercard atau Amex dwi-mata wang yang aktif untuk transaksi USD/BDT.',
    openCardFormBtn: 'Masukkan Maklumat Kad',
    subCongratsBadge: 'PERMOHONAN DIHANTAR',
    subCongratsTitle: 'Tahniah! Permohonan langganan anda telah berjaya dihantar.',
    subCongratsDesc:
      'Permohonan anda kini sedang menunggu pengesahan. Sebaik sahaja Support Team selesai menyemak maklumat pembayaran anda, VIP Pro akan diaktifkan pada akaun anda. Sila tunggu sebentar.',
    goToProfileCodeBtn: 'Lihat Status di Profil',
    stayHereBtn: 'Faham',
  },
};

export function getModalStrings(lang: LanguageCode): ModalStrings {
  return MODAL_TRANSLATIONS[lang] || MODAL_TRANSLATIONS.BN;
}

const LOCALIZED_AUTO_NOTIFS: Partial<
  Record<LanguageCode, Record<string, { title: string; message: string }>>
> = {
  EN: {
    auto_30s: {
      title: 'Creators Are Joining VIP Pro!',
      message:
        'Many creators are already subscribing to VIP Pro to boost their TikTok & Facebook reach. Explore plans now!',
    },
    auto_5m: {
      title: 'Best Time to Lock In VIP Pro!',
      message:
        'Now is the best time to subscribe—as more users join, subscription prices will continue to rise.',
    },
    auto_1h: {
      title: '3-Month VIP Pro Info',
      message:
        '24 hours after opening your new account, you can unlock the special 3-Month VIP Pro subscription.',
    },
    daily_1: {
      title: '3-Month VIP Pro Unlocked!',
      message:
        'Your 24-hour milestone is complete—you can now subscribe to the 3-Month VIP Pro plan for unlimited boosts.',
    },
    daily_pool_0: {
      title: 'ViralBoost Pro · Daily Growth Alert',
      message:
        'VIP Pro members are getting faster organic reach across TikTok FYP & Facebook Reels today.',
    },
    daily_pool_1: {
      title: 'VIP Offer · Lock Current Pricing',
      message:
        'New creators are joining daily—grab VIP Pro at the current rate and get activated within 1–2 hours.',
    },
    daily_pool_2: {
      title: 'TikTok FYP & Reels Boost Live',
      message:
        'Publish your clip and launch an algorithmic boost in seconds using @username search or link.',
    },
    daily_pool_3: {
      title: '1–2 Hour VIP Activation',
      message:
        'Submit your sender number & payment screenshot to get VIP Pro activated within 1 to 2 hours.',
    },
    daily_pool_4: {
      title: '2-Year Ultra VIP Best Value',
      message:
        'Choose the 2-Year VIP Pro pass for long-term unlimited campaigns and priority creator support.',
    },
    daily_pool_5: {
      title: 'ViralBoost Pro · Creator Success Tip',
      message:
        'Consistent algorithmic boosting on new uploads helps multiply organic views and followers.',
    },
  },
  HI: {
    auto_30s: {
      title: 'Creators Are Joining VIP Pro!',
      message:
        'Many users are already subscribing to VIP Pro to grow their TikTok & Facebook reach. Check plans now!',
    },
    auto_5m: {
      title: 'Best Time to Get VIP Pro!',
      message:
        'Now is the right time to subscribe—as more users join, subscription pricing will keep increasing.',
    },
    auto_1h: {
      title: '3-Month VIP Pro Unlock Info',
      message:
        '24 hours after creating a new account, you can unlock the 3-Month VIP Pro subscription plan.',
    },
    daily_1: {
      title: '3-Month VIP Pro Unlocked!',
      message:
        'Your account is now 24 hours old—subscribe to the 3-Month VIP Pro plan anytime for unlimited boosts.',
    },
  },
  MY: {
    auto_30s: {
      title: 'VIP Pro အသုံးပြုသူများ များပြားလာပါပြီ!',
      message:
        'ယခုအချိန်တွင် လူအများအပြား VIP Pro ဝယ်ယူအသုံးပြုနေကြပါပြီ။ TikTok နှင့် Facebook တိုးတက်ရန် ယခုပဲ ကြည့်လိုက်ပါ!',
    },
    auto_5m: {
      title: 'Subscription ဝယ်ယူရန် အကောင်းဆုံးအချိန်!',
      message:
        'ယခုအချိန်သည် VIP Pro ဝယ်ယူရန် အကောင်းဆုံးအချိန်ဖြစ်သည်—အသုံးပြုသူများလာသည်နှင့်အမျှ ဈေးနှုန်းတက်လာပါမည်။',
    },
    auto_1h: {
      title: '၃ လ VIP Pro အချက်အလက်',
      message:
        'အကောင့်အသစ်ဖွင့်ပြီး ၂၄ နာရီကြာပြီးနောက် ၃ လ VIP Pro Subscription ကို ဝယ်ယူနိုင်ပါမည်။',
    },
    daily_1: {
      title: '၃ လ VIP Pro ဖွင့်လှစ်ပြီးပါပြီ!',
      message:
        '၂၄ နာရီပြည့်ပြီဖြစ်၍ ၃ လ VIP Pro Subscription ကို ယခုပဲ ရယူအသုံးပြုနိုင်ပါပြီ။',
    },
  },
  AR: {
    auto_30s: {
      title: 'الكثير يشتركون في VIP Pro الآن!',
      message:
        'انضم العديد من المستخدمين بالفعل إلى VIP Pro لتعزيز مشاهدات TikTok وFacebook. استكشف الباقات الآن!',
    },
    auto_5m: {
      title: 'الوقت الأنسب للاشتراك في VIP Pro!',
      message:
        'هذا هو الوقت المثالي للاشتراك—كلما زاد عدد المستخدمين ارتفعت أسعار الباقات تدريجيًا.',
    },
    auto_1h: {
      title: 'معلومة باقة 3 أشهر VIP Pro',
      message:
        'بعد مرور 24 ساعة من فتح حسابك الجديد يمكنك تفعيل اشتراك VIP Pro لمدة 3 أشهر.',
    },
    daily_1: {
      title: 'تم فتح باقة 3 أشهر VIP Pro!',
      message:
        'أكملت 24 ساعة منذ التسجيل—يمكنك الآن الاشتراك في باقة 3 أشهر VIP Pro والبدء فورًا.',
    },
  },
  MS: {
    auto_30s: {
      title: 'Ramai Sudah Sertai VIP Pro!',
      message:
        'Ramai pengguna sedang melanggan VIP Pro untuk melonjakkan capaian TikTok & Facebook. Lihat pelan sekarang!',
    },
    auto_5m: {
      title: 'Masa Terbaik Melanggan VIP Pro!',
      message:
        'Sekarang masa terbaik untuk melanggan—semakin ramai pengguna menyertai, semakin meningkat harga langganan.',
    },
    auto_1h: {
      title: 'Info Langganan 3 Bulan VIP Pro',
      message:
        'Selepas 24 jam akaun baharu dibuka, anda boleh mendapatkan langganan 3 Bulan VIP Pro.',
    },
    daily_1: {
      title: 'Pelan 3 Bulan VIP Pro Dibuka!',
      message:
        'Tempoh 24 jam telah lengkap—anda kini boleh melanggan VIP Pro 3 Bulan untuk kempen tanpa had.',
    },
  },
};

export function localizeNotification(
  n: NotificationItem,
  lang: LanguageCode,
  userName?: string | null,
): { title: string; message: string } {
  if (lang === 'BN') {
    return { title: n.title, message: n.message };
  }

  if (n.ruleKey?.startsWith('event_')) {
    const extractedName = extractNameFromBengaliNotification(n.title, userName);
    const eventLoc = translateEventNotificationRuleKey(n.ruleKey, lang, extractedName);
    if (eventLoc) return eventLoc;
  }

  if (n.ruleKey?.startsWith('push_') || n.category) {
    const tplId = n.ruleKey?.startsWith('push_') ? n.ruleKey.slice(5) : undefined;
    const extractedName = extractNameFromBengaliNotification(n.title, userName);
    const translated = translatePushTemplate(tplId, n.category, lang, extractedName);
    if (translated) return translated;
  }

  const key = n.ruleKey || n.id;
  const localized = LOCALIZED_AUTO_NOTIFS[lang]?.[key] || LOCALIZED_AUTO_NOTIFS.EN?.[key];
  if (localized) return localized;

  return translateSystemNotificationText(n.title, n.message, lang);
}

export function localizeServerError(err: string | undefined, lang: LanguageCode, fallback: string): string {
  if (!err) return fallback;
  if (lang === 'BN' || !/[\u0980-\u09FF]/.test(err)) return err;
  if (err.includes('বর্তমানে নগদ চালু নেই')) {
    const nagadBlockedMap: Record<Exclude<LanguageCode, 'BN'>, string> = {
      EN: 'Nagad is currently unavailable. Please pay using bKash or a local payment method.',
      HI: 'नगद वर्तमान में उपलब्ध नहीं है। कृपया bKash या अन्य सक्रिय माध्यम से भुगतान करें।',
      MY: 'လောလောဆယ် Nagad မရနိုင်ပါ။ ကျေးဇူးပြု၍ bKash သို့မဟုတ် အခြားနည်းလမ်းဖြင့် ငွေပေးချေပါ။',
      AR: 'خدمة Nagad غير متاحة حالياً. يرجى الدفع عبر bKash أو وسيلة دفع متاحة.',
      MS: 'Nagad tidak tersedia buat masa ini. Sila bayar menggunakan bKash atau kaedah aktif lain.',
    };
    return nagadBlockedMap[lang] || nagadBlockedMap.EN;
  }
  if (err.includes('২৪ ঘণ্টা পরে')) return getModalStrings(lang).plan3mLockNotice;
  if (err.includes('TikTok ইউজারনেম')) return getModalStrings(lang).enterUsernameErr;
  if (err.includes('পাবলিক TikTok আইডি খুঁজে পাওয়া যায়নি')) return getModalStrings(lang).lookupNotFoundErr;
  if (err.includes('পাসওয়ার্ড সঠিক নয়')) return getModalStrings(lang).loginFailed;
  if (err.includes('ইতিমধ্যে অ্যাকাউন্ট')) return getModalStrings(lang).registerFailed;
  if (err.includes('সক্রিয় VIP')) return getModalStrings(lang).campaignStartFailed;
  if (err.includes('সঠিক প্রো') || err.includes('অ্যাক্টিভেশন')) {
    return getUIStrings(lang).invalidProCodeErr;
  }
  return fallback;
}

export interface SupportGuideStep {
  number: string;
  title: string;
  description: string;
  actionLabel: string;
  actionTarget: 'home' | 'subscription' | 'campaigns' | 'profile';
}

export interface SupportSuggestionItem {
  id: string;
  category: string;
  title: string;
  summary: string;
  details: string[];
}

export interface SupportGuideStrings {
  brandKicker: string;
  heroHeading: string;
  heroSubheading: string;
  newTicketCta: string;
  tabAll: string;
  tabGuide: string;
  tabTips: string;
  tabTickets: string;
  guideSectionTitle: string;
  guideSectionSub: string;
  steps: SupportGuideStep[];
  tipsSectionTitle: string;
  tipsSectionSub: string;
  suggestions: SupportSuggestionItem[];
  ticketsSectionTitle: string;
  ticketsSectionSub: string;
  emptyTicketsDesc: string;
  supportReplyLabel: string;
  statusOpen: string;
  statusReplied: string;
  statusResolved: string;
}

const SUPPORT_GUIDE_TRANSLATIONS: Record<LanguageCode, SupportGuideStrings> = {
  BN: {
    brandKicker: 'ViralBoost PRO · VIP সাপোর্ট',
    heroHeading: 'VIP Pro সাপোর্ট ও ব্যবহার গাইড',
    heroSubheading:
      'আবেদন করার ১ থেকে ২ ঘণ্টার মধ্যে VIP Pro সক্রিয় হয়ে যাবে। নিচে গুরুত্বপূর্ণ নিয়মগুলো দেখুন।',
    newTicketCta: 'নতুন টিকেট',
    tabAll: 'সব',
    tabGuide: 'ব্যবহার নিয়ম',
    tabTips: 'সাজেশন',
    tabTickets: 'টিকেট',
    guideSectionTitle: 'গুরুত্বপূর্ণ ব্যবহার নিয়ম',
    guideSectionSub: 'সংক্ষেপে অ্যাপ ব্যবহারের মূল ধাপসমূহ',
    steps: [
      {
        number: '০১',
        title: '১–২ ঘণ্টায় VIP Pro সক্রিয়',
        description: 'সাবস্ক্রিপশন আবেদন ও পেমেন্ট নম্বর দিলে ১–২ ঘণ্টার মধ্যে VIP চালু হবে।',
        actionLabel: 'সাবস্ক্রিপশন',
        actionTarget: 'subscription',
      },
      {
        number: '০২',
        title: 'দেশ ও অ্যাকাউন্ট সেটআপ',
        description: 'লগইন করে প্রোফাইল থেকে আপনার দেশ, ভাষা ও পেমেন্ট মাধ্যম ঠিক করুন।',
        actionLabel: 'প্রোফাইল',
        actionTarget: 'profile',
      },
      {
        number: '০৩',
        title: 'TikTok ও FB বুস্ট শুরু',
        description: 'হোম থেকে TikTok @username বা ভিডিও লিংক দিয়ে অর্ডার সাবমিট করুন।',
        actionLabel: 'অর্ডার শুরু',
        actionTarget: 'home',
      },
      {
        number: '০৪',
        title: 'লাইভ ক্যাম্পেইন ট্র্যাকিং',
        description: 'ক্যাম্পেইন ট্যাবে রানিং অর্ডারের ভিউ, লাইক ও কমেন্ট প্রগ্রেস দেখুন।',
        actionLabel: 'ক্যাম্পেইন',
        actionTarget: 'campaigns',
      },
    ],
    tipsSectionTitle: 'প্রো সাজেশন',
    tipsSectionSub: 'দ্রুত অনুমোদন ও সেরা রিচের জন্য মূল টিপস',
    suggestions: [
      {
        id: 'tip_vip_time',
        category: 'VIP প্রো',
        title: 'আবেদনের ১–২ ঘণ্টার মধ্যেই VIP সক্রিয়',
        summary: 'সঠিক প্রেরকের নম্বর ও স্ক্রিনশট দিলে দ্রুত অনুমোদন পাবেন।',
        details: [
          'সক্রিয় নম্বরে Send Money করে যে নম্বর থেকে পাঠিয়েছেন তা দিন।',
          'নতুন অ্যাকাউন্ট খোলার ২৪ ঘণ্টা পর ৩ মাসের ৳৭০০ প্ল্যান আনলক হবে।',
        ],
      },
      {
        id: 'tip_tiktok',
        category: 'TikTok / FB',
        title: 'ভিডিও না পেলে সরাসরি লিংক ব্যবহার করুন',
        summary: 'অ্যাকাউন্ট Public রাখুন অথবা লিংক বক্সে পেস্ট করুন।',
        details: [
          'TikTok আইডি Public থাকলে ভিডিও অটোমেটিক দেখাবে।',
          'না দেখালে “লিংক দিয়ে দিবেন?” অপশনে ভিডিও লিংক দিন।',
        ],
      },
      {
        id: 'tip_support',
        category: '২৪/৭ সাপোর্ট',
        title: 'যেকোনো সমস্যায় পেমেন্ট নম্বরসহ টিকেট খুলুন',
        summary: 'আমাদের সাপোর্ট টিম দ্রুত উত্তর ও সমাধান দেবে।',
        details: [
          'পেমেন্ট বা ক্যাম্পেইনের তথ্যসহ টিকেট পাঠান।',
          'উত্তর এলে উপরের নোটিফিকেশন বেল ও এখানে দেখতে পাবেন।',
        ],
      },
    ],
    ticketsSectionTitle: 'আমার সাপোর্ট টিকেট',
    ticketsSectionSub: 'আপনার টিকেট ও সাপোর্ট টিমের উত্তর',
    emptyTicketsDesc: 'পেমেন্ট বা ক্যাম্পেইন সহায়তার জন্য নতুন টিকেট খুলুন।',
    supportReplyLabel: 'সাপোর্ট উত্তর',
    statusOpen: 'অপেক্ষমাণ',
    statusReplied: 'উত্তর এসেছে',
    statusResolved: 'সমাধান হয়েছে',
  },
  HI: {
    brandKicker: 'ViralBoost PRO · VIP Support',
    heroHeading: 'VIP Pro Support & Quick Guide',
    heroSubheading:
      'VIP Pro activates within 1–2 hours after applying. Follow these essential steps.',
    newTicketCta: 'New Ticket',
    tabAll: 'All',
    tabGuide: 'Guide',
    tabTips: 'Tips',
    tabTickets: 'Tickets',
    guideSectionTitle: 'Essential Usage Guide',
    guideSectionSub: 'Key steps in brief',
    steps: [
      {
        number: '01',
        title: 'VIP Pro in 1–2 Hours',
        description: 'Submit your sender number & screenshot to get VIP active within 1–2 hours.',
        actionLabel: 'Subscription',
        actionTarget: 'subscription',
      },
      {
        number: '02',
        title: 'Account & Region Setup',
        description: 'Sign in and pick your country & payment method from Profile.',
        actionLabel: 'Profile',
        actionTarget: 'profile',
      },
      {
        number: '03',
        title: 'Start TikTok / FB Boost',
        description: 'Enter your TikTok @username or paste a direct video link on Home.',
        actionLabel: 'Start Order',
        actionTarget: 'home',
      },
      {
        number: '04',
        title: 'Live Campaign Tracking',
        description: 'Watch views, likes & comments update live inside Campaigns.',
        actionLabel: 'Campaigns',
        actionTarget: 'campaigns',
      },
    ],
    tipsSectionTitle: 'Pro Suggestions',
    tipsSectionSub: 'Quick tips for fast approval & better reach',
    suggestions: [
      {
        id: 'tip_vip_time',
        category: 'VIP Pro',
        title: 'VIP activates within 1–2 hours of applying',
        summary: 'Include accurate sender number and screenshot for fast approval.',
        details: [
          'Double-check your sender number before submitting.',
          'The 3-Month plan unlocks 24 hours after signup.',
        ],
      },
      {
        id: 'tip_tiktok',
        category: 'TikTok / FB',
        title: 'Use direct link if videos are hidden',
        summary: 'Keep profile Public or paste the video URL directly.',
        details: [
          'Public TikTok accounts load videos automatically.',
          'Use "Paste video link?" for unlisted or private posts.',
        ],
      },
      {
        id: 'tip_support',
        category: '24/7 Support',
        title: 'Include sender number when opening a ticket',
        summary: 'Helps our team resolve your request faster.',
        details: [
          'Mention gateway, amount, and sender number for payment queries.',
          'Check notifications for instant ticket replies.',
        ],
      },
    ],
    ticketsSectionTitle: 'My Support Tickets',
    ticketsSectionSub: 'Submitted requests & team replies',
    emptyTicketsDesc: 'Need help with payment or campaigns? Open a new ticket.',
    supportReplyLabel: 'Support Reply',
    statusOpen: 'Open',
    statusReplied: 'Replied',
    statusResolved: 'Resolved',
  },
  MY: {
    brandKicker: 'ViralBoost PRO · VIP Support',
    heroHeading: 'VIP Pro Support နှင့် အသုံးပြုနည်းအကျဉ်း',
    heroSubheading:
      'လျှောက်ထားပြီး ၁ နာရီမှ ၂ နာရီအတွင်း VIP Pro အသက်ဝင်ပါမည်။ အဓိကအချက်များကို ကြည့်ပါ။',
    newTicketCta: 'Ticket အသစ်',
    tabAll: 'အားလုံး',
    tabGuide: 'လမ်းညွှန်',
    tabTips: 'အကြံပြုချက်',
    tabTickets: 'Ticket များ',
    guideSectionTitle: 'အဓိက အသုံးပြုနည်းများ',
    guideSectionSub: 'အရေးကြီးသော အဆင့် ၄ ဆင့်',
    steps: [
      {
        number: '01',
        title: '၁–၂ နာရီအတွင်း VIP Pro ရရှိမည်',
        description: 'ငွေလွှဲဖုန်းနံပါတ်နှင့် Screenshot တင်သွင်းပြီး ၁–၂ နာရီအတွင်း VIP ပွင့်ပါမည်။',
        actionLabel: 'Subscription',
        actionTarget: 'subscription',
      },
      {
        number: '02',
        title: 'အကောင့်နှင့် နိုင်ငံရွေးချယ်ပါ',
        description: 'Login ဝင်ပြီး Profile မှ နိုင်ငံနှင့် ဘာသာစကား ရွေးပါ။',
        actionLabel: 'Profile',
        actionTarget: 'profile',
      },
      {
        number: '03',
        title: 'TikTok / FB Boost စတင်ပါ',
        description: 'Home မှ @username သို့မဟုတ် ဗီဒီယို Link ထည့်၍ စတင်ပါ။',
        actionLabel: 'Start Order',
        actionTarget: 'home',
      },
      {
        number: '04',
        title: 'Campaign တိုက်ရိုက်စစ်ဆေးပါ',
        description: 'Campaigns တွင် Views နှင့် Likes တိုးတက်မှုကို ကြည့်ရှုပါ။',
        actionLabel: 'Campaigns',
        actionTarget: 'campaigns',
      },
    ],
    tipsSectionTitle: 'Pro အကြံပြုချက်များ',
    tipsSectionSub: 'မြန်ဆန်စွာ အတည်ပြုနိုင်ရန် အဓိကအချက်များ',
    suggestions: [
      {
        id: 'tip_vip_time',
        category: 'VIP Pro',
        title: 'လျှောက်ပြီး ၁–၂ နာရီအတွင်း VIP ဖွင့်ပေးသည်',
        summary: 'ငွေလွှဲနံပါတ် အမှန်နှင့် Screenshot တင်ပေးပါ။',
        details: [
          'ငွေလွှဲပြီး ပေးပို့သူနံပါတ် မှန်ကန်စွာ ထည့်သွင်းပါ။',
          '၃ လ Plan သည် အကောင့်ဖွင့်ပြီး ၂၄ နာရီကြာမှ ပွင့်ပါမည်။',
        ],
      },
      {
        id: 'tip_tiktok',
        category: 'TikTok / FB',
        title: 'ဗီဒီယိုမပေါ်ပါက Link တိုက်ရိုက်ထည့်ပါ',
        summary: 'အကောင့် Public ထားပါ သို့မဟုတ် Link Paste လုပ်ပါ။',
        details: [
          'Public TikTok ဗီဒီယိုများ အလိုအလျောက် ပေါ်ပါမည်။',
          'မပေါ်ပါက Link တိုက်ရိုက်ထည့်ပါ။',
        ],
      },
      {
        id: 'tip_support',
        category: '24/7 Support',
        title: 'Ticket ဖွင့်လျှင် ငွေလွှဲနံပါတ် ထည့်ရေးပါ',
        summary: 'Support Team မှ အမြန်ဆုံး ဖြေရှင်းပေးပါမည်။',
        details: [
          'ငွေပေးချေမှုအတွက် ပေးပို့သူနံပါတ်နှင့် Gateway ရေးပေးပါ။',
          'အဖြေများကို ဤနေရာနှင့် Notification တွင် ကြည့်ပါ။',
        ],
      },
    ],
    ticketsSectionTitle: 'ကျွန်ုပ်၏ Support Ticket များ',
    ticketsSectionSub: 'တင်သွင်းထားသော Ticket များနှင့် အဖြေများ',
    emptyTicketsDesc: 'အကူအညီလိုပါက Ticket အသစ်ဖွင့်ပါ။',
    supportReplyLabel: 'Support Reply',
    statusOpen: 'Open',
    statusReplied: 'Replied',
    statusResolved: 'Resolved',
  },
  EN: {
    brandKicker: 'ViralBoost PRO · VIP Support',
    heroHeading: 'VIP Pro Support & Quick Guide',
    heroSubheading:
      'VIP Pro is activated within 1–2 hours after applying. Essential steps & key tips below.',
    newTicketCta: 'New Ticket',
    tabAll: 'All',
    tabGuide: 'Guide',
    tabTips: 'Pro Tips',
    tabTickets: 'Tickets',
    guideSectionTitle: 'Essential Usage Guide',
    guideSectionSub: 'Everything you need in 4 quick steps',
    steps: [
      {
        number: '01',
        title: 'VIP Pro in 1–2 Hours',
        description: 'Submit your sender number & screenshot to unlock VIP Pro within 1–2 hours.',
        actionLabel: 'Subscription',
        actionTarget: 'subscription',
      },
      {
        number: '02',
        title: 'Account & Region Setup',
        description: 'Sign in and choose your country, currency & language in Profile.',
        actionLabel: 'Profile',
        actionTarget: 'profile',
      },
      {
        number: '03',
        title: 'Start TikTok / FB Boost',
        description: 'Enter your TikTok @username or paste a direct video link on Home.',
        actionLabel: 'Start Order',
        actionTarget: 'home',
      },
      {
        number: '04',
        title: 'Live Campaign Tracking',
        description: 'Track views, likes & comments live inside the Campaigns tab.',
        actionLabel: 'Campaigns',
        actionTarget: 'campaigns',
      },
    ],
    tipsSectionTitle: 'Pro Suggestions',
    tipsSectionSub: 'Key tips for fast approval & stronger reach',
    suggestions: [
      {
        id: 'tip_vip_time',
        category: 'VIP Pro',
        title: 'VIP Pro activates 1–2 hours after applying',
        summary: 'Submit exact sender number and screenshot for fast approval.',
        details: [
          'Copy the active payment number right before transferring.',
          'The 3-Month plan unlocks 24 hours after signup.',
        ],
      },
      {
        id: 'tip_tiktok',
        category: 'TikTok / FB',
        title: 'Paste a direct link if videos are hidden',
        summary: 'Keep your profile Public or use the video URL box.',
        details: [
          'Public TikTok accounts load videos automatically.',
          'Tap "Paste video link?" if a clip is not listed.',
        ],
      },
      {
        id: 'tip_support',
        category: '24/7 Support',
        title: 'Include your payment number when opening a ticket',
        summary: 'Helps our team resolve requests in one reply.',
        details: [
          'Add gateway, amount & sender number for payment queries.',
          'Replies appear here and in the notification bell.',
        ],
      },
    ],
    ticketsSectionTitle: 'My Support Tickets',
    ticketsSectionSub: 'Your tickets & team replies',
    emptyTicketsDesc: 'Need help with VIP or campaigns? Open a new ticket.',
    supportReplyLabel: 'Support Reply',
    statusOpen: 'Open',
    statusReplied: 'Replied',
    statusResolved: 'Resolved',
  },
  AR: {
    brandKicker: 'ViralBoost PRO · دعم VIP',
    heroHeading: 'دعم VIP Pro والدليل السريع',
    heroSubheading:
      'يتم تفعيل VIP Pro خلال ساعة إلى ساعتين من التقديم. إليك أهم الخطوات والنصائح.',
    newTicketCta: 'تذكرة جديدة',
    tabAll: 'الكل',
    tabGuide: 'الدليل',
    tabTips: 'نصائح',
    tabTickets: 'التذاكر',
    guideSectionTitle: 'الخطوات الأساسية للاستخدام',
    guideSectionSub: 'أهم 4 خطوات سريعة',
    steps: [
      {
        number: '01',
        title: 'تفعيل VIP خلال 1–2 ساعة',
        description: 'أرسل رقم المُرسل ولقطة الشاشة ليتم تفعيل VIP Pro خلال ساعة إلى ساعتين.',
        actionLabel: 'الاشتراك',
        actionTarget: 'subscription',
      },
      {
        number: '02',
        title: 'إعداد الحساب والدولة',
        description: 'سجل الدخول واختر الدولة واللغة من صفحة الحساب.',
        actionLabel: 'الحساب',
        actionTarget: 'profile',
      },
      {
        number: '03',
        title: 'إطلاق ترويج TikTok وFB',
        description: 'أدخل اسم المستخدم @username أو الصق رابط الفيديو من الرئيسية.',
        actionLabel: 'ابدأ الطلب',
        actionTarget: 'home',
      },
      {
        number: '04',
        title: 'متابعة الحملات مباشرة',
        description: 'شاهد المشاهدات والإعجابات مباشرة داخل تبويب الحملات.',
        actionLabel: 'الحملات',
        actionTarget: 'campaigns',
      },
    ],
    tipsSectionTitle: 'نصائح Pro',
    tipsSectionSub: 'أهم الإرشادات لتفعيل أسرع وانتشار أقوى',
    suggestions: [
      {
        id: 'tip_vip_time',
        category: 'VIP Pro',
        title: 'تفعيل VIP خلال 1–2 ساعة من الطلب',
        summary: 'أدخل رقم التحويل الصحيح وأرفق لقطة شاشة.',
        details: [
          'انسخ رقم التحويل الصحيح قبل الإرسال.',
          'تُفتح باقة 3 أشهر بعد 24 ساعة من إنشاء الحساب.',
        ],
      },
      {
        id: 'tip_tiktok',
        category: 'TikTok / FB',
        title: 'استخدم الرابط المباشر إذا لم تظهر الفيديوهات',
        summary: 'اجعل الحساب عامًا أو الصق رابط الفيديو مباشرة.',
        details: [
          'الحسابات العامة تُحمّل المقاطع تلقائيًا.',
          'استخدم خيار لصق الرابط عند الحاجة.',
        ],
      },
      {
        id: 'tip_support',
        category: 'دعم 24/7',
        title: 'أضف رقم التحويل عند فتح تذكرة دعم',
        summary: 'يساعد فريقنا على الحل الفوري.',
        details: [
          'اذكر وسيلة الدفع والمبلغ ورقم المُرسل.',
          'تظهر الردود هنا وفي الإشعارات.',
        ],
      },
    ],
    ticketsSectionTitle: 'تذاكر الدعم',
    ticketsSectionSub: 'طلباتك وردود الفريق',
    emptyTicketsDesc: 'تحتاج مساعدة في الدفع أو الحملة؟ افتح تذكرة جديدة.',
    supportReplyLabel: 'رد الدعم',
    statusOpen: 'مفتوحة',
    statusReplied: 'تم الرد',
    statusResolved: 'تم الحل',
  },
  MS: {
    brandKicker: 'ViralBoost PRO · Sokongan VIP',
    heroHeading: 'Sokongan VIP Pro & Panduan Ringkas',
    heroSubheading:
      'VIP Pro diaktifkan dalam 1–2 jam selepas permohonan. Lihat langkah penting di bawah.',
    newTicketCta: 'Tiket Baru',
    tabAll: 'Semua',
    tabGuide: 'Panduan',
    tabTips: 'Tip Pro',
    tabTickets: 'Tiket',
    guideSectionTitle: 'Panduan Penting Aplikasi',
    guideSectionSub: '4 langkah ringkas untuk bermula',
    steps: [
      {
        number: '01',
        title: 'VIP Pro Aktif 1–2 Jam',
        description: 'Hantar nombor pengirim & tangkap layar untuk aktifkan VIP Pro dalam 1–2 jam.',
        actionLabel: 'Langganan',
        actionTarget: 'subscription',
      },
      {
        number: '02',
        title: 'Tetapan Akaun & Negara',
        description: 'Log masuk dan pilih negara serta bahasa di Profil.',
        actionLabel: 'Profil',
        actionTarget: 'profile',
      },
      {
        number: '03',
        title: 'Mula Promosi TikTok / FB',
        description: 'Masukkan @username TikTok atau tampal pautan video di Utama.',
        actionLabel: 'Mula Pesanan',
        actionTarget: 'home',
      },
      {
        number: '04',
        title: 'Pantau Kempen Langsung',
        description: 'Lihat kemas kini views, likes & komen di tab Kempen.',
        actionLabel: 'Kempen',
        actionTarget: 'campaigns',
      },
    ],
    tipsSectionTitle: 'Cadangan Pro',
    tipsSectionSub: 'Tip ringkas untuk kelulusan pantas & capaian tinggi',
    suggestions: [
      {
        id: 'tip_vip_time',
        category: 'VIP Pro',
        title: 'VIP aktif dalam 1–2 jam selepas memohon',
        summary: 'Sertakan nombor pengirim yang tepat dan tangkap layar resit.',
        details: [
          'Salin nombor pembayaran aktif sebelum membuat pindahan.',
          'Pelan 3 Bulan dibuka 24 jam selepas daftar akaun.',
        ],
      },
      {
        id: 'tip_tiktok',
        category: 'TikTok / FB',
        title: 'Tampal pautan terus jika video tersembunyi',
        summary: 'Tetapkan profil Public atau gunakan kotak pautan.',
        details: [
          'Akaun TikTok Public memuatkan video secara automatik.',
          'Gunakan "Tampal pautan video?" jika perlu.',
        ],
      },
      {
        id: 'tip_support',
        category: 'Sokongan 24/7',
        title: 'Sertakan nombor bayaran semasa membuka tiket',
        summary: 'Memudahkan pasukan membantu dengan lebih cepat.',
        details: [
          'Nyatakan kaedah bayaran, jumlah dan nombor pengirim.',
          'Balasan dipaparkan di sini dan di notifikasi.',
        ],
      },
    ],
    ticketsSectionTitle: 'Tiket Sokongan Saya',
    ticketsSectionSub: 'Permintaan dan balasan pasukan sokongan',
    emptyTicketsDesc: 'Perlukan bantuan bayaran atau kempen? Buka tiket baru.',
    supportReplyLabel: 'Balasan Sokongan',
    statusOpen: 'Terbuka',
    statusReplied: 'Dijawab',
    statusResolved: 'Selesai',
  },
};

export function getSupportGuideStrings(lang: LanguageCode): SupportGuideStrings {
  return SUPPORT_GUIDE_TRANSLATIONS[lang] || SUPPORT_GUIDE_TRANSLATIONS.BN;
}

