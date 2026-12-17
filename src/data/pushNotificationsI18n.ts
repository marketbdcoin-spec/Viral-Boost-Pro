import { LanguageCode } from '../types';
import { NotificationCategory } from './pushNotifications';

interface PushLocalizedText {
  title: string;
  message: string;
}

const EN_TEMPLATES: Record<string, PushLocalizedText> = {
  // 1. WELCOME
  welcome_01: {
    title: '🎉 Congratulations {name}!',
    message:
      'Welcome to ViralBoost Pro. Easily access all TikTok & Facebook video promotion tools right from your dashboard.',
  },
  welcome_02: {
    title: '🚀 Welcome {name}, Your Dashboard Is Ready!',
    message:
      'Your account is live. Explore our TikTok & Facebook promotion features and choose your preferred VIP plan.',
  },
  welcome_03: {
    title: '✨ Great Start {name} — Welcome to ViralBoost Pro',
    message:
      'Manage both TikTok & Facebook campaigns from one app. Check out VIP options to unlock full premium features.',
  },
  welcome_04: {
    title: '🏆 Congrats {name}! Account Activated',
    message:
      'Your Creator Dashboard is now live. Explore real-time campaign tracking and growth packages today.',
  },
  welcome_05: {
    title: '🌟 Hello {name}, Welcome to ViralBoost Pro!',
    message:
      'Smart video promotion tools are now at your fingertips. Learn about VIP membership to unlock every feature.',
  },

  // 2. VIP SUBSCRIPTION OFFER
  vip_01: {
    title: '👑 {name}, Discover VIP Subscription Plans!',
    message:
      'Choose our 1-Year VIP Pro plan or 2-Year Ultra VIP plan to unlock unlimited campaigns and priority promotion tools.',
  },
  vip_02: {
    title: '⚡ {name} — Two VIP Plans Built for Growth!',
    message:
      'Select VIP Pro (1 Year) or Ultra VIP (2 Years) based on your goals and activate premium promotion access today.',
  },
  vip_03: {
    title: '💎 {name}, Long-Term Power with Ultra VIP!',
    message:
      'Enjoy two full years of uninterrupted promotion access with Ultra VIP, or get started with our 1-Year VIP Pro plan.',
  },
  vip_04: {
    title: '💳 {name}, Easy Payment for VIP Pro!',
    message:
      'Submit your payment details and our Support Team will verify and automatically activate your VIP membership.',
  },
  vip_05: {
    title: '🔥 {name}, One Subscription for All-Year Boosts!',
    message:
      'No need to buy packages separately—VIP Pro and Ultra VIP give you full access to every promotion feature.',
  },
  vip_06: {
    title: '🏅 {name}, The Best VIP Plan for Your Brand',
    message:
      'Grow your channel or page consistently—pick VIP Pro (1 Year) or Ultra VIP (2 Years) from the Subscription menu.',
  },
  vip_07: {
    title: '✨ {name}, Unlock Full Creative Freedom!',
    message:
      'Complete your VIP application from the Profile or Packages tab to unlock your account’s full promotion capacity.',
  },

  // 3. CONGRATULATIONS / VIP ACTIVE
  congrats_01: {
    title: '👑 Congratulations {name}!',
    message:
      'Your VIP Membership is now active! Enjoy full access to TikTok & Facebook Promotions, Premium Packages, and priority delivery.',
  },
  congrats_02: {
    title: '🎊 {name}, Your VIP Pro Badge Is Now Live!',
    message:
      'All premium packages and up to 30 daily promotion orders are unlocked on your account—start a campaign now.',
  },
  congrats_03: {
    title: '🏆 {name} — Your Premium Access Is Ready!',
    message:
      'Submit any TikTok or Facebook promotion order from Home or Packages with zero restrictions.',
  },
  congrats_04: {
    title: '💎 Congrats {name}, All VIP Tools Unlocked!',
    message:
      'Check your active VIP validity on your Profile page and track live progress for every campaign.',
  },
  congrats_05: {
    title: '🚀 {name}, Pro Membership Verification Complete!',
    message:
      'Every promotion campaign you launch now automatically transitions to Active delivery after 1 minute.',
  },
  congrats_06: {
    title: '🔥 Welcome {name} — VIP Creator Club!',
    message:
      'Promote your own videos as well as campaigns for friends and clients with full priority VIP access.',
  },
  congrats_07: {
    title: '🌟 {name}, Your VIP Account Is 100% Ready!',
    message:
      'Visit the Campaigns tab to monitor live progress and relaunch top videos in one tap using “Boost Again”.',
  },

  // 4. VIP BENEFITS
  benefits_01: {
    title: '💎 {name}, What Do You Get with VIP?',
    message:
      'VIP members unlock all premium packages, up to 30 daily promotion orders, and unlimited active campaigns.',
  },
  benefits_02: {
    title: '⚡ {name}, Make the Most of Daily Promotions!',
    message:
      'Your VIP plan supports up to 30 promotion orders every day—ideal for creators uploading consistently.',
  },
  benefits_03: {
    title: '🚀 {name}, Want Even More Promotion Power?',
    message:
      'With an active VIP Subscription, you never buy packages one by one—every premium tier stays unlocked together.',
  },
  benefits_04: {
    title: '📈 {name}, Campaigns Turn Active in 1 Minute!',
    message:
      'After submitting a video order, it completes a quick 1-minute review and automatically goes live.',
  },
  benefits_05: {
    title: '♾️ {name}, Promote Multiple Videos Together!',
    message:
      'VIP members can run multiple TikTok & Facebook campaigns simultaneously and watch real-time progress.',
  },
  benefits_06: {
    title: '🎯 {name}, Natural Organic Delivery Pace',
    message:
      'Views, likes, comments, and followers deliver steadily and organically across each package’s timeline.',
  },
  benefits_07: {
    title: '🔁 {name}, Re-Promote Winning Videos Anytime',
    message:
      'Tap “Boost Again” under any completed campaign card to launch a fresh promotion order in seconds.',
  },

  // 5. TIKTOK PROMOTION
  tiktok_01: {
    title: '🎵 {name}, Want to Promote Your TikTok Video?',
    message:
      'Search any public TikTok @username from ViralBoost Pro, select a video, and apply with your chosen package.',
  },
  tiktok_02: {
    title: '🎬 {name}, TikTok Promotion Is Easier Than Ever!',
    message:
      'Enter your @username in the Home TikTok option to load your public videos and pick the one to boost.',
  },
  tiktok_03: {
    title: '🔍 {name}, Why Keep Your TikTok ID Public?',
    message:
      'Keep your TikTok profile public to load videos automatically by @username, or paste a direct https:// video link.',
  },
  tiktok_04: {
    title: '🌟 {name}, From FYP Kickstart to Viral Storm',
    message:
      'Explore 3 dedicated TikTok growth packages in the Packages tab, each with clear delivery targets and timelines.',
  },
  tiktok_05: {
    title: '📲 {name}, Order Directly via TikTok Link',
    message:
      'You can also copy any TikTok video URL and paste it directly into “New Campaign” for instant launch.',
  },
  tiktok_06: {
    title: '🎯 {name}, Live Previews for Every TikTok Order',
    message:
      'Every campaign card displays your video thumbnail, title, and real-time delivery percentage.',
  },

  // 6. FACEBOOK PROMOTION
  fb_01: {
    title: '📘 {name}, Explore Facebook Video Promotion!',
    message:
      'Paste any public Facebook Video or Reels link, choose your growth package, and launch your campaign smoothly.',
  },
  fb_02: {
    title: '🎥 {name}, Ready to Boost Facebook Videos & Reels?',
    message:
      'Select Facebook from Home or Packages, paste your public Video or Reels URL, and pick a package.',
  },
  fb_03: {
    title: '📣 {name}, Grow Your Facebook Page & Posts!',
    message:
      'Use Page Spark, Reel Amplifier, or Authority Max to drive real engagement across your videos and posts.',
  },
  fb_04: {
    title: '🔗 {name}, Quick Tip for Facebook Links',
    message:
      'For the best results, copy and paste the full public https:// URL of your Facebook video, photo, or Reel.',
  },
  fb_05: {
    title: '📊 {name}, Track Facebook Campaign Progress',
    message:
      'Head to the Campaigns tab after ordering to monitor live Facebook views, likes, and comments.',
  },
  fb_06: {
    title: '✨ {name}, Smart Growth for Business & Creator Pages',
    message:
      'Run consistent promotions on your business or creator page videos to reach wider audiences effortlessly.',
  },

  // 7. CAMPAIGN MANAGEMENT
  camp_01: {
    title: '📊 {name}, All Your Campaigns in One Place!',
    message:
      'Check your Active, Pending, and Completed campaigns anytime inside the Campaigns tab.',
  },
  camp_02: {
    title: '⏱️ {name}, How Pending Moves to Active',
    message:
      'New orders spend 1 minute under “Promotion under review” before automatically switching to green Active status.',
  },
  camp_03: {
    title: '📈 {name}, Track Live % & Delivery Stats',
    message:
      'Every campaign card updates delivered views, likes, comments, followers, and percentage progress in real time.',
  },
  camp_04: {
    title: '🔎 {name}, Find Campaigns Fast with Filters',
    message:
      'Use the All, Active, Completed, and Pending filters at the top of Campaigns to organize your orders.',
  },
  camp_05: {
    title: '🔗 {name}, Open Promoted Videos in One Tap',
    message:
      'Tap the link icon on any campaign card to open your promoted TikTok or Facebook post directly.',
  },
  camp_06: {
    title: '✅ {name}, Automatic Completion Status',
    message:
      'Once target delivery finishes, your campaign moves to Completed—and you can boost it again anytime.',
  },

  // 8. PACKAGE UNLOCK
  unlock_01: {
    title: '🔓 {name}, 6 Premium Packages Await You!',
    message:
      'Activate your VIP plan to unlock every TikTok & Facebook growth package from Starter to Master tier.',
  },
  unlock_02: {
    title: '🎵 {name}, Browse TikTok Promotion Packages',
    message:
      'View target metrics and delivery timelines for TikTok FYP Kickstart, Trend Surge, and Viral Storm in Packages.',
  },
  unlock_03: {
    title: '📘 {name}, Unlock Facebook Growth Packages',
    message:
      'Activate VIP membership to run Facebook Page Spark, Reel Amplifier, and Authority Max campaigns.',
  },
  unlock_04: {
    title: '🔑 {name}, One VIP Pass Unlocks Everything!',
    message:
      'Never pay per package—once your VIP subscription is active, all 6 packages open immediately.',
  },
  unlock_05: {
    title: '⚡ {name}, Organic Speed Tailored per Package',
    message:
      'Get VIP today to use packages spanning 6–12 hour bursts up to 48–72 hour authority campaigns.',
  },
  unlock_06: {
    title: '🎁 {name}, Explore All Packages Together',
    message:
      'Open the Packages tab below to compare target views, likes, and speeds, then choose your VIP plan.',
  },

  // 9. CREATOR DASHBOARD
  dash_01: {
    title: '📱 {name}, Simplify Work with Creator Dashboard!',
    message:
      'View total campaigns, active promotions, and VIP status at a glance from Home and Profile.',
  },
  dash_02: {
    title: '🖼️ {name}, Customize Your Profile & Photo',
    message:
      'Update your name, email, avatar, or country & currency anytime from the Profile tab.',
  },
  dash_03: {
    title: '🌍 {name}, Set Your Local Country & Currency',
    message:
      'Change your country in Profile to see localized pricing, language, and regional payment options.',
  },
  dash_04: {
    title: '🛡️ {name}, Automatic VIP After Support Verification!',
    message:
      'Once our Support Team verifies your payment application, VIP Pro is automatically activated on your account.',
  },
  dash_05: {
    title: '🔔 {name}, Never Miss an Update at the Bell Icon',
    message:
      'Whenever a red badge appears on the Bell icon, tap to read new feature guides and account updates.',
  },

  // 10. CLIENT SERVICE / INCOME OPPORTUNITY
  income_01: {
    title: '💼 {name}, Promote Clients’ Videos Too!',
    message:
      'Grow your reach and offer TikTok & Facebook promotion services to friends, creators, and clients.',
  },
  income_02: {
    title: '🌟 {name}, Easy Way to Boost Others’ Videos',
    message:
      'Launch campaigns for any client using their public TikTok @username or Facebook video link from your account.',
  },
  income_03: {
    title: '🤝 {name}, Help Local Pages & Creators Grow!',
    message:
      'With up to 30 daily promotion orders, you can easily help partner pages and creators boost their reach.',
  },
  income_04: {
    title: '📲 {name}, Manage Multiple Profiles in One Account',
    message:
      'You are not limited to one profile—submit campaigns for any public TikTok or Facebook video URL.',
  },
  income_05: {
    title: '🚀 {name}, Effortless Client Campaign Tracking',
    message:
      'Every client campaign’s live progress and completion status stays neatly saved in your Campaigns tab.',
  },

  // 11. SPECIAL REMINDER
  reminder_01: {
    title: '⏰ {name}, Have You Checked Out VIP Benefits Yet?',
    message:
      'Review our 1-Year VIP Pro and 2-Year Ultra VIP plans and pick the subscription that fits your goals.',
  },
  reminder_02: {
    title: '🔔 {name}, Your Account Is Still on Free Mode',
    message:
      'Submit your preferred VIP plan application to unlock all 6 TikTok & Facebook promotion packages.',
  },
  reminder_03: {
    title: '📌 {name}, Easy Steps to Start Boosting!',
    message:
      'Apply for VIP Subscription, wait briefly for Support Team verification, and launch your first campaign right away.',
  },
  reminder_04: {
    title: '👑 {name}, 1-Year VIP Pro or 2-Year Ultra VIP?',
    message:
      'Choose the plan that matches your schedule—both include full unrestricted VIP promotion access.',
  },
  reminder_05: {
    title: '✨ {name}, Everything Is Ready for Your First Boost!',
    message:
      'Your account features are set up—just activate VIP membership to enable daily promotion orders.',
  },

  // 12. SUPPORT TEAM
  support_01: {
    title: '💬 {name}, Need Help with Anything?',
    message:
      'Message us directly on Telegram or WhatsApp anytime. The ViralBoost Pro Support Team is ready to help.',
  },
  support_02: {
    title: '🛟 {name}, Use the Direct Support Tab!',
    message:
      'Check instant Q&As in Support or reach our team on Telegram & WhatsApp for payment or VIP verification help.',
  },
  support_03: {
    title: '📲 {name}, Message Support for Any Help',
    message:
      'After submitting a subscription payment, contact our official Telegram or WhatsApp for fast support.',
  },
  support_04: {
    title: '❓ {name}, Quick Answers in One Tap',
    message:
      'Tap any question on the Support page to view refund guarantees, VIP benefits, and account guides.',
  },
  support_05: {
    title: '🛡️ {name}, Trusted 100% Refund Guarantee',
    message:
      'If a verified payment ever fails to deliver your subscription, our Support Team guarantees a 100% refund.',
  },
};

const CATEGORY_VARIANTS: Record<
  Exclude<LanguageCode, 'BN' | 'EN'>,
  Record<NotificationCategory, PushLocalizedText[]>
> = {
  HI: {
    welcome: [
      {
        title: '🎉 बधाई हो {name}!',
        message: 'ViralBoost Pro में आपका स्वागत है। यहाँ आप TikTok और Facebook वीडियो प्रमोशन की सभी सुविधाएँ आसानी से उपयोग कर सकते हैं।',
      },
      {
        title: '🚀 स्वागत है {name}, डैशबोर्ड तैयार है!',
        message: 'आपका अकाउंट लाइव है। TikTok और Facebook प्रमोशन फीचर्स देखें और अपनी पसंद का VIP प्लान चुनें।',
      },
    ],
    vip_subscription: [
      {
        title: '👑 {name}, VIP सब्सक्रिप्शन प्लान देखें!',
        message: '1-Year VIP Pro या 2-Year Ultra VIP चुनें और अनलिमिटेड प्रमोशन व प्रीमियम सुविधाएँ अनलॉक करें।',
      },
      {
        title: '💳 {name}, आसान पेमेंट से VIP पाएं!',
        message: 'सब्सक्रिप्शन आवेदन जमा करें—Support Team द्वारा जांच पूरी होते ही आपका VIP प्लान अपने-आप सक्रिय हो जाएगा।',
      },
    ],
    congratulations: [
      {
        title: '👑 बधाई हो {name}!',
        message: 'आपकी VIP सदस्यता सफलतापूर्वक सक्रिय हो गई है। अब TikTok और Facebook प्रमोशन व सभी प्रीमियम पैकेज उपयोग करें।',
      },
      {
        title: '🎊 {name}, आपका VIP Pro बैज अब लाइव है!',
        message: 'सभी प्रीमियम पैकेज और रोज़ाना 30 प्रमोशन ऑर्डर अनलॉक हो चुके हैं—अभी कैंपेन शुरू करें।',
      },
    ],
    promotion_benefits: [
      {
        title: '💎 {name}, VIP लेने के खास फायदे!',
        message: 'VIP सदस्यों को सभी प्रीमियम पैकेज, रोज़ाना 30 तक ऑर्डर और 1 मिनट में एक्टिव होने वाले कैंपेन मिलते हैं।',
      },
      {
        title: '📈 {name}, 1 मिनट में कैंपेन लाइव!',
        message: 'वीडियो ऑर्डर सबमिट करने के सिर्फ 1 मिनट बाद आपका कैंपेन स्वतः Active होकर डिलीवरी शुरू कर देता है।',
      },
    ],
    tiktok_promotion: [
      {
        title: '🎵 {name}, अपना TikTok वीडियो प्रमोट करें!',
        message: 'ViralBoost Pro में TikTok @username खोजें, वीडियो चुनें और पसंदीदा पैकेज से तुरंत बूस्ट शुरू करें।',
      },
      {
        title: '📲 {name}, सीधे TikTok लिंक से ऑर्डर दें!',
        message: 'अपने पब्लिक TikTok वीडियो का लिंक कॉपी करें और “नया कैंपेन” में पेस्ट करके बूस्ट चलाएँ।',
      },
    ],
    facebook_promotion: [
      {
        title: '📘 {name}, Facebook वीडियो व Reels प्रमोट करें!',
        message: 'अपने पब्लिक Facebook वीडियो या Reels का लिंक डालें और उपयुक्त ग्रोथ पैकेज चुनें।',
      },
      {
        title: '📣 {name}, Facebook पेज और पोस्ट बढ़ाएँ!',
        message: 'Page Spark, Reel Amplifier और Authority Max के साथ असली एंगेजमेंट और रीच पाएँ।',
      },
    ],
    campaign_management: [
      {
        title: '📊 {name}, सभी कैंपेन एक ही जगह देखें!',
        message: 'Campaigns टैब में अपने Active, Pending और Completed ऑर्डर की लाइव प्रगति ट्रैक करें।',
      },
      {
        title: '🔎 {name}, फ़िल्टर से तुरंत कैंपेन खोजें',
        message: 'ऊपर दिए गए फ़िल्टर का उपयोग करके चल रहे और पूरे हुए ऑर्डर की रीयल-टाइम स्थिति देखें।',
      },
    ],
    package_unlock: [
      {
        title: '🔓 {name}, 6 प्रीमियम पैकेज आपका इंतज़ार कर रहे हैं!',
        message: 'VIP प्लान सक्रिय करें और TikTok व Facebook के सभी स्टार्टर से मास्टर पैकेज अनलॉक करें।',
      },
      {
        title: '🔑 {name}, एक VIP पास से सभी पैकेज अनलॉक!',
        message: 'हर पैकेज के लिए अलग भुगतान नहीं—VIP सब्सक्रिप्शन लेते ही सभी 6 पैकेज खुल जाते हैं।',
      },
    ],
    creator_dashboard: [
      {
        title: '📱 {name}, Creator Dashboard से काम आसान करें!',
        message: 'होम और प्रोफ़ाइल से अपने कुल कैंपेन, सक्रिय प्रमोशन और VIP स्टेटस एक नज़र में देखें।',
      },
      {
        title: '🛡️ {name}, Support Team जांच के बाद स्वतः VIP शुरू!',
        message: 'पेमेंट आवेदन के बाद Support Team द्वारा जानकारी सत्यापित होते ही आपका VIP Pro अपने-आप सक्रिय हो जाएगा।',
      },
    ],
    income_opportunity: [
      {
        title: '💼 {name}, अपने साथ दूसरों के वीडियो भी प्रमोट करें!',
        message: 'दोस्तों और क्लाइंट्स को TikTok व Facebook प्रमोशन सेवा देकर अपने काम को आगे बढ़ाएँ।',
      },
      {
        title: '🤝 {name}, एक अकाउंट से कई प्रोफ़ाइल बूस्ट करें!',
        message: 'रोज़ाना 30 तक प्रमोशन ऑर्डर की मदद से क्लाइंट पेजों और क्रिएटर्स की रीच बढ़ाएँ।',
      },
    ],
    special_reminder: [
      {
        title: '⏰ {name}, क्या आपने VIP प्लान देखे?',
        message: 'VIP Pro (1 वर्ष) और Ultra VIP (2 वर्ष) की सुविधाएँ देखें और आज ही अपना प्लान चुनें।',
      },
      {
        title: '📌 {name}, प्रमोशन शुरू करने का आसान तरीका!',
        message: 'VIP आवेदन पूरा करें—Support Team की जांच के बाद अपने-आप VIP सक्रिय होगा और आप पहला कैंपेन लॉन्च कर पाएंगे।',
      },
    ],
    support_team: [
      {
        title: '💬 {name}, किसी मदद की ज़रूरत है?',
        message: 'Telegram या WhatsApp पर सीधे मैसेज करें। ViralBoost Pro सपोर्ट टीम हमेशा आपकी सहायता के लिए तैयार है।',
      },
      {
        title: '🛡️ {name}, 100% सुरक्षित व भरोसेमंद सपोर्ट!',
        message: 'पेमेंट के बाद सब्सक्रिप्शन न मिलने पर जाँच के बाद 100% रिफंड की गारंटी के साथ हमारी टीम साथ है।',
      },
    ],
  },
  MY: {
    welcome: [
      {
        title: '🎉 ဂုဏ်ယူပါတယ် {name}!',
        message: 'ViralBoost Pro မှ ကြိုဆိုပါတယ်။ TikTok နှင့် Facebook ဗီဒီယို ပရိုမိုးရှင်းအားလုံးကို လွယ်ကူစွာ အသုံးပြုနိုင်ပါပြီ။',
      },
      {
        title: '🚀 ကြိုဆိုပါတယ် {name}၊ Dashboard အသင့်ဖြစ်ပါပြီ!',
        message: 'သင့်အကောင့် အသက်ဝင်နေပါပြီ။ TikTok နှင့် Facebook ပရိုမိုးရှင်းများကို ကြည့်ရှုပြီး VIP Plan ရွေးချယ်ပါ။',
      },
    ],
    vip_subscription: [
      {
        title: '👑 {name}၊ VIP Subscription Plan များကို လေ့လာပါ!',
        message: 'VIP Pro (၁ နှစ်) သို့မဟုတ် Ultra VIP (၂ နှစ်) ကို ရွေးချယ်ပြီး ပရီမီယံ အခွင့်အရေးအားလုံးကို ဖွင့်လှစ်ပါ။',
      },
      {
        title: '💳 {name}၊ လွယ်ကူသော ငွေပေးချေမှုဖြင့် VIP ဖွင့်ပါ!',
        message: 'ငွေပေးချေမှု တင်သွင်းပြီး Support Team စစ်ဆေးပြီးသည်နှင့် VIP အလိုအလျောက် အသက်ဝင်ပါမည်။',
      },
    ],
    congratulations: [
      {
        title: '👑 ဂုဏ်ယူပါတယ် {name}!',
        message: 'သင့် VIP Membership အောင်မြင်စွာ စတင်လိုက်ပါပြီ။ TikTok နှင့် Facebook ပရိုမိုးရှင်းအားလုံးကို အသုံးပြုနိုင်ပါပြီ။',
      },
      {
        title: '🎊 {name}၊ သင့် VIP Pro Badge အသက်ဝင်နေပါပြီ!',
        message: 'ပရီမီယံ ပက်ကေ့ဂျ်အားလုံးနှင့် နေ့စဉ် အော်ဒါ ၃၀ အထိ ဖွင့်ပေးပြီးပါပြီ—ယခုပဲ စတင်လိုက်ပါ။',
      },
    ],
    promotion_benefits: [
      {
        title: '💎 {name}၊ VIP ယူခြင်းဖြင့် ရရှိမည့် အကျိုးကျေးဇူးများ!',
        message: 'VIP အဖွဲ့ဝင်များသည် ပရီမီယံ ပက်ကေ့ဂျ်အားလုံးနှင့် နေ့စဉ် အော်ဒါ ၃၀ အထိ အသုံးပြုနိုင်ပါသည်။',
      },
      {
        title: '📈 {name}၊ ၁ မိနစ်အတွင်း Campaign စတင်မည်!',
        message: 'ဗီဒီယို အော်ဒါတင်ပြီး ၁ မိနစ်အတွင်း သင့် Campaign သည် အလိုအလျောက် Active ဖြစ်လာပါမည်။',
      },
    ],
    tiktok_promotion: [
      {
        title: '🎵 {name}၊ သင့် TikTok ဗီဒီယိုကို ပရိုမိုးရှင်းလုပ်ပါ!',
        message: 'TikTok @username ဖြင့် ရှာဖွေပြီး ဗီဒီယိုနှင့် ပက်ကေ့ဂျ်ကို ရွေးချယ်ကာ အလွယ်တကူ Boost လုပ်နိုင်ပါသည်။',
      },
      {
        title: '📲 {name}၊ TikTok Link ဖြင့် တိုက်ရိုက် အော်ဒါတင်ပါ',
        message: 'TikTok ဗီဒီယို Link ကို ကူးယူပြီး Campaign အသစ်တွင် ထည့်သွင်းကာ ချက်ချင်း စတင်နိုင်ပါသည်။',
      },
    ],
    facebook_promotion: [
      {
        title: '📘 {name}၊ Facebook ဗီဒီယိုနှင့် Reels များကို Boost လုပ်ပါ!',
        message: 'သင့် Facebook Video သို့မဟုတ် Reels Link ကို ထည့်ပြီး သင့်တော်သော ပက်ကေ့ဂျ်ကို ရွေးချယ်ပါ။',
      },
      {
        title: '📣 {name}၊ Facebook Page နှင့် Post များကို မြှင့်တင်ပါ!',
        message: 'Page Spark၊ Reel Amplifier နှင့် Authority Max တို့ဖြင့် Engagement အစစ်အမှန်များ ရယူပါ။',
      },
    ],
    campaign_management: [
      {
        title: '📊 {name}၊ Campaign အားလုံးကို တစ်နေရာတည်းတွင် ကြည့်ပါ!',
        message: 'Campaigns Tab တွင် Active၊ Pending နှင့် Completed အခြေအနေများကို အချိန်နှင့်တပြေးညီ ကြည့်ရှုပါ။',
      },
      {
        title: '🔎 {name}၊ Filter ဖြင့် အော်ဒါများကို အမြန်ရှာပါ',
        message: 'အပေါ်ရှိ Filter များကို အသုံးပြုပြီး သင့်ပရိုမိုးရှင်း ရာခိုင်နှုန်းနှင့် တိုးတက်မှုကို ကြည့်ပါ။',
      },
    ],
    package_unlock: [
      {
        title: '🔓 {name}၊ ပရီမီယံ ပက်ကေ့ဂျ် ၆ ခု အသင့်ရှိနေပါပြီ!',
        message: 'VIP Plan ကို အသက်သွင်းပြီး TikTok နှင့် Facebook ပက်ကေ့ဂျ်အားလုံးကို ဖွင့်လှစ်အသုံးပြုပါ။',
      },
      {
        title: '🔑 {name}၊ VIP Pass တစ်ခုတည်းဖြင့် အားလုံးဖွင့်ပါ!',
        message: 'ပက်ကေ့ဂျ်တစ်ခုချင်း ဝယ်စရာမလိုဘဲ VIP ဝယ်ယူရုံဖြင့် ပက်ကေ့ဂျ် ၆ ခုလုံး ပွင့်သွားပါမည်။',
      },
    ],
    creator_dashboard: [
      {
        title: '📱 {name}၊ Creator Dashboard ဖြင့် လုပ်ငန်းများ လွယ်ကူစေပါ!',
        message: 'Home နှင့် Profile မှနေ၍ စုစုပေါင်း Campaign များနှင့် VIP သက်တမ်းကို တစ်ချက်တည်း ကြည့်ပါ။',
      },
      {
        title: '🛡️ {name}၊ Support Team စစ်ဆေးပြီး VIP အလိုအလျောက်ပွင့်မည်!',
        message: 'ငွေပေးချေပြီးနောက် Support Team မှ စစ်ဆေးအတည်ပြုသည်နှင့် သင့်အကောင့်တွင် VIP အလိုအလျောက် ပွင့်သွားပါမည်။',
      },
    ],
    income_opportunity: [
      {
        title: '💼 {name}၊ မိမိအပြင် အခြားသူများ၏ ဗီဒီယိုကိုပါ ပရိုမိုးရှင်းလုပ်ပါ!',
        message: 'မိတ်ဆွေများနှင့် Client များအတွက် TikTok နှင့် Facebook ပရိုမိုးရှင်း ဝန်ဆောင်မှု ပေးနိုင်ပါသည်။',
      },
      {
        title: '🤝 {name}၊ အကောင့်တစ်ခုတည်းဖြင့် Profile များစွာ Boost လုပ်ပါ!',
        message: 'နေ့စဉ် အော်ဒါ ၃၀ အထိ ရှိသောကြောင့် Creator များနှင့် Page များကို ကူညီမြှင့်တင်ပေးနိုင်ပါသည်။',
      },
    ],
    special_reminder: [
      {
        title: '⏰ {name}၊ VIP အခွင့်အရေးများကို ကြည့်ပြီးပြီလား?',
        message: 'VIP Pro (၁ နှစ်) နှင့် Ultra VIP (၂ နှစ်) Plan များကို ကြည့်ရှုပြီး နှစ်သက်ရာ ရွေးချယ်ပါ။',
      },
      {
        title: '📌 {name}၊ ပရိုမိုးရှင်း စတင်ရန် လွယ်ကူသော အဆင့်များ!',
        message: 'VIP Subscription လျှောက်ထားပြီး Support Team စစ်ဆေးပြီးသည်နှင့် ပထမဆုံး Campaign ကို စတင်နိုင်ပါသည်။',
      },
    ],
    support_team: [
      {
        title: '💬 {name}၊ အကူအညီ လိုအပ်ပါသလား?',
        message: 'Telegram သို့မဟုတ် WhatsApp မှတစ်ဆင့် တိုက်ရိုက် မက်ဆေ့ချ်ပို့ပါ။ Support Team မှ ကူညီပေးပါမည်။',
      },
      {
        title: '🛡️ {name}၊ စိတ်ချရသော ၁၀၀% ငွေပြန်အမ်းအာမခံ!',
        message: 'ငွေပေးချေပြီး Subscription မရရှိပါက စစ်ဆေးပြီး ၁၀၀% ငွေပြန်အမ်းပေးမည့် Support ရှိပါသည်။',
      },
    ],
  },
  AR: {
    welcome: [
      {
        title: '🎉 تهانينا {name}!',
        message: 'مرحبًا بك في ViralBoost Pro. يمكنك الآن استخدام جميع ميزات ترويج فيديوهات TikTok وFacebook بسهولة.',
      },
      {
        title: '🚀 أهلاً {name}، لوحة التحكم جاهزة الآن!',
        message: 'حسابك نشط الآن. استكشف خدمات الترويج واختر باقة VIP المناسبة لك.',
      },
    ],
    vip_subscription: [
      {
        title: '👑 {name}، تعرّف على باقات اشتراك VIP!',
        message: 'اختر باقة VIP Pro لمدة عام أو Ultra VIP لمدة عامين للاستمتاع بحملات غير محدودة ومزايا احترافية.',
      },
      {
        title: '💳 {name}، تفعيل تلقائي لعضوية VIP بعد المراجعة!',
        message: 'أرسل طلب الاشتراك، وبمجرد تحقق فريق Support Team من الدفع سيتم تفعيل عضوية VIP تلقائيًا.',
      },
    ],
    congratulations: [
      {
        title: '👑 تهانينا {name}!',
        message: 'تم تفعيل عضوية VIP بنجاح! استمتع الآن بجميع باقات الترويج على TikTok وFacebook.',
      },
      {
        title: '🎊 {name}، شارة VIP Pro نشطة الآن!',
        message: 'تم فتح جميع الباقات المميزة وإتاحة حتى 30 طلب ترويج يومياً—ابدأ حملتك الأولى الآن.',
      },
    ],
    promotion_benefits: [
      {
        title: '💎 {name}، ما هي مزايا عضوية VIP؟',
        message: 'يحصل أعضاء VIP على جميع الباقات المميزة، وحتى 30 طلب ترويج يومياً، وحملات غير محدودة.',
      },
      {
        title: '📈 {name}، تتحول الحملة إلى نشطة خلال دقيقة!',
        message: 'بعد إرسال أي طلب ترويج، تتم المراجعة خلال دقيقة واحدة ثم يبدأ التنفيذ تلقائياً.',
      },
    ],
    tiktok_promotion: [
      {
        title: '🎵 {name}، هل تريد ترويج فيديو TikTok؟',
        message: 'ابحث عبر @username في TikTok أو الصق رابط الفيديو واختر باقة النمو المناسبة لك.',
      },
      {
        title: '📲 {name}، اطلب الترويج مباشرة عبر رابط TikTok',
        message: 'انسخ رابط الفيديو العام وألصقه في “حملة جديدة” لبدء الترويج فوراً.',
      },
    ],
    facebook_promotion: [
      {
        title: '📘 {name}، روّج لفيديوهات وReels فيسبوك بسهولة!',
        message: 'أدخل رابط الفيديو أو Reels العام واختر الباقة المناسبة لزيادة المشاهدات والتفاعل.',
      },
      {
        title: '📣 {name}، طوّر صفحتك ومنشوراتك على Facebook!',
        message: 'استخدم باقات Page Spark وReel Amplifier وAuthority Max للوصول إلى جمهور أوسع.',
      },
    ],
    campaign_management: [
      {
        title: '📊 {name}، جميع حملاتك في مكان واحد!',
        message: 'تابع حالة حملاتك النشطة وقيد الانتظار والمكتملة لحظياً من تبويب الحملات.',
      },
      {
        title: '🔎 {name}، اعثر على حملاتك بسرعة عبر الفلاتر',
        message: 'استخدم فلاتر الكل والنشط والمكتمل لمتابعة نسب التوصيل والإحصائيات بوضوح.',
      },
    ],
    package_unlock: [
      {
        title: '🔓 {name}، 6 باقات احترافية بانتظارك!',
        message: 'فعّل اشتراك VIP لفتح جميع باقات TikTok وFacebook من المستوى الأساسي حتى الاحترافي.',
      },
      {
        title: '🔑 {name}، تذكرة VIP واحدة تفتح كل الباقات!',
        message: 'لا حاجة للدفع لكل باقة على حدة—بمجرد تفعيل VIP تُفتح جميع الباقات فوراً.',
      },
    ],
    creator_dashboard: [
      {
        title: '📱 {name}، أدر أعمالك من لوحة Creator Dashboard!',
        message: 'استعرض إجمالي حملاتك وحالة اشتراكك بوضوح من الصفحتين الرئيسية والملف الشخصي.',
      },
      {
        title: '🛡️ {name}، تفعيل VIP تلقائيًا عبر Support Team!',
        message: 'بعد إرسال الدفع، يقوم فريق Support Team بالتحقق وتفعيل VIP Pro في حسابك تلقائيًا.',
      },
    ],
    income_opportunity: [
      {
        title: '💼 {name}، قدّم خدمات الترويج للعملاء أيضاً!',
        message: 'يمكنك إطلاق حملات TikTok وFacebook لأصدقائك وعملائك مباشرة من حسابك.',
      },
      {
        title: '🤝 {name}، أدر عدة حسابات من حساب واحد!',
        message: 'بإتاحة حتى 30 طلباً يومياً، ساعد الصفحات وصناع المحتوى على زيادة انتشارهم.',
      },
    ],
    special_reminder: [
      {
        title: '⏰ {name}، هل اطلعت على مزايا VIP؟',
        message: 'راجع خطط VIP Pro وUltra VIP واختر الاشتراك الأنسب لتنمية محتواك.',
      },
      {
        title: '📌 {name}، خطوات سهلة لبدء الترويج!',
        message: 'قدّم طلب VIP وبعد مراجعة Support Team سيتم التفعيل تلقائيًا لبدء أول حملة ترويج.',
      },
    ],
    support_team: [
      {
        title: '💬 {name}، هل تحتاج إلى مساعدة؟',
        message: 'راسلنا مباشرة عبر Telegram أو WhatsApp. فريق دعم ViralBoost Pro جاهز لمساعدتك.',
      },
      {
        title: '🛡️ {name}، دعم موثوق وضمان استرداد 100%!',
        message: 'في حال عدم تفعيل الاشتراك بعد التحقق من الدفع، نضمن لك استرداد المبلغ بالكامل 100%.',
      },
    ],
  },
  MS: {
    welcome: [
      {
        title: '🎉 Tahniah {name}!',
        message: 'Selamat datang ke ViralBoost Pro. Nikmati semua kemudahan promosi video TikTok & Facebook dengan mudah.',
      },
      {
        title: '🚀 Selamat datang {name}, Papan Pemuka Kini Sedia!',
        message: 'Akaun anda sudah aktif. Terokai ciri promosi TikTok & Facebook dan pilih pelan VIP pilihan anda.',
      },
    ],
    vip_subscription: [
      {
        title: '👑 {name}, Ketahui Pelan Langganan VIP!',
        message: 'Pilih pelan VIP Pro (1 Tahun) atau Ultra VIP (2 Tahun) untuk menikmati kempen tanpa had dan ciri premium.',
      },
      {
        title: '💳 {name}, Pembayaran Mudah untuk Akses VIP!',
        message: 'Hantar butiran pembayaran dan Support Team akan mengesahkan serta mengaktifkan VIP anda secara automatik.',
      },
    ],
    congratulations: [
      {
        title: '👑 Tahniah {name}!',
        message: 'Keahlian VIP anda kini aktif! Gunakan semua promosi TikTok & Facebook serta pakej premium anda sekarang.',
      },
      {
        title: '🎊 {name}, Lencana VIP Pro Anda Kini Aktif!',
        message: 'Semua pakej premium dan sehingga 30 pesanan promosi harian telah dibuka—mulakan kempen sekarang.',
      },
    ],
    promotion_benefits: [
      {
        title: '💎 {name}, Kelebihan Menjadi Ahli VIP!',
        message: 'Ahli VIP mendapat semua pakej premium, sehingga 30 pesanan sehari, dan kempen tanpa had.',
      },
      {
        title: '📈 {name}, Kempen Aktif Dalam 1 Minit!',
        message: 'Selepas menghantar pesanan video, semakan mengambil masa 1 minit sebelum kempen berjalan automatik.',
      },
    ],
    tiktok_promotion: [
      {
        title: '🎵 {name}, Ingin Promosikan Video TikTok Anda?',
        message: 'Cari @username TikTok anda di ViralBoost Pro, pilih video dan lancarkan pakej pilihan dengan mudah.',
      },
      {
        title: '📲 {name}, Pesan Terus Melalui Pautan TikTok',
        message: 'Salin pautan video TikTok anda dan tampal dalam “Kempen Baharu” untuk mula mempromosi serta-merta.',
      },
    ],
    facebook_promotion: [
      {
        title: '📘 {name}, Terokai Promosi Video & Reels Facebook!',
        message: 'Masukkan pautan Video atau Reels Facebook awam anda dan pilih pakej pertumbuhan yang sesuai.',
      },
      {
        title: '📣 {name}, Tingkatkan Halaman & Siaran Facebook Anda!',
        message: 'Gunakan pakej Page Spark, Reel Amplifier dan Authority Max untuk jana interaksi sebenar.',
      },
    ],
    campaign_management: [
      {
        title: '📊 {name}, Semua Kempen Anda Di Satu Tempat!',
        message: 'Pantau status kempen Aktif, Menunggu dan Selesai secara langsung dalam tab Kempen.',
      },
      {
        title: '🔎 {name}, Cari Kempen Pantas Dengan Penapis',
        message: 'Gunakan penapis Semua, Aktif, Selesai dan Menunggu di bahagian atas untuk menyemak kemajuan.',
      },
    ],
    package_unlock: [
      {
        title: '🔓 {name}, 6 Pakej Premium Menanti Anda!',
        message: 'Aktifkan pelan VIP anda untuk membuka semua pakej pertumbuhan TikTok & Facebook.',
      },
      {
        title: '🔑 {name}, Satu Pas VIP Membuka Semua Pakej!',
        message: 'Tidak perlu bayar setiap pakej berasingan—sekali langganan VIP aktif, semua 6 pakej terbuka.',
      },
    ],
    creator_dashboard: [
      {
        title: '📱 {name}, Mudahkan Kerja Dengan Papan Pemuka Pencipta!',
        message: 'Lihat jumlah kempen, promosi aktif dan status VIP anda dengan cepat dari Laman Utama dan Profil.',
      },
      {
        title: '🛡️ {name}, Pengaktifan VIP Automatik Oleh Support Team!',
        message: 'Selepas pembayaran dihantar, Support Team akan menyemak dan mengaktifkan VIP Pro secara automatik.',
      },
    ],
    income_opportunity: [
      {
        title: '💼 {name}, Promosikan Video Rakan & Pelanggan Juga!',
        message: 'Tawarkan perkhidmatan promosi TikTok & Facebook kepada rakan dan pelanggan terus dari akaun anda.',
      },
      {
        title: '🤝 {name}, Urus Pelbagai Profil Dalam Satu Akaun!',
        message: 'Dengan had sehingga 30 pesanan sehari, bantu pencipta lain dan halaman tempatan berkembang.',
      },
    ],
    special_reminder: [
      {
        title: '⏰ {name}, Sudahkah Anda Melihat Kelebihan VIP?',
        message: 'Semak pelan VIP Pro (1 Tahun) dan Ultra VIP (2 Tahun) dan pilih langganan terbaik anda.',
      },
      {
        title: '📌 {name}, Langkah Mudah Untuk Mula Boost!',
        message: 'Mohon langganan VIP, tunggu semakan Support Team, dan lancarkan kempen pertama anda hari ini.',
      },
    ],
    support_team: [
      {
        title: '💬 {name}, Perlukan Sebarang Bantuan?',
        message: 'Mesej kami terus di Telegram atau WhatsApp. Pasukan Sokongan ViralBoost Pro sedia membantu anda.',
      },
      {
        title: '🛡️ {name}, Sokongan Dipercayai & Jaminan Pulangan 100%!',
        message: 'Jika pembayaran yang disahkan gagal mengaktifkan langganan, kami menjamin pulangan wang 100%.',
      },
    ],
  },
};

const EXTRA_SYSTEM_MESSAGES: Record<
  Exclude<LanguageCode, 'BN'>,
  {
    paymentSubmittedTitle: string;
    paymentSubmittedMsg: string;
    cardSubmittedTitle: string;
    cardSubmittedMsg: string;
    vipActivatedTitle: string;
    vipActivatedMsg: string;
    paymentDeclinedTitle: string;
    paymentDeclinedMsg: string;
    ticketReplyTitle: string;
    ticketReplyMsg: string;
    genericTitle: string;
    genericMsg: string;
  }
> = {
  EN: {
    paymentSubmittedTitle: 'Payment Verification Submitted',
    paymentSubmittedMsg: 'Your payment details have been submitted for verification.',
    cardSubmittedTitle: 'Card Subscription Submitted',
    cardSubmittedMsg: 'Your card subscription has been submitted for verification. VIP Pro activates in 1–2 hours.',
    vipActivatedTitle: 'VIP Membership Activated!',
    vipActivatedMsg: 'Your VIP subscription is now active! Launch unlimited campaigns now.',
    paymentDeclinedTitle: 'Payment Verification Declined',
    paymentDeclinedMsg: 'Your payment could not be verified. Please contact Support.',
    ticketReplyTitle: 'Support Ticket Reply',
    ticketReplyMsg: 'Your support ticket status has been updated by our team.',
    genericTitle: 'ViralBoost Pro Update',
    genericMsg: 'Check your account dashboard for the latest update.',
  },
  HI: {
    paymentSubmittedTitle: 'पेमेंट जानकारी जमा हो गई है',
    paymentSubmittedMsg: 'आपका पेमेंट विवरण सत्यापन के लिए जमा कर दिया गया है।',
    cardSubmittedTitle: 'कार्ड सब्सक्रिप्शन आवेदन जमा हुआ',
    cardSubmittedMsg: 'आपका कार्ड आवेदन सत्यापन के लिए जमा हुआ है। 1–2 घंटे में VIP Pro सक्रिय हो जाएगा।',
    vipActivatedTitle: 'VIP सदस्यता सक्रिय हो गई!',
    vipActivatedMsg: 'आपका VIP सब्सक्रिप्शन अब सक्रिय है! अभी अनलिमिटेड कैंपेन शुरू करें।',
    paymentDeclinedTitle: 'पेमेंट सत्यापन अस्वीकृत',
    paymentDeclinedMsg: 'आपका पेमेंट सत्यापित नहीं हो सका। कृपया सपोर्ट से संपर्क करें।',
    ticketReplyTitle: 'सपोर्ट टिकट उत्तर',
    ticketReplyMsg: 'आपकी सपोर्ट टिकट की स्थिति हमारी टीम द्वारा अपडेट कर दी गई है।',
    genericTitle: 'ViralBoost Pro अपडेट',
    genericMsg: 'नवीनतम अपडेट के लिए अपना डैशबोर्ड देखें।',
  },
  MY: {
    paymentSubmittedTitle: 'ငွေပေးချေမှု အချက်အလက် တင်သွင်းပြီးပါပြီ',
    paymentSubmittedMsg: 'သင့်ငွေပေးချေမှု အချက်အလက်ကို စစ်ဆေးရန် တင်သွင်းပြီးပါပြီ။',
    cardSubmittedTitle: 'ကတ်ဖြင့် VIP လျှောက်ထားမှု တင်သွင်းပြီးပါပြီ',
    cardSubmittedMsg: 'သင့်ကတ်လျှောက်ထားမှုကို စစ်ဆေးနေပါသည်။ ၁–၂ နာရီအတွင်း VIP Pro အသက်ဝင်ပါမည်।',
    vipActivatedTitle: 'VIP Membership အသက်ဝင်ပါပြီ!',
    vipActivatedMsg: 'သင့် VIP Subscription စတင်ပါပြီ! အကန့်အသတ်မရှိ Campaign များ စတင်လိုက်ပါ။',
    paymentDeclinedTitle: 'ငွေပေးချေမှု အတည်မပြုနိုင်ပါ',
    paymentDeclinedMsg: 'သင့်ငွေပေးချေမှုကို အတည်မပြုနိုင်ပါ။ ကျေးဇူးပြု၍ Support ကို ဆက်သွယ်ပါ။',
    ticketReplyTitle: 'Support Ticket ပြန်ကြားချက်',
    ticketReplyMsg: 'သင့် Support Ticket အခြေအနေကို အပ်ဒိတ်လုပ်ပြီးပါပြီ။',
    genericTitle: 'ViralBoost Pro အသိပေးချက်',
    genericMsg: 'နောက်ဆုံးရ အချက်အလက်များအတွက် Dashboard ကို စစ်ဆေးပါ။',
  },
  AR: {
    paymentSubmittedTitle: 'تم إرسال بيانات الدفع للتحقق',
    paymentSubmittedMsg: 'تم إرسال تفاصيل الدفع الخاصة بك للمراجعة والتحقق.',
    cardSubmittedTitle: 'تم إرسال طلب اشتراك البطاقة',
    cardSubmittedMsg: 'تم إرسال طلب البطاقة للتحقق. سيتم تفعيل VIP Pro خلال 1–2 ساعة.',
    vipActivatedTitle: 'تم تفعيل عضوية VIP!',
    vipActivatedMsg: 'اشتراكك في VIP نشط الآن! يمكنك إطلاق حملات غير محدودة فوراً.',
    paymentDeclinedTitle: 'تم رفض التحقق من الدفع',
    paymentDeclinedMsg: 'تعذر التحقق من دفعتك. يرجى التواصل مع فريق الدعم.',
    ticketReplyTitle: 'رد جديد على تذكرة الدعم',
    ticketReplyMsg: 'تم تحديث حالة تذكرة الدعم الخاصة بك من قبل فريقنا.',
    genericTitle: 'تحديث ViralBoost Pro',
    genericMsg: 'تفقد لوحة حسابك للاطلاع على أحدث المستجدات.',
  },
  MS: {
    paymentSubmittedTitle: 'Pengesahan Pembayaran Dihantar',
    paymentSubmittedMsg: 'Butiran pembayaran anda telah dihantar untuk pengesahan.',
    cardSubmittedTitle: 'Langganan Kad Dihantar',
    cardSubmittedMsg: 'Permohonan kad anda telah dihantar untuk pengesahan. VIP Pro aktif dalam 1–2 jam.',
    vipActivatedTitle: 'Keahlian VIP Diaktifkan!',
    vipActivatedMsg: 'Langganan VIP anda kini aktif! Lancarkan kempen tanpa had sekarang.',
    paymentDeclinedTitle: 'Pengesahan Pembayaran Ditolak',
    paymentDeclinedMsg: 'Pembayaran anda tidak dapat disahkan. Sila hubungi Sokongan.',
    ticketReplyTitle: 'Balasan Tiket Sokongan',
    ticketReplyMsg: 'Status tiket sokongan anda telah dikemas kini oleh pasukan kami.',
    genericTitle: 'Kemas Kini ViralBoost Pro',
    genericMsg: 'Semak papan pemuka akaun anda untuk kemas kini terkini.',
  },
};

export function extractNameFromBengaliNotification(
  title: string,
  fallbackUserName?: string | null,
): string {
  if (fallbackUserName && fallbackUserName.trim()) {
    return fallbackUserName.trim();
  }
  // Common Bengali greeting patterns in push templates:
  // "🎉 অভিনন্দন Name!" or "👑 Name, ..." or "⚡ Name — ..."
  const cleaned = title
    .replace(/^[^\p{L}\p{N}]+/gu, '')
    .trim();
  const congratsMatch = cleaned.match(/^(?:অভিনন্দন|স্বাগতম|হ্যালো|দারুণ শুরু)\s+([^!,—–\n]+)/u);
  if (congratsMatch && congratsMatch[1]) {
    return congratsMatch[1].trim();
  }
  const commaMatch = cleaned.match(/^([^!,—–\n]{2,32})[,—–]/u);
  if (commaMatch && commaMatch[1]) {
    return commaMatch[1].trim();
  }
  return 'Creator';
}

export function translatePushTemplate(
  tplId: string | undefined,
  category: NotificationCategory | undefined,
  lang: LanguageCode,
  userName: string,
): PushLocalizedText | null {
  if (lang === 'BN') return null;
  const safeName = userName.trim() || 'Creator';

  if (lang === 'EN') {
    if (tplId && EN_TEMPLATES[tplId]) {
      const tpl = EN_TEMPLATES[tplId];
      return {
        title: tpl.title.replace(/\{name\}/g, safeName),
        message: tpl.message.replace(/\{name\}/g, safeName),
      };
    }
    if (category) {
      const byCategory = Object.entries(EN_TEMPLATES).find(([id]) => {
        if (category === 'welcome') return id.startsWith('welcome_');
        if (category === 'vip_subscription') return id.startsWith('vip_');
        if (category === 'congratulations') return id.startsWith('congrats_');
        if (category === 'promotion_benefits') return id.startsWith('benefits_');
        if (category === 'tiktok_promotion') return id.startsWith('tiktok_');
        if (category === 'facebook_promotion') return id.startsWith('fb_');
        if (category === 'campaign_management') return id.startsWith('camp_');
        if (category === 'package_unlock') return id.startsWith('unlock_');
        if (category === 'creator_dashboard') return id.startsWith('dash_');
        if (category === 'income_opportunity') return id.startsWith('income_');
        if (category === 'special_reminder') return id.startsWith('reminder_');
        return id.startsWith('support_');
      });
      if (byCategory) {
        return {
          title: byCategory[1].title.replace(/\{name\}/g, safeName),
          message: byCategory[1].message.replace(/\{name\}/g, safeName),
        };
      }
    }
    return null;
  }

  const cat: NotificationCategory =
    category ||
    (tplId?.startsWith('welcome_')
      ? 'welcome'
      : tplId?.startsWith('vip_')
      ? 'vip_subscription'
      : tplId?.startsWith('congrats_')
      ? 'congratulations'
      : tplId?.startsWith('benefits_')
      ? 'promotion_benefits'
      : tplId?.startsWith('tiktok_')
      ? 'tiktok_promotion'
      : tplId?.startsWith('fb_')
      ? 'facebook_promotion'
      : tplId?.startsWith('camp_')
      ? 'campaign_management'
      : tplId?.startsWith('unlock_')
      ? 'package_unlock'
      : tplId?.startsWith('dash_')
      ? 'creator_dashboard'
      : tplId?.startsWith('income_')
      ? 'income_opportunity'
      : tplId?.startsWith('reminder_')
      ? 'special_reminder'
      : 'support_team');

  const variants = CATEGORY_VARIANTS[lang]?.[cat];
  if (!variants || variants.length === 0) return null;
  const numMatch = tplId?.match(/_(\d+)$/);
  const idx = numMatch ? (Math.max(1, parseInt(numMatch[1], 10)) - 1) % variants.length : 0;
  const chosen = variants[idx];
  return {
    title: chosen.title.replace(/\{name\}/g, safeName),
    message: chosen.message.replace(/\{name\}/g, safeName),
  };
}

export type EventNotificationKind =
  | 'login'
  | 'campaign_pending'
  | 'campaign_approved'
  | 'country_changed';

const COUNTRY_NOTIF_META: Record<
  string,
  { flag: string; nativeName: string; englishName: string; currency: string; lang: LanguageCode }
> = {
  BD: { flag: '🇧🇩', nativeName: 'বাংলাদেশ', englishName: 'Bangladesh', currency: 'BDT ৳', lang: 'BN' },
  IN: { flag: '🇮🇳', nativeName: 'भारत', englishName: 'India', currency: 'INR ₹', lang: 'HI' },
  MM: { flag: '🇲🇲', nativeName: 'မြန်မာ', englishName: 'Myanmar', currency: 'MMK Ks', lang: 'MY' },
  US: { flag: '🇺🇸', nativeName: 'United States', englishName: 'United States', currency: 'USD $', lang: 'EN' },
  SA: { flag: '🇸🇦', nativeName: 'العربية السعودية', englishName: 'Saudi Arabia', currency: 'SAR ﷼', lang: 'AR' },
  MY: { flag: '🇲🇾', nativeName: 'Malaysia', englishName: 'Malaysia', currency: 'MYR RM', lang: 'MS' },
};

const EVENT_NOTIFICATION_TEMPLATES: Record<
  LanguageCode,
  Record<EventNotificationKind, PushLocalizedText>
> = {
  BN: {
    login: {
      title: '👋 স্বাগতম {name}! সফল লগইন সম্পন্ন',
      message:
        'আপনি আপনার ViralBoost Pro অ্যাকাউন্টে সফলভাবে লগইন করেছেন। সব প্রমোশন ও নোটিফিকেশন আপডেট এখন লাইভ রয়েছে।',
    },
    campaign_pending: {
      title: '⏳ অর্ডার পেন্ডিংয়ে রয়েছে ({pkg})',
      message:
        '{name}, আপনার {platform} প্রমোশন অর্ডারটি পেন্ডিংয়ে রয়েছে (পর্যালোচনার অধীনে)। ১ মিনিটের মধ্যেই প্রমোশন অনুমোদিত হয়ে সক্রিয় হবে।',
    },
    campaign_approved: {
      title: '✅ প্রমোশন অনুমোদিত হয়েছে! ({pkg})',
      message:
        'অভিনন্দন {name}! আপনার {platform} প্রমোশন ({pkg}) অনুমোদিত হয়ে সক্রিয় হয়েছে এবং রিয়েল-টাইম ডেলিভারি শুরু হয়েছে।',
    },
    country_changed: {
      title: '{flag} দেশ ও ভাষা নির্ধারিত হয়েছে ({country})',
      message:
        'আপনার অ্যাপের দেশ এখন {country} ({currency}) এবং ভাষা বাংলা হিসেবে স্থায়ীভাবে সেট করা হয়েছে। আপনি যেকোনো সময় এটি পরিবর্তন করতে পারবেন।',
    },
  },
  EN: {
    login: {
      title: '👋 Welcome Back, {name}!',
      message:
        'You have successfully signed in to your ViralBoost Pro account. All promotion tools and live notifications are active.',
    },
    campaign_pending: {
      title: '⏳ Order Pending Review ({pkg})',
      message:
        '{name}, your {platform} promotion order is currently pending review. It will be approved and activated within 1 minute.',
    },
    campaign_approved: {
      title: '✅ Promotion Approved & Active! ({pkg})',
      message:
        'Congratulations {name}! Your {platform} promotion ({pkg}) has been approved and is now actively delivering in real time.',
    },
    country_changed: {
      title: '{flag} Country & Language Updated ({country})',
      message:
        'Your region is now permanently set to {country} ({currency}) in English. You can switch your country anytime from Settings or the header.',
    },
  },
  HI: {
    login: {
      title: '👋 स्वागत है, {name}!',
      message:
        'आपने अपने ViralBoost Pro अकाउंट में सफलतापूर्वक लॉगिन कर लिया है। सभी प्रमोशन टूल और लाइव नोटिफिकेशन सक्रिय हैं।',
    },
    campaign_pending: {
      title: '⏳ ऑर्डर पेंडिंग में है ({pkg})',
      message:
        '{name}, आपका {platform} प्रमोशन ऑर्डर अभी समीक्षा के लिए पेंडिंग है। 1 मिनट के भीतर यह अनुमोदित होकर सक्रिय हो जाएगा।',
    },
    campaign_approved: {
      title: '✅ प्रमोशन अनुमोदित और सक्रिय! ({pkg})',
      message:
        'बधाई हो {name}! आपका {platform} प्रमोशन ({pkg}) अनुमोदित होकर सक्रिय हो गया है और लाइव डिलीवरी शुरू हो चुकी है।',
    },
    country_changed: {
      title: '{flag} देश और भाषा सेट हो गई ({country})',
      message:
        'आपका क्षेत्र अब स्थायी रूप से {country} ({currency}) और भाषा हिंदी पर सेट हो गया है। आप इसे कभी भी बदल सकते हैं।',
    },
  },
  MY: {
    login: {
      title: '👋 ကြိုဆိုပါတယ် {name}!',
      message:
        'သင့် ViralBoost Pro အကောင့်သို့ အောင်မြင်စွာ ဝင်ရောက်ပြီးပါပြီ။ ပရိုမိုးရှင်းနှင့် အသိပေးချက်များ အသင့်ဖြစ်နေပါပြီ။',
    },
    campaign_pending: {
      title: '⏳ အော်ဒါ စောင့်ဆိုင်းဆဲဖြစ်ပါသည် ({pkg})',
      message:
        '{name}၊ သင့် {platform} ပရိုမိုးရှင်း အော်ဒါသည် စစ်ဆေးနေဆဲ (Pending) ဖြစ်ပါသည်။ ၁ မိနစ်အတွင်း အတည်ပြုပြီး စတင်ပါမည်။',
    },
    campaign_approved: {
      title: '✅ ပရိုမိုးရှင်း အတည်ပြုပြီး စတင်ပါပြီ! ({pkg})',
      message:
        'ဂုဏ်ယူပါတယ် {name}! သင့် {platform} ပရိုမိုးရှင်း ({pkg}) ကို အတည်ပြုပြီး အသက်ဝင်နေပြီဖြစ်၍ စတင်ပို့ဆောင်နေပါပြီ။',
    },
    country_changed: {
      title: '{flag} နိုင်ငံနှင့် ဘာသာစကား ပြောင်းလဲပြီးပါပြီ ({country})',
      message:
        'သင့်အက်ပ်ဒေသကို {country} ({currency}) နှင့် မြန်မာဘာသာအဖြစ် အမြဲတမ်း သတ်မှတ်ပြီးပါပြီ။ အချိန်မရွေး ပြန်ပြောင်းနိုင်ပါသည်။',
    },
  },
  AR: {
    login: {
      title: '👋 مرحباً بعودتك، {name}!',
      message:
        'تم تسجيل دخولك بنجاح إلى حساب ViralBoost Pro. جميع أدوات الترويج والإشعارات المباشرة نشطة الآن.',
    },
    campaign_pending: {
      title: '⏳ الطلب قيد الانتظار ({pkg})',
      message:
        '{name}، طلب ترويج {platform} الخاص بك قيد المراجعة حالياً. سيتم اعتماده وتفعيله خلال دقيقة واحدة.',
    },
    campaign_approved: {
      title: '✅ تم اعتماد الترويج وتفعيله! ({pkg})',
      message:
        'تهانينا {name}! تم اعتماد حملة {platform} ({pkg}) وهي نشطة الآن وبدأ التوصيل الفعلي مباشرة.',
    },
    country_changed: {
      title: '{flag} تم تحديث الدولة واللغة ({country})',
      message:
        'تم ضبط منطقتك بشكل دائم إلى {country} ({currency}) باللغة العربية. يمكنك تغيير الدولة في أي وقت.',
    },
  },
  MS: {
    login: {
      title: '👋 Selamat Kembali, {name}!',
      message:
        'Anda telah berjaya log masuk ke akaun ViralBoost Pro anda. Semua alat promosi dan notifikasi langsung kini aktif.',
    },
    campaign_pending: {
      title: '⏳ Pesanan Dalam Semakan ({pkg})',
      message:
        '{name}, pesanan promosi {platform} anda sedang menunggu semakan. Ia akan diluluskan dan diaktifkan dalam masa 1 minit.',
    },
    campaign_approved: {
      title: '✅ Promosi Diluluskan & Aktif! ({pkg})',
      message:
        'Tahniah {name}! Promosi {platform} ({pkg}) anda telah diluluskan, kini aktif dan penghantaran masa nyata telah bermula.',
    },
    country_changed: {
      title: '{flag} Negara & Bahasa Dikemas Kini ({country})',
      message:
        'Wilayah anda kini ditetapkan secara kekal ke {country} ({currency}) dalam Bahasa Melayu. Anda boleh menukarnya bila-bila masa.',
    },
  },
};

export function formatEventNotification(
  kind: EventNotificationKind,
  lang: LanguageCode,
  params: {
    name?: string | null;
    platform?: 'tiktok' | 'facebook';
    packageName?: string;
    countryCode?: string;
  },
): PushLocalizedText {
  const dict = EVENT_NOTIFICATION_TEMPLATES[lang] || EVENT_NOTIFICATION_TEMPLATES.EN;
  const tpl = dict[kind] || EVENT_NOTIFICATION_TEMPLATES.EN[kind];
  const safeName = (params.name || '').trim() || 'Creator';
  const platformLabel = params.platform === 'facebook' ? 'Facebook' : 'TikTok';
  const safePkg = (params.packageName || '').trim() || `${platformLabel} Boost`;
  const cMeta = COUNTRY_NOTIF_META[params.countryCode || 'US'] || COUNTRY_NOTIF_META.US;
  const countryLabel = lang === cMeta.lang ? cMeta.nativeName : cMeta.englishName;

  const applyVars = (s: string) =>
    s
      .replace(/\{name\}/g, safeName)
      .replace(/\{platform\}/g, platformLabel)
      .replace(/\{pkg\}/g, safePkg)
      .replace(/\{flag\}/g, cMeta.flag)
      .replace(/\{country\}/g, countryLabel)
      .replace(/\{currency\}/g, cMeta.currency);

  return {
    title: applyVars(tpl.title),
    message: applyVars(tpl.message),
  };
}

export function translateEventNotificationRuleKey(
  ruleKey: string | undefined,
  lang: LanguageCode,
  fallbackName?: string | null,
): PushLocalizedText | null {
  if (!ruleKey || !ruleKey.startsWith('event_')) return null;
  if (ruleKey === 'event_login') {
    return formatEventNotification('login', lang, { name: fallbackName });
  }
  if (ruleKey.startsWith('event_country_changed|')) {
    const code = ruleKey.slice('event_country_changed|'.length).trim() || 'US';
    return formatEventNotification('country_changed', lang, {
      name: fallbackName,
      countryCode: code,
    });
  }
  if (ruleKey.startsWith('event_campaign_pending|')) {
    const parts = ruleKey.split('|');
    const platform = parts[1] === 'facebook' ? 'facebook' : 'tiktok';
    const packageName = parts.slice(2).join('|');
    return formatEventNotification('campaign_pending', lang, {
      name: fallbackName,
      platform,
      packageName,
    });
  }
  if (ruleKey.startsWith('event_campaign_approved|')) {
    const parts = ruleKey.split('|');
    const platform = parts[1] === 'facebook' ? 'facebook' : 'tiktok';
    const packageName = parts.slice(2).join('|');
    return formatEventNotification('campaign_approved', lang, {
      name: fallbackName,
      platform,
      packageName,
    });
  }
  return null;
}

export function translateSystemNotificationText(
  rawTitle: string,
  rawMessage: string,
  lang: LanguageCode,
): PushLocalizedText {
  if (lang === 'BN') return { title: rawTitle, message: rawMessage };
  const dict = EXTRA_SYSTEM_MESSAGES[lang] || EXTRA_SYSTEM_MESSAGES.EN;
  const hasBengali = (s: string) => /[\u0980-\u09FF]/.test(s);

  let title = rawTitle;
  let message = rawMessage;

  if (hasBengali(title)) {
    if (title.includes('দেশ ও ভাষা নির্ধারিত হয়েছে')) {
      return formatEventNotification('country_changed', lang, {});
    }
    if (title.includes('পেন্ডিংয়ে রয়েছে')) {
      return formatEventNotification('campaign_pending', lang, {});
    }
    if (title.includes('প্রমোশন অনুমোদিত')) {
      return formatEventNotification('campaign_approved', lang, {});
    }
    if (title.includes('সফল লগইন সম্পন্ন')) {
      return formatEventNotification('login', lang, {
        name: extractNameFromBengaliNotification(title, undefined),
      });
    }
    if (title.includes('কার্ড সাবস্ক্রিপশন')) title = dict.cardSubmittedTitle;
    else if (title.includes('পেমেন্ট তথ্য জমা')) title = dict.paymentSubmittedTitle;
    else if (title.includes('VIP মেম্বারশিপ সক্রিয়') || title.includes('অভিনন্দন')) {
      title = dict.vipActivatedTitle;
    } else if (title.includes('পেমেন্ট ভেরিফিকেশন বাতিল')) title = dict.paymentDeclinedTitle;
    else if (title.includes('সাপোর্টটিকেটে উত্তর')) title = dict.ticketReplyTitle;
    else title = dict.genericTitle;
  }

  if (hasBengali(message)) {
    if (message.includes('কার্ড আবেদন যাচাইয়ের')) message = dict.cardSubmittedMsg;
    else if (message.includes('যাচাইয়ের জন্য জমা')) message = dict.paymentSubmittedMsg;
    else if (message.includes('অনুমোদিত হয়েছে') || message.includes('সক্রিয় হয়েছে')) {
      message = dict.vipActivatedMsg;
    } else if (message.includes('যাচাই করা যায়নি')) message = dict.paymentDeclinedMsg;
    else if (message.includes('স্ট্যাটাস আপডেট')) message = dict.ticketReplyMsg;
    else message = dict.genericMsg;
  }

  return { title, message };
}

const CATEGORY_LABELS: Record<Exclude<LanguageCode, 'BN' | 'EN'>, Record<NotificationCategory, string>> = {
  HI: {
    welcome: 'स्वागत',
    vip_subscription: 'VIP प्लान',
    congratulations: 'VIP सक्रिय',
    promotion_benefits: 'VIP लाभ',
    tiktok_promotion: 'TikTok बूस्ट',
    facebook_promotion: 'Facebook बूस्ट',
    campaign_management: 'कैंपेन',
    package_unlock: 'पैकेज',
    creator_dashboard: 'डैशबोर्ड',
    income_opportunity: 'क्लाइंट सेवा',
    special_reminder: 'रिमाइंडर',
    support_team: 'सपोर्ट',
  },
  MY: {
    welcome: 'ကြိုဆိုပါတယ်',
    vip_subscription: 'VIP Plan',
    congratulations: 'VIP အသက်ဝင်',
    promotion_benefits: 'VIP အကျိုး',
    tiktok_promotion: 'TikTok Boost',
    facebook_promotion: 'Facebook Boost',
    campaign_management: 'Campaigns',
    package_unlock: 'ပက်ကေ့ဂျ်',
    creator_dashboard: 'Dashboard',
    income_opportunity: 'Client ဝန်ဆောင်မှု',
    special_reminder: 'သတိပေးချက်',
    support_team: 'Support',
  },
  AR: {
    welcome: 'ترحيب',
    vip_subscription: 'خطة VIP',
    congratulations: 'VIP نشط',
    promotion_benefits: 'مزايا VIP',
    tiktok_promotion: 'ترويج TikTok',
    facebook_promotion: 'ترويج Facebook',
    campaign_management: 'الحملات',
    package_unlock: 'الباقات',
    creator_dashboard: 'لوحة التحكم',
    income_opportunity: 'خدمة العملاء',
    special_reminder: 'تذكير',
    support_team: 'الدعم',
  },
  MS: {
    welcome: 'Selamat Datang',
    vip_subscription: 'Pelan VIP',
    congratulations: 'VIP Aktif',
    promotion_benefits: 'Manfaat VIP',
    tiktok_promotion: 'TikTok Boost',
    facebook_promotion: 'Facebook Boost',
    campaign_management: 'Kempen',
    package_unlock: 'Pakej',
    creator_dashboard: 'Papan Pemuka',
    income_opportunity: 'Servis Klien',
    special_reminder: 'Peringatan',
    support_team: 'Sokongan',
  },
};

export function getLocalizedCategoryBadgeLabel(
  category: NotificationCategory,
  lang: LanguageCode,
  fallbackBn: string,
  fallbackEn: string,
): string {
  if (lang === 'BN') return fallbackBn;
  if (lang === 'EN') return fallbackEn;
  return CATEGORY_LABELS[lang]?.[category] || fallbackEn;
}
